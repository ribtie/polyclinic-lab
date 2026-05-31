<template>
  <div style="max-width: 1200px; margin: 40px auto; font-family: sans-serif;">
    <h1>Регистратура</h1>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
      
      <!-- ПОИСК ПАЦИЕНТА -->
      <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
        <h3 style="margin-top: 0;">Найти пациента</h3>
        <input v-model="patientSearch" @input="debouncedSearch" placeholder="Телефон, паспорт или ФИО..." style="width: 100%; padding: 10px; margin-bottom: 12px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
        
        <div v-if="searching" style="color: #666; font-size: 14px;">Поиск...</div>
        <div v-else-if="searchResults.length > 0" style="max-height: 200px; overflow-y: auto;">
          <div v-for="p in searchResults" :key="p.id" 
               @click="selectPatient(p)"
               :style="{ padding: '8px 12px', border: '1px solid #eee', borderRadius: '6px', cursor: 'pointer', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: selectedPatient?.id === p.id ? '#e7f1ff' : '#fff' }"
               :class="{ 'border-primary': selectedPatient?.id === p.id }">
            <div>
              <strong>{{ p.last_name }} {{ p.first_name }}</strong><br/>
              <small style="color: #666;">{{ p.phone || '—' }} | {{ p.passport || 'Не указан' }}</small>
            </div>
            <button @click.stop="openPatientHistory(p)" style="background: none; border: none; color: #007bff; cursor: pointer; font-size: 18px; padding: 4px;" title="Показать историю">История</button>
          </div>
        </div>
        <div v-else-if="patientSearch.length >= 2" style="color: #666; font-size: 14px;">Ничего не найдено</div>
        
        <div v-if="selectedPatient" style="margin-top: 12px; padding: 10px; background: #e7f1ff; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span style="font-size: 14px;"><strong>{{ selectedPatient.last_name }} {{ selectedPatient.first_name }}</strong></span>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button @click="openPatientHistory(selectedPatient)" style="padding: 6px 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">Все записи</button>
            <button v-if="selectedPatient" @click="openEditPatientModal" style="padding: 6px 12px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;">Изменить пациента</button>
          </div>
        </div>
        
        <button @click="openCreatePatientModal" style="margin-top: 12px; padding: 8px 16px; background: #6f42c1; color: white; border: none; border-radius: 6px; cursor: pointer; width: 100%;">
          Создать нового пациента
        </button>
      </div>

      <!-- ФИЛЬТРЫ И ВЫБОР ВРАЧА -->
      <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
        <h3 style="margin-top: 0;">Фильтр и выбор врача</h3>
        
        <div style="display: flex; gap: 10px; margin-bottom: 12px;">
          <div style="flex: 1;">
            <label style="font-size: 13px; color: #555;">Должность</label>
            <div style="display: flex; gap: 8px; margin-top: 4px;">
              <select v-model="selectedPosition" @change="fetchDoctors" style="flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 6px;">
                <option :value="null">Все специальности</option>
                <option v-for="pos in positions" :key="pos.id" :value="pos.id">{{ pos.title }}</option>
              </select>
              <button v-if="selectedPosition !== null" @click="clearPositionFilter" style="padding: 8px 12px; background: #dc3545; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 12px; white-space: nowrap; flex-shrink: 0;">Сброс</button>
            </div>
          </div>
          <div style="flex: 1;">
            <label style="font-size: 13px; color: #555;">Дата приёма</label>
            <input v-model="appointmentDate" @change="onDateChange" type="date" :min="today" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px; box-sizing: border-box;" />
          </div>
        </div>

        <div v-if="doctorsLoading" style="color: #666; font-size: 14px; margin-bottom: 8px;">Загрузка врачей...</div>
        <select v-else v-model="selectedDoctor" @change="fetchSlots" style="width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 6px; margin-bottom: 8px;">
          <option disabled :value="null">Выберите врача...</option>
          <option v-for="doc in doctors" :key="doc.id" :value="doc">{{ doc.last_name }} {{ doc.first_name }} — {{ doc.position_title || 'Без должности' }}</option>
        </select>
        <div v-if="doctors.length === 0 && !doctorsLoading" style="color: #dc3545; font-size: 13px; margin-bottom: 8px;">Нет доступных врачей на эту дату/специальность</div>
        
        <div v-if="selectedDoctor">
          <div v-if="slotsLoading" style="color: #666; font-size: 14px;">Загрузка слотов...</div>
          <div v-else-if="availableSlots.length > 0" style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button v-for="slot in availableSlots" :key="slot" @click="selectedSlot = slot"
                    :style="{ padding: '6px 12px', border: selectedSlot === slot ? '2px solid #28a745' : '1px solid #ccc', borderRadius: '6px', cursor: 'pointer', background: selectedSlot === slot ? '#e6f4ea' : '#fff' }">
              {{ slot }}
            </button>
          </div>
          <div v-else style="color: #dc3545; font-size: 13px;">Нет свободных мест</div>
        </div>
      </div>
    </div>

    <!-- ФОРМА ЗАПИСИ -->
    <div v-if="selectedPatient && selectedDoctor && selectedSlot" style="background: #f8f9fa; padding: 20px; border-radius: 12px; margin-bottom: 24px; border: 1px solid #e9ecef;">
      <h3 style="margin-top: 0;">Подтверждение записи</h3>
      <p><strong>Пациент:</strong> {{ selectedPatient.last_name }} {{ selectedPatient.first_name }}</p>
      <p><strong>Врач:</strong> {{ selectedDoctor.last_name }} {{ selectedDoctor.first_name }}</p>
      <p><strong>Дата и время:</strong> {{ formatDate(appointmentDate) }} в {{ selectedSlot }}</p>
      
      <div style="margin-bottom: 12px;">
        <label style="display: block; margin-bottom: 4px;">Тип приёма</label>
        <select v-model="appointmentType" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px;">
          <option value="primary">Первичный приём</option>
          <option value="followup">Повторный приём</option>
        </select>
      </div>
      <div style="margin-bottom: 12px;">
        <label style="display: block; margin-bottom: 4px;">Причина визита</label>
        <input v-model="reason" placeholder="Например: плановый осмотр" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px;" />
      </div>
      <button @click="createAppointment" :disabled="creating" style="padding: 12px 24px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">
        {{ creating ? 'Создание...' : 'Записать пациента' }}
      </button>
    </div>

    <!-- СПИСОК ЗАПИСЕЙ НА ДЕНЬ -->
    <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
      <h3 style="margin: 0 0 16px 0;">Записи на {{ formatDate(appointmentDate) }}</h3>
      <div v-if="appointmentsLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
      <div v-else-if="receptionAppointments.length === 0" style="text-align: center; padding: 20px; color: #666;">Нет записей на эту дату</div>
      <div v-else style="display: flex; flex-direction: column; gap: 12px;">
        <div v-for="app in receptionAppointments" :key="app.id" style="background: #f8f9fa; padding: 12px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-weight: bold;">{{ app.time }} — {{ app.patient_last }} {{ app.patient_first }}</div>
            <div style="font-size: 14px; color: #666;">{{ app.doctor_last }} {{ app.doctor_first }} | {{ app.room_name ? `${app.room_number} — ${app.room_name}` : 'Кабинет не назначен' }}</div>
            <div style="font-size: 13px; color: #555;">{{ app.reason || 'Без причины' }}</div>
            <div v-if="app.type" style="font-size: 11px; color: #888; margin-top: 4px;">{{ typeLabels[app.type] }}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span :class="['badge', `badge-${app.status}`]">{{ statusLabels[app.status] }}</span>
            <button v-if="app.status === 'planned'" @click="cancelAppointment(app.id)" style="padding: 4px 8px; background: #fff; color: #dc3545; border: 1px solid #dc3545; border-radius: 4px; cursor: pointer; font-size: 12px;">Отменить</button>
            
            <template v-if="app.status === 'completed' && app.service_group_id">
              <button v-if="!app.contract_id" 
                      @click="openEditServicesModal(app.id)" 
                      style="padding: 4px 8px; background: #ffc107; color: #000; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; margin-right: 4px;">
                Услуги
              </button>
              <button v-if="!app.contract_id" 
                      @click="createContract(app.id)" 
                      style="padding: 4px 8px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">
                Создать договор
              </button>
              <button v-if="app.contract_id" 
                      @click="viewContract(app.contract_id)" 
                      style="padding: 4px 8px; background: #6f42c1; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">
                Просмотреть
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!--  МОДАЛЬНОЕ ОКНО: История пациента -->
    <div v-if="showHistoryModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 80vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">История: {{ historyPatientName }}</h3>
          <button @click="closeHistoryModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        <div v-if="historyLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
        <div v-else-if="patientHistory.length === 0" style="text-align: center; padding: 20px; color: #666;">У пациента пока нет записей</div>
        <div v-else style="display: flex; flex-direction: column; gap: 12px;">
          <div v-for="app in patientHistory" :key="app.id" style="background: #f8f9fa; padding: 12px; border-radius: 8px; border-left: 4px solid #007bff; display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <div style="font-weight: bold; color: #333;"> {{ formatDate(app.date) }} | {{ app.time }}</div>
              <div style="font-size: 14px; color: #333; margin: 4px 0;">{{ app.doctor_last }} {{ app.doctor_first }} <span style="color:#666;">({{ app.position_title || 'Без должности' }})</span></div>
              <div style="font-size: 13px; color: #555;">{{ app.reason || 'Без причины' }}</div>
              <div style="font-size: 12px; color: #888; margin-top: 4px;">{{ typeLabels[app.type] }} |  {{ app.room_name ? `${app.room_number} — ${app.room_name}` : 'Кабинет не назначен' }}</div>
            </div>
            <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
              <span :class="['badge', `badge-${app.status}`]">{{ statusLabels[app.status] }}</span>
              <button v-if="app.status === 'planned'" @click="cancelAppointment(app.id)" style="padding: 4px 8px; background: #fff; color: #dc3545; border: 1px solid #dc3545; border-radius: 4px; cursor: pointer; font-size: 12px;">Отменить</button>
            </div>
          </div>
        </div>
        <button @click="closeHistoryModal" style="margin-top: 16px; padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer; width: 100%;">Закрыть</button>
      </div>
    </div>

    <!-- 🔧 НОВОЕ: Модальное окно просмотра/печати договора -->
    <div v-if="showContractModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Договор № {{ contractData?.contract?.contract_number }}</h3>
          <button @click="closeContractModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        
        <div v-if="contractLoading" style="text-align: center; padding: 40px;">Загрузка...</div>
        
        <div v-else-if="contractData" style="font-size: 14px; line-height: 1.6;">
          <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #333;">
            <h2 style="margin: 0 0 8px 0;">ДОГОВОР № {{ contractData.contract.contract_number }}</h2>
            <div style="color: #666;">оказания медицинских услуг</div>
            <div style="margin-top: 8px;"><strong>Дата:</strong> {{ formatDate(contractData.contract.date) }}</div>
          </div>
          
          <div style="margin-bottom: 20px;">
            <p><strong>Исполнитель:</strong> {{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first }}<br/>
            <span style="color: #666;">{{ contractData.contract.doctor_position || 'Врач' }} |  {{ contractData.contract.doctor_phone || '—' }}</span></p>
            
            <p><strong>Заказчик (Пациент):</strong> {{ contractData.contract.patient_last }} {{ contractData.contract.patient_first }}<br/>
            <span style="color: #666;">{{ contractData.contract.passport || '—' }} |  {{ contractData.contract.phone || '—' }}</span></p>
          </div>
          
          <div style="margin-bottom: 20px;">
            <h4 style="margin: 0 0 8px 0;">Оказанные услуги:</h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <thead>
                <tr style="background: #f8f9fa;">
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Услуга</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: center;">Кол-во</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Цена</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Сумма</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="svc in contractData.services" :key="svc.service_name">
                  <td style="padding: 8px; border: 1px solid #ddd;">{{ svc.service_name }}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">{{ svc.quantity }}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">{{ Number(svc.price_at_moment).toLocaleString('ru-RU') }} ₽</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-weight: 500;">{{ Number(svc.total).toLocaleString('ru-RU') }} ₽</td>
                </tr>
              </tbody>
              <tfoot>
                <tr style="background: #e9ecef; font-weight: bold;">
                  <td colspan="3" style="padding: 8px; border: 1px solid #ddd; text-align: right;">Итого:</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right; color: #28a745;">{{ Number(contractData.totalPrice).toLocaleString('ru-RU') }} ₽</td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div style="margin-top: 40px; display: flex; justify-content: space-between;">
            <div style="width: 45%;">
              <div style="border-top: 1px solid #333; padding-top: 4px;">Исполнитель</div>
              <div style="font-size: 12px; color: #666; margin-top: 20px;">{{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first[0] }}.</div>
            </div>
            <div style="width: 45%;">
              <div style="border-top: 1px solid #333; padding-top: 4px;">Заказчик</div>
              <div style="font-size: 12px; color: #666; margin-top: 20px;">{{ contractData.contract.patient_last }} {{ contractData.contract.patient_first[0] }}.</div>
            </div>
          </div>
        </div>
        
        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button @click="printContract" style="flex: 1; padding: 10px; background: #007bff; color: white; border: none; border-radius: 6px; cursor: pointer;">Печать</button>
          <button @click="closeContractModal" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">Закрыть</button>
        </div>
      </div>
    </div>

    <!--  НОВОЕ: Модальное окно редактирования услуг -->
    <div v-if="showEditServicesModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 700px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Редактирование услуг</h3>
          <button @click="closeEditServicesModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        
        <div v-if="editServicesLoading && !editServicesList.length" style="text-align: center; padding: 20px;">Загрузка...</div>
        
        <div v-else>
          <div style="margin-bottom: 16px;">
            <label style="display: block; margin-bottom: 4px; font-weight: 500;">Добавить услугу:</label>
            <div style="display: flex; gap: 8px;">
              <select 
                @change="onSelectEditService($event)" 
                style="flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 6px;"
              >
                <option value="">Выберите услугу...</option>
                <option v-for="svc in availableServicesForEdit" :key="svc.id" :value="svc.id">
                  {{ svc.name }} — {{ Number(svc.current_price).toLocaleString('ru-RU') }} ₽
                </option>
              </select>
            </div>
          </div>

          <div v-if="editServicesList.length > 0" style="background: #f8f9fa; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
            <div v-for="item in editServicesList" :key="item.serviceId" 
                 style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #dee2e6;">
              <div style="flex: 1;">
                <div style="font-weight: 500;">{{ item.name }}</div>
                <div style="font-size: 13px; color: #666;">
                  {{ item.price.toLocaleString('ru-RU') }} ₽ × 
                  <input 
                    type="number" 
                    :value="item.quantity" 
                    @input="onEditQuantityInput(item.serviceId, $event)"
                    min="1"
                    style="width: 50px; padding: 2px 4px; margin: 0 4px; border: 1px solid #ccc; border-radius: 4px;"
                  />
                  = <strong>{{ (item.price * item.quantity).toLocaleString('ru-RU') }} ₽</strong>
                </div>
              </div>
              <button @click="removeEditService(item.serviceId)" 
                      style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                ✖ Удалить
              </button>
            </div>
            
            <div style="margin-top: 12px; padding-top: 8px; border-top: 2px solid #dee2e6; text-align: right; font-size: 18px; font-weight: bold; color: #28a745;">
              Итого: {{ editTotalAmount.toLocaleString('ru-RU') }} ₽
            </div>
          </div>
          <div v-else style="color: #666; font-style: italic; padding: 12px; background: #f8f9fa; border-radius: 8px;">
            Услуги не добавлены
          </div>
        </div>
        
        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button @click="saveEditedServices" :disabled="editServicesLoading" 
                  style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;">
            {{ editServicesLoading ? 'Сохранение...' : '💾 Сохранить изменения' }}
          </button>
          <button @click="closeEditServicesModal" 
                  style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
            Отмена
          </button>
        </div>
      </div>
    </div>

    <!-- Модальное окно создания пациента -->
    <div v-if="showCreatePatientModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Новый пациент</h3>
          <button @click="closeCreatePatientModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        
        <form @submit.prevent="createPatient" style="display: flex; flex-direction: column; gap: 12px;">
          <!-- ФИО -->
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Фамилия *</label>
              <input v-model="createPatientForm.lastName" @input="createPatientForm.lastName = createPatientForm.lastName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иванов" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.lastName" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.lastName[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Имя *</label>
              <input v-model="createPatientForm.firstName" @input="createPatientForm.firstName = createPatientForm.firstName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иван" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.firstName" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.firstName[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Отчество</label>
              <input v-model="createPatientForm.middleName" @input="createPatientForm.middleName = createPatientForm.middleName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иванович"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
            </div>
          </div>
          
          <!-- Контакты -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Телефон *</label>
              <input v-model="createPatientForm.phone" @input="createPatientForm.phone = validatePhone(createPatientForm.phone)" 
                     placeholder="89001234567" required maxlength="11"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.phone" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.phone[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Email *</label>
              <input v-model="createPatientForm.email" type="email" placeholder="patient@example.com" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.email" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.email[0] }}</div>
            </div>
          </div>
          
          <!-- Паспорт и дата рождения -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Паспорт *</label>
              <input v-model="createPatientForm.passport" @input="createPatientForm.passport = validatePassport(createPatientForm.passport)" 
                     placeholder="1234 567890" required maxlength="11"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.passport" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.passport[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Дата рождения *</label>
              <input v-model="createPatientForm.birthDate" type="date" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.birthDate" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.birthDate[0] }}</div>
            </div>
          </div>
          
          <!-- 🔧 НОВОЕ: Пароль -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Пароль *</label>
              <input v-model="createPatientForm.password" type="password" 
                     placeholder="Минимум 6 символов" required minlength="6"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="createPatientErrors.password" style="color: #dc3545; font-size: 11px;">{{ createPatientErrors.password[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Подтверждение *</label>
              <input v-model="createPatientForm.passwordConfirm" type="password" 
                     placeholder="Повторите пароль" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="passwordMismatch" style="color: #dc3545; font-size: 11px;">Пароли не совпадают</div>
            </div>
          </div>
          
          <!-- Пол -->
          <div>
            <label style="font-size: 13px; color: #555; margin-right: 12px;">Пол *</label>
            <label style="margin-right: 16px; cursor: pointer;">
              <input type="radio" v-model="createPatientForm.gender" value="male" /> Мужской
            </label>
            <label style="cursor: pointer;">
              <input type="radio" v-model="createPatientForm.gender" value="female" /> Женский
            </label>
          </div>
          
          <!-- Кнопки -->
          <div style="display: flex; gap: 8px; margin-top: 8px;">
            <button type="submit" :disabled="createPatientLoading || passwordMismatch" 
                    style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;">
              {{ createPatientLoading ? 'Создание...' : 'Создать пациента' }}
            </button>
            <button type="button" @click="closeCreatePatientModal" 
                    style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Модальное окно редактирования пациента -->
    <div v-if="showEditPatientModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Редактирование пациента</h3>
          <button @click="closeEditPatientModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        <form @submit.prevent="updatePatient" style="display: flex; flex-direction: column; gap: 12px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Фамилия *</label>
              <input v-model="editPatientForm.lastName" @input="editPatientForm.lastName = editPatientForm.lastName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иванов" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.lastName" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.lastName[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Имя *</label>
              <input v-model="editPatientForm.firstName" @input="editPatientForm.firstName = editPatientForm.firstName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иван" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.firstName" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.firstName[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Отчество</label>
              <input v-model="editPatientForm.middleName" @input="editPatientForm.middleName = editPatientForm.middleName.replace(/[^а-яА-ЯёЁ'\-]/g, '')" 
                     placeholder="Иванович"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Телефон *</label>
              <input v-model="editPatientForm.phone" @input="editPatientForm.phone = validatePhone(editPatientForm.phone)" 
                     placeholder="89001234567" required maxlength="11"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.phone" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.phone[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Email *</label>
              <input v-model="editPatientForm.email" type="email" placeholder="patient@example.com" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.email" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.email[0] }}</div>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <label style="font-size: 13px; color: #555;">Паспорт *</label>
              <input v-model="editPatientForm.passport" @input="editPatientForm.passport = validatePassport(editPatientForm.passport)" 
                     placeholder="1234 567890" required maxlength="11"
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.passport" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.passport[0] }}</div>
            </div>
            <div>
              <label style="font-size: 13px; color: #555;">Дата рождения *</label>
              <input v-model="editPatientForm.birthDate" type="date" required
                     style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; margin-top: 4px;" />
              <div v-if="editPatientErrors.birthDate" style="color: #dc3545; font-size: 11px;">{{ editPatientErrors.birthDate[0] }}</div>
            </div>
          </div>
          <div>
            <label style="font-size: 13px; color: #555; margin-right: 12px;">Пол *</label>
            <label style="margin-right: 16px; cursor: pointer;">
              <input type="radio" v-model="editPatientForm.gender" value="male" /> Мужской
            </label>
            <label style="cursor: pointer;">
              <input type="radio" v-model="editPatientForm.gender" value="female" /> Женский
            </label>
          </div>
          <div style="display: flex; gap: 8px; margin-top: 8px;">
            <button type="submit" :disabled="editPatientLoading" 
                    style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;">
              {{ editPatientLoading ? 'Сохранение...' : 'Сохранить' }}
            </button>
            <button type="button" @click="closeEditPatientModal" 
                    style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Модальное окно сообщений -->
    <div v-if="showMessageModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.45); display: flex; justify-content: center; align-items: center; z-index: 1100;">
      <div style="background: white; padding: 24px; border-radius: 12px; width: 90%; max-width: 460px; box-shadow: 0 16px 32px rgba(0,0,0,0.15);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0; font-size: 18px;">{{ messageModal.title }}</h3>
          <button @click="closeMessageModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        <div style="margin-bottom: 20px; color: #333; white-space: pre-wrap;">{{ messageModal.text }}</div>
        <button @click="closeMessageModal" style="width: 100%; padding: 10px 14px; background: #007bff; color: white; border: none; border-radius: 8px; cursor: pointer;">Закрыть</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore();
const router = useRouter();
const { confirm } = useAppConfirm();

const positions = ref<any[]>([]);
const doctors = ref<any[]>([]);
const searchResults = ref<any[]>([]);
const availableSlots = ref<string[]>([]);
const receptionAppointments = ref<any[]>([]);
const patientHistory = ref<any[]>([]);

const patientSearch = ref('');
const selectedPatient = ref<any>(null);
const selectedPosition = ref<number | null>(null);
const appointmentDate = ref<string>(new Date().toISOString().slice(0, 10));
const selectedDoctor = ref<any>(null);
const selectedSlot = ref('');
const appointmentType = ref('primary');
const reason = ref('');

const searching = ref(false);
const doctorsLoading = ref(false);
const slotsLoading = ref(false);
const appointmentsLoading = ref(false);
const historyLoading = ref(false);
const creating = ref(false);

const showHistoryModal = ref(false);
const historyPatientName = ref('');
const activeHistoryPatientId = ref<number | null>(null);

const showContractModal = ref(false);
const contractLoading = ref(false);
const contractData = ref<any>(null);

const showEditServicesModal = ref(false);
const editServicesLoading = ref(false);
const editServicesAppointmentId = ref<number | null>(null);
const editServicesList = ref<Array<{ serviceId: number; quantity: number; name: string; price: number }>>([]);
const availableServicesForEdit = ref<any[]>([]);

// 🔧 НОВЫЕ переменные для создания пациента
const showCreatePatientModal = ref(false);
const createPatientLoading = ref(false);
const createPatientForm = ref({
  firstName: '',
  lastName: '',
  middleName: '',
  phone: '',
  passport: '',
  email: '',
  birthDate: '',
  gender: 'male' as 'male' | 'female',
  password: '',
  passwordConfirm: ''
});
const createPatientErrors = ref<Record<string, string[]>>({});

// 🔧 НОВЫЕ переменные для редактирования пациента
const showEditPatientModal = ref(false);
const editPatientLoading = ref(false);
const editPatientForm = ref({
  firstName: '',
  lastName: '',
  middleName: '',
  phone: '',
  passport: '',
  email: '',
  birthDate: '',
  gender: 'male' as 'male' | 'female'
});
const editPatientErrors = ref<Record<string, string[]>>({});

// 🔧 Общая модальная система сообщений
const showMessageModal = ref(false);
const messageModal = ref({ title: '', text: '', type: 'info' as 'info' | 'success' | 'error' });

const today = new Date().toISOString().slice(0, 10);
const statusLabels: Record<string, string> = { planned: 'Запланирован', in_progress: 'Идёт приём', completed: 'Завершён', cancelled: 'Отменён' };
const typeLabels: Record<string, string> = { primary: 'Первичный', followup: 'Повторный' };
const RU_MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (y === undefined || m === undefined || d === undefined || isNaN(d) || isNaN(m) || isNaN(y)) return dateStr;
  return `${d} ${RU_MONTHS[m - 1]} ${y}`;
}

function formatTime(dt: any) {
  if (!dt) return '';
  const str = dt instanceof Date ? dt.toISOString() : String(dt);
  const timePart = str.split('T')[1] || str.split(' ')[1];
  return timePart ? timePart.substring(0, 5) : '';
}

// 🔧 Проверка совпадения паролей
const passwordMismatch = computed(() => {
  const { password, passwordConfirm } = createPatientForm.value;
  return Boolean(passwordConfirm) && password !== passwordConfirm;
});

onMounted(() => {
  const role = auth.user?.role
  if (!auth.user || !['receptionist', 'reception'].includes(role || '')) {
    router.push('/dashboard')
    return
  }
  fetchPositions()
  fetchDoctors()
  fetchReceptionAppointments()
})

useClinicRealtimeRefresh(refreshReceptionLiveData, {
  appointmentsOnly: true,
  pollIntervalMs: 12000
})

async function refreshReceptionLiveData() {
  await fetchReceptionAppointments(true)
  if (selectedDoctor.value && appointmentDate.value) {
    await fetchSlots()
  }
  if (showHistoryModal.value && activeHistoryPatientId.value) {
    await fetchPatientHistory(activeHistoryPatientId.value)
  }
}

function openMessageModal(text: string, title = 'Сообщение', type: 'info' | 'success' | 'error' = 'info') {
  messageModal.value = { title, text, type };
  showMessageModal.value = true;
}

function closeMessageModal() {
  showMessageModal.value = false;
}

function openEditPatientModal() {
  if (!selectedPatient.value) return;
  editPatientForm.value = {
    firstName: selectedPatient.value.first_name || '',
    lastName: selectedPatient.value.last_name || '',
    middleName: selectedPatient.value.middle_name || '',
    phone: selectedPatient.value.phone || '',
    passport: selectedPatient.value.passport || '',
    email: selectedPatient.value.email || '',
    birthDate: selectedPatient.value.birth_date || '',
    gender: selectedPatient.value.gender || 'male'
  };
  editPatientErrors.value = {};
  showEditPatientModal.value = true;
}

function closeEditPatientModal() {
  showEditPatientModal.value = false;
}

function onSelectEditService(event: Event) {
  const value = (event.target as HTMLSelectElement)?.value;
  if (!value) return;
  addEditService(Number(value));
  if (event.target instanceof HTMLSelectElement) {
    event.target.value = '';
  }
}

function onEditQuantityInput(serviceId: number, event: Event) {
  const value = (event.target as HTMLInputElement)?.value;
  updateEditQuantity(serviceId, Number(value));
}

async function fetchPositions() { try { positions.value = await $fetch('/api/reception/positions'); } catch (e) { console.error(e); } }
async function fetchDoctors() {
  doctorsLoading.value = true; selectedDoctor.value = null; availableSlots.value = [];
  try {
    const query: any = { date: appointmentDate.value };
    if (selectedPosition.value) query.positionId = selectedPosition.value;
    doctors.value = await $fetch('/api/reception/doctors', { query });
  } catch (e) { console.error(e); } finally { doctorsLoading.value = false; }
}
async function fetchSlots() {
  if (!selectedDoctor.value || !appointmentDate.value) return;
  slotsLoading.value = true;
  try { const res = await $fetch('/api/slots/get', { query: { doctorId: selectedDoctor.value.id, date: appointmentDate.value } }); availableSlots.value = res.slots || []; } 
  catch (e) { console.error(e); availableSlots.value = []; } finally { slotsLoading.value = false; }
}
async function fetchReceptionAppointments(force = false) {
  appointmentsLoading.value = true;
  try {
    const query: Record<string, string | number> = { date: appointmentDate.value };
    if (force) query._t = Date.now();
    receptionAppointments.value = await $fetch('/api/reception/appointments', {
      query,
      headers: force ? { 'Cache-Control': 'no-cache' } : undefined
    });
  }
  catch (e) { console.error(e); } finally { appointmentsLoading.value = false; }
}
async function fetchPatientHistory(pid: number) {
  historyLoading.value = true;
  try { patientHistory.value = await $fetch('/api/reception/patient-history', { query: { patientId: pid } }); } 
  catch (e) { console.error(e); patientHistory.value = []; } finally { historyLoading.value = false; }
}

function openPatientHistory(patient: any) {
  activeHistoryPatientId.value = patient.id;
  historyPatientName.value = `${patient.last_name} ${patient.first_name}`;
  showHistoryModal.value = true;
  fetchPatientHistory(patient.id);
}
function closeHistoryModal() { showHistoryModal.value = false; patientHistory.value = []; }

async function createContract(appointmentId: number) {
  if (!auth.user?.id) return;
  const confirmed = await confirm('Создать договор для этого приёма?');
  if (!confirmed) return;
  
  try {
    const res = await $fetch('/api/reception/contracts', {
      method: 'POST',
      body: { appointmentId, receptionistId: auth.user.id }
    });
    openMessageModal(`Договор ${res.contractNumber} создан.`, 'Успех', 'success');
    await fetchReceptionAppointments();
  } catch (e: any) {
    openMessageModal(e.data?.message || 'Ошибка создания договора', 'Ошибка', 'error');
  }
}

async function viewContract(contractId: number) {
  contractLoading.value = true;
  showContractModal.value = true;
  try {
    contractData.value = await $fetch(`/api/reception/contracts/${contractId}`);
  } catch (e: any) {
    openMessageModal(e.data?.message || 'Ошибка загрузки договора', 'Ошибка', 'error');
    closeContractModal();
  } finally {
    contractLoading.value = false;
  }
}

function closeContractModal() {
  showContractModal.value = false;
  contractData.value = null;
}

const printContract = () => {
    const contractId = contractData.value?.contract?.id
    if (!contractId) return
    
    const printUrl = `/api/reception/contracts/print/${contractId}`
    window.open(printUrl, '_blank')
}

async function loadServicesForEdit(appointmentId: number) {
  editServicesLoading.value = true;
  try {
    const existing = await $fetch(`/api/appointments/${appointmentId}/services`);
    editServicesList.value = existing.items?.map((item: any) => ({
      serviceId: item.service_id,
      quantity: item.quantity,
      name: item.service_name,
      price: Number(item.price_at_moment)
    })) || [];

    const appointment = receptionAppointments.value.find(a => a.id === appointmentId);
    if (appointment?.doctor_id) {
      availableServicesForEdit.value = await $fetch('/api/services/filtered', {
        query: { doctorId: appointment.doctor_id }
      });
    }
  } catch (e) {
    console.error('Error loading services for edit:', e);
    editServicesList.value = [];
    availableServicesForEdit.value = [];
  } finally {
    editServicesLoading.value = false;
  }
}

function openEditServicesModal(appointmentId: number) {
  editServicesAppointmentId.value = appointmentId;
  showEditServicesModal.value = true;
  loadServicesForEdit(appointmentId);
}

function closeEditServicesModal() {
  showEditServicesModal.value = false;
  editServicesList.value = [];
  availableServicesForEdit.value = [];
}

function addEditService(serviceId: number) {
  const service = availableServicesForEdit.value.find(s => s.id === serviceId);
  if (!service) return;
  
  const exists = editServicesList.value.find(s => s.serviceId === serviceId);
  if (exists) {
    exists.quantity += 1;
  } else {
    editServicesList.value.push({
      serviceId: service.id,
      quantity: 1,
      name: service.name,
      price: Number(service.current_price)
    });
  }
}

function removeEditService(serviceId: number) {
  editServicesList.value = editServicesList.value.filter(s => s.serviceId !== serviceId);
}

function updateEditQuantity(serviceId: number, quantity: number) {
  const item = editServicesList.value.find(s => s.serviceId === serviceId);
  if (item) {
    item.quantity = Math.max(1, quantity);
  }
}

const editTotalAmount = computed(() => {
  return editServicesList.value.reduce((sum, item) => sum + (item.price * item.quantity), 0);
});

async function saveEditedServices() {
  if (!editServicesAppointmentId.value) return;
  
  editServicesLoading.value = true;
  try {
    await $fetch(`/api/appointments/${editServicesAppointmentId.value}/services`, {
      method: 'PATCH',
      body: {
        receptionistId: auth.user?.id,
        services: editServicesList.value.map(s => ({
          serviceId: s.serviceId,
          quantity: s.quantity
        }))
      }
    });
    
    openMessageModal('Услуги успешно обновлены.', 'Успех', 'success');
    closeEditServicesModal();
    await fetchReceptionAppointments();
    
  } catch (e: any) {
    openMessageModal(e.data?.message || 'Ошибка сохранения', 'Ошибка', 'error');
  } finally {
    editServicesLoading.value = false;
  }
}

async function cancelAppointment(id: number) {
  const confirmed = await confirm('Вы уверены, что хотите отменить эту запись?');
  if (!confirmed) return;
  try {
    await $fetch(`/api/reception/appointments/${id}/cancel`, { method: 'PATCH' });
    openMessageModal('Запись отменена.', 'Успех', 'success');
    await fetchReceptionAppointments();
    if (activeHistoryPatientId.value) await fetchPatientHistory(activeHistoryPatientId.value);
    if (selectedDoctor.value) await fetchSlots();
  } catch (e: any) { openMessageModal(e.data?.message || 'Ошибка отмены', 'Ошибка', 'error'); }
}

function onDateChange() { fetchDoctors(); fetchReceptionAppointments(); }
function clearPositionFilter() { selectedPosition.value = null; fetchDoctors(); }

let searchTimeout: NodeJS.Timeout;
function debouncedSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    if (patientSearch.value.length < 2) { searchResults.value = []; return; }
    searching.value = true;
    try { searchResults.value = await $fetch('/api/reception/patients', { query: { search: patientSearch.value } }); } 
    catch (e) { console.error(e); } finally { searching.value = false; }
  }, 300);
}
function selectPatient(p: any) { selectedPatient.value = p; patientSearch.value = `${p.last_name} ${p.first_name} | ${p.phone || ''} | ${p.passport || '—'}`; searchResults.value = []; }

// 🔧 НОВЫЕ функции для создания пациента
function openCreatePatientModal() {
  createPatientForm.value = {
    firstName: '', lastName: '', middleName: '',
    phone: '', passport: '', email: '',
    birthDate: '', gender: 'male',
    password: '', passwordConfirm: ''
  };
  createPatientErrors.value = {};
  showCreatePatientModal.value = true;
}

function closeCreatePatientModal() {
  showCreatePatientModal.value = false;
}

function validatePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits && !digits.startsWith('8')) {
    return '8' + digits;
  }
  return digits.slice(0, 11);
}

function validatePassport(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 4) return digits;
  return digits.slice(0, 4) + ' ' + digits.slice(4, 10);
}

async function createPatient() {
  // 🔧 Проверка совпадения паролей перед отправкой
  if (createPatientForm.value.password !== createPatientForm.value.passwordConfirm) {
    openMessageModal('Пароли не совпадают.', 'Ошибка', 'error');
    return;
  }
  
  createPatientLoading.value = true;
  createPatientErrors.value = {};
  
  try {
    const res: any = await $fetch('/api/reception/patients', {
      method: 'POST',
      body: {
        ...createPatientForm.value,
        passport: createPatientForm.value.passport.replace(/\s/g, ''),
        password: createPatientForm.value.password
      }
    });
    
    openMessageModal('Пациент успешно создан.', 'Успех', 'success');
    closeCreatePatientModal();
    
    // Автоматически выбираем созданного пациента
    selectPatient(res.patient);
    
    // Обновляем поиск
    if (patientSearch.value.length >= 2) {
      searching.value = true;
      searchResults.value = await $fetch('/api/reception/patients', { 
        query: { search: patientSearch.value } 
      });
      searching.value = false;
    }
    
  } catch (e: any) {
    if (e.statusCode === 400 && e.data?.data) {
      createPatientErrors.value = e.data.data;
      const firstError = ((Object.values(e.data.data) as any)[0] as any)?.[0];
      openMessageModal(`Ошибка: ${firstError}`, 'Ошибка', 'error');
    } else {
      openMessageModal(e.data?.message || e.message || 'Неизвестная ошибка', 'Ошибка', 'error');
    }
  } finally {
    createPatientLoading.value = false;
  }
}

async function updatePatient() {
  if (!selectedPatient.value) {
    openMessageModal('Пациент не выбран.', 'Ошибка', 'error');
    return;
  }

  editPatientLoading.value = true;
  editPatientErrors.value = {};

  try {
    const res: any = await $fetch(`/api/reception/patients/${selectedPatient.value.id}`, {
      method: 'PATCH',
      body: {
        ...editPatientForm.value,
        passport: editPatientForm.value.passport.replace(/\s/g, '')
      }
    });

    openMessageModal('Пациент успешно обновлён.', 'Успех', 'success');
    closeEditPatientModal();
    selectedPatient.value = res.patient;
    patientSearch.value = `${res.patient.last_name} ${res.patient.first_name} | ${res.patient.phone || ''} | ${res.patient.passport || ''}`;

    if (patientSearch.value.length >= 2) {
      searching.value = true;
      searchResults.value = await $fetch('/api/reception/patients', { query: { search: patientSearch.value } });
      searching.value = false;
    }
  } catch (e: any) {
    if (e.statusCode === 400 && e.data?.data) {
      editPatientErrors.value = e.data.data;
      const firstError = ((Object.values(e.data.data) as any)[0] as any)?.[0];
      openMessageModal(`Ошибка: ${firstError}`, 'Ошибка', 'error');
    } else {
      openMessageModal(e.data?.message || e.message || 'Неизвестная ошибка', 'Ошибка', 'error');
    }
  } finally {
    editPatientLoading.value = false;
  }
}

async function createAppointment() {
  if (!selectedPatient.value || !selectedDoctor.value || !appointmentDate.value || !selectedSlot.value) { openMessageModal('Заполните все поля формы.', 'Ошибка', 'error'); return; }
  creating.value = true;
  try {
    await $fetch('/api/reception/appointments', { method: 'POST', body: { doctorId: selectedDoctor.value.id, patientId: selectedPatient.value.id, date: appointmentDate.value, time: selectedSlot.value, reason: reason.value, type: appointmentType.value } });
    openMessageModal('Запись успешно создана.', 'Успех', 'success');
    selectedPatient.value = null; selectedDoctor.value = null; selectedPosition.value = null; selectedSlot.value = ''; appointmentType.value = 'primary'; availableSlots.value = []; reason.value = ''; patientSearch.value = ''; appointmentDate.value = today;
    await fetchDoctors(); await fetchReceptionAppointments();
  } catch (e: any) { openMessageModal(e.data?.message || e.message || 'Неизвестная ошибка', 'Ошибка', 'error'); } finally { creating.value = false; }
}
</script>

<style scoped>
.border-primary { border-color: #007bff !important; }
.badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
.badge-planned { background: #fff3cd; color: #856404; }
.badge-in_progress { background: #cce5ff; color: #004085; }
.badge-completed { background: #d4edda; color: #155724; }
.badge-cancelled { background: #f8d7da; color: #721c24; text-decoration: line-through; }

@media print {
  body * { visibility: hidden; }
  [v-if="showContractModal"] *, [v-if="showContractModal"] *::before, [v-if="showContractModal"] *::after {
    visibility: visible;
  }
  [v-if="showContractModal"] {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background: white !important;
  }
}
</style>
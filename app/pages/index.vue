<template>
  <div class="home">
    <section class="hero">
      <div class="carousel">
        <div
          v-for="(slide, index) in slides"
          :key="slide.title"
          class="slide"
          :class="{ 'slide--active': index === currentSlide }"
          :style="{ background: slide.gradient }"
        >
          <div class="slide-content">
            <p class="slide-tag">{{ slide.tag }}</p>
            <h2>{{ slide.title }}</h2>
            <p>{{ slide.text }}</p>
          </div>
        </div>

        <button class="carousel-btn carousel-btn--prev" type="button" aria-label="Предыдущий слайд" @click="prevSlide">
          ‹
        </button>
        <button class="carousel-btn carousel-btn--next" type="button" aria-label="Следующий слайд" @click="nextSlide">
          ›
        </button>

        <div class="dots">
          <button
            v-for="(_, index) in slides"
            :key="index"
            type="button"
            class="dot"
            :class="{ 'dot--active': index === currentSlide }"
            :aria-label="`Слайд ${index + 1}`"
            @click="currentSlide = index"
          />
        </div>
      </div>
    </section>

    <section class="about">
      <h1>Cтоматологический центр «Здоровье+»</h1>
      <p class="lead">
        Мы рядом, когда важны забота, точность и спокойствие. Наша команда помогает вам чувствовать уверенность
        на каждом этапе — от первой консультации до полного восстановления.
      </p>

      <div class="cards">
        <article v-for="card in highlights" :key="card.title" class="card">
          <h3>{{ card.title }}</h3>
          <p>{{ card.text }}</p>
        </article>
      </div>

      <div class="cta">
        <NuxtLink to="/guest/schedule" class="cta-btn cta-btn--primary">Посмотреть расписание врачей</NuxtLink>
        <NuxtLink to="/guest/pricelist" class="cta-btn">Прейскурант услуг</NuxtLink>
        <NuxtLink v-if="!auth.isLoggedIn" to="/login" class="cta-btn">Войти в личный кабинет</NuxtLink>
        <NuxtLink v-if="!auth.isLoggedIn" to="/register" class="cta-btn">Зарегистирироваться</NuxtLink>
        <NuxtLink v-else-if="auth.role === 'patient'" to="/patient/new-appointment" class="cta-btn">Записаться на приём</NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore()

const slides = [
  {
    tag: 'Забота о вас',
    title: 'Современная клиника рядом с домом',
    text: 'Диагностика, терапия и профилактика в одном месте — без лишней суеты.',
    gradient: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 55%, #60a5fa 100%)'
  },
  {
    tag: 'Команда профессионалов',
    title: 'Врачи, которым доверяют',
    text: 'Опытные специалисты, внимательный подход и понятные рекомендации.',
    gradient: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 55%, #5eead4 100%)'
  },
  {
    tag: 'Ваше время важно',
    title: 'Удобная запись онлайн',
    text: 'Выберите врача, дату и время — мы поможем пройти путь к здоровью спокойно.',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 55%, #c4b5fd 100%)'
  }
]

const highlights = [
  {
    title: 'Человечный подход',
    text: 'Мы слушаем, объясняем и поддерживаем — потому что за каждым диагнозом стоит человек.'
  },
  {
    title: 'Прозрачность',
    text: 'Понятные этапы лечения, актуальное расписание и открытая информация об услугах.'
  },
  {
    title: 'Надёжность',
    text: 'Современное оборудование, аккуратная работа с данными и внимание к деталям.'
  }
]

const currentSlide = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

function nextSlide() {
  currentSlide.value = (currentSlide.value + 1) % slides.length
}

function prevSlide() {
  currentSlide.value = (currentSlide.value - 1 + slides.length) % slides.length
}

onMounted(() => {
  timer = setInterval(nextSlide, 6000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.home {
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
  color: #111827;
}

.hero {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 16px 8px;
}

.carousel {
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  min-height: 320px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);
}

.slide {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.6s ease;
  display: flex;
  align-items: center;
  padding: 40px 72px;
}

.slide--active {
  opacity: 1;
  z-index: 1;
}

.slide-content {
  max-width: 620px;
  color: #ffffff;
}

.slide-tag {
  margin: 0 0 8px;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.9;
}

.slide-content h2 {
  margin: 0 0 12px;
  font-size: clamp(24px, 4vw, 36px);
  line-height: 1.2;
}

.slide-content p {
  margin: 0;
  font-size: 16px;
  line-height: 1.5;
  opacity: 0.95;
}

.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #1f2937;
  font-size: 24px;
  cursor: pointer;
}

.carousel-btn--prev {
  left: 12px;
}

.carousel-btn--next {
  right: 12px;
}

.dots {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 14px;
  z-index: 2;
  display: flex;
  justify-content: center;
  gap: 8px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  border: none;
  background: rgba(255, 255, 255, 0.45);
  cursor: pointer;
}

.dot--active {
  background: #ffffff;
  width: 24px;
}

.about {
  max-width: 1200px;
  margin: 0 auto;
  padding: 28px 16px 48px;
}

.about h1 {
  margin: 0 0 12px;
  font-size: clamp(28px, 4vw, 40px);
}

.lead {
  margin: 0 0 24px;
  max-width: 760px;
  font-size: 18px;
  line-height: 1.6;
  color: #4b5563;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
  margin-bottom: 28px;
}

.card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}

.card h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.card p {
  margin: 0;
  color: #6b7280;
  line-height: 1.5;
}

.cta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.cta-btn {
  text-decoration: none;
  padding: 11px 16px;
  border-radius: 10px;
  border: 1px solid #d1d5db;
  color: #111827;
  font-weight: 600;
  background: #fff;
}

.cta-btn--primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}
</style>

import { defineEventHandler, getQuery, createError } from 'h3'
import fs from 'fs'
import path from 'path'
import ejs from 'ejs'
import db from '../../../db/connection'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const id = query.id as string

    if (!id) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Некорректный ID договора.'
        })
    }

    try {
        const [details]: any = await db.query(
            "SELECT * FROM view_contract WHERE номер_договора = ?",
            [id]
        )

        if (!details || details.length === 0) {
            const errorTemplatePath = path.resolve(process.cwd(), 'server/views/error.ejs')
            const errorHtml = await ejs.renderFile(errorTemplatePath, { message: `Договор №${id} не найден.` })
            return errorHtml
        }

        const contractTemplatePath = path.resolve(process.cwd(), 'server/views/print_contract.ejs')
        const contractHtml = await ejs.renderFile(contractTemplatePath, { contract: details })
        return contractHtml

    } catch (error) {
        console.error('Ошибка при генерации страницы печати:', error)
        const errorTemplatePath = path.resolve(process.cwd(), 'server/views/error.ejs')
        const errorHtml = await ejs.renderFile(errorTemplatePath, { message: 'Внутренняя ошибка сервера при печати.' })
        return errorHtml
    }
})
/**
 * ocr.js — Leitura de peso via OCR (Tesseract.js)
 * Sistema de Divisão de Pesos — BalançaFarm
 */

import Tesseract from 'tesseract.js'

let workerInstance = null

async function getWorker() {
    if (!workerInstance) {
        workerInstance = await Tesseract.createWorker('eng', 1, {
            logger: () => { }, // silencioso
        })
        await workerInstance.setParameters({
            tessedit_char_whitelist: '0123456789.,',
            tessedit_pageseg_mode: '7', // single line
        })
    }
    return workerInstance
}

/**
 * Pré-processa a imagem para melhorar OCR de display de balança
 * Converte para escala de cinza e aumenta contraste
 */
function preprocessImage(imageBlob) {
    return new Promise((resolve) => {
        const img = new Image()
        const url = URL.createObjectURL(imageBlob)
        img.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = img.width
            canvas.height = img.height
            const ctx = canvas.getContext('2d')
            ctx.drawImage(img, 0, 0)

            // Escala de cinza + alto contraste
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const data = imageData.data
            for (let i = 0; i < data.length; i += 4) {
                const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
                const contrast = gray < 128 ? 0 : 255 // binarização
                data[i] = data[i + 1] = data[i + 2] = contrast
            }
            ctx.putImageData(imageData, 0, 0)
            URL.revokeObjectURL(url)
            canvas.toBlob(resolve, 'image/png')
        }
        img.src = url
    })
}

/**
 * Lê o peso de uma foto da balança
 * @param {Blob|File} imageBlob
 * @returns {Promise<string>} Número lido (ex: "14320")
 */
export async function lerPesoDaFoto(imageBlob) {
    try {
        const processed = await preprocessImage(imageBlob)
        const worker = await getWorker()
        const { data: { text } } = await worker.recognize(processed)

        // Extrai sequência de dígitos (ignora pontos/vírgulas)
        const raw = text.replace(/[^0-9]/g, '').trim()
        return raw || ''
    } catch (err) {
        console.error('OCR error:', err)
        return ''
    }
}

export async function encerrarOCR() {
    if (workerInstance) {
        await workerInstance.terminate()
        workerInstance = null
    }
}

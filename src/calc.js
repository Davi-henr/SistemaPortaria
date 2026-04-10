/**
 * calc.js — Lógica de divisão de pesos
 * Sistema de Divisão de Pesos — BalançaFarm
 */

/**
 * Arredonda para o múltiplo de 10 mais próximo
 * (balança lê de 10 em 10 kg)
 */
export function roundTo10(value) {
    return Math.round(value / 10) * 10
}

/**
 * Formata número como peso em kg: 14320 → "14.320"
 */
export function formatKg(value) {
    if (value == null || isNaN(value)) return '—'
    return Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

/**
 * Calcula a divisão de pesos entre as guias
 *
 * @param {number} tara - Tara do caminhão (kg)
 * @param {number} bruto - Bruto do caminhão (kg)
 * @param {Array}  guias - Array de { qtde_caixas, ...resto }
 * @param {boolean} temDesconto - Se há desconto de caixas
 * @param {string}  tipoDesconto - 'mercado' (2.00) | 'markbem' (2.10)
 * @returns {Object} Resultado com guias calculadas e totais
 */
export function calcularDivisao(tara, bruto, guias, temDesconto = false, tipoDesconto = null) {
    const liquidoTotal = bruto - tara
    const totalCaixas = guias.reduce((sum, g) => sum + Number(g.qtde_caixas), 0)

    if (totalCaixas === 0) throw new Error('Total de caixas não pode ser zero')

    const pesoPorCaixa = liquidoTotal / totalCaixas
    const descontoPorCaixa = temDesconto
        ? (tipoDesconto === 'markbem' ? 2.10 : 2.00)
        : 0

    let taraAtual = tara
    const guiasCalculadas = guias.map((guia, idx) => {
        const isUltima = idx === guias.length - 1
        const qtde = Number(guia.qtde_caixas)

        // Líquido da guia (arredondado para múltiplo de 10)
        let liquidoGuia = roundTo10(pesoPorCaixa * qtde)

        // Desconto de embalagem
        const descontoTotal = descontoPorCaixa * qtde
        const liquidoFinal = liquidoGuia - descontoTotal

        // Tara e Bruto da pesagem desta guia
        const taraGuia = taraAtual
        const brutoGuia = isUltima ? bruto : taraGuia + liquidoGuia

        taraAtual = brutoGuia

        return {
            ...guia,
            liquido_guia_kg: liquidoGuia,
            liquido_final_guia_kg: liquidoFinal,
            tara_pesagem_kg: taraGuia,
            bruto_pesagem_kg: brutoGuia,
        }
    })

    return {
        liquido_total: liquidoTotal,
        total_caixas: totalCaixas,
        peso_por_cx: pesoPorCaixa,
        desconto_por_cx: descontoPorCaixa,
        guias: guiasCalculadas,
    }
}

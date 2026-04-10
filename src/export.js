/**
 * export.js — Geração de texto para compartilhamento
 * Sistema de Divisão de Pesos — BalançaFarm
 */

import { formatKg } from './calc.js'

/**
 * Formata data/hora para exibição
 */
function fmtDT(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function fmtDate(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('pt-BR')
}
function fmtTime(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Gera texto formatado para compartilhar via WhatsApp/Copiar
 */
export function gerarTextoWhatsApp(pesagem, guias) {
    const linhas = []

    linhas.push(`🌾 *DIVISÃO DE PESOS — BALANÇAFARM*`)
    linhas.push(`━━━━━━━━━━━━━━━━━━━━━━`)
    linhas.push(`🚛 *Placa:* ${pesagem.placa}`)
    if (pesagem.empresa) linhas.push(`🏢 *Empresa:* ${pesagem.empresa}`)
    if (pesagem.motorista) linhas.push(`👤 *Motorista:* ${pesagem.motorista}`)
    linhas.push(`📅 *Data:* ${fmtDate(pesagem.criado_em)}`)
    linhas.push(``)
    linhas.push(`⚖️ *Tara:* ${formatKg(pesagem.tara_kg)} kg  _(${fmtTime(pesagem.tara_horario)})_`)
    linhas.push(`⚖️ *Bruto:* ${formatKg(pesagem.bruto_kg)} kg  _(${fmtTime(pesagem.bruto_horario)})_`)
    linhas.push(`💧 *Líquido Total:* ${formatKg(pesagem.bruto_kg - pesagem.tara_kg)} kg`)
    linhas.push(`📦 *Total Caixas:* ${pesagem.qtde_caixas_prevista}`)

    if (pesagem.tem_desconto) {
        const tipo = pesagem.tipo_desconto === 'markbem' ? 'Markbem (2,10 kg/cx)' : 'Mercado (2,00 kg/cx)'
        linhas.push(`🔻 *Desconto:* ${tipo}`)
    }

    if (guias && guias.length > 0) {
        linhas.push(``)
        linhas.push(`📋 *GUIAS*`)
        linhas.push(`━━━━━━━━━━━━━━━━━━━━━━`)

        guias.forEach((g, i) => {
            linhas.push(``)
            linhas.push(`*── GUIA ${String(i + 1).padStart(2, '0')} ──*`)
            linhas.push(`Nº: ${g.numero_guia || '—'} | Quadra: ${g.quadra || '—'}`)
            linhas.push(`Variedade: ${g.variedade || '—'} | Turma: ${g.turma || '—'}`)
            linhas.push(`Caixas: ${g.qtde_caixas}`)
            linhas.push(`Líquido: ${formatKg(g.liquido_guia_kg)} kg`)
            if (pesagem.tem_desconto) {
                linhas.push(`Líquido Final: *${formatKg(g.liquido_final_guia_kg)} kg*`)
            }
            linhas.push(`Tara: ${formatKg(g.tara_pesagem_kg)} kg | Bruto: ${formatKg(g.bruto_pesagem_kg)} kg`)
        })
    }

    linhas.push(``)
    linhas.push(`━━━━━━━━━━━━━━━━━━━━━━`)
    linhas.push(`_Gerado por BalançaFarm — ${fmtDT(new Date().toISOString())}_`)

    return linhas.join('\n')
}

/**
 * resultado.js — Tela de resultado da divisão de pesos
 */

import { buscarPesagemPorId, buscarGuiasPorPesagem } from '../db.js'
import { formatKg } from '../calc.js'
import { gerarTextoWhatsApp } from '../export.js'
import { navigate, showToast } from '../main.js'

function fmtTime(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export async function renderResultado(container, params) {
    const { id } = params

    container.innerHTML = `<div style="padding:40px;text-align:center"><div class="ocr-spinner" style="margin:auto"></div></div>`

    let pesagem, guias
    try {
        pesagem = await buscarPesagemPorId(id)
        guias = await buscarGuiasPorPesagem(id)
        guias = (guias || []).sort((a, b) => a.ordem - b.ordem)
    } catch (err) {
        container.innerHTML = `<div class="card text-danger text-center">Erro: ${err.message}</div>`
        return
    }

    const liquido = (pesagem.bruto_kg || 0) - (pesagem.tara_kg || 0)

    container.innerHTML = `
    <div class="screen-enter">
      <div class="flex-between mb-16">
        <div>
          <h1 style="font-size:1.4rem;font-weight:800">${pesagem.placa}</h1>
          <p class="text-sm text-secondary">${pesagem.empresa || ''}${pesagem.motorista ? ' · ' + pesagem.motorista : ''}</p>
        </div>
        <span class="badge badge-done">✓ Concluído</span>
      </div>

      <!-- Fotos contraprova -->
      ${(pesagem.tara_foto_url || pesagem.bruto_foto_url) ? `
      <div class="photo-pair mb-16">
        <div class="photo-thumb">
          ${pesagem.tara_foto_url ? `<img src="${pesagem.tara_foto_url}" alt="Foto tara" />` : '<span class="text-muted text-xs">Sem foto</span>'}
          <div style="position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:0.65rem;background:rgba(0,0,0,0.6);padding:2px">TARA · ${fmtTime(pesagem.tara_horario)}</div>
        </div>
        <div class="photo-thumb">
          ${pesagem.bruto_foto_url ? `<img src="${pesagem.bruto_foto_url}" alt="Foto bruto" />` : '<span class="text-muted text-xs">Sem foto</span>'}
          <div style="position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:0.65rem;background:rgba(0,0,0,0.6);padding:2px">BRUTO · ${fmtTime(pesagem.bruto_horario)}</div>
        </div>
      </div>` : ''}

      <!-- Resumo -->
      <div class="weight-display mb-16">
        <div class="weight-label">Líquido Total</div>
        <div>
          <span class="weight-num">${formatKg(liquido)}</span>
          <span class="weight-unit">kg</span>
        </div>
        <div class="text-xs text-muted mt-4">
          Tara ${formatKg(pesagem.tara_kg)} → Bruto ${formatKg(pesagem.bruto_kg)}
        </div>
      </div>

      <div class="stats-row mb-16">
        <div class="stat-item">
          <div class="stat-value">${guias.length}</div>
          <div class="stat-label">Guias</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${guias.reduce((s, g) => s + (g.qtde_caixas || 0), 0)}</div>
          <div class="stat-label">Total Caixas</div>
        </div>
      </div>

      ${pesagem.tem_desconto ? `
      <div class="ref-card mb-16">
        <div class="ref-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
        </div>
        <div>
          <div class="ref-label">Desconto aplicado</div>
          <div class="ref-value">${pesagem.tipo_desconto === 'markbem' ? 'Markbem — 2,10 kg/cx' : 'Mercado — 2,00 kg/cx'}</div>
        </div>
      </div>` : ''}

      ${guias.length > 0 ? `
      <!-- Tabela de guias -->
      <div class="card">
        <p class="card-title">Divisão por Guia</p>
        <div style="overflow-x:auto">
          <table class="result-table">
            <thead>
              <tr>
                <th>Guia</th>
                <th>Turma</th>
                <th>Cxs</th>
                <th>Liq.</th>
                ${pesagem.tem_desconto ? '<th>Final</th>' : ''}
                <th>Tara</th>
                <th>Bruto</th>
              </tr>
            </thead>
            <tbody>
              ${guias.map((g, i) => `
                <tr>
                  <td>
                    <div class="td-bold">#${String(i + 1).padStart(2, '0')}</div>
                    <div class="td-sm">Q: ${g.quadra || '—'}</div>
                    <div class="td-sm">${g.variedade || '—'}</div>
                  </td>
                  <td class="td-sm">${g.turma || '—'}</td>
                  <td>${g.qtde_caixas}</td>
                  <td class="td-bold">${formatKg(g.liquido_guia_kg)}</td>
                  ${pesagem.tem_desconto ? `<td class="td-bold text-accent">${formatKg(g.liquido_final_guia_kg)}</td>` : ''}
                  <td class="td-sm">${formatKg(g.tara_pesagem_kg)}</td>
                  <td class="td-sm">${formatKg(g.bruto_pesagem_kg)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>` : `
      <div class="card text-center">
        <p class="text-muted">Sem divisão de peso nesta pesagem.</p>
      </div>`}

      <!-- Ações -->
      <div style="margin-top:16px">
        <button class="btn btn-primary mb-12" id="btn-compartilhar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          Compartilhar / Copiar
        </button>
        ${guias.length > 0 ? `
        <button class="btn btn-secondary mb-12" id="btn-editar-guias">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Editar Guias
        </button>` : ''}
      </div>
    </div>
  `

    document.getElementById('btn-compartilhar').addEventListener('click', async () => {
        const texto = gerarTextoWhatsApp(pesagem, guias)
        try {
            if (navigator.share) {
                await navigator.share({ text: texto, title: `Pesagem ${pesagem.placa}` })
            } else {
                await navigator.clipboard.writeText(texto)
                showToast('Copiado para área de transferência!', 'success')
            }
        } catch {
            await navigator.clipboard.writeText(texto).catch(() => { })
            showToast('Texto copiado!', 'success')
        }
    })

    document.getElementById('btn-editar-guias')?.addEventListener('click', () => {
        navigate('guias', { id, pesagem })
    })
}

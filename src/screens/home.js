/**
 * home.js — Tela inicial: lista de pesagens do dia
 */

import { buscarPesagensHoje } from '../db.js'
import { formatKg } from '../calc.js'
import { navigate } from '../main.js'

function fmtTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export async function renderHome(container) {
  container.innerHTML = `
    <div class="screen-enter">
      <div class="section-header mb-16">
        <div>
          <h1 class="section-title">Pesagens de Hoje</h1>
          <p class="text-sm text-muted">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
        </div>
      </div>
      <div class="flex gap-8 mb-24">
        <button class="btn btn-primary" id="btn-nova-pesagem" style="flex:2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nova Pesagem
        </button>
        <button class="btn btn-secondary" id="btn-ficha-entrada" style="flex:1;white-space:nowrap;font-size:0.82rem">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>
          Ficha
        </button>
      </div>
      <div id="lista-pesagens">
        <div class="ocr-spinner" style="margin:40px auto;border-top-color:var(--accent)"></div>
      </div>
    </div>
  `

  document.getElementById('btn-nova-pesagem').addEventListener('click', () => navigate('nova-pesagem'))
  document.getElementById('btn-ficha-entrada').addEventListener('click', () => navigate('ficha-entrada'))

  try {
    const pesagens = await buscarPesagensHoje()
    const lista = document.getElementById('lista-pesagens')

    if (!pesagens || pesagens.length === 0) {
      lista.innerHTML = `
        <div class="empty-state">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
          <h3>Nenhuma pesagem hoje</h3>
          <p>Toque em "Nova Pesagem" para registrar</p>
        </div>`
      return
    }

    lista.innerHTML = pesagens.map(p => {
      const isCompleto = p.status === 'completo'
      const badge = isCompleto
        ? `<span class="badge badge-done">✓ Completo</span>`
        : `<span class="badge badge-waiting">⏳ Aguardando bruto</span>`

      return `
        <div class="pesagem-card" data-id="${p.id}">
          <div style="flex:1">
            <div class="flex-between mb-8">
              <span class="plate">${p.placa}</span>
              ${badge}
            </div>
            <div class="meta">${p.empresa || ''}${p.motorista ? ' · ' + p.motorista : ''}</div>
            <div class="meta text-accent" style="margin-top:4px">
              Tara: ${formatKg(p.tara_kg)} kg · ${fmtTime(p.tara_horario)}
              ${p.bruto_kg ? ` → Bruto: ${formatKg(p.bruto_kg)} kg · ${fmtTime(p.bruto_horario)}` : ''}
            </div>
          </div>
          <div class="chevron">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
          </div>
        </div>`
    }).join('')

    lista.querySelectorAll('.pesagem-card').forEach(card => {
      card.addEventListener('click', () => navigate('detalhe', { id: card.dataset.id }))
    })
  } catch (err) {
    document.getElementById('lista-pesagens').innerHTML = `
      <div class="card" style="text-align:center;color:var(--danger)">
        Erro ao carregar pesagens: ${err.message}
      </div>`
  }
}

/**
 * historico.js — Tela de histórico de pesagens
 */

import { buscarTodasPesagens } from '../db.js'
import { formatKg } from '../calc.js'
import { navigate } from '../main.js'

export async function renderHistorico(container) {
    container.innerHTML = `
    <div class="screen-enter">
      <h1 class="section-title mb-16">Histórico de Pesagens</h1>

      <div class="card mb-12" style="padding:14px">
        <div class="hist-filter">
          <input id="inp-filter-placa" class="form-control" placeholder="🔎 Filtrar por placa..." style="flex:1;min-height:44px;font-size:0.9rem" />
          <input id="inp-filter-data" class="form-control" type="date" style="width:148px;min-height:44px;font-size:0.9rem" />
        </div>
      </div>

      <div id="hist-content">
        <div class="ocr-spinner" style="margin:40px auto;border-top-color:var(--accent)"></div>
      </div>
    </div>
  `

    let allData = []
    let filterPlaca = ''
    let filterData = ''

    async function load() {
        try {
            allData = await buscarTodasPesagens()
            renderTable()
        } catch (err) {
            document.getElementById('hist-content').innerHTML =
                `<div class="card text-danger text-center">Erro: ${err.message}</div>`
        }
    }

    function fmtDT(iso) {
        if (!iso) return '—'
        return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
    }
    function fmtTime(iso) {
        if (!iso) return ''
        return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }

    function renderTable() {
        let data = allData

        if (filterPlaca) {
            data = data.filter(p => p.placa.toLowerCase().includes(filterPlaca.toLowerCase()))
        }
        if (filterData) {
            data = data.filter(p => p.criado_em?.startsWith(filterData))
        }

        const content = document.getElementById('hist-content')

        if (!data.length) {
            content.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <h3>Nenhum resultado</h3>
          <p>Tente outros filtros</p>
        </div>`
            return
        }

        content.innerHTML = `
      <div class="hist-grid">
        <table class="hist-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Placa</th>
              <th>Motorista</th>
              <th>Tara</th>
              <th>Bruto</th>
              <th>Cxs</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${data.map(p => `
              <tr data-id="${p.id}">
                <td>${fmtDT(p.criado_em)}<br/><span class="text-xs text-muted">${fmtTime(p.tara_horario)}</span></td>
                <td class="font-bold text-accent">${p.placa}</td>
                <td class="text-xs">${p.motorista || '—'}</td>
                <td>${formatKg(p.tara_kg)}</td>
                <td>${p.bruto_kg ? formatKg(p.bruto_kg) : '—'}</td>
                <td>${p.qtde_caixas_prevista || '—'}</td>
                <td>
                  ${p.status === 'completo'
                ? '<span class="badge badge-done" style="font-size:0.65rem">✓</span>'
                : '<span class="badge badge-waiting" style="font-size:0.65rem">⏳</span>'}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="text-xs text-muted text-center" style="margin-top:10px">${data.length} registro${data.length !== 1 ? 's' : ''}</p>
    `

        content.querySelectorAll('tr[data-id]').forEach(row => {
            row.addEventListener('click', () => navigate('detalhe', { id: row.dataset.id }))
        })
    }

    let debounce
    document.getElementById('inp-filter-placa').addEventListener('input', (e) => {
        filterPlaca = e.target.value
        clearTimeout(debounce)
        debounce = setTimeout(renderTable, 300)
    })
    document.getElementById('inp-filter-data').addEventListener('change', (e) => {
        filterData = e.target.value
        renderTable()
    })

    await load()
}

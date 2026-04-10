/**
 * nova-pesagem.js — Tela de registro de nova pesagem (tara)
 */

import { criarPesagem, uploadFoto, buscarHistoricoPorPlaca } from '../db.js'
import { lerPesoDaFoto } from '../ocr.js'
import { formatKg } from '../calc.js'
import { navigate, showToast, showOCRLoading, hideOCRLoading } from '../main.js'

export function renderNovaPesagem(container, params = {}) {
  container.innerHTML = `
    <div class="screen-enter">
      <h1 class="section-title mb-16">Nova Pesagem</h1>

      <!-- Ref card placeholder -->
      <div id="ref-card-container"></div>

      <!-- Histórico mini grid -->
      <div id="hist-placa-container" style="display:none">
        <p class="card-title">Histórico desta placa</p>
        <div class="hist-grid mb-16">
          <table class="hist-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Motorista</th>
                <th>Tara (kg)</th>
                <th>Caixas</th>
              </tr>
            </thead>
            <tbody id="hist-placa-body"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <p class="card-title">Dados do Caminhão</p>

        <div class="form-group">
          <label class="form-label" for="inp-placa">Placa *</label>
          <input id="inp-placa" class="form-control" placeholder="ABC-1234" maxlength="8" autocomplete="off" autocapitalize="characters" />
        </div>
        <div class="form-group">
          <label class="form-label" for="inp-empresa">Empresa</label>
          <input id="inp-empresa" class="form-control" placeholder="Transportadora..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="inp-motorista">Motorista</label>
          <input id="inp-motorista" class="form-control" placeholder="Nome do motorista..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="inp-caixas">Qtde Caixas Prevista *</label>
          <input id="inp-caixas" class="form-control" type="number" inputmode="numeric" placeholder="Ex: 500" min="1" />
        </div>
      </div>

      <div class="card">
        <p class="card-title">Foto da Tara</p>
        <label class="photo-btn mb-12" id="photo-tara-btn" for="inp-foto-tara">
          <div class="photo-label">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span>Fotografar Balança (Tara)</span>
          </div>
        </label>
        <input type="file" id="inp-foto-tara" accept="image/*" capture="environment" style="display:none" />
        <div class="form-group">
          <label class="form-label" for="inp-tara">Peso Tara (kg) *</label>
          <input id="inp-tara" class="form-control" type="number" inputmode="numeric" placeholder="OCR ou manual" />
        </div>
        <p class="text-xs text-muted">Horário será registrado automaticamente.</p>
      </div>

      <button class="btn btn-primary" id="btn-salvar-tara">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        Registrar Tara
      </button>
    </div>
  `

  let taraFotoFile = null
  let histDebounce = null

  // Pré-preenche com dados vindos da Ficha de Entrada (se houver)
  if (params.placa) {
    document.getElementById('inp-placa').value = params.placa
    if (params.motorista) document.getElementById('inp-motorista').value = params.motorista
    if (params.empresa) document.getElementById('inp-empresa').value = params.empresa
    if (params.qtde_caixas_prevista) document.getElementById('inp-caixas').value = params.qtde_caixas_prevista
    // Defer: garante que DOM está pronto antes de consultar histórico
    setTimeout(() => carregarHistoricoPlaca(params.placa), 100)
  }

  // Histórico por placa ao digitar
  const inpPlaca = document.getElementById('inp-placa')
  inpPlaca.addEventListener('input', () => {
    const val = inpPlaca.value.trim().toUpperCase()
    inpPlaca.value = val
    clearTimeout(histDebounce)
    histDebounce = setTimeout(() => carregarHistoricoPlaca(val), 400)
  })

  // Foto da tara
  const inpFotoTara = document.getElementById('inp-foto-tara')
  const photoBtnTara = document.getElementById('photo-tara-btn')
  inpFotoTara.addEventListener('change', async (e) => {
    const file = e.target.files[0]
    if (!file) return
    taraFotoFile = file

    const reader = new FileReader()
    reader.onload = (ev) => {
      photoBtnTara.classList.add('has-photo')
      photoBtnTara.innerHTML = `
        <img src="${ev.target.result}" alt="Tara foto" />
        <div class="photo-label">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          <span>Foto capturada ✓</span>
        </div>`
    }
    reader.readAsDataURL(file)

    showOCRLoading('Lendo peso da balança...')
    const peso = await lerPesoDaFoto(file)
    hideOCRLoading()
    if (peso) {
      document.getElementById('inp-tara').value = peso
      showToast(`OCR leu: ${peso} kg — confirme ou corrija`, 'success')
    } else {
      showToast('OCR não identificou. Digite manualmente.', 'error')
    }
  })

  // Salvar
  document.getElementById('btn-salvar-tara').addEventListener('click', async () => {
    const placa = document.getElementById('inp-placa').value.trim().toUpperCase()
    const caixas = document.getElementById('inp-caixas').value
    const taraKg = document.getElementById('inp-tara').value

    if (!placa || !caixas || !taraKg) {
      showToast('Preencha: Placa, Caixas e Tara', 'error')
      return
    }

    const btn = document.getElementById('btn-salvar-tara')
    btn.disabled = true
    btn.textContent = 'Salvando...'

    try {
      let taraFotoUrl = null
      if (taraFotoFile) {
        try {
          taraFotoUrl = await uploadFoto(taraFotoFile, `tara/${placa}`)
        } catch (uploadErr) {
          showToast('Foto não salva (crie o bucket "photos" no Supabase), continuando...', 'error')
        }
      }

      await criarPesagem({
        placa,
        empresa: document.getElementById('inp-empresa').value.trim() || null,
        motorista: document.getElementById('inp-motorista').value.trim() || null,
        qtde_caixas_prevista: parseInt(caixas),
        tara_kg: parseFloat(taraKg),
        tara_horario: new Date().toISOString(),
        tara_foto_url: taraFotoUrl,
        status: 'aguardando_bruto',
      })

      showToast('Tara registrada com sucesso!', 'success')
      navigate('home')
    } catch (err) {
      showToast('Erro ao salvar: ' + err.message, 'error')
      btn.disabled = false
      btn.textContent = 'Registrar Tara'
    }
  })
}

async function carregarHistoricoPlaca(placa) {
  const refContainer = document.getElementById('ref-card-container')
  const histContainer = document.getElementById('hist-placa-container')

  if (!placa || placa.length < 3) {
    refContainer.innerHTML = ''
    histContainer.style.display = 'none'
    return
  }

  const historico = await buscarHistoricoPorPlaca(placa)
  if (!historico || historico.length === 0) {
    refContainer.innerHTML = ''
    histContainer.style.display = 'none'
    return
  }

  const ultima = historico[0]
  const fmt = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })

  // ✅ Auto-preenche tara, motorista e empresa com dados do último registro
  const inpTara = document.getElementById('inp-tara')
  const inpMotorista = document.getElementById('inp-motorista')
  const inpEmpresa = document.getElementById('inp-empresa')

  if (ultima.tara_kg) inpTara.value = ultima.tara_kg
  if (ultima.motorista && !inpMotorista.value) inpMotorista.value = ultima.motorista
  if (ultima.empresa && !inpEmpresa.value) inpEmpresa.value = ultima.empresa

  // Card de referência com botão para reaplicar
  refContainer.innerHTML = `
    <div class="ref-card mb-12">
      <div class="ref-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </div>
      <div style="flex:1">
        <div class="ref-label">⚠️ Verifique se a tara está correta</div>
        <div class="ref-value">${formatKg(ultima.tara_kg)} kg <span class="text-muted text-xs">· ${fmt(ultima.criado_em)}</span></div>
        ${ultima.motorista ? `<div class="text-xs text-muted">${ultima.motorista} · ${ultima.empresa || ''}</div>` : ''}
      </div>
      <button class="btn-icon" id="btn-usar-tara" title="Reaplicar esta tara">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>
      </button>
    </div>`

  document.getElementById('btn-usar-tara')?.addEventListener('click', () => {
    document.getElementById('inp-tara').value = ultima.tara_kg
    showToast(`Tara ${formatKg(ultima.tara_kg)} kg reaplicada`, 'success')
  })

  // Grid histórico
  const tbody = document.getElementById('hist-placa-body')
  tbody.innerHTML = historico.map(h => `
    <tr>
      <td>${fmt(h.criado_em)}</td>
      <td>${h.motorista || '—'}</td>
      <td class="text-accent font-bold">${formatKg(h.tara_kg)}</td>
      <td>${h.qtde_caixas_prevista || '—'}</td>
    </tr>`).join('')
  histContainer.style.display = 'block'
}

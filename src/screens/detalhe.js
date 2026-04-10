/**
 * detalhe.js — Tela de detalhe de pesagem: adicionar bruto e iniciar divisão
 */

import { buscarPesagemPorId, atualizarPesagem, uploadFoto, deletarPesagem } from '../db.js'
import { lerPesoDaFoto } from '../ocr.js'
import { formatKg } from '../calc.js'
import { navigate, showToast, showOCRLoading, hideOCRLoading } from '../main.js'

function fmtDT(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export async function renderDetalhe(container, params) {
  const { id } = params

  container.innerHTML = `<div style="padding:40px;text-align:center"><div class="ocr-spinner" style="margin:auto"></div></div>`

  let pesagem
  try {
    pesagem = await buscarPesagemPorId(id)
  } catch (err) {
    container.innerHTML = `<div class="card text-danger text-center">Erro ao carregar: ${err.message}</div>`
    return
  }

  const isCompleto = pesagem.status === 'completo'

  container.innerHTML = `
    <div class="screen-enter">
      <!-- Cabeçalho -->
      <div class="flex-between mb-16">
        <div>
          <h1 style="font-size:1.6rem;font-weight:800;letter-spacing:1px">${pesagem.placa}</h1>
          <p class="text-sm text-secondary">${pesagem.empresa || ''}${pesagem.motorista ? ' · ' + pesagem.motorista : ''}</p>
        </div>
        <div class="flex gap-8" style="align-items:center">
          ${isCompleto
      ? '<span class="badge badge-done">✓ Completo</span>'
      : '<span class="badge badge-waiting">⏳ Aguardando bruto</span>'}
          <button id="btn-deletar" title="Excluir pesagem" style="background:none;border:none;cursor:pointer;color:var(--danger);padding:6px;display:flex;align-items:center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      </div>

      <!-- Fotos contraprova -->
      <div class="photo-pair mb-16">
        <div class="photo-thumb">
          ${pesagem.tara_foto_url
      ? `<img src="${pesagem.tara_foto_url}" alt="Foto tara" />`
      : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span>Sem foto</span>`}
          <div style="position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:0.65rem;background:rgba(0,0,0,0.6);padding:2px">TARA · ${fmtDT(pesagem.tara_horario)}</div>
        </div>
        <div class="photo-thumb">
          ${pesagem.bruto_foto_url
      ? `<img src="${pesagem.bruto_foto_url}" alt="Foto bruto" />`
      : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            <span>${isCompleto ? 'Sem foto' : 'Aguardando...'}</span>`}
          <div style="position:absolute;bottom:4px;left:0;right:0;text-align:center;font-size:0.65rem;background:rgba(0,0,0,0.6);padding:2px">BRUTO${pesagem.bruto_horario ? ' · ' + fmtDT(pesagem.bruto_horario) : ''}</div>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-row mb-16">
        <div class="stat-item">
          <div class="stat-value">${formatKg(pesagem.tara_kg)}</div>
          <div class="stat-label">Tara (kg)</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${pesagem.bruto_kg ? formatKg(pesagem.bruto_kg) : '—'}</div>
          <div class="stat-label">Bruto (kg)</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${pesagem.bruto_kg ? formatKg(pesagem.bruto_kg - pesagem.tara_kg) : '—'}</div>
          <div class="stat-label">Líquido (kg)</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">${pesagem.qtde_caixas_prevista || '—'}</div>
          <div class="stat-label">Caixas</div>
        </div>
      </div>

      ${!isCompleto ? `
        <!-- Registro de Bruto -->
        <div class="card">
          <p class="card-title">Registrar Bruto</p>
          <label class="photo-btn mb-12" id="photo-bruto-btn" for="inp-foto-bruto">
            <div class="photo-label">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span>Fotografar Balança (Bruto)</span>
            </div>
          </label>
          <input type="file" id="inp-foto-bruto" accept="image/*" capture="environment" style="display:none" />
          <div class="form-group">
            <label class="form-label" for="inp-bruto">Peso Bruto (kg) *</label>
            <input id="inp-bruto" class="form-control" type="number" inputmode="numeric" placeholder="OCR ou manual" />
          </div>

          <div class="form-group">
            <label class="form-label">Há divisão de peso?</label>
            <div class="toggle-group">
              <button class="toggle-btn active" data-val="nao" id="toggle-div-nao">Não</button>
              <button class="toggle-btn" data-val="sim" id="toggle-div-sim">Sim</button>
            </div>
          </div>

          <!-- Caixas — aparece quando NÃO há divisão, para calcular desconto -->
          <div id="caixas-bloco" class="form-group" style="display:none">
            <label class="form-label" for="inp-caixas-bruto">Total de Caixas</label>
            <input id="inp-caixas-bruto" class="form-control" type="number" inputmode="numeric"
              placeholder="Total de caixas no caminhão" value="${pesagem.qtde_caixas_prevista || ''}" />
          </div>

          <!-- Desconto — sempre visível -->
          <div class="form-group">
            <label class="form-label">Desconto de caixas?</label>
            <div class="toggle-group">
              <button class="toggle-btn active" data-val="nao" id="toggle-desc-nao">Não</button>
              <button class="toggle-btn" data-val="sim" id="toggle-desc-sim">Sim</button>
            </div>
          </div>
          <div id="tipo-desconto-bloco" style="display:none">
            <div class="form-group">
              <label class="form-label">Tipo de desconto</label>
              <div class="toggle-group">
                <button class="toggle-btn active" data-val="mercado" id="toggle-tipo-mercado">Mercado (2,00 kg)</button>
                <button class="toggle-btn" data-val="markbem" id="toggle-tipo-markbem">Markbem (2,10 kg)</button>
              </div>
            </div>
          </div>

          <button class="btn btn-primary" id="btn-registrar-bruto">Continuar</button>
        </div>
      ` : `
        <!-- Completo: ver resultado -->
        <div class="card">
          <p class="card-title">Configurações</p>
          <div class="flex-between mb-8">
            <span class="text-sm text-secondary">Divisão de peso</span>
            <span class="pill">${pesagem.tem_divisao ? 'Sim' : 'Não'}</span>
          </div>
          ${pesagem.tem_desconto ? `
          <div class="flex-between mb-8">
            <span class="text-sm text-secondary">Desconto</span>
            <span class="pill">${pesagem.tipo_desconto === 'markbem' ? 'Markbem 2,10 kg' : 'Mercado 2,00 kg'}</span>
          </div>` : ''}
        </div>
        <button class="btn btn-primary mb-12" id="btn-ver-resultado">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          Ver Resultado / Divisão
        </button>
      `}
    </div>
  `

  // Botão excluir (sempre visível)
  document.getElementById('btn-deletar').addEventListener('click', async () => {
    if (!confirm(`Excluir pesagem da placa ${pesagem.placa}? Esta ação não pode ser desfeita.`)) return
    try {
      await deletarPesagem(id)
      showToast('Pesagem excluída.', 'success')
      navigate('home')
    } catch (err) {
      showToast('Erro ao excluir: ' + err.message, 'error')
    }
  })

  if (isCompleto) {
    document.getElementById('btn-ver-resultado')
      .addEventListener('click', () => navigate('resultado', { id }))
    return
  }

  // Toggle divisão
  let temDivisao = false
  let temDesconto = false
  let tipoDesconto = 'mercado'

  function setupToggle(btnNaoId, btnSimId, callback) {
    const btnNao = document.getElementById(btnNaoId)
    const btnSim = document.getElementById(btnSimId)
    btnNao.addEventListener('click', () => {
      btnNao.classList.add('active'); btnSim.classList.remove('active'); callback(false)
    })
    btnSim.addEventListener('click', () => {
      btnSim.classList.add('active'); btnNao.classList.remove('active'); callback(true)
    })
  }

  setupToggle('toggle-div-nao', 'toggle-div-sim', (val) => {
    temDivisao = val
    // Sem divisão: mostra campo de caixas para calcular desconto
    document.getElementById('caixas-bloco').style.display = val ? 'none' : 'block'
  })
  setupToggle('toggle-desc-nao', 'toggle-desc-sim', (val) => {
    temDesconto = val
    document.getElementById('tipo-desconto-bloco').style.display = val ? 'block' : 'none'
  })
  setupToggle('toggle-tipo-mercado', 'toggle-tipo-markbem', (val) => {
    tipoDesconto = val ? 'markbem' : 'mercado'
  })

  // Mostrar caixas por padrão quando divisão=Não (estado inicial)
  document.getElementById('caixas-bloco').style.display = 'block'

  // Foto bruto OCR
  let brutoFotoFile = null
  document.getElementById('inp-foto-bruto').addEventListener('change', async (e) => {
    const file = e.target.files[0]
    if (!file) return
    brutoFotoFile = file
    const btn = document.getElementById('photo-bruto-btn')
    const reader = new FileReader()
    reader.onload = (ev) => {
      btn.classList.add('has-photo')
      btn.innerHTML = `<img src="${ev.target.result}" alt="Bruto foto" /><div class="photo-label"><span>Foto capturada ✓</span></div>`
    }
    reader.readAsDataURL(file)

    showOCRLoading('Lendo peso da balança...')
    const peso = await lerPesoDaFoto(file)
    hideOCRLoading()
    if (peso) {
      document.getElementById('inp-bruto').value = peso
      showToast(`OCR leu: ${peso} kg — confirme ou corrija`, 'success')
    } else {
      showToast('OCR não identificou. Digite manualmente.', 'error')
    }
  })

  // Salvar bruto
  document.getElementById('btn-registrar-bruto').addEventListener('click', async () => {
    const brutoKg = parseFloat(document.getElementById('inp-bruto').value)
    if (!brutoKg || brutoKg <= pesagem.tara_kg) {
      showToast('Bruto inválido: deve ser maior que a tara.', 'error')
      return
    }

    const btn = document.getElementById('btn-registrar-bruto')
    btn.disabled = true
    btn.textContent = 'Salvando...'

    try {
      let brutoFotoUrl = null
      if (brutoFotoFile) {
        try {
          brutoFotoUrl = await uploadFoto(brutoFotoFile, `bruto/${pesagem.placa}`)
        } catch (uploadErr) {
          showToast('Foto não salva (bucket não configurado), continuando...', 'error')
        }
      }

      const qtdeCaixas = !temDivisao
        ? parseInt(document.getElementById('inp-caixas-bruto')?.value) || pesagem.qtde_caixas_prevista
        : pesagem.qtde_caixas_prevista

      const atualizado = await atualizarPesagem(id, {
        bruto_kg: brutoKg,
        bruto_horario: new Date().toISOString(),
        bruto_foto_url: brutoFotoUrl,
        status: 'completo',
        qtde_caixas_prevista: qtdeCaixas,
        tem_divisao: temDivisao,
        tem_desconto: temDesconto,
        tipo_desconto: temDesconto ? tipoDesconto : null,
      })

      showToast('Bruto registrado!', 'success')
      // Sempre passa pela tela de guias — mesmo sem divisão, registra 1 guia
      navigate('guias', { id, pesagem: atualizado })
    } catch (err) {
      showToast('Erro: ' + err.message, 'error')
      btn.disabled = false
      btn.textContent = 'Continuar'
    }
  })
}

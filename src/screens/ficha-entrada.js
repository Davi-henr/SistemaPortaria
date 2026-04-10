/**
 * ficha-entrada.js — Ficha de entrada do caminhão (manhã)
 * Fluxo: placa → preenche dados → envia WhatsApp → abre pesagem
 */

import { buscarHistoricoPorPlaca, criarPesagem } from '../db.js'
import { navigate, showToast } from '../main.js'

const WHATSAPP_MARKBEM = '5519999467666' // Balança chefe Markbem

export function renderFichaEntrada(container) {
  container.innerHTML = `
    <div class="screen-enter">
      <h1 class="section-title mb-4">Ficha de Entrada</h1>
      <p class="text-sm text-secondary mb-16">Dados do caminhão na chegada</p>

      <!-- Veículo -->
      <div class="card">
        <p class="card-title">Veículo</p>
        <div class="form-group">
          <label class="form-label" for="fin-placa">Placa *</label>
          <input id="fin-placa" class="form-control" placeholder="ABC-1234" maxlength="8" autocomplete="off" autocapitalize="characters" />
          <p class="text-xs text-muted" id="placa-status" style="margin-top:4px;min-height:16px"></p>
        </div>
        <div class="form-group">
          <label class="form-label">Tipo de Caminhão *</label>
          <div class="toggle-group" id="tipo-caminhao-group">
            <button class="toggle-btn active" data-tipo="Toco">Toco</button>
            <button class="toggle-btn" data-tipo="Truck">Truck</button>
            <button class="toggle-btn" data-tipo="Carreta">Carreta</button>
          </div>
        </div>
        <div class="form-group" id="placa-carreta-group" style="display:none">
          <label class="form-label" for="fin-placa-carreta">Placa da Carreta</label>
          <input id="fin-placa-carreta" class="form-control" placeholder="XYZ-5678" maxlength="8" autocapitalize="characters" />
        </div>
      </div>

      <!-- Motorista -->
      <div class="card">
        <p class="card-title">Motorista</p>
        <div class="form-group">
          <label class="form-label" for="fin-nome">Nome Completo *</label>
          <input id="fin-nome" class="form-control" placeholder="Nome do motorista..." autocapitalize="words" />
        </div>
        <div class="form-group">
          <label class="form-label" for="fin-empresa">Empresa *</label>
          <input id="fin-empresa" class="form-control" placeholder="Transportadora..." />
        </div>

        <!-- Toggle cadastro -->
        <div class="form-group">
          <div class="flex-between" style="align-items:center">
            <label class="form-label" style="margin-bottom:0">Motorista tem cadastro?</label>
            <div class="toggle-group" id="cadastro-group">
              <button class="toggle-btn active" data-val="sim">Sim</button>
              <button class="toggle-btn" data-val="nao">Não</button>
            </div>
          </div>
        </div>

        <!-- Documentos + Celular — só aparecem se "Não tem cadastro" -->
        <div id="docs-group" style="display:none">
          <div class="form-group">
            <label class="form-label" for="fin-cel">Celular</label>
            <input id="fin-cel" class="form-control" type="tel" inputmode="tel" placeholder="(19) 99999-9999" />
          </div>
          <div class="guia-grid">
            <div class="form-group">
              <label class="form-label" for="fin-rg">RG</label>
              <input id="fin-rg" class="form-control" inputmode="numeric" placeholder="12.345.678-9" />
            </div>
            <div class="form-group">
              <label class="form-label" for="fin-cpf">CPF</label>
              <input id="fin-cpf" class="form-control" inputmode="numeric" placeholder="000.000.000-00" />
            </div>
          </div>
        </div>
      </div>

      <!-- Carga -->
      <div class="card">
        <p class="card-title">Carga</p>
        <div class="form-group">
          <label class="form-label" for="fin-variedade">Variedade *</label>
          <input id="fin-variedade" class="form-control" placeholder="Ex: Nanica, Prata..." autocapitalize="words" />
        </div>
        <div class="form-group">
          <label class="form-label" for="fin-caixas">Qtde de Caixas *</label>
          <input id="fin-caixas" class="form-control" type="number" inputmode="numeric" placeholder="Ex: 500" />
        </div>
      </div>

      <!-- Envio -->
      <div class="card">
        <p class="card-title">Enviar para Balança Markbem</p>
        <div class="form-group">
          <label class="form-label" for="fin-whatsapp">Número WhatsApp</label>
          <input id="fin-whatsapp" class="form-control" type="tel" inputmode="numeric" value="${WHATSAPP_MARKBEM}" />
        </div>
      </div>

      <button class="btn btn-primary mb-12" id="btn-enviar-whatsapp">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        Enviar via WhatsApp
      </button>
      <button class="btn btn-secondary mb-12" id="btn-copiar-texto">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        Copiar Texto
      </button>
      <button class="btn btn-secondary" id="btn-abrir-pesagem">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        Abrir Pesagem (Tara)
      </button>
    </div>
  `

  let tipoCaminhao = 'Toco'
  let temCadastro = true
  let placaDebounce = null

  // Toggle tipo caminhão
  document.querySelectorAll('#tipo-caminhao-group .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#tipo-caminhao-group .toggle-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      tipoCaminhao = btn.dataset.tipo
      document.getElementById('placa-carreta-group').style.display =
        tipoCaminhao === 'Carreta' ? 'block' : 'none'
    })
  })

  // Toggle cadastro
  document.querySelectorAll('#cadastro-group .toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#cadastro-group .toggle-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      temCadastro = btn.dataset.val === 'sim'
      document.getElementById('docs-group').style.display = temCadastro ? 'none' : 'block'
    })
  })

  // Busca placa no histórico ao digitar
  const inpPlaca = document.getElementById('fin-placa')
  inpPlaca.addEventListener('input', () => {
    const val = inpPlaca.value.trim().toUpperCase()
    inpPlaca.value = val
    clearTimeout(placaDebounce)
    placaDebounce = setTimeout(() => buscarPlaca(val), 400)
  })

  async function buscarPlaca(placa) {
    const status = document.getElementById('placa-status')
    if (!placa || placa.length < 3) { status.textContent = ''; return }

    const historico = await buscarHistoricoPorPlaca(placa)
    if (!historico || historico.length === 0) {
      status.textContent = 'Placa não encontrada no histórico'
      status.style.color = 'var(--text-muted)'
      return
    }

    const ul = historico[0]
    const inpNome = document.getElementById('fin-nome')
    const inpEmpresa = document.getElementById('fin-empresa')
    const inpCel = document.getElementById('fin-cel')

    if (ul.motorista) inpNome.value = ul.motorista
    if (ul.empresa) inpEmpresa.value = ul.empresa

    status.textContent = `Dados preenchidos do historico (${new Date(ul.criado_em).toLocaleDateString('pt-BR')})`
    status.style.color = 'var(--accent)'
    showToast('Dados do motorista preenchidos do histórico', 'success')
  }

  function gerarTexto() {
    const nome = document.getElementById('fin-nome').value.trim()
    const empresa = document.getElementById('fin-empresa').value.trim()
    const cel = document.getElementById('fin-cel').value.trim()
    const rg = document.getElementById('fin-rg')?.value.trim() || ''
    const cpf = document.getElementById('fin-cpf')?.value.trim() || ''
    const placa = document.getElementById('fin-placa').value.trim().toUpperCase()
    const placaCarreta = document.getElementById('fin-placa-carreta').value.trim().toUpperCase()
    const variedade = document.getElementById('fin-variedade').value.trim()
    const caixas = document.getElementById('fin-caixas').value.trim()

    if (!nome || !empresa || !placa || !variedade || !caixas) {
      showToast('Preencha: Nome, Empresa, Placa, Variedade e Caixas', 'error')
      return null
    }

    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    const data = new Date().toLocaleDateString('pt-BR')

    const linhas = [
      `FICHA DE ENTRADA - ${data} ${hora}`,
      `---`,
      ``,
      `MOTORISTA`,
      `Nome: ${nome}`,
      `Empresa: ${empresa}`,
      cel ? `Celular: ${cel}` : null,
      !temCadastro && rg ? `RG: ${rg}` : null,
      !temCadastro && cpf ? `CPF: ${cpf}` : null,
      ``,
      `VEICULO`,
      `Placa: ${placa}`,
      `Tipo: ${tipoCaminhao}`,
      tipoCaminhao === 'Carreta' && placaCarreta ? `Placa Carreta: ${placaCarreta}` : null,
      ``,
      `CARGA`,
      `Variedade: ${variedade}`,
      `Caixas: ${caixas}`,
    ].filter(l => l !== null).join('\n')

    return linhas
  }

  function validarCampos() {
    const nome = document.getElementById('fin-nome').value.trim()
    const empresa = document.getElementById('fin-empresa').value.trim()
    const placa = document.getElementById('fin-placa').value.trim()
    const variedade = document.getElementById('fin-variedade').value.trim()
    const caixas = document.getElementById('fin-caixas').value.trim()
    if (!nome || !empresa || !placa || !variedade || !caixas) {
      showToast('Preencha: Nome, Empresa, Placa, Variedade e Caixas', 'error')
      return false
    }
    return true
  }

  document.getElementById('btn-enviar-whatsapp').addEventListener('click', () => {
    const texto = gerarTexto()
    if (!texto) return
    const numero = document.getElementById('fin-whatsapp').value.trim().replace(/\D/g, '')
    if (!numero || numero.length < 10) {
      showToast('Número inválido', 'error')
      return
    }
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`, '_blank')
    showToast('Abrindo WhatsApp...', 'success')
  })

  document.getElementById('btn-copiar-texto').addEventListener('click', async () => {
    const texto = gerarTexto()
    if (!texto) return
    try {
      await navigator.clipboard.writeText(texto)
      showToast('Texto copiado!', 'success')
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error')
    }
  })

  // Abre nova pesagem pré-preenchida com os dados da ficha
  document.getElementById('btn-abrir-pesagem').addEventListener('click', async () => {
    if (!validarCampos()) return

    const btn = document.getElementById('btn-abrir-pesagem')
    btn.disabled = true
    btn.textContent = 'Criando pesagem...'

    const placa = document.getElementById('fin-placa').value.trim().toUpperCase()
    const nome = document.getElementById('fin-nome').value.trim()
    const empresa = document.getElementById('fin-empresa').value.trim()
    const caixas = parseInt(document.getElementById('fin-caixas').value.trim())

    // Navega para nova-pesagem passando os dados pré-preenchidos
    navigate('nova-pesagem', {
      placa,
      motorista: nome,
      empresa,
      qtde_caixas_prevista: caixas,
    })
  })
}

/**
 * configuracoes.js — Tela de Configurações
 * Logo da empresa + preferências do sistema
 */

import { navigate, showToast, aplicarLogo } from '../main.js'

export function renderConfiguracoes(container) {
    const currentLogo = localStorage.getItem('app_logo') || ''

    container.innerHTML = `
    <div class="screen-enter">
      <h1 class="section-title mb-4">Configurações</h1>
      <p class="text-sm text-secondary mb-16">Personalização do sistema</p>

      <div class="card">
        <p class="card-title">Logo da Empresa</p>

        <div class="logo-upload-area" id="logo-drop-area">
          ${currentLogo
            ? `<img src="${currentLogo}" class="logo-preview" alt="Logo atual" />`
            : `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--green)"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`
        }
          <p class="text-sm text-secondary">Toque para selecionar a imagem</p>
          <p class="text-xs text-muted">PNG, JPG — recomendado 128×128px</p>
        </div>
        <input type="file" id="inp-logo" accept="image/*" style="display:none" />

        ${currentLogo ? `
        <button class="btn btn-secondary mt-4" id="btn-remover-logo" style="margin-top:12px">
          Remover Logo
        </button>` : ''}
      </div>

      <div class="card">
        <p class="card-title">Sobre o Sistema</p>
        <div class="flex-between mb-8">
          <span class="text-sm text-secondary">Fazenda</span>
          <span class="text-sm font-bold">Vale dos Laranjais</span>
        </div>
        <div class="flex-between mb-8">
          <span class="text-sm text-secondary">Versão</span>
          <span class="pill">1.0</span>
        </div>
      </div>

      <button class="btn btn-secondary" id="btn-abrir-historico">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        Ver Histórico de Pesagens
      </button>
    </div>
  `

    // Clique para abrir file picker
    document.getElementById('logo-drop-area').addEventListener('click', () => {
        document.getElementById('inp-logo').click()
    })

    // Processar upload
    document.getElementById('inp-logo').addEventListener('change', async (e) => {
        const file = e.target.files[0]
        if (!file) return
        if (file.size > 2 * 1024 * 1024) {
            showToast('Imagem muito grande (máx 2MB)', 'error')
            return
        }
        const reader = new FileReader()
        reader.onload = (ev) => {
            localStorage.setItem('app_logo', ev.target.result)
            aplicarLogo()
            showToast('Logo atualizada!', 'success')
            // Re-render para mostrar a nova logo
            renderConfiguracoes(container)
        }
        reader.readAsDataURL(file)
    })

    // Remover logo
    document.getElementById('btn-remover-logo')?.addEventListener('click', () => {
        localStorage.removeItem('app_logo')
        aplicarLogo()
        showToast('Logo removida', 'info')
        renderConfiguracoes(container)
    })

    document.getElementById('btn-abrir-historico').addEventListener('click', () => {
        navigate('historico')
    })
}

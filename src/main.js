/**
 * main.js — SPA Router e utilitários globais
 * Sistema de Divisão de Pesos — Balança Fazenda Vale dos Laranjais
 */

import './style.css'
import { renderHome } from './screens/home.js'
import { renderNovaPesagem } from './screens/nova-pesagem.js'
import { renderDetalhe } from './screens/detalhe.js'
import { renderGuias } from './screens/guias.js'
import { renderResultado } from './screens/resultado.js'
import { renderHistorico } from './screens/historico.js'
import { renderFichaEntrada } from './screens/ficha-entrada.js'
import { renderConfiguracoes } from './screens/configuracoes.js'

// ── Estado ─────────────────────────────────────────────────
let currentScreen = 'home'
let history = []

// ── Roteamento ─────────────────────────────────────────────
export async function navigate(screen, params = {}, isBack = false) {
    const container = document.getElementById('screen-container')
    const btnBack = document.getElementById('btn-back')
    const btnHistorico = document.getElementById('btn-historico')
    const btnSettings = document.getElementById('btn-settings')
    const headerTitle = document.getElementById('header-title')

    if (!isBack && currentScreen !== screen) {
        history.push({ screen: currentScreen })
    }
    currentScreen = screen

    // Header config por tela
    const titles = {
        home: 'Fazenda Vale dos Laranjais',
        'nova-pesagem': 'Nova Pesagem',
        'ficha-entrada': 'Ficha de Entrada',
        detalhe: 'Detalhes',
        guias: 'Guias',
        resultado: 'Resultado',
        historico: 'Histórico',
        configuracoes: 'Configurações',
    }
    headerTitle.textContent = titles[screen] || 'Balança Fazenda'

    const showBack = screen !== 'home'
    btnBack.style.display = showBack ? 'flex' : 'none'
    btnHistorico.style.display = screen === 'home' ? 'flex' : 'none'
    if (btnSettings) btnSettings.style.display = screen === 'home' ? 'flex' : 'none'

    // Animação
    container.classList.remove('screen-enter', 'screen-back')
    void container.offsetWidth // force reflow
    container.classList.add(isBack ? 'screen-back' : 'screen-enter')

    // Render
    switch (screen) {
        case 'home': await renderHome(container); break
        case 'nova-pesagem': renderNovaPesagem(container, params); break
        case 'ficha-entrada': renderFichaEntrada(container); break
        case 'detalhe': await renderDetalhe(container, params); break
        case 'guias': await renderGuias(container, params); break
        case 'resultado': await renderResultado(container, params); break
        case 'historico': await renderHistorico(container); break
        case 'configuracoes': renderConfiguracoes(container); break
        default: await renderHome(container)
    }
}

function goBack() {
    if (history.length > 0) {
        const prev = history.pop()
        navigate(prev.screen, prev.params || {}, true)
    } else {
        navigate('home', {}, true)
    }
}

// ── Toast ──────────────────────────────────────────────────
let toastTimer
export function showToast(message, type = 'info') {
    const toast = document.getElementById('toast')
    toast.textContent = message
    toast.className = `toast toast-${type} show`
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.classList.remove('show') }, 3000)
}

// ── OCR Overlay ────────────────────────────────────────────
export function showOCRLoading(msg = 'Processando...') {
    let overlay = document.getElementById('ocr-overlay')
    if (!overlay) {
        overlay = document.createElement('div')
        overlay.id = 'ocr-overlay'
        overlay.className = 'ocr-loading'
        document.body.appendChild(overlay)
    }
    overlay.innerHTML = `
    <div class="ocr-spinner"></div>
    <p>${msg}</p>
  `
}
export function hideOCRLoading() {
    document.getElementById('ocr-overlay')?.remove()
}

// ── Logo dinamica ──────────────────────────────────────────
function aplicarLogo() {
    const logoUrl = localStorage.getItem('app_logo')
    const img = document.getElementById('header-logo-img')
    const icon = document.getElementById('header-logo-icon')
    if (logoUrl) {
        img.src = logoUrl
        img.style.display = 'block'
        icon.style.display = 'none'
    } else {
        img.style.display = 'none'
        icon.style.display = 'block'
    }
}

// ── Init ───────────────────────────────────────────────────
document.getElementById('btn-back').addEventListener('click', goBack)
document.getElementById('btn-historico').addEventListener('click', () => navigate('historico'))
document.getElementById('btn-settings')?.addEventListener('click', () => navigate('configuracoes'))

aplicarLogo()
navigate('home')

export { aplicarLogo }

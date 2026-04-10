/**
 * guias.js — Tela de cadastro de guias (até 10)
 */

import { buscarPesagemPorId, salvarGuias } from '../db.js'
import { calcularDivisao, formatKg } from '../calc.js'
import { navigate, showToast } from '../main.js'

export async function renderGuias(container, params) {
  let { id, pesagem } = params

  if (!pesagem) {
    try { pesagem = await buscarPesagemPorId(id) } catch { }
  }

  let guias = [emptyGuia(1)]
  render()

  function emptyGuia(n) {
    return { numero_guia: '', quadra: '', variedade: '', turma: '', qtde_caixas: '' }
  }

  function totalCaixas() {
    return guias.reduce((s, g) => s + (parseInt(g.qtde_caixas) || 0), 0)
  }

  function render() {
    const total = totalCaixas()
    const previsto = pesagem?.qtde_caixas_prevista || 0
    const diff = total - previsto

    container.innerHTML = `
      <div class="screen-enter">
        <div class="flex-between mb-16">
          <h1 class="section-title">${pesagem?.tem_divisao ? 'Guias' : 'Registrar Guia'} — ${pesagem?.placa || ''}</h1>
          ${pesagem?.tem_divisao ? `<span class="pill">${guias.length}/10</span>` : '<span class="pill">1 guia</span>'}
        </div>

        <div class="card mb-16" style="padding:12px 16px">
          <div class="flex-between">
            <span class="text-sm text-secondary">Caixas previstas</span>
            <span class="font-bold">${previsto}</span>
          </div>
          <div class="flex-between mt-4">
            <span class="text-sm text-secondary">Caixas nas guias</span>
            <span class="font-bold ${diff !== 0 ? 'text-danger' : 'text-accent'}">${total} ${diff !== 0 ? `(${diff > 0 ? '+' : ''}${diff})` : '✓'}</span>
          </div>
        </div>

        <div id="guias-list">
          ${guias.map((g, i) => renderGuiaBlock(g, i)).join('')}
        </div>

        ${pesagem?.tem_divisao && guias.length < 10 ? `
          <button class="btn btn-secondary mb-12" id="btn-add-guia">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Adicionar Guia
          </button>` : ''}

        <button class="btn btn-primary" id="btn-calcular">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/></svg>
          ${pesagem?.tem_divisao ? 'Calcular Divisão' : 'Calcular Resultado'}
        </button>
      </div>
    `

    // Bind inputs
    container.querySelectorAll('[data-guia-input]').forEach(el => {
      el.addEventListener('input', (e) => {
        const idx = parseInt(el.closest('[data-guia-idx]').dataset.guiaIdx)
        guias[idx][el.dataset.guiaInput] = el.value
        // Atualiza contador de caixas sem re-renderizar tudo
        const total = totalCaixas()
        const diff = total - previsto
        // Atualizar apenas o totalizador
      })
    })

    // Remover guia
    container.querySelectorAll('[data-remove-guia]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.removeGuia)
        guias.splice(idx, 1)
        render()
      })
    })

    document.getElementById('btn-add-guia')?.addEventListener('click', () => {
      collectFromDOM()
      guias.push(emptyGuia(guias.length + 1))
      render()
    })

    document.getElementById('btn-calcular')?.addEventListener('click', () => {
      collectFromDOM()
      calcular()
    })
  }

  function renderGuiaBlock(g, i) {
    return `
      <div class="guia-block" data-guia-idx="${i}">
        <div class="guia-header">
          <span class="guia-number">GUIA ${String(i + 1).padStart(2, '0')}</span>
          ${i > 0 ? `<button class="btn-icon" data-remove-guia="${i}" aria-label="Remover guia">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>` : '<span></span>'}
        </div>
        <div class="guia-grid">
          <div class="form-group">
            <label class="form-label">Nº Guia</label>
            <input class="form-control" data-guia-input="numero_guia" value="${g.numero_guia}" placeholder="Ex: 42" />
          </div>
          <div class="form-group">
            <label class="form-label">Quadra *</label>
            <input class="form-control" data-guia-input="quadra" value="${g.quadra}" placeholder="Ex: Q3" />
          </div>
          <div class="form-group">
            <label class="form-label">Variedade *</label>
            <input class="form-control" data-guia-input="variedade" value="${g.variedade}" placeholder="Ex: Nanica" />
          </div>
          <div class="form-group">
            <label class="form-label">Turma *</label>
            <input class="form-control" data-guia-input="turma" value="${g.turma}" placeholder="Ex: Turma A" />
          </div>
          <div class="form-group full">
            <label class="form-label">Qtde Caixas *</label>
            <input class="form-control" data-guia-input="qtde_caixas" value="${g.qtde_caixas}" type="number" inputmode="numeric" placeholder="Ex: 200" />
          </div>
        </div>
      </div>`
  }

  function collectFromDOM() {
    container.querySelectorAll('[data-guia-idx]').forEach(block => {
      const idx = parseInt(block.dataset.guiaIdx)
      block.querySelectorAll('[data-guia-input]').forEach(el => {
        guias[idx][el.dataset.guiaInput] = el.value
      })
    })
  }

  async function calcular() {
    // Validation
    for (let i = 0; i < guias.length; i++) {
      const g = guias[i]
      if (!g.quadra || !g.variedade || !g.turma || !g.qtde_caixas) {
        showToast(`Preencha todos os campos obrigatórios da Guia ${i + 1}`, 'error')
        return
      }
    }

    try {
      const resultado = calcularDivisao(
        pesagem.tara_kg,
        pesagem.bruto_kg,
        guias,
        pesagem.tem_desconto,
        pesagem.tipo_desconto
      )

      // Salvar guias no banco
      const guiasParaSalvar = resultado.guias.map((g, idx) => ({
        numero_guia: g.numero_guia || String(idx + 1),
        quadra: g.quadra,
        variedade: g.variedade,
        turma: g.turma,
        qtde_caixas: parseInt(g.qtde_caixas),
        ordem: idx + 1,
        liquido_guia_kg: g.liquido_guia_kg,
        liquido_final_guia_kg: g.liquido_final_guia_kg,
        tara_pesagem_kg: g.tara_pesagem_kg,
        bruto_pesagem_kg: g.bruto_pesagem_kg,
      }))

      await salvarGuias(id, guiasParaSalvar)
      showToast('Divisão calculada!', 'success')
      navigate('resultado', { id })
    } catch (err) {
      showToast('Erro no cálculo: ' + err.message, 'error')
    }
  }
}

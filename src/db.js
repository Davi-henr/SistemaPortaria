/**
 * db.js — Operações de banco de dados via Supabase
 * Sistema de Divisão de Pesos — BalançaFarm
 */

import { supabase } from './supabase.js'

// ── Pesagens ───────────────────────────────────────────────

export async function criarPesagem(dados) {
    const { data, error } = await supabase
        .from('pesagens')
        .insert([dados])
        .select()
        .single()
    if (error) throw error
    return data
}

export async function atualizarPesagem(id, dados) {
    const { data, error } = await supabase
        .from('pesagens')
        .update(dados)
        .eq('id', id)
        .select()
        .single()
    if (error) throw error
    return data
}

export async function deletarPesagem(id) {
    const { error } = await supabase
        .from('pesagens')
        .delete()
        .eq('id', id)
    if (error) throw error
}

export async function buscarPesagensHoje() {
    const hoje = new Date()
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).toISOString()
    const fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1).toISOString()

    const { data, error } = await supabase
        .from('pesagens')
        .select('*')
        .gte('criado_em', inicio)
        .lt('criado_em', fim)
        .order('criado_em', { ascending: false })
    if (error) throw error
    return data
}

export async function buscarPesagemPorId(id) {
    const { data, error } = await supabase
        .from('pesagens')
        .select('*, guias(*)')
        .eq('id', id)
        .single()
    if (error) throw error
    return data
}

export async function buscarHistoricoPorPlaca(placa) {
    if (!placa || placa.length < 3) return []
    const { data, error } = await supabase
        .from('pesagens')
        .select('id, placa, motorista, empresa, tara_kg, qtde_caixas_prevista, criado_em')
        .ilike('placa', `%${placa}%`)
        .order('criado_em', { ascending: false })
        .limit(10)
    if (error) return []
    return data
}

export async function buscarTodasPesagens(filtros = {}) {
    let query = supabase
        .from('pesagens')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(100)

    if (filtros.placa) {
        query = query.ilike('placa', `%${filtros.placa}%`)
    }
    if (filtros.dataInicio) {
        query = query.gte('criado_em', filtros.dataInicio)
    }
    if (filtros.dataFim) {
        query = query.lt('criado_em', filtros.dataFim)
    }

    const { data, error } = await query
    if (error) throw error
    return data
}

// ── Guias ──────────────────────────────────────────────────

export async function salvarGuias(pesagemId, guias) {
    // Remove guias antigas antes de salvar novas
    await supabase.from('guias').delete().eq('pesagem_id', pesagemId)

    const rows = guias.map((g, i) => ({ ...g, pesagem_id: pesagemId, ordem: i + 1 }))
    const { data, error } = await supabase.from('guias').insert(rows).select()
    if (error) throw error
    return data
}

export async function buscarGuiasPorPesagem(pesagemId) {
    const { data, error } = await supabase
        .from('guias')
        .select('*')
        .eq('pesagem_id', pesagemId)
        .order('ordem')
    if (error) throw error
    return data
}

// ── Storage de Fotos ───────────────────────────────────────

export async function uploadFoto(file, path) {
    const ext = file.name.split('.').pop() || 'jpg'
    const filePath = `${path}_${Date.now()}.${ext}`

    const { error } = await supabase.storage
        .from('photos')
        .upload(filePath, file, { upsert: true, contentType: file.type })

    if (error) throw error

    const { data } = supabase.storage.from('photos').getPublicUrl(filePath)
    return data.publicUrl
}

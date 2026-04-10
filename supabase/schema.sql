-- ============================================================
-- Sistema de Divisão de Pesos — Supabase Schema
-- Execute este SQL no SQL Editor do Supabase Dashboard
-- ============================================================

-- Tabela de pesagens (cada caminhão)
CREATE TABLE IF NOT EXISTS pesagens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  placa TEXT NOT NULL,
  empresa TEXT,
  motorista TEXT,
  qtde_caixas_prevista INTEGER,
  tara_kg NUMERIC,
  tara_horario TIMESTAMPTZ,
  tara_foto_url TEXT,
  bruto_kg NUMERIC,
  bruto_horario TIMESTAMPTZ,
  bruto_foto_url TEXT,
  status TEXT DEFAULT 'aguardando_bruto' CHECK (status IN ('aguardando_bruto', 'completo')),
  tem_divisao BOOLEAN DEFAULT FALSE,
  tem_desconto BOOLEAN DEFAULT FALSE,
  tipo_desconto TEXT CHECK (tipo_desconto IN ('mercado', 'markbem', NULL)),
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de guias (tickets de turma)
CREATE TABLE IF NOT EXISTS guias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pesagem_id UUID REFERENCES pesagens(id) ON DELETE CASCADE,
  numero_guia TEXT,
  quadra TEXT,
  variedade TEXT,
  turma TEXT,
  qtde_caixas INTEGER,
  ordem INTEGER NOT NULL,
  liquido_guia_kg NUMERIC,
  liquido_final_guia_kg NUMERIC,
  tara_pesagem_kg NUMERIC,
  bruto_pesagem_kg NUMERIC,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_pesagens_placa ON pesagens(placa);
CREATE INDEX IF NOT EXISTS idx_pesagens_criado_em ON pesagens(criado_em);
CREATE INDEX IF NOT EXISTS idx_guias_pesagem_id ON guias(pesagem_id);

-- RLS (Row Level Security) - modo aberto sem autenticação
ALTER TABLE pesagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE guias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow all pesagens" ON pesagens FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow all guias" ON guias FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- Storage: Criação do bucket de fotos
-- No Supabase Dashboard: Storage → New Bucket → "photos" → Public
-- ============================================================

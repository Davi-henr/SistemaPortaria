# 🌾 Sistema de Divisão de Pesos — Farm Scale Weight Division

## Visão Geral

Sistema web mobile-first para operadores de balança em fazendas. Permite registrar pesagens de caminhões (tara e bruto via leitura de foto), cadastrar guias (tickets) de turmas de colheita, e calcular automaticamente a divisão de peso líquido entre as guias — com suporte a até 10 guias por pesagem e descontos por tipo de caixa.

---

## Regras de Negócio

### 1. Cálculo Base

```
Líquido Total  = Bruto - Tara
Peso por Caixa = Líquido Total / Total de Caixas (soma de todas as guias)

Para cada Guia (N):
  Líquido da Guia = Arredondar(Peso por Caixa × Qtde Caixas da Guia, 10)
```

> ⚠️ **Arredondamento para múltiplo de 10**: O líquido de cada guia deve ser arredondado para o múltiplo de 10 mais próximo (ex: 143 kg → 140 kg), pois a balança física lê de 10 em 10 kg.

### 2. Sequência de Pesos (Pesagem por Guia)

As guias são pesadas em sequência usando o mesmo caminhão:

| Guia | Tara | Bruto |
|------|------|-------|
| Guia 1 | Tara do caminhão (original) | Tara + Líquido Guia 1 |
| Guia 2 | Bruto da Guia 1 | Bruto da Guia 2... |
| Guia N (última) | Bruto da Guia anterior | Bruto real do caminhão |

**Fórmula explícita:**
```
Bruto(Guia N) = Tara(Guia N) + Líquido(Guia N)
Tara(Guia N+1) = Bruto(Guia N)
Bruto(Última Guia) = Bruto real do caminhão
```

### 3. Desconto por Caixa (Embalagem)

Se houver desconto de caixas:

| Destino | Desconto por Caixa |
|---------|--------------------|
| Mercado | 2,00 kg/caixa |
| Markbem | 2,10 kg/caixa |

O desconto é **aplicado individualmente a cada guia**:
```
Líquido Final da Guia = Líquido da Guia - (Qtde Caixas da Guia × Desconto por Caixa)
```

**Exemplo:** Guia com líquido 100 kg, 20 caixas, destino Mercado:
```
100 kg - (20 × 2,00) = 100 - 40 = 60 kg de líquido final
```

---

## Estrutura de Dados

### Registro de Caminhão (`Pesagem`)
```
id              (auto)
placa           (string)
empresa         (string)
motorista       (string)
qtde_caixas_prevista (number)
tara_kg         (number) — lido da foto
tara_horario    (datetime) — horário do registro da tara
tara_foto       (base64/blob) — imagem da balança (OBRIGATÓRIO como contraprova)
bruto_kg        (number | null) — preenchido depois
bruto_horario   (datetime | null)
bruto_foto      (base64/blob | null) — imagem da balança (OBRIGATÓRIO como contraprova)
status          ("aguardando_bruto" | "completo")
tem_divisao     (boolean)
tem_desconto    (boolean)
tipo_desconto   ("mercado" | "markbem" | null)
guias           (Guia[])
criado_em       (datetime)
```

> 📸 **Fotos como contraprova:** Tanto a foto da tara quanto a do bruto são armazenadas no IndexedDB (base64) e exibidas no detalhe da pesagem. São exibidas lado a lado na tela de resultado para conferência.

### Guia (Ticket de Turma)
```
id              (auto)
pesagem_id      (ref)
numero_guia     (string | number)
quadra          (string)
variedade       (string)
turma           (string)
qtde_caixas     (number)
— calculados —
liquido_guia_kg       (number)
liquido_final_guia_kg (number) — após desconto
tara_pesagem_kg       (number)
bruto_pesagem_kg      (number)
```

---

## Fluxo de Uso (UX)

### Passo 1 — Registro de Tara (Chegada do Caminhão)
1. Usuário abre o app e toca em **"+ Nova Pesagem"**
2. Preenche: Placa, Empresa, Motorista, Qtde Caixas Prevista
   - **Ao digitar a Placa:** sistema busca histórico dessa placa e exibe:
     - Um **card de referência** com a última tara registrada (editável): `"Última tara: 14.320 kg (15/02/2026)"`
     - Uma **mini grid** com as últimas pesagens dessa placa: `[Data | Motorista | Tara | Qtde Cxs]`
     - Isso permite ao operador verificar se a tara atual está dentro do esperado
3. Toca em **"📷 Fotografar Tara"** → câmera abre
4. Sistema lê o número da balança via OCR da foto
5. Valor lido é exibido em campo editável para confirmação/correção manual
6. Horário é registrado automaticamente
7. Registro salvo localmente (IndexedDB)

### Passo 2 — Registro de Bruto (Saída do Caminhão)
1. Usuário abre a lista de pesagens e localiza o caminhão (por placa)
2. Toca no registro → abre detalhes (inclui miniatura da foto de tara como contraprova)
3. Toca em **"📷 Fotografar Bruto"** → câmera abre
4. OCR lê o peso; valor exibido em campo editável para confirmação; horário registrado automaticamente
5. Sistema pergunta:
   - **"Há divisão de peso?"** → Sim / Não
   - Se Sim: **"Há desconto de caixas?"** → Sim / Não
   - Se Sim: **"Tipo:"** → Mercado / Markbem

### Passo 3 — Cadastro de Guias (se houver divisão)
1. Para cada guia (de 1 a 10):
   - Número da Guia, Quadra, Variedade, Turma, Qtde Caixas
2. Botão **"+ Adicionar Guia"** / **"Remover"**
3. Totais de caixas exibidos em tempo real (deve bater com qtde prevista)

### Passo 4 — Cálculo e Resultado
1. Usuário toca em **"Calcular Divisão"**
2. Sistema exibe:
   - Líquido Total do caminhão
   - Peso por caixa
   - Tabela com cada guia: Tara | Bruto | Líquido | Líquido Final (após desconto)
3. Botão **"Compartilhar / Exportar"** → gera texto formatado para copiar/compartilhar via WhatsApp

---

## Telas / Componentes

| Tela | Descrição |
|------|-----------|
| **Home** | Lista de pesagens do dia, botão nova pesagem |
| **Nova Pesagem** | Formulário + histórico da placa (mini grid + última tara) + foto de tara |
| **Detalhe da Pesagem** | Visualiza tara (foto), adiciona bruto (foto), inicia divisão |
| **Cadastro de Guias** | Formulário dinâmico (1–10 guias) |
| **Resultado da Divisão** | Fotos tara/bruto lado a lado, tabela de pesos por guia, exportar |
| **Histórico** | Pesagens anteriores filtradas por data ou placa; grid: `[Data \| Placa \| Motorista \| Tara \| Qtde Cxs]` |

---

## Stack Técnica

- **Frontend:** HTML5 + CSS3 (Vanilla) + JavaScript (ES6+)
- **Armazenamento:** IndexedDB (via `idb` lib ou nativo) — funciona offline
- **OCR:** [Tesseract.js](https://tesseract.projectnaptha.com/) — leitura de número da balança via foto
- **App único:** Single Page Application — arquivo `index.html` + `app.js` + `style.css`
- **PWA:** `manifest.json` + Service Worker para uso offline no celular
- **Sem backend:** 100% client-side, dados locais no navegador

---

## Design / UI

- Design moderno estilo "calculadora premium" — dark mode
- Cards com gradiente verde-escuro (tema agrícola)
- Tipografia: Inter (Google Fonts)
- Botões grandes e toque-friendly (mínimo 48px)
- Animações suaves nas transições de tela
- Totais calculados em tempo real enquanto o usuário digita
- Responsivo para telas de 360px a 430px (celular)

---

## Exportação de Resultado

Formato de texto para compartilhar (ex: WhatsApp):

```
🚛 DIVISÃO DE PESO
Placa: ABC-1234 | Empresa: TransX
Data: 20/02/2026

⚖️ Tara: 14.320 kg | 08:15
⚖️ Bruto: 28.750 kg | 15:42
Líquido Total: 14.430 kg

📦 Desconto: Mercado (2,00 kg/cx)

── GUIA 01 ──
Quadra: Q3 | Variedade: Palmera | Turma: A
Caixas: 200 | Líquido: 5.400 kg | Final: 4.800 kg
Tara: 14.320 | Bruto: 19.720

── GUIA 02 ──
Quadra: Q7 | Variedade: Nanica | Turma: B
Caixas: 230 | Líquido: 6.210 kg | Final: 5.750 kg
Tara: 19.720 | Bruto: 25.930

── GUIA 03 ──
...
```

---

## Pontos de Atenção para Implementação

1. **OCR de balança:** Tesseract.js funciona bem para dígitos em display LCD/LED. Pré-processar a imagem (escala de cinza, contraste) pode melhorar a precisão. Sempre exibir o valor lido para o usuário confirmar/corrigir.
2. **Arredondamento para múltiplo de 10:** `Math.round(valor / 10) * 10`
3. **Última guia:** o bruto da última guia é sempre o bruto real do caminhão — não calculado
4. **Validação:** soma das caixas das guias deve ser igual ao líquido total esperado; alertar se divergir
5. **Offline-first:** toda operação deve funcionar sem internet; OCR com Tesseract.js baixa o model file — cachear via Service Worker
6. **Persistência:** usar IndexedDB para suportar múltiplas pesagens por dia e histórico

---

## Arquivos a Criar

```
perihelion-expanse/
├── index.html          # Estrutura do app (SPA)
├── style.css           # Estilos premium dark/green
├── app.js              # Lógica principal, roteamento de telas
├── db.js               # Abstração IndexedDB
├── ocr.js              # Integração Tesseract.js
├── calc.js             # Lógica de cálculo e arredondamento
├── export.js           # Geração de texto exportável
├── manifest.json       # PWA manifest
├── sw.js               # Service Worker (offline)
└── agent.md            # Este arquivo
```

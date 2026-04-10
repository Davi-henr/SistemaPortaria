/**
 * create-bucket.mjs — Cria o bucket "photos" no Supabase Storage
 * Execute: node create-bucket.mjs
 */
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
    'https://btllqedbhxojemacxxku.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ0bGxxZWRiaHhvamVtYWN4eGt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2MDQ3ODgsImV4cCI6MjA4NzE4MDc4OH0.hYkW14DG4KQxyBs3XNuqvkMANxE9sG3gd96QWp7nHtM'
)

// Testa inserção simples para confirmar tabelas
const { error: tabErr } = await supabase.from('pesagens').select('id').limit(1)
if (tabErr) {
    console.log('❌ Tabelas ainda não existem:', tabErr.message)
    process.exit(1)
}
console.log('✅ Tabelas OK')

// Verifica bucket
const { data: buckets } = await supabase.storage.listBuckets()
const hasPhotos = buckets?.some(b => b.name === 'photos')
if (hasPhotos) {
    console.log('✅ Bucket "photos" já existe - tudo pronto!')
} else {
    console.log('⚠️  Bucket "photos" precisa ser criado no dashboard Supabase:')
    console.log('   Storage → New Bucket → nome: photos → marcar Public → Save')
}

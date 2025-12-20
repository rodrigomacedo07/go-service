// app/client/profile/page.tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, LogOut, Save } from 'lucide-react'

// Mesmas funções de máscara para consistência
const maskCPF = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1')
}

const maskPhone = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1')
}

export default function ClientProfile() {
  const [name, setName] = useState('')
  const [cpf, setCpf] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  // 1. Carregar dados
  useEffect(() => {
    const fetchProfile = async () => {
      const id = localStorage.getItem('goservice_id')
      if (!id) return router.push('/')

      const { data } = await supabase.from('profiles').select('*').eq('id', id).single()
      if (data) {
        setName(data.name || '')
        // Aplica a máscara ao carregar o dado cru do banco
        if (data.document_id) setCpf(maskCPF(data.document_id))
        // Se tiver telefone no banco futuramente:
        if (data.phone) setPhone(maskPhone(data.phone))
      }
      setLoading(false)
    }
    fetchProfile()
  }, [router])

  // 2. Salvar Edição com verificação de CPF duplicado
const handleUpdate = async () => {
    setSaving(true)
    const id = localStorage.getItem('goservice_id')
    
    // Limpa máscaras
    const cleanCpf = cpf.replace(/\D/g, '')
    const cleanPhone = phone.replace(/\D/g, '')

    // 1. Verifica duplicidade de CPF (se mudou)
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('document_id', cleanCpf)
      .neq('id', id!)
      .single()

    if (existing) {
      setSaving(false)
      return alert('Erro: Este CPF já está cadastrado em outra conta.')
    }
    
    // 2. Tenta Atualizar e pede retorno dos dados (.select())
    const { data, error } = await supabase
      .from('profiles')
      .update({
        name,
        document_id: cleanCpf,
        phone: cleanPhone 
      })
      .eq('id', id!)
      .select() // <--- O PULO DO GATO: Exige que o banco retorne o dado salvo

    setSaving(false)

    if (error) {
      console.error(error)
      return alert('Erro técnico ao atualizar.')
    }

    // Se não retornou dados, significa que não achou a linha para atualizar (ID errado ou RLS bloqueando)
    if (!data || data.length === 0) {
      return alert('Erro: Não foi possível salvar. Tente sair e entrar novamente.')
    }

    alert('Cadastro atualizado com sucesso!')
  }

  // 3. Logoff
  const handleLogout = () => {
    const confirm = window.confirm("Tem certeza que deseja sair?")
    if (confirm) {
      localStorage.removeItem('goservice_id')
      localStorage.removeItem('goservice_role')
      router.push('/')
    }
  }

  if (loading) return <div className="p-6 flex justify-center text-gray-500">Carregando...</div>

  return (
    <div className="min-h-screen bg-white text-black p-6 flex flex-col">
      <div className="mb-6">
        <button 
          onClick={() => router.back()} 
          className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 text-black transition-colors w-fit">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-3xl font-extrabold tracking-tight mt-4">Editar Cadastro</h1>
        <p className="text-gray-500 text-sm">Atualize seus dados e serviços.</p>
      </div>

      <div className="space-y-6 flex-1 pb-10">
      {/* DADOS */}
      <div className="space-y-4">
        <div>
          <label className="block font-bold mb-1 text-sm">Seu Nome</label>
          <input 
            value={name} onChange={e => setName(e.target.value)}
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black transition-colors"
          />
        </div>

        <div>
          <label className="block font-bold mb-1 text-sm">CPF</label>
          <input 
            value={cpf} 
            onChange={e => setCpf(maskCPF(e.target.value))}
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black transition-colors"
            inputMode="numeric"
            maxLength={14}
          />
        </div>

        <div>
          <label className="block font-bold mb-1 text-sm">Celular / WhatsApp</label>
          <input 
            value={phone} 
            onChange={e => setPhone(maskPhone(e.target.value))}
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black transition-colors"
            inputMode="tel"
            maxLength={15}
          />
        </div>
        <div className="fixed bottom-6 left-6 right-6 bg-white/80 backdrop-blur-sm pt-2">
          <button 
            onClick={handleUpdate}
            disabled={saving}
            className="w-full bg-black text-white p-4 rounded-xl font-bold text-lg shadow-xl hover:bg-gray-900 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
          >
            <Save size={20} /> {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
          </button>

          <button 
            onClick={handleLogout}
            className="w-full p-4 rounded-xl font-bold text-red-500 border border-red-100 hover:bg-red-50 flex items-center justify-center gap-2"
          >
            <LogOut size={20} /> ENCERRAR SESSÃO
          </button>
        </div>
      </div>
      </div>
    </div>
  )
}
// app/setup-client/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft } from 'lucide-react'

// Funções de Máscara (Mantidas)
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

export default function SetupClient() {
  const [name, setName] = useState('')
  const [cpf, setCpf] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleFinish = async () => {
    if (!name || !cpf || !phone) return alert('Preencha todos os campos.')
    
    setLoading(true)
    const cleanCpf = cpf.replace(/\D/g, '') 
    const cleanPhone = phone.replace(/\D/g, '')
    
    try {
      // Verifica duplicidade
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('document_id', cleanCpf)
        .single()

      if (existingUser) {
        setLoading(false)
        return alert('Este CPF já está cadastrado. Tente fazer login.')
      }

      const id = crypto.randomUUID()
      const { error } = await supabase.from('profiles').insert({
        id,
        name,
        document_id: cleanCpf, 
        phone: cleanPhone,
        role: 'client',
        is_online: true
      })

      if (error) throw error

      localStorage.setItem('goservice_id', id)
      localStorage.setItem('goservice_role', 'client')
      router.push('/client')

    } catch (error) {
      console.error(error)
      alert('Erro ao salvar. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white text-black p-6 flex flex-col">
      
      {/* HEADER PADRONIZADO */}
      <div className="mb-6">
        <button 
          onClick={() => router.back()} 
          className="mb-4 p-2 bg-gray-100 rounded-full w-fit hover:bg-gray-200 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-3xl font-extrabold tracking-tight">Cadastrar Cliente</h1>
        <p className="text-gray-500 text-sm mt-1">Preencha seus dados.</p>
      </div>

      {/* FORMULÁRIO */}
      <div className="flex-1 flex flex-col gap-5">
        <div>
          <label className="block font-bold mb-2 text-sm">Nome Completo</label>
          <input 
            value={name} 
            onChange={e => setName(e.target.value)}
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black focus:bg-white transition-all text-lg"
            placeholder="Ex: Maria Silva"
          />
        </div>

        <div>
          <label className="block font-bold mb-2 text-sm">CPF</label>
          <input 
            value={cpf} 
            onChange={e => setCpf(maskCPF(e.target.value))} 
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black focus:bg-white transition-all text-lg"
            placeholder="000.000.000-00"
            type="text"
            inputMode="numeric" 
            maxLength={14}
          />
        </div>

        <div>
          <label className="block font-bold mb-2 text-sm">Celular / WhatsApp</label>
          <input 
            value={phone} 
            onChange={e => setPhone(maskPhone(e.target.value))} 
            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black focus:bg-white transition-all text-lg"
            placeholder="(21) 99999-9999"
            type="text"
            inputMode="tel" 
            maxLength={15}
          />
        </div>

        <div className="fixed bottom-6 left-6 right-6 bg-white/80 backdrop-blur-sm pt-2">
          <button 
            onClick={handleFinish}
            disabled={loading}
            className="w-full bg-black text-white p-4 rounded-xl font-bold text-lg shadow-xl hover:bg-gray-900 transition-all active:scale-[0.98] disabled:opacity-70"
          >
            {loading ? 'Finalizando...' : 'CONCLUIR CADASTRO'}
          </button>
        </div>
      </div>
    </div>
  )
}
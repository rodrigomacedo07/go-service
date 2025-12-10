// app/page.tsx
'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid' // Vamos precisar instalar isso: npm i uuid && npm i -D @types/uuid

export default function Home() {
  const [name, setName] = useState('')
  const [role, setRole] = useState<'client' | 'provider'>('client')
  const [serviceType, setServiceType] = useState('Garçom')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) return alert('Digite seu nome')

    setLoading(true)
    
    // Gera um ID novo para essa sessão
    const newId = crypto.randomUUID() 

    // Salva no banco
    const { error } = await supabase.from('profiles').insert({
      id: newId,
      name,
      role,
      service_type: role === 'provider' ? serviceType : null,
      is_online: false
    })

    if (error) {
      console.error(error)
      alert('Erro ao entrar. Tente novamente.')
      setLoading(false)
      return
    }

    // Salva no LocalStorage para persistir durante o uso
    localStorage.setItem('goservice_id', newId)
    localStorage.setItem('goservice_role', role)

    // Redireciona
    router.push(role === 'client' ? '/client' : '/provider')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-gray-100 text-black">
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg">
        <h1 className="text-3xl font-bold mb-2 text-center">GoService</h1>
        <p className="text-center text-gray-500 mb-8">Demo MVP</p>
        
        <form onSubmit={handleEnter} className="space-y-6">
          <div>
            <label className="block text-sm font-bold mb-2">Seu Nome</label>
            <input
              type="text"
              placeholder="Ex: Alex"
              className="w-full p-3 border rounded-lg bg-gray-50"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Você é?</label>
            <div className="flex gap-4">
              <button
                type="button"
                className={`flex-1 p-4 rounded-lg border-2 font-bold transition-all ${
                  role === 'client' 
                    ? 'border-black bg-black text-white' 
                    : 'border-gray-200 text-gray-400'
                }`}
                onClick={() => setRole('client')}
              >
                CLIENTE
              </button>
              <button
                type="button"
                className={`flex-1 p-4 rounded-lg border-2 font-bold transition-all ${
                  role === 'provider' 
                    ? 'border-black bg-black text-white' 
                    : 'border-gray-200 text-gray-400'
                }`}
                onClick={() => setRole('provider')}
              >
                PROFISSIONAL
              </button>
            </div>
          </div>

          {role === 'provider' && (
            <div>
              <label className="block text-sm font-bold mb-2">Especialidade</label>
              <select
                className="w-full p-3 border rounded-lg bg-gray-50"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="Garçom">Garçom</option>
                <option value="Cozinheiro">Cozinheiro</option>
                <option value="Eletricista">Eletricista</option>
              </select>
            </div>
          )}

          <button 
            disabled={loading}
            className="w-full bg-green-600 text-white p-4 rounded-lg font-bold text-lg hover:bg-green-700 shadow-lg mt-4"
          >
            {loading ? 'Acessando...' : 'ENTRAR AGORA'}
          </button>
        </form>
      </div>
    </div>
  )
}
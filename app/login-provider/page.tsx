// app/login-provider/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Briefcase, Plus, ChevronLeft, ChevronRight } from 'lucide-react'

export default function LoginProvider() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const fetchUsers = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'provider')
        .order('created_at', { ascending: false })
      
      if (data) setUsers(data)
      setLoading(false)
    }
    fetchUsers()
  }, [])

  const handleLogin = (id: string) => {
    localStorage.setItem('goservice_id', id)
    localStorage.setItem('goservice_role', 'provider')
    router.push('/provider')
  }

  return (
    <div className="min-h-screen bg-gray-50 text-black p-6 flex flex-col">
      
      {/* HEADER COM VOLTAR */}
      <div className="mb-6">
        <button 
          onClick={() => router.back()} 
          className="mb-4 p-2 bg-gray-200 rounded-full w-fit hover:bg-gray-300 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-2xl font-bold mb-2">Painel Profissional</h1>
        <p className="text-gray-500 mb-6 text-sm">Crie ou selecione um profissional para o teste.</p>
      </div>
      
      <button 
        onClick={() => router.push('/setup-provider')}
        className="w-full bg-black text-white p-4 rounded-xl font-bold mb-8 flex items-center justify-center gap-2 shadow-lg hover:scale-[1.02] transition-transform"
      >
        <Plus size={20} /> Cadastrar Novo Profissional
      </button>

      <h2 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">Profissionais Cadastrados</h2>

      {loading ? <p className="text-center text-gray-500">Carregando...</p> : (
        <div className="space-y-3 pb-10">
          {users.map(user => (
            <button
              key={user.id}
              onClick={() => handleLogin(user.id)}
              className="w-full bg-white p-4 rounded-xl border border-gray-200 flex items-center justify-between hover:border-black transition-all shadow-sm group"
            >
              <div className="flex items-center gap-4">
                <div className="bg-gray-100 p-3 rounded-full">
                  <Briefcase size={20} />
                </div>
                <div className="text-left">
                  <p className="font-bold text-lg leading-tight">{user.name}</p>
                  <p className="text-[10px] uppercase font-semibold mt-1 bg-gray-100 px-2 py-0.5 rounded w-fit text-gray-500">
                    {user.service_type}
                  </p>
                </div>
              </div>

              {/* SETA DE CONTINUIDADE */}
              <ChevronRight className="text-gray-300 group-hover:text-black transition-colors" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
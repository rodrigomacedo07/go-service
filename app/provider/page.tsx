// app/provider/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Power } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function ProviderPage() {
  const [isOnline, setIsOnline] = useState(false)
  const [status, setStatus] = useState('Offline')
  const [userId, setUserId] = useState<string | null>(null)
  const [providerData, setProviderData] = useState<any>(null) // Novo estado
  const [incomingRequest, setIncomingRequest] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const id = localStorage.getItem('goservice_id')
    if (!id) {
      router.push('/')
      return
    }
    setUserId(id)

    // Busca dados do profissional (Nome e Serviço)
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('*').eq('id', id).single()
      if (data) setProviderData(data)
    }
    fetchProfile()
  }, [router])

  // Listener para Pedidos
  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel('requests_provider')
      .on('postgres_changes', { 
        event: 'INSERT', schema: 'public', table: 'requests', filter: `provider_id=eq.${userId}`
      }, async (payload) => {
        if (payload.new.status === 'pending') {
          const { data: clientData } = await supabase.from('profiles').select('name').eq('id', payload.new.client_id).single()
          setIncomingRequest({ ...payload.new, clientName: clientData?.name || 'Cliente' })
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  // Lógica de GPS
  useEffect(() => {
    let watchId: number
    if (isOnline && userId) {
      setStatus('Buscando sinal de GPS...')
      watchId = navigator.geolocation.watchPosition(
        async (position) => {
          setStatus('🟢 Online: Sua posição está atualizada')
          await supabase.from('locations').upsert({
            user_id: userId,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            updated_at: new Date().toISOString()
          })
          await supabase.from('profiles').update({ is_online: true }).eq('id', userId)
        },
        (error) => {
          console.error(error)
          setStatus('❌ Erro no GPS. Permita o acesso no navegador.')
        },
        { enableHighAccuracy: true }
      )
    } else if (userId) {
       supabase.from('profiles').update({ is_online: false }).eq('id', userId).then()
       setStatus('🔴 Você está Offline')
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId) }
  }, [isOnline, userId])

  const respondRequest = async (accepted: boolean) => {
    if (!incomingRequest) return
    await supabase.from('requests').update({
      status: accepted ? 'accepted' : 'rejected'
    }).eq('id', incomingRequest.id)
    setIncomingRequest(null)
    alert(accepted ? 'Você aceitou! Combine os detalhes.' : 'Pedido recusado.')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-6 relative">
      {/* Informações do Profissional */}
      <div className="absolute top-10 w-full text-center">
        <h2 className="text-gray-400 text-sm uppercase tracking-widest">Painel do Profissional</h2>
        {providerData && (
          <div className="mt-2">
            <h1 className="text-3xl font-bold">{providerData.name}</h1>
            <span className="bg-blue-600 text-xs font-bold px-2 py-1 rounded text-white mt-1 inline-block">
              {providerData.service_type}
            </span>
          </div>
        )}
      </div>

      <div className="mb-8 mt-20 text-center">
        <div className={`px-4 py-2 rounded-full text-sm font-mono border ${isOnline ? 'border-green-500 text-green-400' : 'border-gray-600 text-gray-400'}`}>
          {status}
        </div>
      </div>

      <button
        onClick={() => setIsOnline(!isOnline)}
        className={`w-56 h-56 rounded-full border-8 flex flex-col items-center justify-center transition-all shadow-2xl ${
          isOnline 
          ? 'border-green-500 bg-green-500/10 text-green-400 shadow-green-500/20 scale-105' 
          : 'border-red-500 bg-red-500/10 text-red-400 hover:scale-105'
        }`}
      >
        <Power size={64} />
        <span className="mt-4 font-bold text-xl tracking-widest">{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
      </button>

      {/* Modal de Pedido */}
      {incomingRequest && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50 animate-in fade-in zoom-in">
          <div className="bg-white text-black p-6 rounded-xl w-full max-w-sm shadow-2xl">
            <h2 className="text-2xl font-bold mb-2 text-center">🔔 Novo Chamado!</h2>
            <p className="text-center text-lg mb-6 text-gray-600">
              <span className="font-bold text-black">{incomingRequest.clientName}</span> quer te contratar.
            </p>
            <div className="flex gap-3">
              <button onClick={() => respondRequest(false)} className="flex-1 bg-red-100 text-red-700 py-4 rounded-lg font-bold">RECUSAR</button>
              <button onClick={() => respondRequest(true)} className="flex-1 bg-green-600 text-white py-4 rounded-lg font-bold shadow-lg">ACEITAR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
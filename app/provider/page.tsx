// app/provider/page.tsx
'use client'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import { Power, Star, MapPin, Navigation, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

const MapInterface = dynamic<any>(() => import('@/components/MapInterface'), {
  ssr: false, loading: () => <div className="h-screen w-screen bg-gray-900" />
})

function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1*(Math.PI/180)) * Math.cos(lat2*(Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  const d = R * c; 
  return d < 1 ? `${Math.round(d * 1000)}m` : `${d.toFixed(1)}km`; 
}

export default function ProviderPage() {
  const [isOnline, setIsOnline] = useState(false)
  const [status, setStatus] = useState('Offline')
  const [userId, setUserId] = useState<string | null>(null)
  const [providerData, setProviderData] = useState<any>(null)
  const [incomingRequest, setIncomingRequest] = useState<any>(null)
  
  // Mapa e Clientes
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [nearbyClients, setNearbyClients] = useState<any[]>([])
  
  const router = useRouter()

  useEffect(() => {
    const id = localStorage.getItem('goservice_id')
    if (!id) { router.push('/'); return }
    setUserId(id)

    // Carregar Perfil
    supabase.from('profiles').select('*').eq('id', id).single().then(({ data }) => {
      if (data) setProviderData(data)
    })

    // GPS Inicial
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
      (err) => console.error(err),
      { enableHighAccuracy: true }
    )

    // Buscar Clientes Próximos (DEMANDA)
    // Buscamos locations onde o profile associado tem role = 'client'
    const fetchClients = async () => {
      const { data } = await supabase
        .from('locations')
        .select(`user_id, lat, lng, profiles!inner(name, role)`)
        .eq('profiles.role', 'client') // Filtra só clientes
      
      if (data) setNearbyClients(data)
    }
    
    fetchClients()
    // Atualiza clientes em tempo real
    const channel = supabase.channel('clients_map')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, fetchClients)
      .subscribe()

    return () => { supabase.removeChannel(channel) }

  }, [router])

  // Lógica de Pedidos (Mantida)
  useEffect(() => {
    if (!userId) return
    const channel = supabase.channel('requests_provider')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'requests', filter: `provider_id=eq.${userId}`}, 
      async (payload) => {
        if (payload.new.status === 'pending') {
          setIncomingRequest({ ...payload.new, clientName: 'Novo Cliente' })
        }
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [userId])

  // Lógica de GPS Online (Mantida)
  useEffect(() => {
    let watchId: number
    if (isOnline && userId) {
      setStatus('Buscando sinal...')
      watchId = navigator.geolocation.watchPosition(
        async (position) => {
          setStatus('🟢 ONLINE: Você está visível')
          await supabase.from('locations').upsert({
            user_id: userId,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            updated_at: new Date().toISOString()
          })
          await supabase.from('profiles').update({ is_online: true }).eq('id', userId)
          setUserLocation([position.coords.latitude, position.coords.longitude]) // Atualiza mapa local
        },
        (error) => setStatus('❌ Erro no GPS'),
        { enableHighAccuracy: true }
      )
    } else if (userId) {
       supabase.from('profiles').update({ is_online: false }).eq('id', userId).then()
       setStatus('🔴 OFFLINE: Invisível no mapa')
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId) }
  }, [isOnline, userId])

  const respondRequest = async (accepted: boolean) => {
    if (!incomingRequest) return
    await supabase.from('requests').update({ status: accepted ? 'accepted' : 'rejected' }).eq('id', incomingRequest.id)
    setIncomingRequest(null)
    alert(accepted ? 'Aceito! Vá até o cliente.' : 'Recusado.')
  }

  // Lista de clientes calculada
  const clientsList = nearbyClients.map(c => ({
    ...c,
    distanceText: userLocation ? getDistanceInKm(userLocation[0], userLocation[1], c.lat, c.lng) : '...'
  }))

  if (!providerData) return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Carregando...</div>

  return (
    <div className="h-screen w-screen relative bg-gray-100 overflow-hidden">
      
      {/* 1. O MAPA (Fundo) */}
      {userLocation ? (
        <MapInterface 
          userLocation={userLocation}
          points={nearbyClients} // Mostra clientes
          viewMode="provider" // Inverte as cores (Eu=Vermelho, Eles=Azul)
        />
      ) : (
        <div className="h-full flex items-center justify-center text-gray-500">Carregando Mapa...</div>
      )}

      {/* 2. HEADER FLUTUANTE (Dados do Profissional) */}
      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent pt-6 pb-20 z-[1000] text-white pointer-events-none">
        <div className="flex justify-between items-start pointer-events-auto">
           {/* Dados do Profissional */}
          <div>
            <h1 className="text-2xl font-bold drop-shadow-md">{providerData.name}</h1>
            <div className="flex flex-wrap gap-2 mt-1">
              {providerData.skills && Array.isArray(providerData.skills) ? (
                providerData.skills.map((skill: any) => (
                  <span key={skill.id} className="bg-black/40 backdrop-blur-md border border-white/20 px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                    {skill.label} <Star size={8} className="fill-yellow-400 text-yellow-400"/> {skill.stars}
                  </span>
                ))
              ) : (
                <span className="bg-blue-600 px-2 py-1 rounded text-xs">{providerData.service_type}</span>
              )}
            </div>
          </div>

          {/* Botão de Perfil/Configurações (NOVO) */}
          <button 
            onClick={() => router.push('/provider/profile')}
            className="bg-white/20 backdrop-blur-md border border-white/30 p-2 rounded-full hover:bg-white/30 transition-colors text-white"
          >
            <User size={24} />
          </button>

        </div>
        
        {/* Status Pill (Reposicionado levemente se necessário, ou mantido) */}
        <div className="mt-4 flex">
             <div className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${isOnline ? 'bg-green-500 text-black border-green-500' : 'bg-black/50 border-gray-500 text-gray-400 backdrop-blur-md'}`}>
                {status.split(':')[0]}
             </div>
        </div>
      </div>

      {/* 3. PAINEL DE CONTROLE (Rodapé) */}
      <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-[0_-5px_20px_rgba(0,0,0,0.1)] z-[1000] p-6 pb-8 transition-all animate-in slide-in-from-bottom-10">
        
        {/* Contador de Demanda */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-full text-blue-600">
              <User size={24} />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Demanda Atual</p>
              <p className="text-xl font-extrabold text-black">{nearbyClients.length} clientes <span className="text-sm font-normal text-gray-500">na região</span></p>
            </div>
          </div>
        </div>

        {/* Lista de Clientes Próximos (Preview) */}
        {nearbyClients.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-4 mb-2 scrollbar-hide">
            {clientsList.slice(0, 5).map((client, idx) => (
              <div key={idx} className="min-w-[100px] bg-gray-50 rounded-lg p-2 border border-gray-100">
                <p className="text-xs font-bold text-gray-800 truncate">{client.profiles.name}</p>
                <p className="text-[10px] text-gray-500 flex items-center gap-1 mt-1">
                  <Navigation size={8}/> {client.distanceText}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* O BOTÃO GIGANTE */}
        <button
          onClick={() => setIsOnline(!isOnline)}
          className={`w-full py-5 rounded-2xl font-bold text-xl shadow-xl flex items-center justify-center gap-3 transition-all active:scale-95 ${
            isOnline 
            ? 'bg-red-500 text-white hover:bg-red-600 shadow-red-200' 
            : 'bg-black text-white hover:bg-gray-900 shadow-gray-300'
          }`}
        >
          <Power size={28} />
          {isOnline ? 'FICAR OFFLINE' : 'FICAR ONLINE'}
        </button>
        <p className="text-center text-[10px] text-gray-400 mt-3">
          {isOnline ? 'Você está visível para clientes.' : 'Fique online para receber chamados.'}
        </p>
      </div>

      {/* Modal de Pedido (Mantido) */}
      {incomingRequest && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-6 z-[2000] animate-in fade-in zoom-in">
          <div className="bg-white text-black p-6 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-2 bg-green-500 animate-pulse"/>
            <h2 className="text-3xl font-extrabold mb-2 text-center mt-2">🔔 Novo Pedido!</h2>
            <p className="text-center text-lg mb-8 text-gray-600">
              Há um cliente querendo te contratar agora.
            </p>
            <div className="flex gap-3">
              <button onClick={() => respondRequest(false)} className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-xl font-bold text-lg">Ignorar</button>
              <button onClick={() => respondRequest(true)} className="flex-1 bg-black text-white py-4 rounded-xl font-bold text-lg shadow-lg">ACEITAR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
// app/client/page.tsx
'use client'
import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import { Search, MapPin, User, Navigation, ChevronUp, ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'

// Importação do Mapa
const MapInterface = dynamic<any>(() => import('@/components/MapInterface'), {
  ssr: false,
  loading: () => <div className="h-screen w-screen flex items-center justify-center bg-gray-100 text-black">Carregando Mapa...</div>
})

// Função de Distância
function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  const d = R * c; 
  if (d < 1) return `${Math.round(d * 1000)}m`; 
  return `${d.toFixed(1)}km`; 
}

export default function ClientPage() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [focusLocation, setFocusLocation] = useState<[number, number] | null>(null)
  const [providers, setProviders] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [currentUserId, setCurrentUserId] = useState<string>('')
  
  // Controle da Lista (Minimizar/Expandir)
  const [isListOpen, setIsListOpen] = useState(true) 
  
  const router = useRouter()

  useEffect(() => {
    const id = localStorage.getItem('goservice_id')
    if (!id) { router.push('/'); return }
    setCurrentUserId(id)

    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
      (err) => console.error(err),
      { enableHighAccuracy: true }
    )
  }, [router])

  const fetchProviders = async () => {
    const { data } = await supabase
      .from('locations')
      .select(`user_id, lat, lng, profiles (name, service_type, is_online)`)
    const active = data?.filter((p: any) => p.profiles?.is_online) || []
    setProviders(active)
  }

  useEffect(() => {
    fetchProviders()
    const channel = supabase
      .channel('locations_map_client')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, fetchProviders)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchProviders)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  useEffect(() => {
    if(!currentUserId) return
    const channel = supabase
      .channel('requests_client')
      .on('postgres_changes', { 
        event: 'UPDATE', schema: 'public', table: 'requests', filter: `client_id=eq.${currentUserId}`
      }, (payload) => {
        if (payload.new.status === 'accepted') alert('✅ ACEITO! O profissional está vindo.')
        else if (payload.new.status === 'rejected') alert('❌ Recusado. Tente outro.')
      })
      .subscribe()
      return () => { supabase.removeChannel(channel) }
  }, [currentUserId])

  const handleRequest = async (providerId: string, e: any) => {
    e.stopPropagation() 
    const { error } = await supabase.from('requests').insert({
      client_id: currentUserId, provider_id: providerId, status: 'pending'
    })
    if (!error) alert('📡 Pedido enviado!')
  }

  // Ao clicar no card: Foca no mapa e MINIMIZA a lista para limpar a visão
  const handleFocus = (lat: number, lng: number) => {
    setFocusLocation([lat, lng])
    setIsListOpen(false) // <--- Pulo do gato para UX
  }

  // Se digitar na busca, abre a lista automaticamente
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    if (!isListOpen) setIsListOpen(true)
  }

  const filteredProviders = providers.filter(p => 
    !search || 
    p.profiles?.service_type?.toLowerCase().includes(search.toLowerCase()) ||
    p.profiles?.name?.toLowerCase().includes(search.toLowerCase())
  ).map(p => ({
    ...p,
    distanceText: userLocation ? getDistanceInKm(userLocation[0], userLocation[1], p.lat, p.lng) : '...'
  }))

  return (
    <div className="h-screen w-screen relative bg-gray-100 overflow-hidden">
      
      {/* Container da Busca */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex flex-col gap-2 max-h-[60vh]">
        
        {/* Barra de Busca + Botão Toggle */}
        <div className="bg-white p-3 rounded-xl shadow-xl flex items-center gap-3 border border-gray-100">
          <Search size={24} className="text-gray-400" />
          <input 
            placeholder="Buscar (ex: Garçom)" 
            className="w-full outline-none text-lg text-black bg-transparent"
            value={search}
            onChange={handleSearchChange}
          />
          {/* Botão de Minimizar/Expandir */}
          <button 
            onClick={() => setIsListOpen(!isListOpen)}
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 text-black transition-colors"
          >
            {isListOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {/* Lista de Resultados (Condicional) */}
        {isListOpen && filteredProviders.length > 0 && (
          <div className="bg-white rounded-xl shadow-xl overflow-y-auto border border-gray-100 scrollbar-hide animate-in fade-in slide-in-from-top-2">
            
            {/* Contador de resultados */}
            <div className="bg-gray-50 p-2 text-xs text-center text-gray-500 font-bold border-b">
              {filteredProviders.length} PROFISSIONAIS ENCONTRADOS
            </div>

            {filteredProviders.map((p) => (
              <div 
                key={p.user_id} 
                onClick={() => handleFocus(p.lat, p.lng)}
                className="p-4 border-b last:border-b-0 flex justify-between items-center hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div>
                  <h3 className="font-bold text-black flex items-center gap-2">
                    <User size={16} /> {p.profiles?.name}
                  </h3>
                  <p className="text-sm text-blue-600 font-bold uppercase">{p.profiles?.service_type}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-1 font-mono bg-gray-100 w-fit px-2 py-1 rounded">
                    <Navigation size={10} /> {p.distanceText}
                  </p>
                </div>
                <button 
                  onClick={(e) => handleRequest(p.user_id, e)}
                  className="bg-black text-white px-4 py-2 rounded-lg text-sm font-bold shadow hover:bg-gray-800"
                >
                  CHAMAR
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {userLocation ? (
        <MapInterface 
          userLocation={userLocation} 
          focusLocation={focusLocation}
          providers={filteredProviders}
          onRequest={(id: string) => handleRequest(id, { stopPropagation: () => {} })}
        />
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-gray-500">
          <p className="animate-pulse">Obtendo GPS...</p>
        </div>
      )}
    </div>
  )
}
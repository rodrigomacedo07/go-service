// app/client/page.tsx
'use client'
import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { 
  Search, User, Navigation, ChevronLeft, X, Clock, ChevronDown, ChevronUp, LocateFixed, List, Map as MapIcon,
  Star, Loader2, CheckCircle, XCircle, AlertCircle, // Ícone de alerta
  Utensils, Martini, ChefHat, UtensilsCrossed, SprayCan, DollarSign, 
  ClipboardList, Briefcase, Coffee, Fish, Pizza, Flame, Box, Car, 
  Zap, Droplets, Shield, HelpCircle
} from 'lucide-react'

const MapInterface = dynamic<any>(() => import('@/components/MapInterface'), {
  ssr: false, loading: () => <div className="h-screen w-screen bg-gray-100" />
})

const iconMap: any = {
  'Utensils': <Utensils size={24} />,
  'Martini': <Martini size={24} />,
  'ChefHat': <ChefHat size={24} />,
  'UtensilsCrossed': <UtensilsCrossed size={24} />,
  'SprayCan': <SprayCan size={24} />,
  'DollarSign': <DollarSign size={24} />,
  'ClipboardList': <ClipboardList size={24} />,
  'Briefcase': <Briefcase size={24} />,
  'Coffee': <Coffee size={24} />,
  'Fish': <Fish size={24} />,
  'Pizza': <Pizza size={24} />,
  'Flame': <Flame size={24} />,
  'Box': <Box size={24} />,
  'Car': <Car size={24} />,
  'Zap': <Zap size={24} />,
  'Droplets': <Droplets size={24} />,
  'Shield': <Shield size={24} />,
}

function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1*(Math.PI/180)) * Math.cos(lat2*(Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  const d = R * c; 
  return d < 1 ? `${Math.round(d * 1000)}m` : `${d.toFixed(1)}km`; 
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
}

export default function ClientPage() {
  const [view, setView] = useState<'home' | 'map'>('home')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchText, setSearchText] = useState('')
  
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [focusLocation, setFocusLocation] = useState<[number, number] | null>(null)
  const [focusZoom, setFocusZoom] = useState<number | undefined>(undefined) 
  const [shouldFitBounds, setShouldFitBounds] = useState(false)

  const [providers, setProviders] = useState<any[]>([]) 
  const [categories, setCategories] = useState<any[]>([]) 
  const [history, setHistory] = useState<any[]>([]) 
  const [currentUserId, setCurrentUserId] = useState<string>('')
  
  const [isListOpen, setIsListOpen] = useState(true) 
  const [showAllCategories, setShowAllCategories] = useState(false)
  
  const [mapBounds, setMapBounds] = useState<any>(null)
  const [currentMapCenter, setCurrentMapCenter] = useState<[number, number] | null>(null)
  const [currentMapZoom, setCurrentMapZoom] = useState<number>(15)
  const [returnViewState, setReturnViewState] = useState<{center: [number, number], zoom: number} | null>(null)
  
  const [selectedProvider, setSelectedProvider] = useState<any>(null)
  
  // --- NOVO: Controle Global de Pedido Ativo ---
  const [activeRequest, setActiveRequest] = useState<any>(null) // Guarda o objeto do pedido inteiro
  
  // O requestStatus agora é derivado visualmente, mas mantemos o state para feedback imediato
  const [requestStatus, setRequestStatus] = useState<'idle' | 'pending' | 'accepted' | 'rejected'>('idle')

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

    const fetchHistory = async () => {
      const { data } = await supabase.from('requests').select(`created_at, provider:provider_id (name, service_type)`).eq('client_id', id).order('created_at', { ascending: false }).limit(3)
      if (data) setHistory(data)
    }
    fetchHistory()

    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('*').order('label')
      if (data) setCategories(data)
    }
    fetchCategories()

    // Busca pedido ATIVO ao carregar (Recuperação de estado se der refresh)
    const fetchActiveRequest = async () => {
      const { data } = await supabase
        .from('requests')
        .select('*')
        .eq('client_id', id)
        .in('status', ['pending', 'accepted']) // Só interessa se estiver rodando
        .single() // Só deve ter um
      
      if (data) {
        setActiveRequest(data)
      }
    }
    fetchActiveRequest()

    fetchProviders()
  }, [router])

  const fetchProviders = async () => {
    const { data } = await supabase.from('locations').select(`user_id, lat, lng, profiles!inner(name, service_type, is_online, skills, role)`).eq('profiles.role', 'provider')
    const active = data?.filter((p: any) => p.profiles?.is_online) || []
    setProviders(active)
  }

  useEffect(() => {
    const channel = supabase.channel('map_realtime').on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, fetchProviders).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  // Listener para atualizações nos meus pedidos (Aceite/Recusa/Novo)
  useEffect(() => {
    if (!currentUserId) return
    const channel = supabase.channel('requests_status_update')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests', filter: `client_id=eq.${currentUserId}` }, (payload) => {
        
        // Se criou um novo ou atualizou
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const newData = payload.new
          
          // Se for cancelado ou finalizado, limpa o ativo
          if (newData.status === 'cancelled' || newData.status === 'finished' || newData.status === 'rejected') {
             // Só limpa se for o que estamos olhando
             if (activeRequest && activeRequest.id === newData.id) {
               setActiveRequest(null)
               setRequestStatus('idle') // Ou 'rejected' para feedback visual
               if (newData.status === 'rejected') setRequestStatus('rejected')
             }
          } else {
             // Se for pending ou accepted, atualiza o ativo
             setActiveRequest(newData)
             if (selectedProvider && newData.provider_id === selectedProvider.user_id) {
               setRequestStatus(newData.status as any)
             }
          }
        }
      }).subscribe()
      return () => { supabase.removeChannel(channel) }
  }, [currentUserId, selectedProvider, activeRequest])

  const goToMap = (categoryOrSearch: string) => {
    setSelectedCategory(categoryOrSearch)
    setShouldFitBounds(true)
    setView('map')
  }

  // --- LÓGICA DE SOLICITAÇÃO BLINDADA ---
  const handleRequest = async (providerId: string) => {
    // 1. Verifica se já existe pedido ativo
    if (activeRequest) {
      // Se for para o MESMO prestador, não faz nada (botão já deve estar desabilitado visualmente, mas protegemos aqui)
      if (activeRequest.provider_id === providerId) return;

      // Se for para OUTRO prestador, pede confirmação
      const confirm = window.confirm(`Você já tem uma solicitação pendente. Deseja cancelar a anterior e chamar este novo profissional?`)
      
      if (!confirm) return;

      // Se confirmou, cancela o anterior no banco
      await supabase.from('requests').update({ status: 'cancelled' }).eq('id', activeRequest.id)
    }

    // 2. Cria o novo pedido
    setRequestStatus('pending')
    const { data, error } = await supabase.from('requests').insert({ 
      client_id: currentUserId, 
      provider_id: providerId, 
      status: 'pending' 
    }).select().single()

    if (error) {
      alert('Erro ao enviar pedido.')
      setRequestStatus('idle')
    } else {
      setActiveRequest(data) // Define este como o novo ativo
    }
  }

  const handleRecenter = () => {
    if (userLocation) {
      setFocusLocation(userLocation)
      setFocusZoom(15)
    }
  }

  const handleMapChange = (bounds: any, center: any, zoom: number) => {
    setMapBounds(bounds)
    if (center) setCurrentMapCenter([center.lat, center.lng])
    if (zoom) setCurrentMapZoom(zoom)
  }

  const handleMarkerClick = (id: string, lat: number, lng: number) => {
    const provider = providers.find(p => p.user_id === id)
    if (provider) {
      if (currentMapCenter) setReturnViewState({ center: currentMapCenter, zoom: currentMapZoom })
      
      const dist = userLocation ? getDistanceInKm(userLocation[0], userLocation[1], lat, lng) : '...'
      setSelectedProvider({ ...provider, distanceText: dist })
      
      // --- SINCRONIZA O STATUS DO BOTÃO AO ABRIR ---
      // Se eu já tenho um pedido ativo com ESSE cara, mostre o status.
      // Se não, mostra 'idle' (pronto para pedir)
      if (activeRequest && activeRequest.provider_id === id) {
        setRequestStatus(activeRequest.status)
      } else {
        setRequestStatus('idle')
      }
      
      setFocusLocation([lat, lng])
      setFocusZoom(17)
      setIsListOpen(false)
    }
  }

  const handleListClick = (provider: any) => {
    if (currentMapCenter) setReturnViewState({ center: currentMapCenter, zoom: currentMapZoom })
    setFocusLocation([provider.lat, provider.lng])
    setFocusZoom(17)
    setSelectedProvider(provider)
    
    // Sincroniza status
    if (activeRequest && activeRequest.provider_id === provider.user_id) {
      setRequestStatus(activeRequest.status)
    } else {
      setRequestStatus('idle')
    }

    setIsListOpen(false)
  }

  const handleCloseProviderDetail = () => {
    setSelectedProvider(null)
    // Não limpamos activeRequest aqui, pois o pedido continua rodando em background!
    
    if (returnViewState) {
      setFocusLocation(returnViewState.center)
      setFocusZoom(returnViewState.zoom)
    }
    
    setTimeout(() => {
      setFocusLocation(null)
      setFocusZoom(undefined)
    }, 1000)

    setIsListOpen(true)
  }

  // ... (Filtros e Lógica de UI igual) ...
  const isCategoryAvailable = (catLabel: string) => {
    const term = catLabel.toLowerCase()
    return providers.some(p => {
      const mainType = p.profiles?.service_type?.toLowerCase() === term
      const hasSkill = p.profiles?.skills && Array.isArray(p.profiles.skills) ? p.profiles.skills.some((s: any) => s.label.toLowerCase() === term) : false
      return mainType || hasSkill
    })
  }

  const activeSearchTerm = view === 'home' ? searchText : selectedCategory

  const filteredProviders = providers.filter(p => {
    let textMatch = true
    if (activeSearchTerm) {
      const term = activeSearchTerm.toLowerCase()
      const matchesMainType = p.profiles?.service_type?.toLowerCase().includes(term)
      const matchesName = p.profiles?.name?.toLowerCase().includes(term)
      const matchesSkill = p.profiles?.skills && Array.isArray(p.profiles.skills) ? p.profiles.skills.some((s: any) => s.label.toLowerCase().includes(term)) : false
      textMatch = matchesMainType || matchesName || matchesSkill
    }
    let boundsMatch = true
    if (view === 'map' && mapBounds) {
      boundsMatch = mapBounds.contains([p.lat, p.lng])
    }
    return textMatch && boundsMatch
  }).map(p => ({
    ...p,
    distanceText: userLocation ? getDistanceInKm(userLocation[0], userLocation[1], p.lat, p.lng) : '...'
  }))

  const sortedCategories = [...categories].sort((a, b) => {
    const availA = isCategoryAvailable(a.label) ? 1 : 0
    const availB = isCategoryAvailable(b.label) ? 1 : 0
    return availB - availA
  })

  const visibleCategories = showAllCategories ? sortedCategories : sortedCategories.slice(0, 9)

  if (view === 'home') {
    return (
      <div className="min-h-screen bg-white text-black p-6 pb-20">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">GoService</h1>
            <p className="text-gray-500 text-sm">O que você precisa hoje?</p>
          </div>
          <button onClick={() => router.push('/client/profile')} className="bg-gray-100 p-3 rounded-full hover:bg-gray-200 transition-colors">
            <User size={24} />
          </button>
        </div>
        
        <div className="mb-8 relative z-50">
          <input 
            className="w-full p-4 pl-12 pr-10 bg-gray-100 rounded-xl outline-none border border-transparent focus:border-black focus:bg-white transition-all text-lg"
            placeholder="Buscar profissional..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && goToMap(searchText)}
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          {searchText && (<button onClick={() => setSearchText('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black p-1"><X size={18} /></button>)}
          {searchText && (
            <div className="absolute top-full left-0 right-0 bg-white shadow-xl rounded-xl mt-2 border border-gray-100 overflow-hidden">
               {filteredProviders.length > 0 ? (
                 <>
                   <div className="p-3 bg-gray-50 text-xs text-gray-500 font-bold border-b">{filteredProviders.length} ENCONTRADOS</div>
                   {filteredProviders.slice(0, 3).map(p => (
                     <button key={p.user_id} onClick={() => goToMap(searchText)} className="w-full text-left p-4 hover:bg-gray-50 border-b last:border-0 flex justify-between items-center">
                       <span>{p.profiles.name}</span>
                       <span className="text-xs bg-black text-white px-2 py-1 rounded">{p.profiles.service_type}</span>
                     </button>
                   ))}
                   <button onClick={() => goToMap(searchText)} className="w-full p-3 text-center text-blue-600 font-bold text-sm hover:bg-gray-50">Ver todos</button>
                 </>
               ) : (<div className="p-4 text-center text-gray-500">Nenhum profissional encontrado.</div>)}
            </div>
          )}
        </div>

        {history.length > 0 && (
          <div className="mb-8">
            <h2 className="font-bold text-gray-800 text-xs uppercase mb-4">Últimos serviços</h2>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {history.map((item, idx) => (
                <button key={idx} onClick={() => goToMap(item.provider?.service_type || '')} className="min-w-[130px] bg-white border border-gray-100 shadow-sm rounded-xl p-3 flex flex-col hover:border-black transition-all">
                  <div className="flex justify-between items-start w-full mb-2"><div className="bg-gray-100 p-1.5 rounded-lg text-black"><Clock size={16}/></div><span className="text-[10px] text-gray-400 font-medium pt-1">{formatDate(item.created_at)}</span></div>
                  <span className="font-bold text-sm text-left leading-tight w-full mb-0.5">{item.provider?.service_type || 'Serviço'}</span>
                  <span className="text-xs text-gray-500 truncate w-full text-left">{item.provider?.name?.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        
        <div>
          <h2 className="font-bold text-gray-800 text-xs uppercase mb-4">Categorias</h2>
          <div className="grid grid-cols-3 gap-3">
            {visibleCategories.map(cat => {
              const isAvailable = isCategoryAvailable(cat.label)
              return (
                <button key={cat.id} disabled={!isAvailable} onClick={() => goToMap(cat.label)} className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all shadow-sm relative overflow-hidden p-2 ${isAvailable ? 'bg-gray-100 border-gray-100 hover:border-black hover:shadow-md hover:bg-white' : 'bg-gray-50 border-transparent opacity-40 grayscale cursor-not-allowed'}`}>
                  <div className={`${isAvailable ? 'text-black' : 'text-gray-400'}`}>{iconMap[cat.icon_key] ? iconMap[cat.icon_key] : <HelpCircle size={24} />}</div>
                  <span className="font-semibold text-[11px] text-center leading-tight">{cat.label}</span>
                </button>
              )
            })}
          </div>
          <button onClick={() => setShowAllCategories(!showAllCategories)} className="w-full mt-6 py-3 text-xs font-bold text-gray-500 hover:text-black flex items-center justify-center gap-1 bg-gray-50 rounded-xl transition-colors">{showAllCategories ? <>Ver menos <ChevronUp size={14} /></> : <>Ver todas as categorias <ChevronDown size={14} /></>}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen w-screen relative bg-gray-100 overflow-hidden">
      {!selectedProvider && (
        <div className="absolute top-4 left-4 z-[1001]">
          <button onClick={() => setView('home')} className="bg-white p-3 rounded-full shadow-lg text-black"><ChevronLeft /></button>
        </div>
      )}

      {!selectedProvider && (
        <div className="absolute top-16 left-4 right-4 z-[1000] flex flex-col gap-2 max-h-[60vh]">
          <div className="bg-white p-2 rounded-xl shadow-xl flex items-center gap-2 border border-gray-100">
            <div className="pl-2"><Search size={20} className="text-gray-400" /></div>
            <input className="w-full outline-none text-black h-10" value={selectedCategory} placeholder="Filtrar nesta área..." onChange={(e) => { setSelectedCategory(e.target.value); setIsListOpen(true) }} onClick={() => setIsListOpen(true)}/>
            {selectedCategory && (<button onClick={() => { setSelectedCategory(''); setIsListOpen(true) }} className="p-2"><X size={16} className="text-gray-400"/></button>)}
            <div className="w-px h-6 bg-gray-200"></div>
            <button onClick={() => setIsListOpen(!isListOpen)} className={`p-2 rounded-lg transition-all ${isListOpen ? 'bg-black text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>{isListOpen ? <MapIcon size={20} /> : <List size={20} />}</button>
          </div>
          {isListOpen && (
            <div className="bg-white rounded-xl shadow-xl overflow-y-auto border border-gray-100 scrollbar-hide animate-in fade-in slide-in-from-top-2">
              <div className="p-3 bg-gray-50 text-xs text-gray-500 font-bold border-b flex justify-between items-center">
                <span>{filteredProviders.length} ENCONTRADOS NA ÁREA</span>
                <button onClick={() => setIsListOpen(false)} className="text-blue-600 font-bold text-xs">FECHAR LISTA</button>
              </div>
              {filteredProviders.length > 0 ? (
                filteredProviders.map((p) => (
                  <div key={p.user_id} onClick={() => handleListClick(p)} className="p-4 border-b last:border-b-0 flex justify-between items-center hover:bg-gray-50 cursor-pointer">
                    <div>
                      <h3 className="font-bold text-black flex items-center gap-2"><User size={16} /> {p.profiles?.name}</h3>
                      <div className="flex text-yellow-500 text-xs">★★★★★</div>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1 font-mono bg-gray-100 w-fit px-2 py-1 rounded"><Navigation size={10} /> {p.distanceText}</p>
                    </div>
                    <button className="bg-black text-white px-4 py-2 rounded-lg text-sm font-bold shadow hover:bg-gray-800">VER</button>
                  </div>
                ))
              ) : (<div className="p-6 text-center text-gray-500 text-sm">Ninguém encontrado nesta área.</div>)}
            </div>
          )}
        </div>
      )}

      {userLocation && !selectedProvider && (
        <button onClick={handleRecenter} className="absolute bottom-6 right-6 bg-white text-black p-4 rounded-full shadow-xl z-[1000] hover:bg-gray-50 border border-gray-100 active:scale-95 transition-transform"><LocateFixed size={24} /></button>
      )}

      {userLocation ? (
        <MapInterface 
          userLocation={userLocation} 
          focusLocation={focusLocation}
          focusZoom={focusZoom}
          fitBoundsOnLoad={shouldFitBounds}
          points={filteredProviders} 
          onMapChange={handleMapChange}
          onMarkerClick={handleMarkerClick}
        />
      ) : (<div className="h-full flex flex-col items-center justify-center text-gray-500"><p className="animate-pulse">Obtendo GPS...</p></div>)}

      {selectedProvider && (
        <div className="fixed bottom-0 left-0 right-0 z-[2000]">
          <div className="fixed inset-0 bg-black/20" onClick={handleCloseProviderDetail} />
          <div className="bg-white rounded-t-3xl shadow-[0_-5px_30px_rgba(0,0,0,0.15)] p-6 relative animate-in slide-in-from-bottom duration-300">
            <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6" />
            <button onClick={handleCloseProviderDetail} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full text-gray-500"><X size={20} /></button>
            <div className="flex gap-4 items-start mb-6">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center border-2 border-white shadow-md"><User size={32} className="text-gray-400" /></div>
              <div>
                <h2 className="text-2xl font-bold text-black leading-tight">{selectedProvider.profiles.name}</h2>
                <p className="text-blue-600 font-bold uppercase text-sm mt-1">{selectedProvider.profiles.service_type}</p>
                <div className="flex items-center gap-3 mt-2 text-sm text-gray-500"><span className="flex items-center gap-1"><Star size={14} className="fill-yellow-400 text-yellow-400"/> 5.0</span><span className="flex items-center gap-1"><Navigation size={14}/> {selectedProvider.distanceText}</span></div>
              </div>
            </div>
            {selectedProvider.profiles.skills && Array.isArray(selectedProvider.profiles.skills) && (
              <div className="flex flex-wrap gap-2 mb-8">
                {selectedProvider.profiles.skills.map((s: any) => (<span key={s.id} className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-semibold text-gray-600">{s.label}</span>))}
              </div>
            )}
            
            {/* BOTÃO COM LÓGICA DE BLOQUEIO */}
            <button 
              onClick={() => handleRequest(selectedProvider.user_id)}
              // O botão só fica desabilitado se estiver pending/accepted com ESSE MESMO provider
              disabled={requestStatus === 'pending' || requestStatus === 'accepted'}
              className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all 
                ${requestStatus === 'idle' || (activeRequest && activeRequest.provider_id !== selectedProvider.user_id) ? 'bg-black text-white hover:bg-gray-900 active:scale-[0.98]' : ''}
                ${requestStatus === 'pending' && activeRequest?.provider_id === selectedProvider.user_id ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}
                ${requestStatus === 'accepted' ? 'bg-green-600 text-white cursor-default' : ''}
                ${requestStatus === 'rejected' ? 'bg-red-600 text-white' : ''}
              `}
            >
              {/* Texto varia. Se for outro provider, avisa que vai trocar */}
              {activeRequest && activeRequest.provider_id !== selectedProvider.user_id ? (
                <>
                  <AlertCircle size={24} /> TROCAR PARA ESTE PROFISSIONAL
                </>
              ) : (
                <>
                  {requestStatus === 'idle' && 'SOLICITAR SERVIÇO'}
                  {requestStatus === 'pending' && (<><Loader2 size={24} className="animate-spin" /> AGUARDANDO ACEITE...</>)}
                  {requestStatus === 'accepted' && (<><CheckCircle size={24} /> PEDIDO ACEITO!</>)}
                  {requestStatus === 'rejected' && (<><XCircle size={24} /> RECUSADO - TENTAR OUTRO</>)}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
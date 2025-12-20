// app/provider/profile/page.tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { 
  ChevronLeft, LogOut, Check, Star, Save,
  Utensils, Martini, ChefHat, UtensilsCrossed, SprayCan, DollarSign, 
  ClipboardList, Briefcase, Coffee, Fish, Pizza, Flame, Box, Car, 
  Zap, Droplets, Shield, HelpCircle
} from 'lucide-react'

// --- MÁSCARAS ---
const maskCPF = (value: string) => value.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1')
const maskPhone = (value: string) => value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1')

const iconMap: any = {
  'Utensils': <Utensils size={24} />, 'Martini': <Martini size={24} />, 'ChefHat': <ChefHat size={24} />, 'UtensilsCrossed': <UtensilsCrossed size={24} />, 'SprayCan': <SprayCan size={24} />, 'DollarSign': <DollarSign size={24} />, 'ClipboardList': <ClipboardList size={24} />, 'Briefcase': <Briefcase size={24} />, 'Coffee': <Coffee size={24} />, 'Fish': <Fish size={24} />, 'Pizza': <Pizza size={24} />, 'Flame': <Flame size={24} />, 'Box': <Box size={24} />, 'Car': <Car size={24} />, 'Zap': <Zap size={24} />, 'Droplets': <Droplets size={24} />, 'Shield': <Shield size={24} />,
}

const ALL_CATEGORIES = [
  { id: 'garcom', label: 'Garçom', icon_key: 'Utensils' },
  { id: 'barman', label: 'Barman', icon_key: 'Martini' },
  { id: 'cozinheiro', label: 'Cozinheiro', icon_key: 'ChefHat' },
  { id: 'ajudante_cozinha', label: 'Ajudante', icon_key: 'UtensilsCrossed' },
  { id: 'sushiman', label: 'Sushiman', icon_key: 'Fish' },
  { id: 'pizzaiolo', label: 'Pizzaiolo', icon_key: 'Pizza' },
  { id: 'chapeiro', label: 'Chapeiro', icon_key: 'Flame' },
  { id: 'cumim', label: 'Cumim', icon_key: 'Coffee' },
  { id: 'asg', label: 'Aux. Serviços', icon_key: 'SprayCan' },
  { id: 'hostess', label: 'Hostess', icon_key: 'ClipboardList' },
  { id: 'caixa', label: 'Caixa', icon_key: 'DollarSign' },
  { id: 'gerente', label: 'Gerente', icon_key: 'Briefcase' },
  { id: 'estoquista', label: 'Estoquista', icon_key: 'Box' },
  { id: 'motorista', label: 'Motorista', icon_key: 'Car' },
  { id: 'seguranca', label: 'Segurança', icon_key: 'Shield' },
  { id: 'eletricista', label: 'Eletricista', icon_key: 'Zap' },
  { id: 'encanador', label: 'Encanador', icon_key: 'Droplets' },
]

export default function ProviderProfile() {
  const [name, setName] = useState('')
  const [cpf, setCpf] = useState('')
  const [phone, setPhone] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const fetchProfile = async () => {
      const id = localStorage.getItem('goservice_id')
      if (!id) return router.push('/')

      const { data } = await supabase.from('profiles').select('*').eq('id', id).single()
      if (data) {
        setName(data.name || '')
        if (data.document_id) setCpf(maskCPF(data.document_id))
        if (data.phone) setPhone(maskPhone(data.phone))
        if (data.skills && Array.isArray(data.skills)) setSelectedSkills(data.skills)
      }
      setLoading(false)
    }
    fetchProfile()
  }, [router])

  // Lógica de Toggle (Só adiciona/remove)
  const toggleSkill = (cat: any) => {
    const exists = selectedSkills.find(s => s.id === cat.id)
    if (exists) {
      setSelectedSkills(selectedSkills.filter(s => s.id !== cat.id))
    } else {
      if (selectedSkills.length >= 4) return alert('Selecione no máximo 4 especialidades.')
      setSelectedSkills([...selectedSkills, { ...cat, stars: 3 }]) 
    }
  }

  // Lógica de Estrelas (Agora separada)
  const setStars = (id: string, stars: number) => {
    setSelectedSkills(selectedSkills.map(s => s.id === id ? { ...s, stars } : s))
  }

  const handleUpdate = async () => {
    setSaving(true)
    const id = localStorage.getItem('goservice_id')
    const cleanCpf = cpf.replace(/\D/g, '')
    const cleanPhone = phone.replace(/\D/g, '')

    const { data: existing } = await supabase.from('profiles').select('id').eq('document_id', cleanCpf).neq('id', id!).single()

    if (existing) {
      setSaving(false)
      return alert('Erro: CPF em uso por outra conta.')
    }
    
    const { error } = await supabase.from('profiles').update({
      name,
      document_id: cleanCpf,
      phone: cleanPhone,
      skills: selectedSkills,
      service_type: selectedSkills.length > 0 ? selectedSkills[0].label : null
    }).eq('id', id!)

    if (!error) alert('Perfil atualizado com sucesso!')
    else alert('Erro ao atualizar.')
    
    setSaving(false)
  }

  const handleLogout = () => {
    if (window.confirm("Deseja realmente sair?")) {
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
          
        </div>

        <hr className="border-gray-100" />

        {/* SELEÇÃO (GRID) */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <label className="block font-bold text-sm">O que você faz?</label>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded-full font-bold text-gray-500">{selectedSkills.length}/4</span>
          </div>
          
          <div className="grid grid-cols-3 gap-3">
            {ALL_CATEGORIES.map(cat => {
              const isSelected = !!selectedSkills.find(s => s.id === cat.id)
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleSkill(cat)}
                  className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all relative overflow-hidden p-1
                    ${isSelected ? 'bg-black border-black text-white shadow-lg' : 'bg-gray-50 border-transparent text-gray-400 hover:bg-gray-100'}`}
                >
                  <div className={isSelected ? 'text-white' : 'text-gray-400'}>
                    {iconMap[cat.icon_key] || <HelpCircle size={20} />}
                  </div>
                  <span className="font-semibold text-[10px] text-center leading-tight">{cat.label}</span>
                  {isSelected && <div className="absolute top-2 right-2 bg-white text-black rounded-full p-0.5"><Check size={8} strokeWidth={4} /></div>}
                </button>
              )
            })}
          </div>
        </div>

        {/* AVALIAÇÃO DE NÍVEL (LISTA) - AQUI ESTÁ A MUDANÇA UX */}
        {selectedSkills.length > 0 && (
          <div className="animate-in slide-in-from-bottom fade-in duration-500">
            <label className="block font-bold text-sm mb-4">Qual seu nível de experiência?</label>
            <div className="space-y-3">
              {selectedSkills.map(skill => (
                <div key={skill.id} className="bg-gray-50 border border-gray-100 p-4 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white p-2 rounded-lg text-black border border-gray-100 shadow-sm">
                      {iconMap[skill.icon_key] || <HelpCircle size={18} />}
                    </div>
                    <span className="font-bold text-sm">{skill.label}</span>
                  </div>
                  
                  <div className="flex gap-1">
                    {[1,2,3,4,5].map(star => (
                      <button 
                        key={star} 
                        onClick={() => setStars(skill.id, star)}
                        className="p-1 active:scale-110 transition-transform"
                      >
                        <Star 
                          size={24} // Estrelas grandes e fáceis de tocar
                          fill={star <= skill.stars ? "#FACC15" : "transparent"} 
                          className={`${star <= skill.stars ? 'text-yellow-400' : 'text-gray-300'}`} 
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 space-y-4">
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
  )
}
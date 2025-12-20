// app/setup-provider/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { 
  Star, ChevronLeft, ChevronRight, Check,
  Utensils, Martini, ChefHat, UtensilsCrossed, SprayCan, DollarSign, 
  ClipboardList, Briefcase, Coffee, Fish, Pizza, Flame, Box, Car, 
  Zap, Droplets, Shield, HelpCircle
} from 'lucide-react'

// Funções de Máscara (Mesmas do Cliente)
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

const ALL_CATEGORIES = [
  { id: 'garcom', label: 'Garçom', icon_key: 'Utensils' },
  { id: 'barman', label: 'Barman', icon_key: 'Martini' },
  { id: 'cozinheiro', label: 'Cozinheiro', icon_key: 'ChefHat' },
  { id: 'ajudante_cozinha', label: 'Ajudante de Cozinha', icon_key: 'UtensilsCrossed' },
  { id: 'sushiman', label: 'Sushiman', icon_key: 'Fish' },
  { id: 'pizzaiolo', label: 'Pizzaiolo', icon_key: 'Pizza' },
  { id: 'chapeiro', label: 'Chapeiro', icon_key: 'Flame' },
  { id: 'cumim', label: 'Cumim', icon_key: 'Coffee' },
  { id: 'asg', label: 'Aux. Serviços Gerais', icon_key: 'SprayCan' },
  { id: 'hostess', label: 'Hostess', icon_key: 'ClipboardList' },
  { id: 'caixa', label: 'Caixa', icon_key: 'DollarSign' },
  { id: 'gerente', label: 'Gerente', icon_key: 'Briefcase' },
  { id: 'estoquista', label: 'Estoquista', icon_key: 'Box' },
  { id: 'motorista', label: 'Motorista', icon_key: 'Car' },
  { id: 'seguranca', label: 'Segurança', icon_key: 'Shield' },
  { id: 'eletricista', label: 'Eletricista', icon_key: 'Zap' },
  { id: 'encanador', label: 'Encanador', icon_key: 'Droplets' },
]

export default function SetupProvider() {
  const [name, setName] = useState('')
  const [cpf, setCpf] = useState('')
  const [phone, setPhone] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<any[]>([])
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const toggleSkill = (cat: any) => {
    const exists = selectedSkills.find(s => s.id === cat.id)
    if (exists) {
      setSelectedSkills(selectedSkills.filter(s => s.id !== cat.id))
    } else {
      if (selectedSkills.length >= 4) return alert('Selecione no máximo 4 especialidades.')
      setSelectedSkills([...selectedSkills, { ...cat, stars: 3 }]) 
    }
  }

  const setStars = (id: string, stars: number) => {
    setSelectedSkills(selectedSkills.map(s => s.id === id ? { ...s, stars } : s))
  }

  const handleNextStep = () => {
    if (!name || !cpf || !phone) return alert('Preencha todos os dados pessoais.')
    if (selectedSkills.length === 0) return alert('Selecione ao menos uma especialidade.')
    setStep(2)
  }

  const handleFinish = async () => {
    setLoading(true)
    const id = crypto.randomUUID()
    const cleanCpf = cpf.replace(/\D/g, '')
    const cleanPhone = phone.replace(/\D/g, '')
    
    // Verifica duplicidade
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('id')
      .eq('document_id', cleanCpf)
      .single()

    if (existingUser) {
      setLoading(false)
      return alert('Este CPF já está cadastrado.')
    }

    // Salva no Supabase
    const { error } = await supabase.from('profiles').insert({
      id,
      name,
      document_id: cleanCpf,
      phone: cleanPhone,
      role: 'provider',
      service_type: selectedSkills[0].label, 
      skills: selectedSkills,
      is_online: false
    })

    if (!error) {
      localStorage.setItem('goservice_id', id)
      localStorage.setItem('goservice_role', 'provider')
      router.push('/provider')
    } else {
      console.error(error)
      alert('Erro ao salvar cadastro.')
    }
    setLoading(false)
  }

  const handleBack = () => {
    if (step === 2) {
      setStep(1) 
    } else {
      router.back() 
    }
  }

  return (
    <div className="min-h-screen bg-white text-black p-6 flex flex-col">
      
      {/* HEADER */}
      <div className="mb-6">
        <button 
          onClick={handleBack} 
          className="mb-4 p-2 bg-gray-100 rounded-full w-fit hover:bg-gray-200 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-3xl font-extrabold tracking-tight">Cadastrar Profissional</h1>
        <p className="text-gray-500 text-sm mt-1">
          {step === 1 ? 'Preencha seus dados e especialidades.' : 'Qual sua experiência?'}
        </p>
      </div>

      {/* PASSO 1: DADOS E SELEÇÃO */}
      {step === 1 && (
        <div className="flex-1 flex flex-col gap-5 animate-in slide-in-from-right">
          
          {/* Dados Pessoais */}
          <div className="flex-1 flex flex-col gap-5">
            <div>
              <label className="block font-bold mb-2 text-sm">Nome Completo</label>
              <input 
                value={name} onChange={e => setName(e.target.value)}
                className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black focus:bg-white transition-all text-lg"
                placeholder="Ex: João Silva"
              />
            </div>

            <div>
              <label className="block font-bold mb-2 text-sm">CPF</label>
              <input 
                value={cpf} onChange={e => setCpf(maskCPF(e.target.value))}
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
                value={phone} onChange={e => setPhone(maskPhone(e.target.value))}
                className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-black focus:bg-white transition-all text-lg"
                placeholder="(21) 99999-9999"
                type="text"
                inputMode="tel"
                maxLength={15}
              />
            </div>
          </div>
          
          {/* Seleção de Categorias */}
          <div className="flex-1 mt-4">
            <div className="flex justify-between items-center mb-4">
              <label className="block font-bold text-sm">O que você faz?</label>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded-full font-bold text-gray-500">
                {selectedSkills.length}/4
              </span>
            </div>
            
            <div className="grid grid-cols-3 gap-3 pb-24">
              {ALL_CATEGORIES.map(cat => {
                const isSelected = selectedSkills.find(s => s.id === cat.id)
                return (
                  <button
                    key={cat.id}
                    onClick={() => toggleSkill(cat)}
                    className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all shadow-sm relative overflow-hidden p-2
                      ${isSelected 
                        ? 'bg-black border-black text-white shadow-lg scale-[1.02]' 
                        : 'bg-gray-50 border-transparent text-gray-400 hover:bg-gray-100'
                      }`}
                  >
                    <div className={isSelected ? 'text-white' : 'text-gray-400'}>
                      {iconMap[cat.icon_key] || <HelpCircle size={24} />}
                    </div>
                    <span className="font-semibold text-[10px] text-center leading-tight">
                      {cat.label}
                    </span>
                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-white text-black rounded-full p-0.5">
                        <Check size={10} strokeWidth={4} />
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
          
          {/* Botão Flutuante */}
          <div className="fixed bottom-6 left-6 right-6 bg-white/80 backdrop-blur-sm pt-2">
            <button 
              onClick={handleNextStep}
              className="w-full bg-black text-white p-4 rounded-xl font-bold text-lg shadow-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
            >
              Continuar <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}

      {/* PASSO 2: AVALIAÇÃO (Mantido igual) */}
      {step === 2 && (
        <div className="flex-1 flex flex-col animate-in slide-in-from-right pb-6">
          <div className="space-y-4 flex-1 overflow-y-auto pb-20">
            {selectedSkills.map(skill => (
              <div key={skill.id} className="bg-white border border-gray-100 shadow-sm p-5 rounded-2xl">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-gray-100 p-2 rounded-lg text-black">
                    {iconMap[skill.icon_key]}
                  </div>
                  <span className="font-bold text-lg">{skill.label}</span>
                </div>
                
                <div className="flex justify-between px-2">
                  {[1,2,3,4,5].map(star => (
                    <button 
                      key={star} 
                      onClick={() => setStars(skill.id, star)}
                      className="transition-transform active:scale-125"
                    >
                      <Star 
                        size={36} 
                        fill={star <= skill.stars ? "#FACC15" : "transparent"} 
                        className={`${star <= skill.stars ? 'text-yellow-400' : 'text-gray-200'}`} 
                      />
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs text-gray-400 mt-2 font-mono">
                  Nível: {skill.stars}/5
                </p>
              </div>
            ))}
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
      )}
    </div>
  )
}
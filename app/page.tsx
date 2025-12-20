// app/page.tsx
'use client'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-white text-black">
      <div className="w-full max-w-sm text-center mb-10">
        <h1 className="text-4xl font-extrabold mb-2 tracking-tighter">GoService</h1>
        <p className="text-gray-400">Praticidade em 3 cliques.</p>
      </div>
      
      <div className="w-full max-w-sm space-y-4">
        <button
          onClick={() => router.push('/login-client')} // Agora vai para o Login/Lista
          className="w-full p-6 rounded-2xl bg-black text-white font-bold text-xl shadow-xl hover:scale-[1.02] transition-transform flex items-center justify-between"
        >
          <span>Preciso de Ajuda</span>
          <span>→</span>
        </button>

        <button
          onClick={() => router.push('/login-provider')}
          className="w-full p-6 rounded-2xl border-2 border-gray-100 text-gray-600 font-bold text-xl hover:bg-gray-50 transition-colors flex items-center justify-between"
        >
          <span>Sou Profissional</span>
          <span>💼</span>
        </button>
      </div>
    </div>
  )
}
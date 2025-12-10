// components/MapInterface.tsx
'use client'

import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useEffect } from 'react'

// --- CORREÇÃO DOS ÍCONES ---
// Usando links diretos do GitHub (Raw) que são mais estáveis para demo
const blueIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const redIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Componente para Mover o Mapa Suavemente (Animação)
function FlyToLocation({ coords }: { coords: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, 17, { // Zoom 17 (bem perto)
        duration: 1.5 // Animação de 1.5 segundos
      });
    }
  }, [coords, map]);
  return null;
}

// Centraliza na primeira vez
function InitialCenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]); // Só roda se o center inicial mudar
  return null;
}

interface MapProps {
  userLocation: [number, number];
  focusLocation: [number, number] | null; // Nova prop
  providers: any[];
  onRequest: (providerId: string) => void;
}

export default function MapInterface({ userLocation, focusLocation, providers, onRequest }: MapProps) {
  return (
    <MapContainer 
      center={userLocation} 
      zoom={15} 
      style={{ height: '100%', width: '100%' }}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; OSM'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <InitialCenter center={userLocation} />
      <FlyToLocation coords={focusLocation} />

      {/* Você */}
      <Marker position={userLocation} icon={blueIcon}>
        <Popup>Você está aqui</Popup>
      </Marker>

      {/* Profissionais */}
      {providers.map((provider) => (
        <Marker 
          key={provider.user_id} 
          position={[provider.lat, provider.lng]}
          icon={redIcon}
        >
          <Popup>
            <div className="text-center min-w-[150px]">
              <h3 className="font-bold text-lg">{provider.profiles?.name}</h3>
              <p className="text-sm font-semibold text-blue-600 mb-2 uppercase">{provider.profiles?.service_type}</p>
              <button 
                onClick={() => onRequest(provider.user_id)}
                className="bg-black text-white px-4 py-2 rounded font-bold w-full hover:bg-gray-800"
              >
                CHAMAR
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
// components/MapInterface.tsx
'use client'

import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useEffect, useRef } from 'react'

// Ícones Seguros
const safeIconUrl = 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png';
const safeShadowUrl = 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png';

const blueIcon = L.icon({
  iconUrl: safeIconUrl,
  shadowUrl: safeShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
  className: 'marker-blue' 
});

const redIcon = L.icon({ 
  iconUrl: safeIconUrl, 
  shadowUrl: safeShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
  className: 'marker-red'
});

// 1. OUVINTE DE EVENTOS (Agora retorna o ZOOM também)
function MapEventHandler({ onMapChange }: { onMapChange?: (bounds: any, center: any, zoom: number) => void }) {
  const map = useMapEvents({
    moveend: () => { if (onMapChange) onMapChange(map.getBounds(), map.getCenter(), map.getZoom()) },
    load: () => { if (onMapChange) onMapChange(map.getBounds(), map.getCenter(), map.getZoom()) }
  })
  return null
}

// 2. CONTROLE DE VOO (Aceita Zoom opcional)
function FlyToLocation({ coords, zoom }: { coords: [number, number] | null, zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      // Se tiver zoom definido, usa ele. Se não, usa 16 como padrão de "foco em pessoa".
      const targetZoom = zoom || 16; 
      map.flyTo(coords, targetZoom, { duration: 1.0, easeLinearity: 0.5 });
    }
  }, [coords, zoom, map]);
  return null;
}

// 3. ENQUADRAMENTO AUTOMÁTICO (NOVO)
// Isso faz o mapa "abraçar" todos os pontos encontrados na busca inicial
function AutoFitBounds({ points, shouldFit }: { points: any[], shouldFit: boolean }) {
  const map = useMap();
  const hasFitted = useRef(false);

  useEffect(() => {
    if (shouldFit && points.length > 0 && !hasFitted.current) {
      const group = L.featureGroup(
        points.map(p => L.marker([p.lat, p.lng]))
      );
      const bounds = group.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
        hasFitted.current = true; // Garante que só faz isso na primeira vez da busca
      }
    }
    // Resetar o ref se a lista mudar drasticamente (opcional, aqui mantemos simples)
  }, [points, shouldFit, map]);

  return null;
}

function InitialCenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

interface MapProps {
  userLocation: [number, number];
  focusLocation?: [number, number] | null;
  focusZoom?: number; // Novo: Zoom específico
  points: any[]; 
  onMarkerClick?: (id: string, lat: number, lng: number) => void;
  onMapChange?: (bounds: any, center: any, zoom: number) => void;
  fitBoundsOnLoad?: boolean; // Novo: Se deve enquadrar todos
  viewMode?: 'client' | 'provider';
}

export default function MapInterface({ 
  userLocation, 
  focusLocation,
  focusZoom,
  points, 
  onMarkerClick,
  onMapChange,
  fitBoundsOnLoad = false,
  viewMode = 'client' 
}: MapProps) {
  
  const myIcon = blueIcon 
  const otherIcon = blueIcon 

  return (
    <MapContainer 
      center={userLocation} 
      zoom={15} 
      style={{ height: '100%', width: '100%' }}
      zoomControl={false}
    >
      <TileLayer attribution='&copy; OSM' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      
      <InitialCenter center={userLocation} />
      
      {/* Componente que voa para um ponto específico */}
      <FlyToLocation coords={focusLocation || null} zoom={focusZoom} />
      
      {/* Componente que enquadra todos os pontos (Busca Inicial) */}
      <AutoFitBounds points={points} shouldFit={fitBoundsOnLoad && !focusLocation} />
      
      <MapEventHandler onMapChange={onMapChange} />

      <Marker position={userLocation} icon={myIcon} />

      {(points || []).map((point) => (
        <Marker 
          key={point.user_id} 
          position={[point.lat, point.lng]}
          icon={otherIcon}
          eventHandlers={{
            click: () => {
              if (onMarkerClick) onMarkerClick(point.user_id, point.lat, point.lng)
            }
          }}
        />
      ))}
    </MapContainer>
  )
}
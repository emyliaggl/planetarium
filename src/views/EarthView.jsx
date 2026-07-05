import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { OCEANS } from '../data/oceans'
import OceanTooltip from '../components/OceanTooltip'

// ============================================================================
// Vue Terre : carte interactive Leaflet (thème sombre via CSS) avec 5 zones
// océaniques interactives. Survol -> info-bulle riche ; clic -> panneau latéral.
// ============================================================================

export default function EarthView({ onBack }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const circlesRef = useRef([])
  const [activeOcean, setActiveOcean] = useState(null)
  const [hoverOcean, setHoverOcean] = useState(null)
  const [mapReady, setMapReady] = useState(false)

  // ---- Init carte ----
  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return

    const map = L.map(mapRef.current, {
      center: [20, 0],
      zoom: 2,
      minZoom: 2,
      maxZoom: 7,
      worldCopyJump: true,
      zoomControl: true,
      attributionControl: true,
    })

    // Fond de carte (CARTO dark)
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> · &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      },
    ).addTo(map)

    mapInstance.current = map
    // petite attente pour le rendu des tuiles
    setTimeout(() => setMapReady(true), 300)

    return () => {
      map.remove()
      mapInstance.current = null
      circlesRef.current = []
    }
  }, [])

  // ---- Ajout des cercles océaniques ----
  useEffect(() => {
    const map = mapInstance.current
    if (!map) return

    circlesRef.current.forEach((c) => c.remove())
    circlesRef.current = []

    OCEANS.forEach((ocean) => {
      const circle = L.circle(ocean.center, {
        radius: ocean.radiusDeg * 111000, // ~deg -> km
        color: ocean.color,
        weight: 2,
        fillColor: ocean.color,
        fillOpacity: 0.18,
        dashArray: '6 6',
        className: 'ocean-zone',
      }).addTo(map)

      circle.bindTooltip(
        `<div class="text-sm font-semibold" style="color:${ocean.color}">${ocean.name}</div>`,
        { permanent: false, direction: 'top', offset: [0, -5], className: 'leaflet-ocean-mini' },
      )

      circle.on('mouseover', () => {
        circle.setStyle({ fillOpacity: 0.4, weight: 3 })
        setHoverOcean(ocean)
      })
      circle.on('mouseout', () => {
        circle.setStyle({ fillOpacity: 0.18, weight: 2 })
        setHoverOcean(null)
      })
      circle.on('click', () => setActiveOcean(ocean))

      // marqueur central cliquable (icône goutte d'eau)
      const icon = L.divIcon({
        className: '',
        html: `<div class="ocean-marker" style="--c:${ocean.color}"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      })
      const marker = L.marker(ocean.center, { icon }).addTo(map)
      marker.on('click', () => setActiveOcean(ocean))
      marker.on('mouseover', () => setHoverOcean(ocean))
      marker.on('mouseout', () => setHoverOcean(null))
      circlesRef.current.push(circle, marker)
    })
  }, [mapReady])

  return (
    <div className="relative w-full h-full animate-fade-in">
      {/* Header flottant */}
      <div className="absolute top-4 left-4 z-[1000] flex items-center gap-3">
        <button onClick={onBack} className="btn-ghost glass">
          ← Système solaire
        </button>
        <div className="hidden sm:block glass rounded-full px-4 py-2">
          <span className="text-gradient font-display font-semibold">🌍 Vue Terre</span>
          <span className="text-gray-400 text-sm ml-2">· Explorez les 5 océans</span>
        </div>
      </div>

      {/* Légende */}
      <div className="absolute bottom-6 left-4 z-[1000] glass rounded-2xl p-3 hidden sm:block">
        <div className="text-xs uppercase tracking-wider text-gray-400 mb-2">Les 5 océans</div>
        <div className="flex flex-col gap-1.5">
          {OCEANS.map((o) => (
            <button
              key={o.id}
              onClick={() => {
                setActiveOcean(o)
                mapInstance.current?.flyTo(o.center, 3, { duration: 1.2 })
              }}
              className="flex items-center gap-2 text-sm text-left hover:bg-white/5 rounded-lg px-2 py-1 transition"
            >
              <span className="w-3 h-3 rounded-full" style={{ background: o.color }} />
              <span className="text-gray-200">{o.shortName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Carte */}
      <div ref={mapRef} className="absolute inset-0 z-0" />

      {/* Info-bulle flottante riche au survol */}
      {hoverOcean && !activeOcean && (
        <div className="absolute bottom-6 right-4 z-[1000] max-w-xs animate-scale-in">
          <OceanTooltip ocean={hoverOcean} compact />
        </div>
      )}

      {/* Panneau latéral détaillé au clic */}
      {activeOcean && (
        <div className="absolute top-0 right-0 h-full w-full sm:w-[380px] z-[1100] p-4 animate-fade-in">
          <div className="glass-strong rounded-3xl h-full overflow-y-auto p-6 relative">
            <button
              onClick={() => setActiveOcean(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full glass flex items-center justify-center hover:bg-white/10"
            >
              ✕
            </button>
            <OceanTooltip ocean={activeOcean} expanded />
          </div>
        </div>
      )}
    </div>
  )
}

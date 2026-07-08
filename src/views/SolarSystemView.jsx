import { useState } from 'react'
import SolarSystem3D from '../components/SolarSystem3D'
import PlanetModal from '../components/PlanetModal'
import ControlPanel from '../components/ControlPanel'
import { getPlanetById } from '../data/planets'

// ============================================================================
// Vue 1 : Système solaire. Gère la sélection d'une planète et les transitions :
//   - onZoomEarth(planet)     : vers la carte des océans (Terre uniquement)
//   - onEnterSurface(planet)  : vers le niveau FPS de combat (toutes planètes)
// ============================================================================

export default function SolarSystemView({ onZoomEarth, onEnterSurface }) {
  const [selected, setSelected] = useState(null)
  const [speed, setSpeed] = useState(1)
  const [showOrbits, setShowOrbits] = useState(true)
  const [paused, setPaused] = useState(false)

  const selectedPlanet = selected ? getPlanetById(selected) : null

  return (
    <div className="relative w-full h-full">
      <SolarSystem3D
        onSelectPlanet={setSelected}
        selectedId={selected}
        speed={paused ? 0 : speed}
        showOrbits={showOrbits}
      />

      {/* Titre flottant */}
      <header className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-center pointer-events-none animate-fade-in">
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-gradient text-glow">
          Mon Planétarium
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1 tracking-wide">
          Cliquez sur une planète pour explorer · glissez pour pivoter · molette pour zoomer
        </p>
      </header>

      <ControlPanel
        speed={speed}
        setSpeed={setSpeed}
        showOrbits={showOrbits}
        setShowOrbits={setShowOrbits}
        paused={paused}
        setPaused={setPaused}
      />

      {selectedPlanet && (
        <PlanetModal
          planet={selectedPlanet}
          onClose={() => setSelected(null)}
          onZoomEarth={onZoomEarth}
          onEnterSurface={onEnterSurface}
        />
      )}
    </div>
  )
}

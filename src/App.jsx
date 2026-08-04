import { useState } from 'react'
import Starfield from './components/Starfield'
import SolarSystemView from './views/SolarSystemView'
import EarthView from './views/EarthView'
import SurfaceView from './views/SurfaceView'
import ZoomTransition from './components/ZoomTransition'

// ============================================================================
// Racine de l'application. Gère l'état global de navigation entre les vues :
//   - 'solar'  : système solaire 3D
//   - 'warp'   : transition visuelle (zoom vers une destination)
//   - 'earth'  : carte interactive des océans (Terre uniquement)
//   - 'surface': niveau FPS de combat à la surface d'une planète
//
// Une 'warp' transporte toujours vers une destination connue (warpTarget),
// ce qui permet à ZoomTransition d'afficher le bon libellé puis de déclencher
// la bonne vue à la fin de l'animation.
// ============================================================================

export default function App() {
  const [view, setView] = useState('solar') // 'solar' | 'warp' | 'earth' | 'surface'
  // Destination du warp en cours : { dest: 'earth'|'surface', planet }
  const [warpTarget, setWarpTarget] = useState(null)
  // Planète actuellement explorée en surface (persistée hors du warp)
  const [surfacePlanet, setSurfacePlanet] = useState(null)

  // --- Vers les océans de la Terre (route historique conservée) ---
  const goToEarthOceans = (planet) => {
    setWarpTarget({ dest: 'earth', planet })
    setView('warp')
  }

  // --- Vers la surface de combat d'une planète ---
  const goToSurface = (planet) => {
    setSurfacePlanet(planet)
    setWarpTarget({ dest: 'surface', planet })
    setView('warp')
  }

  const backToSolar = () => {
    setView('solar')
    setWarpTarget(null)
    setSurfacePlanet(null)
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-space-deep">
      {/* Fond cosmique permanent (derrière les vues) */}
      <Starfield density={0.7} />

      {/* Contenu selon la vue */}
      <div className="relative w-full h-full">
        {view === 'solar' && (
          <SolarSystemView onZoomEarth={goToEarthOceans} onEnterSurface={goToSurface} />
        )}
        {view === 'warp' && (
          <ZoomTransition
            planet={warpTarget?.planet}
            dest={warpTarget?.dest}
            onDone={() => setView(warpTarget?.dest === 'earth' ? 'earth' : 'surface')}
          />
        )}
        {view === 'earth' && <EarthView onBack={backToSolar} />}
        {view === 'surface' && (
          <SurfaceView planet={surfacePlanet} onBack={backToSolar} />
        )}
      </div>

      {/* Pied de page discret */}
      <footer className="fixed bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-gray-600 z-30 pointer-events-none">
        Mon Planétarium · données NASA / Wikipedia · © {new Date().getFullYear()}
      </footer>
    </div>
  )
}

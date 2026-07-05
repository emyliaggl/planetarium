import { useState, Suspense, lazy } from 'react'
import Starfield from './components/Starfield'
import SolarSystemView from './views/SolarSystemView'
import EarthView from './views/EarthView'
import ZoomTransition from './components/ZoomTransition'

// ============================================================================
// Racine de l'application. Gère l'état global de navigation entre les vues :
//   - 'solar' : système solaire 3D
//   - 'warp'  : transition visuelle (zoom vers la Terre)
//   - 'earth' : carte interactive des océans
// ============================================================================

export default function App() {
  const [view, setView] = useState('solar') // 'solar' | 'warp' | 'earth'

  const goToEarth = () => setView('warp')
  const backToSolar = () => setView('solar')

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-space-deep">
      {/* Fond cosmique permanent (derrière les vues) */}
      <Starfield density={1} />

      {/* Contenu selon la vue */}
      <div className="relative w-full h-full">
        {view === 'solar' && <SolarSystemView onZoomEarth={goToEarth} />}
        {view === 'warp' && <ZoomTransition onDone={() => setView('earth')} />}
        {view === 'earth' && <EarthView onBack={backToSolar} />}
      </div>

      {/* Pied de page discret */}
      <footer className="fixed bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-gray-600 z-30 pointer-events-none">
        Mon Planétarium · données NASA / Wikipedia · © {new Date().getFullYear()}
      </footer>
    </div>
  )
}

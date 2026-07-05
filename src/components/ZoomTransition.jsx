import { useEffect, useState } from 'react'

// ============================================================================
// Écran de transition "warp" entre le système solaire et la Terre.
// Effet de tunnel lumineux pendant ~1.8s pour masquer le montage de la carte.
// ============================================================================

export default function ZoomTransition({ onDone }) {
  const [phase, setPhase] = useState('warp') // warp -> fade -> done

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('fade'), 1300)
    const t2 = setTimeout(() => onDone?.(), 1900)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [onDone])

  return (
    <div
      className={`fixed inset-0 z-[2000] flex items-center justify-center transition-opacity duration-500 ${
        phase === 'fade' ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at center, #0a0820 0%, #03020a 70%)',
      }}
    >
      {/* Étoiles qui filent vers l'extérieur */}
      <div className="absolute inset-0 overflow-hidden">
        {Array.from({ length: 60 }).map((_, i) => {
          const angle = (i / 60) * Math.PI * 2
          const delay = (i % 10) * 0.05
          return (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 w-px bg-white"
              style={{
                height: '120px',
                transformOrigin: 'top',
                transform: `rotate(${angle}rad)`,
                animation: `warp 1.2s linear ${delay}s infinite`,
                opacity: 0.6,
              }}
            />
          )
        })}
      </div>

      <div className="relative text-center animate-scale-in">
        <div className="text-5xl mb-3 animate-float">🚀</div>
        <div className="font-display text-xl text-gradient font-semibold">
          Voyage vers la Terre…
        </div>
        <div className="text-xs text-gray-400 mt-1">Chargement de la carte interactive</div>
      </div>

      <style>{`
        @keyframes warp {
          0% { transform-origin: top; height: 0; opacity: 0; }
          30% { opacity: 1; }
          100% { height: 140vh; opacity: 0; }
        }
      `}</style>
    </div>
  )
}

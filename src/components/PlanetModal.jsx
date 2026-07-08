import { useEffect } from 'react'
import { useWikiEnrich } from '../hooks/useWikiEnrich'
import { getEarth } from '../data/planets'

// ============================================================================
// Modale glassmorphism d'une planète.
// Affiche les données bundled immédiatement, puis enrichit le récit avec
// Wikipedia. Skeletons pendant le chargement.
// ============================================================================

export default function PlanetModal({ planet, onClose, onZoomEarth, onEnterSurface }) {
  const { data, status, reload } = useWikiEnrich(planet)
  const isEarth = planet?.id === 'earth'
  const hasSurface = Boolean(planet?.surface)

  // Echap pour fermer
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Bloque le scroll arrière-plan
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => (document.body.style.overflow = '')
  }, [])

  if (!planet) return null

  const loading = status === 'loading'
  const usingFallback = status === 'fallback'
  const narrative = data?.narrative || planet.blurb

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      {/* Backdrop flou */}
      <div className="absolute inset-0 bg-space-deep/70 backdrop-blur-md" />

      {/* Carte */}
      <div
        className="relative glass-strong rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Bandeau couleur */}
        <div
          className="relative h-32 sm:h-40 overflow-hidden rounded-t-3xl"
          style={{
            background: `radial-gradient(ellipse at 30% 30%, ${planet.color}, ${planet.emissive || '#000'} 70%)`,
          }}
        >
          <div className="absolute inset-0 opacity-40 mix-blend-screen"
               style={{ background: 'radial-gradient(circle at 70% 60%, rgba(255,255,255,0.4), transparent 40%)' }} />
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 w-9 h-9 rounded-full glass flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            ✕
          </button>

          {/* Pastille type */}
          <span className="absolute bottom-4 left-5 px-3 py-1 rounded-full text-xs font-medium glass text-white/90">
            {planet.type}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient">
            {planet.name}
          </h2>

          {/* Récit (Wikipedia ou fallback) */}
          <div className="mt-4 min-h-[60px]">
            {loading ? (
              <>
                <div className="skeleton h-4 w-full mb-2" />
                <div className="skeleton h-4 w-11/12 mb-2" />
                <div className="skeleton h-4 w-3/4" />
              </>
            ) : (
              <p className="text-gray-300 leading-relaxed text-[15px]">{narrative}</p>
            )}
            {usingFallback && (
              <p className="mt-2 text-xs text-amber-300/70 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Mode hors-ligne · données locales (Wikipedia injoignable)
              </p>
            )}
          </div>

          {/* Grille de chiffres clés */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Stat label="Diamètre" value={fmtNum(planet.diameterKm) + ' km'} />
            <Stat label="Gravité" value={planet.gravity ? planet.gravity + ' m/s²' : '—'} />
            <Stat label="Masse" value={planet.massKg} />
            <Stat label="Température" value={planet.temperature} />
            <Stat label="Jour (rotation)" value={planet.dayLength} />
            {planet.moons !== undefined && <Stat label="Lunes" value={planet.moons} />}
          </div>

          {/* Aperçu du niveau de surface (combat) */}
          {hasSurface && (
            <div className="mt-4 glass rounded-2xl p-4">
              <div className="text-xs uppercase tracking-wider text-gray-400 mb-2">
                ⚔ Niveau de surface · Menace extraterrestre
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-300">
                <span>👽 Gardiens : <strong className="text-white">{planet.surface.alienCount}</strong></span>
                <span>❤️ PV alien : <strong className="text-white">{planet.surface.alienHealth}</strong></span>
                <span>⚡ Dégâts : <strong className="text-white">{planet.surface.alienDamage}</strong></span>
                <span>🌡 Atmosphère : <strong className="text-white capitalize">{planet.surface.atmosphere}</strong></span>
              </div>
            </div>
          )}

          {/* Actions d'exploration */}
          {hasSurface && (
            <div className={`mt-6 flex flex-col gap-3 ${isEarth ? '' : ''}`}>
              {/* Surface / combat : toutes les planètes qui ont un niveau surface */}
              <button
                onClick={() => onEnterSurface?.(planet)}
                className="w-full btn-primary justify-center text-base py-3 glow-purple"
              >
                ⚔ Explorer la surface · Défense
                <span className="ml-1">→</span>
              </button>

              {/* Terre : accès supplémentaire à la carte des océans */}
              {isEarth && (
                <button
                  onClick={() => onZoomEarth?.(getEarth())}
                  className="w-full btn-ghost justify-center text-base py-3"
                >
                  🌍 Explorer les océans
                  <span className="ml-1">→</span>
                </button>
              )}
            </div>
          )}

          {/* Lien Wikipedia + retry */}
          <div className="mt-5 flex items-center justify-between text-xs">
            {data?.wiki?.url ? (
              <a
                href={data.wiki.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-nebula-purple hover:text-nebula-pink transition inline-flex items-center gap-1"
              >
                Lire l'article complet sur Wikipedia ↗
              </a>
            ) : (
              <span />
            )}
            <button onClick={reload} className="btn-ghost !py-1 !px-3 text-xs">
              ↻ Actualiser
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="glass rounded-2xl p-3">
      <div className="text-[11px] uppercase tracking-wider text-gray-400">{label}</div>
      <div className="text-sm font-semibold text-white mt-1">{value}</div>
    </div>
  )
}

function fmtNum(n) {
  if (typeof n !== 'number') return n
  return n.toLocaleString('fr-FR')
}

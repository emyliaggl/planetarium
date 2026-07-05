import { useWikiEnrich } from '../hooks/useWikiEnrich'

// ============================================================================
// Info-bulle dynamique des océans. Deux variantes :
//   - compact  : survol (mini carte résumé)
//   - expanded : panneau latéral complet avec enrichment Wikipedia
// ============================================================================

export default function OceanTooltip({ ocean, variant = 'compact', expanded }) {
  const realVariant = expanded ? 'expanded' : variant
  const { data, status } = useWikiEnrich(ocean)
  const loading = status === 'loading'
  const narrative = data?.narrative || ocean.description

  // ---------------- Expanded ----------------
  if (realVariant === 'expanded') {
    return (
      <div className="text-white">
        <div
          className="h-28 rounded-2xl mb-5 relative overflow-hidden"
          style={{
            background: `radial-gradient(circle at 30% 40%, ${ocean.color}, #050414 80%)`,
          }}
        >
          <div className="absolute inset-0 opacity-50"
               style={{ background: 'radial-gradient(circle at 70% 70%, rgba(255,255,255,0.3), transparent 40%)' }} />
          <span className="absolute bottom-3 left-4 text-[11px] uppercase tracking-widest text-white/80 glass px-2 py-0.5 rounded-full">
            Océan
          </span>
        </div>

        <h2 className="font-display text-2xl font-bold" style={{ color: ocean.color }}>
          {ocean.name}
        </h2>

        <div className="mt-4 min-h-[60px]">
          {loading ? (
            <>
              <div className="skeleton h-4 w-full mb-2" />
              <div className="skeleton h-4 w-5/6 mb-2" />
              <div className="skeleton h-4 w-2/3" />
            </>
          ) : (
            <p className="text-gray-300 leading-relaxed text-[14px]">{narrative}</p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <MiniStat label="Superficie" value={ocean.area} />
          <MiniStat label="Profondeur moy." value={ocean.avgDepth} />
          <MiniStat label="Température moy." value={ocean.avgTemp} />
          <MiniStat label="Profondeur max." value={ocean.maxDepth} />
        </div>

        <div className="mt-4 glass rounded-2xl p-3">
          <div className="text-[11px] uppercase tracking-wider text-nebula-gold mb-1">💡 Le saviez-vous ?</div>
          <p className="text-sm text-gray-300">{ocean.trivia}</p>
        </div>

        {data?.wiki?.url && (
          <a
            href={data.wiki.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-sm text-nebula-purple hover:text-nebula-pink transition"
          >
            En savoir plus sur Wikipedia ↗
          </a>
        )}
      </div>
    )
  }

  // ---------------- Compact (hover) ----------------
  return (
    <div className="glass-strong rounded-2xl p-4 w-[280px]">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: ocean.color }} />
        <h3 className="font-display font-semibold text-white text-base">{ocean.name}</h3>
      </div>
      <p className="text-xs text-gray-300 leading-relaxed line-clamp-3">{ocean.description}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <div className="glass rounded-lg p-2">
          <div className="text-gray-400">Superficie</div>
          <div className="text-white font-semibold">{ocean.area}</div>
        </div>
        <div className="glass rounded-lg p-2">
          <div className="text-gray-400">Temp. moy.</div>
          <div className="text-white font-semibold">{ocean.avgTemp}</div>
        </div>
      </div>
      <div className="mt-2 text-[10px] text-gray-500 italic">Cliquez pour les détails complets →</div>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="glass rounded-xl p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-gray-400">{label}</div>
      <div className="text-sm font-semibold text-white mt-0.5">{value}</div>
    </div>
  )
}

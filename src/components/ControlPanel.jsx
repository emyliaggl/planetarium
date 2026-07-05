// ============================================================================
// Panneau de contrôle : vitesse d'animation, orbites, pause.
// ============================================================================

export default function ControlPanel({
  speed,
  setSpeed,
  showOrbits,
  setShowOrbits,
  paused,
  setPaused,
}) {
  return (
    <div className="absolute bottom-4 right-4 z-20 glass rounded-2xl p-3 sm:p-4 w-[230px] animate-fade-in">
      <div className="text-xs uppercase tracking-wider text-gray-400 mb-3">Contrôles</div>

      {/* Pause / play */}
      <button
        onClick={() => setPaused(!paused)}
        className="w-full btn-ghost justify-center mb-3"
      >
        {paused ? '▶ Reprendre' : '⏸ Pause'}
      </button>

      {/* Vitesse */}
      <label className="text-xs text-gray-400 flex justify-between mb-1">
        <span>Vitesse</span>
        <span className="text-nebula-cyan font-mono">{speed.toFixed(1)}×</span>
      </label>
      <input
        type="range"
        min="0"
        max="3"
        step="0.1"
        value={speed}
        onChange={(e) => setSpeed(parseFloat(e.target.value))}
        className="w-full accent-nebula-purple"
      />

      {/* Orbites */}
      <label className="mt-3 flex items-center justify-between cursor-pointer">
        <span className="text-xs text-gray-300">Afficher les orbites</span>
        <span
          onClick={() => setShowOrbits(!showOrbits)}
          className={`relative w-10 h-5 rounded-full transition ${
            showOrbits ? 'bg-nebula-purple/70' : 'bg-white/10'
          }`}
        >
          <span
            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
              showOrbits ? 'left-5' : 'left-0.5'
            }`}
          />
        </span>
      </label>
    </div>
  )
}

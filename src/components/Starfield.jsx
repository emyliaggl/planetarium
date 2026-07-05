import { useEffect, useRef } from 'react'

// ============================================================================
// Fond cosmique animé : champ d'étoiles + nébuleuses sur Canvas 2D.
// Léger (~ <1ms par frame), redimensionnement automatique, pause quand l'onglet
// est masqué (visibilitychange) pour économiser le CPU.
// ============================================================================

export default function Starfield({ density = 1, shootingStars = true }) {
  const canvasRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    let stars = []
    let nebulae = []
    let shooters = []
    let w = 0
    let h = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let lastShoot = 0

    const rand = (min, max) => Math.random() * (max - min) + min

    const init = () => {
      w = window.innerWidth
      h = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.floor((w * h) / 4500 * density)
      stars = Array.from({ length: count }, () => ({
        x: rand(0, w),
        y: rand(0, h),
        z: rand(0.2, 1), // profondeur -> taille + parallax
        twinkle: rand(0, Math.PI * 2),
        twinkleSpeed: rand(0.01, 0.04),
        hue: rand(0, 1) > 0.85 ? rand(200, 280) : null, // quelques étoiles colorées
      }))

      // 3-4 nébuleuses diffuses
      nebulae = Array.from({ length: 4 }, () => ({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(180, 420),
        hue: [280, 200, 320, 240][Math.floor(rand(0, 4))],
        drift: rand(0.02, 0.06),
        phase: rand(0, Math.PI * 2),
      }))
    }

    const spawnShooter = () => {
      const fromLeft = Math.random() > 0.5
      shooters.push({
        x: fromLeft ? -50 : w + 50,
        y: rand(0, h * 0.5),
        vx: (fromLeft ? 1 : -1) * rand(8, 14),
        vy: rand(3, 6),
        life: 1,
        len: rand(80, 160),
      })
    }

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)

      // --- Nébuleuses (façon bloom très doux) ---
      nebulae.forEach((n) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.0003 + n.phase)
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r)
        g.addColorStop(0, `hsla(${n.hue}, 80%, 60%, ${0.10 * pulse})`)
        g.addColorStop(0.5, `hsla(${n.hue}, 80%, 50%, ${0.04 * pulse})`)
        g.addColorStop(1, 'hsla(0,0%,0%,0)')
        ctx.fillStyle = g
        ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2)
        n.x += Math.cos(t * 0.00005 + n.phase) * n.drift
      })

      // --- Étoiles ---
      stars.forEach((s) => {
        s.twinkle += s.twinkleSpeed
        const flicker = 0.5 + 0.5 * Math.sin(s.twinkle)
        const size = s.z * (0.6 + flicker * 1.1)
        const alpha = 0.3 + flicker * 0.7
        if (s.hue) {
          ctx.fillStyle = `hsla(${s.hue}, 90%, 75%, ${alpha})`
        } else {
          ctx.fillStyle = `rgba(255,255,255,${alpha})`
        }
        ctx.beginPath()
        ctx.arc(s.x, s.y, size, 0, Math.PI * 2)
        ctx.fill()

        // Halo léger sur les grosses étoiles
        if (s.z > 0.85 && flicker > 0.7) {
          ctx.fillStyle = `rgba(190,170,255,${0.05 * flicker})`
          ctx.beginPath()
          ctx.arc(s.x, s.y, size * 4, 0, Math.PI * 2)
          ctx.fill()
        }
      })

      // --- Étoiles filantes ---
      if (shootingStars && t - lastShoot > rand(3500, 8000)) {
        spawnShooter()
        lastShoot = t
      }
      shooters = shooters.filter((sh) => sh.life > 0)
      shooters.forEach((sh) => {
        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * (sh.len / 10), sh.y - sh.vy * (sh.len / 10))
        grad.addColorStop(0, `rgba(255,255,255,${sh.life})`)
        grad.addColorStop(1, 'rgba(168,85,247,0)')
        ctx.strokeStyle = grad
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(sh.x, sh.y)
        ctx.lineTo(sh.x - sh.vx * (sh.len / 10), sh.y - sh.vy * (sh.len / 10))
        ctx.stroke()
        sh.x += sh.vx
        sh.y += sh.vy
        sh.life -= 0.012
      })

      rafRef.current = requestAnimationFrame(draw)
    }

    init()
    rafRef.current = requestAnimationFrame(draw)

    const onResize = () => init()
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafRef.current)
      } else {
        rafRef.current = requestAnimationFrame(draw)
      }
    }
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [density, shootingStars])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none"
      aria-hidden="true"
    />
  )
}

import * as THREE from 'three'

// ============================================================================
// Champ d'étoiles 3D pour le système solaire.
//
// 3 couches PointsMaterial (petites / moyennes / brillantes) :
// - tailles en pixels (sizeAttenuation: false) → toujours visibles
// - fog: false → le FogExp2 de la scène ne les efface plus
// - dérive lente + scintillement
//
// createStarfield() → { points: Group, update(tMs) }
// ============================================================================

const MIN_RADIUS_FACTOR = 0.55
const MAX_RADIUS_FACTOR = 1.05
const DRIFT_SPEED = 0.01
const FAST_STAR_RATIO = 0.035
const FAST_DRIFT_MULT = 3.8

const SPECTRAL_TYPES = [
  { weight: 0.55, color: new THREE.Color('#f8f6ff') },
  { weight: 0.18, color: new THREE.Color('#ffe9c4') },
  { weight: 0.12, color: new THREE.Color('#cfe0ff') },
  { weight: 0.08, color: new THREE.Color('#a8c8ff') },
  { weight: 0.05, color: new THREE.Color('#ffd0a0') },
  { weight: 0.02, color: new THREE.Color('#ffb090') },
]

/** Couches : peu d'étoiles, tailles nettement différentes. */
const LAYERS = [
  { count: 520, size: 1.4, opacity: 0.75 }, // poussière
  { count: 240, size: 2.6, opacity: 0.9 }, // moyennes
  { count: 60, size: 4.2, opacity: 1.0 }, // brillantes
]

function pickSpectralColor() {
  let roll = Math.random()
  for (const type of SPECTRAL_TYPES) {
    roll -= type.weight
    if (roll <= 0) return type.color
  }
  return SPECTRAL_TYPES[0].color
}

function placeOnSphere(radius, out, i3) {
  const theta = 2 * Math.PI * Math.random()
  const phi = Math.acos(2 * Math.random() - 1)
  const r = radius * (0.62 + Math.random() * 0.38)
  out[i3] = r * Math.sin(phi) * Math.cos(theta)
  out[i3 + 1] = r * Math.sin(phi) * Math.sin(theta)
  out[i3 + 2] = r * Math.cos(phi)
}

function createLayer({ count, size, opacity, radius, tex }) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)

  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    placeOnSphere(radius, positions, i3)

    const c = pickSpectralColor()
    colors[i3] = c.r
    colors[i3 + 1] = c.g
    colors[i3 + 2] = c.b

    const x = positions[i3]
    const y = positions[i3 + 1]
    const z = positions[i3 + 2]
    const ax = Math.random() - 0.5
    const ay = Math.random() - 0.5
    const az = Math.random() - 0.5
    let vx = y * az - z * ay
    let vy = z * ax - x * az
    let vz = x * ay - y * ax
    const vLen = Math.hypot(vx, vy, vz) || 1
    const speed =
      DRIFT_SPEED * (0.35 + Math.random() * 0.9) *
      (Math.random() < FAST_STAR_RATIO ? FAST_DRIFT_MULT : 1)
    velocities[i3] = (vx / vLen) * speed
    velocities[i3 + 1] = (vy / vLen) * speed
    velocities[i3 + 2] = (vz / vLen) * speed
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.PointsMaterial({
    size,
    sizeAttenuation: false, // taille en pixels → lisible quelle que soit la distance
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  })

  const points = new THREE.Points(geometry, material)
  points.userData = { positions, velocities, count, baseOpacity: opacity, radius }
  return points
}

export function createStarfield({ radius = 900 } = {}) {
  const tex = makeStarTexture()
  const group = new THREE.Group()
  const layers = LAYERS.map((cfg) => {
    const layer = createLayer({ ...cfg, radius, tex })
    group.add(layer)
    return layer
  })

  const minR = radius * MIN_RADIUS_FACTOR
  const maxR = radius * MAX_RADIUS_FACTOR
  const minR2 = minR * minR
  const maxR2 = maxR * maxR

  let lastT = null

  const update = (t) => {
    const dt = lastT == null ? 16 : Math.min(48, Math.max(0, t - lastT))
    lastT = t

    for (const layer of layers) {
      const { positions, velocities, count, baseOpacity } = layer.userData
      const posAttr = layer.geometry.getAttribute('position')

      for (let i = 0; i < count; i++) {
        const i3 = i * 3
        let x = positions[i3] + velocities[i3] * dt
        let y = positions[i3 + 1] + velocities[i3 + 1] * dt
        let z = positions[i3 + 2] + velocities[i3 + 2] * dt

        const r2 = x * x + y * y + z * z
        if (r2 < minR2 || r2 > maxR2) {
          const targetR = radius * (0.65 + Math.random() * 0.3)
          const inv = targetR / (Math.hypot(x, y, z) || 1)
          x = -x * inv
          y = -y * inv
          z = -z * inv
        }

        positions[i3] = x
        positions[i3 + 1] = y
        positions[i3 + 2] = z
      }

      posAttr.needsUpdate = true
      layer.material.opacity =
        baseOpacity * (0.88 + 0.12 * Math.sin(t * 0.00055 + baseOpacity * 4))
    }

    group.rotation.y = t * 0.000012
    group.rotation.x = Math.sin(t * 0.00008) * 0.03
  }

  return { points: group, update }
}

function makeStarTexture() {
  const size = 64
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.2, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.3)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export default createStarfield

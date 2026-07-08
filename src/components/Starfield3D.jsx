import * as THREE from 'three'

// ============================================================================
// Champ d'étoiles 3D (THREE.Points) pour la scène du système solaire.
//
// Contrairement au Starfield 2D (canvas plein écran) qui reste fixe, celui-ci
// vit dans la scène 3D : il offre de la profondeur et du parallaxe quand la
// caméra orbitale se déplace. Les deux coexistent (le 2D reste en fond fixe).
//
// createStarfield() renvoie { points, update(t) } :
// - points : THREE.Points à ajouter à la scène (très loin, dans une grande
//   sphère centrée sur l'origine).
// - update(t) : à appeler chaque frame pour un léger scintillement.
//
// Coût : ~3000 points en un seul draw call. Négligeable.
// ============================================================================

export function createStarfield({ count = 3000, radius = 900 } = {}) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)

  // Palette stellaire réaliste : majorité blanche/bleue, quelques dorées/rouges.
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe0ff'),
    new THREE.Color('#a8c8ff'),
    new THREE.Color('#ffe9c4'), // soleil lointain
    new THREE.Color('#ffc4a0'), // géante rouge
  ]

  for (let i = 0; i < count; i++) {
    // Distribution uniforme sur une coquille sphérique (méthode Marsaglia).
    // On évite le centre pour que les étoiles soient toujours loin du soleil.
    const u = Math.random()
    const v = Math.random()
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const r = radius * (0.6 + Math.random() * 0.4)

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    positions[i * 3 + 2] = r * Math.cos(phi)

    const c = palette[Math.floor(Math.random() * palette.length)]
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b

    // La plupart des étoiles sont petites, quelques-unes plus grosses.
    sizes[i] = Math.random() < 0.08 ? 2.4 + Math.random() * 1.6 : 0.8 + Math.random() * 1.2
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

  // Texture de halo circulaire (douce) générée sur canvas.
  const tex = makeStarTexture()

  const material = new THREE.PointsMaterial({
    size: 2.2,
    sizeAttenuation: true,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const points = new THREE.Points(geometry, material)
  points.userData.baseOpacity = 0.95

  // Scintillement doux + rotation ultra-lente pour donner vie.
  const update = (t) => {
    points.rotation.y = t * 0.00002
    points.material.opacity =
      points.userData.baseOpacity * (0.88 + 0.12 * Math.sin(t * 0.0006))
  }

  return { points, update }
}

// ----------------------------------------------------------------------------
// Texture d'étoile : point lumineux doux (radial gradient) sur canvas 2D.
// ----------------------------------------------------------------------------
function makeStarTexture() {
  const size = 64
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.7)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export default createStarfield

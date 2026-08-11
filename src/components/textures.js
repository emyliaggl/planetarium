import * as THREE from 'three'

// ============================================================================
// Chargement et mapping des textures planétaires.
//
// Les fichiers vivent dans /public/textures/ (téléchargés par
// scripts/fetch-textures.mjs, source : Solar System Scope, CC-BY 4.0).
//
// Ce module expose un TextureLoader partagé (cache Three.js intégré) et des
// helpers pour construire rapidement les matériaux des planètes et des anneaux.
// ============================================================================

// --- Loader partagé (évite de recréer des instances) ---
const loader = new THREE.TextureLoader()
loader.crossOrigin = 'anonymous'

// Cache mémoire : évite les rechargements si le composant se re-monte.
const cache = new Map()
function loadOnce(url) {
  if (cache.has(url)) return cache.get(url)
  const tex = loader.load(url)
  tex.colorSpace = THREE.SRGBColorSpace // couleurs fidèles
  tex.anisotropy = 4 // netteté aux angles rasants
  cache.set(url, tex)
  return tex
}

/**
 * Construit le matériau d'une planète à partir de sa texture.
 * Si la texture n'existe pas (ou échoue), on retombe sur la couleur unie.
 *
 * @param {object} planet - Entrée de planets.js (doit contenir id, color)
 * @returns {THREE.MeshStandardMaterial}
 */
export function createPlanetMaterial(planet) {
  const url = `/textures/${planet.id}.jpg`
  try {
    const texture = loadOnce(url)
    return new THREE.MeshStandardMaterial({
      map: texture,
      color: 0xffffff, // la texture fournit la couleur
      emissive: new THREE.Color(planet.emissive || '#000000'),
      emissiveIntensity: planet.id === 'sun' ? 1 : 0.12,
      roughness: 0.9,
      metalness: 0.05,
    })
  } catch {
    // Fallback : couleur unie (cas offline sans textures)
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(planet.color),
      roughness: 0.9,
      metalness: 0.05,
    })
  }
}

/** Ids de lunes pour lesquels une texture existe dans /public/textures/. */
const MOON_TEXTURE_IDS = new Set(['moon'])

/**
 * Matériau d'une lune : texture si disponible, sinon couleur réaliste.
 *
 * @param {object} moon - Entrée de moons.js (id, color, emissive)
 * @returns {THREE.MeshStandardMaterial}
 */
export function createMoonMaterial(moon) {
  const emissive = new THREE.Color(moon.emissive || '#444444')

  if (MOON_TEXTURE_IDS.has(moon.id)) {
    const texture = loadOnce(`/textures/${moon.id}.jpg`)
    return new THREE.MeshStandardMaterial({
      map: texture,
      color: 0xffffff,
      emissive,
      emissiveIntensity: 0.45,
      roughness: 0.75,
      metalness: 0.05,
    })
  }

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(moon.color || '#cccccc'),
    emissive,
    emissiveIntensity: 0.5,
    roughness: 0.7,
    metalness: 0.05,
  })
}

/**
 * Matériau du Soleil : émissif total (MeshBasicMaterial car il émet sa lumière).
 */
export function createSunMaterial() {
  const texture = loadOnce('/textures/sun.jpg')
  return new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
  })
}

/**
 * Matériau des anneaux de Saturne avec texture alpha (trous transparents).
 */
export function createRingMaterial(color = 0xd9c089) {
  const texture = loadOnce('/textures/saturn_ring.png')
  return new THREE.MeshBasicMaterial({
    map: texture,
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  })
}

/**
 * Applique le bon mapping UV sur une RingGeometry pour que la texture
 * d'anneau s'affiche radialement (du bord interne vers le bord externe).
 * À appeler juste après la création de la géométrie.
 */
export function fixRingUVs(geometry, innerRadius, outerRadius) {
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  const v3 = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i)
    const r = v3.length()
    // u : angle normalisé, v : position radiale normalisée [0..1]
    const u = (Math.atan2(v3.y, v3.x) + Math.PI) / (Math.PI * 2)
    const v = (r - innerRadius) / (outerRadius - innerRadius)
    uv.setXY(i, u, v)
  }
  uv.needsUpdate = true
}

export { loader as textureLoader }

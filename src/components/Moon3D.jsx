import * as THREE from 'three'
import { createMoonMaterial } from './textures'

// ============================================================================
// Factory d'une lune 3D (sphère texturée ou couleur réaliste + halo discret).
//
// createMoon(moonData) → { mesh, moon }
//
// Le mesh est prévu pour être ajouté à un pivot orbital (groupe qui suit la
// planète sans hériter de sa rotation propre). L'orbite est mise à jour dans
// SolarSystem3D (même math polaire que les planètes autour du Soleil).
// ============================================================================

/**
 * @param {object} moon - Entrée de moons.js
 * @returns {{ mesh: THREE.Mesh, moon: object }}
 */
export function createMoon(moon) {
  if (!moon?.id) {
    throw new Error('createMoon: moon.id is required')
  }

  const radius = Math.max(0.12, moon.radius ?? 0.35)
  const geo = new THREE.SphereGeometry(radius, 32, 32)
  const mat = createMoonMaterial(moon)
  const mesh = new THREE.Mesh(geo, mat)

  mesh.userData = {
    moonId: moon.id,
    moonName: moon.name,
    parentPlanetId: moon.parentId,
  }

  // Halo soft : aide à repérer les lunes depuis loin sans "glow" agressif
  const glowColor = moon.color || '#cccccc'
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeMoonGlowTexture(glowColor),
      color: new THREE.Color(glowColor),
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  glow.scale.set(radius * 3.2, radius * 3.2, 1)
  glow.userData = { isMoonGlow: true }
  mesh.add(glow)

  return { mesh, moon }
}

function makeMoonGlowTexture(color) {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.35, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.globalAlpha = 0.85
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

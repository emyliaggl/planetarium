import * as THREE from 'three'

// ============================================================================
// Vaisseau extraterrestre (soucoupe volante) construit procéduralement.
//
// Style : disque métallique + dôme lumineux + ceinture de lumières clignotantes.
// Pattern identique à Rocket3D/Alien3D : { group, update(dt, t) }.
//
// Dans le système solaire, plusieurs vaisseaux patrouillent sur des orbites
// différentes (rayon / vitesse / inclinaison propres) pour donner l'impression
// d'une présence extraterrestre active.
//
// createAlienShip()         -> un vaisseau (à positionner/orbiter manuellement)
// createAlienShipSquadron() -> petit groupe pré-positionné sur orbites variées,
//                              renvoie { group, update(dt, t), ships }
// ============================================================================

export function createAlienShip({ color = 0x84cc16, id = 'ship' } = {}) {
  const group = new THREE.Group()
  group.userData.shipId = id

  // --- Disque principal (soucoupe aplatie, métal sombre) ---
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.35,
    metalness: 0.85,
  })
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.95, 0.18, 24), hullMat)
  group.add(hull)

  // Anneau lumineux en bas du disque (liseré émissif cyan/vert)
  const ringMat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 1.2,
    roughness: 0.4,
  })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 8, 32), ringMat)
  ring.rotation.x = Math.PI / 2
  ring.position.y = -0.06
  group.add(ring)

  // --- Dôme du pilote (verre teinté, sphère émissive) ---
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x0a1a2a,
    emissive: color,
    emissiveIntensity: 0.5,
    roughness: 0.1,
    metalness: 0.3,
    transparent: true,
    opacity: 0.8,
  })
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat,
  )
  dome.position.y = 0.12
  group.add(dome)

  // Petite lumière rouge au sommet (feu de signalisation)
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xff3b3b,
      emissive: 0xff3b3b,
      emissiveIntensity: 2,
    }),
  )
  beacon.position.y = 0.42
  group.add(beacon)

  // --- Ceinture de lumières clignotantes (autour du disque) ---
  const lights = []
  const lightCount = 6
  const lightMat = new THREE.MeshBasicMaterial({ color: color })
  for (let i = 0; i < lightCount; i++) {
    const angle = (i / lightCount) * Math.PI * 2
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), lightMat.clone())
    light.position.set(Math.cos(angle) * 0.82, -0.04, Math.sin(angle) * 0.82)
    group.add(light)
    lights.push(light)
  }

  // --- Lueur sous la soucoupe (sprite additif "anti-grav") ---
  const glowTex = makeGlowTexture(color)
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  glow.scale.set(1.8, 1.8, 1)
  glow.position.y = -0.35
  group.add(glow)

  // --- Animation : rotation du disque + clignotement + oscillation ---
  const update = (_dt, t) => {
    group.rotation.y += 0.02
    // Clignotement séquentiel des lumières (effet "chenillard")
    lights.forEach((l, i) => {
      const on = (Math.sin(t * 4 + i * 0.9) + 1) / 2
      l.material.color.setRGB(on, on * 0.9, on * 0.3)
      l.material.opacity = 0.4 + on * 0.6
      l.material.transparent = true
    })
    // Pulsation du beacon rouge
    beacon.material.emissiveIntensity = 1.4 + Math.sin(t * 6) * 0.8
    // Lueur qui pulse
    glow.material.opacity = 0.45 + 0.2 * Math.sin(t * 2)
  }

  return { group, update }
}

// ============================================================================
// Escadrille de vaisseaux en orbite dans le système solaire.
// Chaque vaisseau a son orbite (rayon, vitesse, inclinaison, phase, hauteur).
//
// @param {{ count?: number }} opts
// @returns {{ group, update(dt, t), ships }}
// ============================================================================
export function createAlienShipSquadron({ count = 3 } = {}) {
  const group = new THREE.Group()
  const ships = []

  // Orbites variées pour éviter la synchronisation visuelle.
  const orbits = [
    { radius: 32, speed: 0.12, tilt: 0.15, height: 8, color: 0x84cc16 },
    { radius: 44, speed: -0.08, tilt: -0.3, height: -5, color: 0x22d3ee },
    { radius: 56, speed: 0.06, tilt: 0.45, height: 12, color: 0xff5fa2 },
  ]

  for (let i = 0; i < count; i++) {
    const o = orbits[i % orbits.length]
    const ship = createAlienShip({ color: o.color, id: `ship_${i}` })
    const pivot = new THREE.Group() // pivot orbital
    pivot.rotation.x = o.tilt
    pivot.add(ship.group)
    group.add(pivot)
    ships.push({
      ship,
      pivot,
      angle: Math.random() * Math.PI * 2,
      radius: o.radius,
      speed: o.speed,
      height: o.height,
    })
  }

  const update = (dt, t) => {
    ships.forEach((s) => {
      s.angle += dt * s.speed
      s.ship.group.position.set(
        Math.cos(s.angle) * s.radius,
        s.height + Math.sin(s.angle * 2) * 1.5, // légère oscillation verticale
        Math.sin(s.angle) * s.radius,
      )
      // La soucoupe pointe dans le sens du mouvement
      s.ship.group.rotation.x = -Math.PI / 2 + Math.sin(t + s.angle) * 0.1
      s.ship.update(dt, t)
    })
  }

  return { group, update, ships }
}

// ----------------------------------------------------------------------------
// Texture de halo radial (réutilisée pour la lueur anti-grav).
// ----------------------------------------------------------------------------
function makeGlowTexture(color) {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const hex = '#' + new THREE.Color(color).getHexString()
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, hex)
  g.addColorStop(0.4, hex)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.globalAlpha = 0.7
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export default createAlienShip

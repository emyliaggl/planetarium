import * as THREE from 'three'

// ============================================================================
// Fusée + astronaute, construits procéduralement en THREE.Group.
//
// La fusée orbite autour de la Terre (distance ~ 24 en unités de scène, juste
// au-delà de la Terre à 22). Elle renvoie { group, update(dt, t) } où update
// doit être appelé chaque frame pour animer flammes + léger oscillation.
// ============================================================================

export function createRocket() {
  const group = new THREE.Group()

  // --- Corps principal (cylindre blanc) ---
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf5f5f5,
    roughness: 0.5,
    metalness: 0.3,
  })
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.5,
    metalness: 0.2,
  })

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 16), whiteMat)
  group.add(body)

  // --- Bande rouge décorative ---
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.181, 0.181, 0.15, 16), redMat)
  stripe.position.y = 0.15
  group.add(stripe)

  // --- Cône du haut (pointe rouge) ---
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 16), redMat)
  nose.position.y = 0.78
  group.add(nose)

  // --- Hublot (sphère cyan émissive, on voit l'astronaute à travers) ---
  const windowMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85,
    }),
  )
  windowMesh.position.set(0, 0.35, 0.16)
  group.add(windowMesh)

  // --- Astronaute visible DANS le hublot ---
  const astronaut = new THREE.Group()
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x444444,
    emissiveIntensity: 0.3,
    roughness: 0.6,
  })
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), helmetMat)
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 16, 0, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.4,
      roughness: 0.1,
      metalness: 0.6,
    }),
  )
  visor.rotation.y = -Math.PI / 2
  visor.position.set(0, 0, 0.03)
  helmet.add(visor)
  astronaut.add(helmet)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.08, 4, 8), helmetMat)
  torso.position.y = -0.12
  astronaut.add(torso)
  astronaut.position.set(0, 0.32, 0.17)
  astronaut.scale.setScalar(0.9)
  group.add(astronaut)

  // --- Ailerons (3x autour de la base) ---
  const finShape = new THREE.Shape()
  finShape.moveTo(0, 0)
  finShape.lineTo(0.2, 0)
  finShape.lineTo(0, -0.3)
  finShape.lineTo(0, 0)
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.02, bevelEnabled: false })
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(finGeo, redMat)
    fin.rotation.y = (i / 3) * Math.PI * 2
    fin.position.set(0, -0.55, 0)
    fin.translateX(0.17)
    group.add(fin)
  }

  // --- Flammes (sprites additifs qui clignotent) ---
  const flames = []
  const flameTex = makeFlameTexture()
  for (let i = 0; i < 3; i++) {
    const flame = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameTex,
        color: i === 0 ? 0xffd700 : i === 1 ? 0xff6b00 : 0xff3b00,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    flame.scale.set(0.3, 0.5 + i * 0.15, 1)
    flame.position.set((i - 1) * 0.06, -0.85 - i * 0.05, 0)
    group.add(flame)
    flames.push(flame)
  }

  // La fusée pointe vers +X (sens de l'orbite)
  group.rotation.z = Math.PI / 2

  // --- Update appelé chaque frame ---
  const update = (_dt, t) => {
    flames.forEach((f, i) => {
      const flicker = 0.7 + 0.3 * Math.sin(t * 20 + i * 1.7)
      f.scale.y = (0.5 + i * 0.15) * flicker
      f.material.opacity = 0.6 + 0.4 * flicker
    })
    group.rotation.z = Math.PI / 2 + Math.sin(t * 1.5) * 0.05
  }

  return { group, update }
}

// --- Texture de flamme procédurale ---
function makeFlameTexture() {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,200,1)')
  g.addColorStop(0.4, 'rgba(255,180,40,0.8)')
  g.addColorStop(1, 'rgba(255,80,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

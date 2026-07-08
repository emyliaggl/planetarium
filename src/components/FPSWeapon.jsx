import * as THREE from 'three'

// ============================================================================
// Pistolet laser en vue subjective (FPS), attaché à la caméra.
//
// Le groupe renvoyé doit être ajouté comme enfant de la caméra (viewmodel).
// Positionné en bas à droite du champ de vision. Contient :
//   - le corps du pistolet (procédural low-poly)
//   - un point lumineux émissif (noyaux d'énergie)
//   - un flash de bouche (sprite additif, activé brièvement à chaque tir)
//
// createFPSWeapon() -> { group, fire(), update(dt), isFiring }
//
//   fire() : déclenche le recul + le flash. À appeler au moment du tir.
//   update(dt) : à appeler chaque frame (décline le recul + fade du flash).
// ============================================================================

export function createFPSWeapon() {
  const group = new THREE.Group()

  // Position "viewmodel" : bas-droite de l'écran, légèrement incliné vers le joueur.
  group.position.set(0.28, -0.28, -0.6)
  group.rotation.y = -0.08

  // --- Matériaux ---
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a35,
    roughness: 0.35,
    metalness: 0.85,
  })
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0xa855f7,
    emissiveIntensity: 1.4,
    roughness: 0.3,
    metalness: 0.4,
  })
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x14141c, roughness: 0.9 })

  // --- Corps principal (canne en avant) ---
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.4), metalMat)
  barrel.position.set(0, 0.02, -0.15)
  group.add(barrel)

  // Extrémité du canon (émetteur)
  const muzzleTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12),
    accentMat,
  )
  muzzleTip.rotation.x = Math.PI / 2
  muzzleTip.position.set(0, 0.02, -0.36)
  group.add(muzzleTip)

  // --- Poignée ---
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.1), gripMat)
  grip.position.set(0, -0.12, 0.02)
  grip.rotation.x = 0.25
  group.add(grip)

  // --- pontet + garde-main ---
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), metalMat)
  guard.position.set(0, -0.04, -0.04)
  guard.rotation.x = -Math.PI / 2
  group.add(guard)

  // --- Noyau d'énergie (voyant qui pulse) ---
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 12),
    accentMat,
  )
  core.position.set(0, 0.1, -0.05)
  group.add(core)

  // --- Détails décoratifs (lignes lumineuses sur le côté) ---
  for (let i = 0; i < 2; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.02, 0.2), accentMat)
    stripe.position.set(i === 0 ? 0.042 : -0.042, 0.04, -0.15)
    group.add(stripe)
  }

  // --- Flash de bouche (sprite additif, masqué par défaut) ---
  const flashTex = makeFlashTexture()
  const muzzleFlash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flashTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  )
  muzzleFlash.scale.set(0.5, 0.5, 1)
  muzzleFlash.position.set(0, 0.02, -0.42)
  muzzleFlash.renderOrder = 1001
  group.add(muzzleFlash)

  // Point lumineux dynamique à la bouche (éclairage de scène au tir)
  const muzzleLight = new THREE.PointLight(0xa855f7, 0, 4, 2)
  muzzleLight.position.set(0, 0.02, -0.42)
  group.add(muzzleLight)

  // --- État recul / flash ---
  let recoil = 0      // 0..1, décline après un tir
  let flashLife = 0   // durée restante du flash
  let basePos = group.position.clone()
  let baseRot = group.rotation.clone()

  const fire = () => {
    recoil = 1
    flashLife = 0.06
    muzzleFlash.material.opacity = 1
    muzzleFlash.material.rotation = Math.random() * Math.PI
    muzzleFlash.scale.setScalar(0.4 + Math.random() * 0.2)
    muzzleLight.intensity = 3
  }

  const update = (dt) => {
    // Déclin du recul (lerp vers la position de repos)
    recoil = Math.max(0, recoil - dt * 8)
    // Le recul ramène l'arme vers le joueur (z+) et lève légèrement la bouche
    group.position.z = basePos.z + recoil * 0.06
    group.position.y = basePos.y + recoil * 0.02
    group.rotation.x = baseRot.x + recoil * 0.15

    // Déclin du flash
    flashLife = Math.max(0, flashLife - dt)
    muzzleFlash.material.opacity = flashLife > 0 ? Math.min(1, flashLife / 0.06) : 0
    muzzleLight.intensity = flashLife > 0 ? 3 * (flashLife / 0.06) : 0

    // Pulsation du noyau d'énergie
    const t = performance.now() * 0.001
    core.material.emissiveIntensity = 1.2 + Math.sin(t * 4) * 0.5
  }

  // Mettre le groupe à l'échelle du viewmodel FPS
  group.scale.setScalar(1)

  return { group, fire, update, get isFiring() { return flashLife > 0 } }
}

// ----------------------------------------------------------------------------
// Texture de flash : explosion radiale blanche/jaune sur canvas 2D.
// ----------------------------------------------------------------------------
function makeFlashTexture() {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,230,150,0.9)')
  g.addColorStop(0.6, 'rgba(200,100,255,0.5)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export default createFPSWeapon

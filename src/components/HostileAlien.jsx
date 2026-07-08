import * as THREE from 'three'

// ============================================================================
// Extraterrestre hostile — gardien des planètes.
//
// Variante agressive de l'alien festif (Alien3D.jsx) : posture penchée,
// griffes, yeux rouges lumineux, antennes rabattues. Pensé pour le combat FPS.
//
// Ce composant est PILOTÉ par le moteur de jeu (SurfaceView). Il ne contient
// aucune logique d'IA — seulement l'apparence + une animation d'ambiance
// (respiration, balancement) + une méthode hitFlash() pour le feedback de
// dégât. La barre de PV flotte au-dessus de l'alien (billboard qui fait
// toujours face à la caméra).
//
// createHostileAlien({ color, maxHealth }) ->
//   { group, update(dt, t, state), setHealth(ratio), hitFlash(), die(), isDead }
//
//   state : 'idle' | 'chase' | 'attack' (modifie l'animation d'ambiance)
// ============================================================================

export function createHostileAlien({ color = 0x84cc16, maxHealth = 25, scale = 1 } = {}) {
  const group = new THREE.Group()
  group.scale.setScalar(scale)

  const col = new THREE.Color(color)
  const skinMat = new THREE.MeshStandardMaterial({
    color: col,
    roughness: 0.55,
    metalness: 0.1,
    emissive: col.clone().multiplyScalar(0.4),
    emissiveIntensity: 0.25,
  })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4 })
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff2020,
    emissive: 0xff2020,
    emissiveIntensity: 2.5,
  })

  // --- Tête (crâne allongé, penché vers l'avant) ---
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), skinMat)
  head.scale.set(0.85, 1.1, 0.9)
  head.position.set(0, 1.0, 0.05)
  group.add(head)

  // Crête osseuse sur le sommet du crâne
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), darkMat)
  crest.position.set(0, 1.32, -0.05)
  crest.rotation.x = -0.3
  group.add(crest)

  // --- Yeux rouges lumineux (en amande, agressifs) ---
  const eyeGeo = new THREE.SphereGeometry(0.07, 10, 10)
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
  leftEye.scale.set(1.4, 0.7, 0.7)
  leftEye.position.set(-0.13, 1.02, 0.27)
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
  rightEye.scale.set(1.4, 0.7, 0.7)
  rightEye.position.set(0.13, 1.02, 0.27)
  group.add(leftEye, rightEye)

  // --- Bouche pleine de dents (cônes blancs) ---
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 16, Math.PI), darkMat)
  mouth.position.set(0, 0.88, 0.3)
  mouth.rotation.x = Math.PI
  group.add(mouth)
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.3 })
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), toothMat)
    tooth.position.set(-0.08 + i * 0.04, 0.84, 0.32)
    tooth.rotation.x = Math.PI
    group.add(tooth)
  }

  // --- Corps (tronc penché vers l'avant, posture de prédateur) ---
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.35, 6, 12), skinMat)
  torso.position.set(0, 0.5, 0.05)
  torso.rotation.x = 0.25
  group.add(torso)

  // --- Bras longs avec griffes (groupes pivotant à l'épaule) ---
  const armMat = skinMat
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.4, 4, 8)
  const makeArm = (side) => {
    const arm = new THREE.Group()
    const upperArm = new THREE.Mesh(armGeo, armMat)
    upperArm.position.y = -0.22
    arm.add(upperArm)
    // Griffe (3 cônes) à l'extrémité
    const clawGroup = new THREE.Group()
    clawGroup.position.y = -0.46
    for (let j = -1; j <= 1; j++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), darkMat)
      claw.position.set(j * 0.04, -0.06, 0.04)
      claw.rotation.x = Math.PI
      clawGroup.add(claw)
    }
    arm.add(clawGroup)
    arm.position.set(side * 0.3, 0.62, 0.05)
    arm.rotation.z = side * 0.35
    arm.rotation.x = 0.5 // bras vers l'avant, prêts à griffer
    group.add(arm)
    return arm
  }
  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)

  // --- Jambes fléchies (posture accroupie) ---
  const legGeo = new THREE.CapsuleGeometry(0.08, 0.3, 4, 8)
  const leftLeg = new THREE.Mesh(legGeo, skinMat)
  leftLeg.position.set(-0.13, 0.15, 0)
  leftLeg.rotation.x = 0.3
  const rightLeg = new THREE.Mesh(legGeo, skinMat)
  rightLeg.position.set(0.13, 0.15, 0)
  rightLeg.rotation.x = 0.3
  group.add(leftLeg, rightLeg)

  // --- Antennes rabattues vers l'arrière ---
  for (let i = 0; i < 2; i++) {
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6),
      skinMat,
    )
    antenna.position.set((i === 0 ? -0.14 : 0.14), 1.28, -0.1)
    antenna.rotation.x = -0.6
    antenna.rotation.z = (i === 0 ? -0.4 : 0.4)
    group.add(antenna)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat)
    tip.position.set((i === 0 ? -0.14 : 0.14), 1.4, -0.22)
    group.add(tip)
  }

  // --- Barre de vie flottante (billboard qui fait face à la caméra) ---
  const hpBar = createHealthBar()
  hpBar.position.set(0, 1.75, 0)
  group.add(hpBar)

  // --- État vivant ---
  let isDead = false
  let flashTimer = 0

  // Animation d'ambiance : respiration + balancement. state change l'allure.
  const update = (dt, t, state = 'idle') => {
    if (isDead) return
    const beat = state === 'chase' ? t * 8 : state === 'attack' ? t * 12 : t * 3
    // Respiration : le corps monte/descend
    group.position.y = (group.userData.baseY || 0) + Math.abs(Math.sin(beat)) * 0.08
    // Balancement agité
    group.rotation.z = Math.sin(beat * 0.6) * 0.12
    head.rotation.y = Math.sin(beat * 0.4) * 0.3
    // Bras qui bougent (plus frénétique en poursuite)
    const armAmp = state === 'chase' ? 0.6 : 0.25
    leftArm.rotation.x = 0.5 + Math.sin(beat) * armAmp
    rightArm.rotation.x = 0.5 + Math.cos(beat) * armAmp
    // Yeux qui clignent (vif)
    const blink = Math.sin(t * 2 + group.id) > 0.95 ? 0.1 : 1
    leftEye.scale.y = 0.7 * blink
    rightEye.scale.y = 0.7 * blink

    // Flash de dégât (blanchâtre) qui s'estompe
    if (flashTimer > 0) {
      flashTimer -= dt
      const f = Math.max(0, flashTimer / 0.15)
      skinMat.emissive.setRGB(f, f * 0.4 + col.g * 0.4, f * 0.4)
    }
  }

  const setHealth = (ratio) => {
    hpBar.userData.setRatio(Math.max(0, Math.min(1, ratio)))
    // Invisibilité progressive quand très blessé
    hpBar.visible = ratio < 1
  }

  const hitFlash = () => {
    flashTimer = 0.15
  }

  const die = () => {
    isDead = true
    // Animation de mort gérée par le moteur (on cache juste ici)
    hpBar.visible = false
  }

  return { group, update, setHealth, hitFlash, die, get isDead() { return isDead } }
}

// ----------------------------------------------------------------------------
// Barre de vie billboard (toujours face caméra via le moteur).
// Deux plans : fond noir + barre colorée dont l'échelle X = ratio de PV.
// On expose userData.setRatio(ratio) pour la piloter depuis l'extérieur.
// ----------------------------------------------------------------------------
function createHealthBar(width = 0.9, height = 0.1) {
  const bar = new THREE.Group()

  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.8, depthTest: false }),
  )
  bg.renderOrder = 999
  bar.add(bg)

  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.95, depthTest: false }),
  )
  fill.position.z = 0.001
  fill.renderOrder = 1000
  bar.add(fill)

  bar.userData.setRatio = (ratio) => {
    fill.scale.x = Math.max(0.001, ratio)
    fill.position.x = -(width * (1 - ratio)) / 2
    // Couleur : vert -> jaune -> rouge selon les PV
    fill.material.color.setRGB(
      ratio > 0.5 ? 1 - (ratio - 0.5) * 2 : 1,
      ratio > 0.5 ? 1 : ratio * 2,
      0.1,
    )
  }
  bar.userData.setRatio(1)

  return bar
}

export default createHostileAlien

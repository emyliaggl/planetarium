import * as THREE from 'three'

// ============================================================================
// Martien low-poly + animation de fête (danse).
//
// createAlien() renvoie { group, update(t), leftArm, rightArm, head } :
// - update(t) : à appeler chaque frame avec le temps écoulé (secondes).
//   Anime un balancement du corps + sautilles + bras qui montent/descendent
//   façon "hands in the air". La phase est aléatoire pour qu'un groupe de 3
//   aliens ne danse pas de façon synchronisée.
// - userData.alienId est posé sur le groupe pour le raycaster (clic → dialogue).
//
// Échelle : ~1 unité. On le scale ensuite à l'usage selon la planète hôte.
// ============================================================================

export function createAlien({ id = 'alien', color = 0x84cc16, phase = 0 } = {}) {
  const group = new THREE.Group()
  group.userData.alienId = id

  // Matériaux partagés
  const skinMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    metalness: 0.1,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.15,
  })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4 })

  // --- Tête (grosse sphère, style martien) ---
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), skinMat)
  head.position.y = 0.85
  group.add(head)

  // --- Yeux noirs (grosses pupilles, style "grey alien") ---
  const eyeGeo = new THREE.SphereGeometry(0.08, 12, 12)
  const leftEye = new THREE.Mesh(eyeGeo, darkMat)
  leftEye.position.set(-0.12, 0.9, 0.28)
  const rightEye = new THREE.Mesh(eyeGeo, darkMat)
  rightEye.position.set(0.12, 0.9, 0.28)
  group.add(leftEye, rightEye)

  // --- Bouche (petit sourire festif) ---
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI),
    darkMat,
  )
  mouth.position.set(0, 0.78, 0.33)
  mouth.rotation.x = Math.PI
  group.add(mouth)

  // --- Antennes (2) avec boule au bout ---
  const antennaMat = skinMat
  for (let i = 0; i < 2; i++) {
    const antenna = new THREE.Group()
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8),
      antennaMat,
    )
    stem.position.y = 0.15
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), antennaMat)
    tip.position.y = 0.32
    antenna.add(stem, tip)
    antenna.position.set((i === 0 ? -0.15 : 0.15), 1.1, 0)
    antenna.rotation.z = (i === 0 ? -0.3 : 0.3)
    head.add(antenna) // attaché à la tête pour suivre ses mouvements
  }

  // --- Corps (capsule) ---
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.3, 6, 12), skinMat)
  torso.position.y = 0.35
  group.add(torso)

  // --- Bras (2) : groupes pivotant à l'épaule, animés en danse ---
  const armGeo = new THREE.CapsuleGeometry(0.06, 0.25, 4, 8)
  const leftArm = new THREE.Group()
  const leftArmMesh = new THREE.Mesh(armGeo, skinMat)
  leftArmMesh.position.y = -0.15
  leftArm.add(leftArmMesh)
  leftArm.position.set(-0.28, 0.5, 0)
  group.add(leftArm)

  const rightArm = new THREE.Group()
  const rightArmMesh = new THREE.Mesh(armGeo, skinMat)
  rightArmMesh.position.y = -0.15
  rightArm.add(rightArmMesh)
  rightArm.position.set(0.28, 0.5, 0)
  group.add(rightArm)

  // --- Jambes (2) ---
  const legGeo = new THREE.CapsuleGeometry(0.07, 0.2, 4, 8)
  const leftLeg = new THREE.Mesh(legGeo, skinMat)
  leftLeg.position.set(-0.12, 0.05, 0)
  const rightLeg = new THREE.Mesh(legGeo, skinMat)
  rightLeg.position.set(0.12, 0.05, 0)
  group.add(leftLeg, rightLeg)

  // --- Animation de fête ---
  // Chaque alien a sa phase pour désynchroniser la chorégraphie.
  const update = (t) => {
    const beat = t * 4 + phase
    // Saut régulier (sur la beat)
    group.position.y = group.userData.baseY + Math.abs(Math.sin(beat)) * 0.18
    // Balancement du corps
    group.rotation.z = Math.sin(beat * 0.5) * 0.18
    // Bras en l'air qui oscillent (hands in the air !)
    leftArm.rotation.x = -Math.PI / 2 + Math.sin(beat) * 0.4
    leftArm.rotation.z = -0.3 + Math.cos(beat) * 0.2
    rightArm.rotation.x = -Math.PI / 2 + Math.cos(beat) * 0.4
    rightArm.rotation.z = 0.3 + Math.sin(beat) * 0.2
    // Tête qui bouge au rythme
    head.rotation.z = Math.sin(beat * 0.7) * 0.15
    head.rotation.y = Math.sin(beat * 0.3) * 0.25
  }

  return { group, update, leftArm, rightArm, head }
}

// ============================================================================
// Groupe de N aliens placés en cercle sur les anneaux d'une planète.
// Chaque alien est orienté vers l'extérieur, légèrement incliné pour qu'on
// les voie depuis la caméra au-dessus.
//
// @param {{count?: number, innerRadius: number, outerRadius: number, color?: number}}
// @returns {{ group: THREE.Group, update: (t)=>void, aliens: array }}
// ============================================================================
export function createAlienParty({ count = 3, innerRadius, outerRadius, color = 0x84cc16 }) {
  const group = new THREE.Group()
  const aliens = []
  const ringRadius = (innerRadius + outerRadius) / 2

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    const alien = createAlien({
      id: `saturn_alien_${i}`,
      color,
      phase: i * 2.1, // décalage de chorégraphie
    })
    alien.group.position.set(
      Math.cos(angle) * ringRadius,
      0,
      Math.sin(angle) * ringRadius,
    )
    alien.group.userData.baseY = 0
    alien.group.rotation.y = -angle + Math.PI / 2 // tournés vers l'extérieur
    alien.group.scale.setScalar(0.9)
    group.add(alien.group)
    aliens.push(alien)
  }

  const update = (t) => aliens.forEach((a) => a.update(t))

  return { group, update, aliens }
}

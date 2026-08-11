import * as THREE from 'three'

// ============================================================================
// Martien low-poly + animation de fête (danse).
//
// Hiérarchie :
//   group     → position sur l'anneau + orientation (tilt redressé, facing)
//     body    → meshes + danse (saut, spin, sway) — reste bien debout
//
// createAlien() → { group, update(t), ... }
// createAlienParty() → { group, update(t), aliens, boombox }
// ============================================================================

const JUMP_HEIGHT = 0.42
const BEAT_SPEED = 5.0
const SPIN_SPEED = 0.55
const BODY_SWAY = 0.08
const PARTY_COLORS = [0xff66cc, 0x66ffcc, 0xffee55, 0x84cc16, 0x66aaff]

export function createAlien({ id = 'alien', color = 0x84cc16, phase = 0 } = {}) {
  // Racine : orientation fixe (redressement anneau + face)
  const group = new THREE.Group()
  group.userData.alienId = id
  group.userData.baseY = 0
  group.userData.baseRotX = 0
  group.userData.baseRotY = 0

  // Corps animé : enfant pour ne pas casser le redressement Euler
  const body = new THREE.Group()
  group.add(body)

  const skinMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.15,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.35,
  })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4 })

  // --- Tête ---
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), skinMat)
  head.position.y = 0.85
  body.add(head)

  const eyeGeo = new THREE.SphereGeometry(0.08, 12, 12)
  const leftEye = new THREE.Mesh(eyeGeo, darkMat)
  leftEye.position.set(-0.12, 0.05, 0.28)
  const rightEye = new THREE.Mesh(eyeGeo, darkMat)
  rightEye.position.set(0.12, 0.05, 0.28)
  head.add(leftEye, rightEye)

  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI),
    darkMat,
  )
  mouth.position.set(0, -0.07, 0.33)
  mouth.rotation.x = Math.PI
  head.add(mouth)

  // --- Antennes ---
  const antennaTips = []
  for (let i = 0; i < 2; i++) {
    const antenna = new THREE.Group()
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8),
      skinMat,
    )
    stem.position.y = 0.14
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xff66cc,
      emissive: 0xff66cc,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    })
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), tipMat)
    tip.position.y = 0.3
    antenna.add(stem, tip)
    antenna.position.set(i === 0 ? -0.12 : 0.12, 0.32, 0)
    antenna.rotation.z = i === 0 ? -0.35 : 0.35
    head.add(antenna)
    antennaTips.push(tipMat)
  }

  // --- Corps ---
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.3, 6, 12), skinMat)
  torso.position.y = 0.35
  body.add(torso)

  // --- Bras ---
  const armGeo = new THREE.CapsuleGeometry(0.06, 0.25, 4, 8)
  const leftArm = new THREE.Group()
  const leftArmMesh = new THREE.Mesh(armGeo, skinMat)
  leftArmMesh.position.y = -0.15
  leftArm.add(leftArmMesh)
  leftArm.position.set(-0.28, 0.5, 0)
  body.add(leftArm)

  const rightArm = new THREE.Group()
  const rightArmMesh = new THREE.Mesh(armGeo, skinMat)
  rightArmMesh.position.y = -0.15
  rightArm.add(rightArmMesh)
  rightArm.position.set(0.28, 0.5, 0)
  body.add(rightArm)

  // --- Jambes ---
  const legGeo = new THREE.CapsuleGeometry(0.07, 0.2, 4, 8)
  const leftLeg = new THREE.Group()
  const leftLegMesh = new THREE.Mesh(legGeo, skinMat)
  leftLegMesh.position.y = -0.12
  leftLeg.add(leftLegMesh)
  leftLeg.position.set(-0.12, 0.18, 0)
  body.add(leftLeg)

  const rightLeg = new THREE.Group()
  const rightLegMesh = new THREE.Mesh(legGeo, skinMat)
  rightLegMesh.position.y = -0.12
  rightLeg.add(rightLegMesh)
  rightLeg.position.set(0.12, 0.18, 0)
  body.add(rightLeg)

  // --- Halo ---
  const partyLight = new THREE.PointLight(0xff66cc, 1.4, 4.5, 2)
  partyLight.position.set(0, 0.4, 0)
  body.add(partyLight)

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makePartyGlowTexture(),
      color: 0xff66cc,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  glowSprite.position.y = 0.15
  glowSprite.scale.set(1.8, 1.8, 1)
  body.add(glowSprite)

  const danceStyle = Math.floor(phase) % 3

  const update = (t) => {
    const beat = t * BEAT_SPEED + phase
    const bounce = Math.abs(Math.sin(beat))
    const standHeight = group.userData.standHeight ?? 0.25
    const baseRotX = group.userData.baseRotX ?? 0
    const baseRotY = group.userData.baseRotY ?? 0
    const baseX = group.userData.baseX ?? group.position.x
    const baseZ = group.userData.baseZ ?? group.position.z

    // Hauteur / saut dans l'espace PARENT (plan de l'anneau, +Y = au-dessus).
    // Si on lève via body.position.y après redressement, ça pousse vers +Y Saturne
    // et la tête finit dans la planète sur une moitié de l'anneau.
    group.position.set(baseX, standHeight + bounce * JUMP_HEIGHT, baseZ)
    group.rotation.x = baseRotX
    group.rotation.y = baseRotY
    group.rotation.z = 0

    // Danse : rotations seulement (pas de translation verticale ici)
    body.position.y = 0
    body.rotation.y = t * SPIN_SPEED
    body.rotation.z = Math.sin(beat * 0.5) * BODY_SWAY
    body.rotation.x = Math.sin(beat * 0.35) * 0.04

    if (danceStyle === 0) {
      leftArm.rotation.x = -Math.PI / 2 - 0.2 + Math.sin(beat) * 0.55
      leftArm.rotation.z = -0.45 + Math.cos(beat) * 0.35
      rightArm.rotation.x = -Math.PI / 2 - 0.2 + Math.cos(beat) * 0.55
      rightArm.rotation.z = 0.45 + Math.sin(beat) * 0.35
    } else if (danceStyle === 1) {
      leftArm.rotation.x = -0.4 + Math.sin(beat) * 0.9
      leftArm.rotation.z = -0.8 + Math.sin(beat * 2) * 0.4
      rightArm.rotation.x = -0.4 + Math.cos(beat) * 0.9
      rightArm.rotation.z = 0.8 + Math.cos(beat * 2) * 0.4
    } else {
      const pump = Math.sin(beat * 2) * 0.7
      leftArm.rotation.x = -Math.PI / 2.4 + pump
      leftArm.rotation.z = -0.2
      rightArm.rotation.x = -Math.PI / 2.4 + pump
      rightArm.rotation.z = 0.2
    }

    leftLeg.rotation.x = Math.sin(beat) * 0.65
    rightLeg.rotation.x = Math.sin(beat + Math.PI) * 0.65

    head.rotation.z = Math.sin(beat * 0.7) * 0.18
    head.rotation.x = Math.sin(beat) * 0.1
    head.rotation.y = Math.sin(beat * 0.35) * 0.28

    const pulse = 0.6 + bounce * 1.4
    antennaTips.forEach((mat, i) => {
      mat.emissiveIntensity = pulse + (i === 0 ? 0 : 0.3)
      mat.color.setHex(PARTY_COLORS[Math.floor(t * 3 + i + phase) % PARTY_COLORS.length])
      mat.emissive.copy(mat.color)
    })
    skinMat.emissiveIntensity = 0.25 + bounce * 0.45

    const lightColor = PARTY_COLORS[Math.floor(t * 2 + phase) % PARTY_COLORS.length]
    partyLight.color.setHex(lightColor)
    partyLight.intensity = 0.8 + bounce * 2.2
    glowSprite.material.color.setHex(lightColor)
    glowSprite.material.opacity = 0.35 + bounce * 0.55
    glowSprite.scale.setScalar(1.4 + bounce * 1.2)
  }

  return { group, body, update, leftArm, rightArm, leftLeg, rightLeg, head }
}

// ============================================================================
// Groupe de N aliens en cercle sur les anneaux + boombox + confettis.
// ============================================================================
export function createAlienParty({
  count = 3,
  innerRadius,
  outerRadius,
  color = 0x84cc16,
} = {}) {
  const group = new THREE.Group()
  const aliens = []
  // Plus vers l'extérieur des anneaux pour rester loin de la planète
  const ringRadius = innerRadius + (outerRadius - innerRadius) * 0.72

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    const alien = createAlien({
      id: `saturn_alien_${i}`,
      color,
      phase: i * 2.1,
    })
    const x = Math.cos(angle) * ringRadius
    const z = Math.sin(angle) * ringRadius
    alien.group.position.set(x, 0.25, z)
    alien.group.userData.baseX = x
    alien.group.userData.baseZ = z
    alien.group.userData.standHeight = 0.25
    alien.group.userData.baseRotY = -angle + Math.PI / 2
    alien.group.rotation.y = alien.group.userData.baseRotY
    alien.group.scale.setScalar(1.35)
    group.add(alien.group)
    aliens.push(alien)
  }

  // Boombox entre 2 aliens, au-dessus de l'anneau (Y parent), hors de la planète
  const boomAngle = Math.PI / count
  const boomRadius = ringRadius * 0.95
  const boomSlot = new THREE.Group()
  const boomX = Math.cos(boomAngle) * boomRadius
  const boomZ = Math.sin(boomAngle) * boomRadius
  boomSlot.position.set(boomX, 0.55, boomZ)
  boomSlot.userData.baseX = boomX
  boomSlot.userData.baseZ = boomZ
  boomSlot.userData.baseY = 0.55
  boomSlot.userData.baseRotY = -boomAngle + Math.PI / 2

  const boombox = createBoombox()
  boombox.userData.baseScale = 1.2
  boombox.scale.setScalar(1.2)
  boomSlot.add(boombox)
  group.add(boomSlot)

  const confetti = createConfetti({
    radius: ringRadius,
    count: 80,
  })
  group.add(confetti.points)

  const update = (t) => {
    const ringTilt = group.userData.ringTilt ?? 0
    group.rotation.x = ringTilt
    group.rotation.y = t * 0.18

    aliens.forEach((a) => a.update(t))
    confetti.update(t)

    // Slot boombox : hauteur dans le plan anneau (+Y parent), orientation redressée
    const bass = Math.abs(Math.sin(t * BEAT_SPEED * 2))
    boomSlot.position.set(
      boomSlot.userData.baseX,
      (boomSlot.userData.baseY ?? 0.55) + bass * 0.08,
      boomSlot.userData.baseZ,
    )
    boomSlot.rotation.x = boomSlot.userData.baseRotX ?? 0
    boomSlot.rotation.y = boomSlot.userData.baseRotY ?? 0
    boomSlot.rotation.z = 0

    const baseScale = boombox.userData.baseScale ?? 1.2
    boombox.scale.setScalar(baseScale + bass * 0.1)
    boombox.rotation.z = Math.sin(t * 8) * 0.04
  }

  return { group, update, aliens, boombox, boomSlot }
}

function createBoombox() {
  const box = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a22,
    roughness: 0.4,
    metalness: 0.6,
    emissive: 0x221133,
    emissiveIntensity: 0.4,
  })
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.35), bodyMat)
  body.position.y = 0.2
  box.add(body)

  const speakerMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xff66cc,
    emissiveIntensity: 0.8,
  })
  const leftSp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), speakerMat)
  leftSp.rotation.x = Math.PI / 2
  leftSp.position.set(-0.18, 0.22, 0.18)
  const rightSp = leftSp.clone()
  rightSp.position.x = 0.18
  box.add(leftSp, rightSp)

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.025, 8, 16, Math.PI),
    bodyMat,
  )
  handle.position.set(0, 0.42, 0)
  handle.rotation.x = Math.PI
  box.add(handle)

  return box
}

function createConfetti({ radius, count = 60 }) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const baseX = new Float32Array(count)
  const baseZ = new Float32Array(count)
  const phases = new Float32Array(count)
  const color = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const r = radius + (Math.random() - 0.5) * 1.8
    baseX[i] = Math.cos(a) * r
    baseZ[i] = Math.sin(a) * r
    positions[i * 3] = baseX[i]
    positions[i * 3 + 1] = Math.random() * 1.2
    positions[i * 3 + 2] = baseZ[i]
    color.setHex(PARTY_COLORS[i % PARTY_COLORS.length])
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
    phases[i] = Math.random() * Math.PI * 2
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const mat = new THREE.PointsMaterial({
    size: 0.12,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const points = new THREE.Points(geo, mat)

  const update = (t) => {
    const pos = geo.attributes.position.array
    for (let i = 0; i < count; i++) {
      const p = phases[i]
      pos[i * 3] = baseX[i] + Math.sin(t * 3 + p) * 0.25
      pos[i * 3 + 1] = (t * 0.9 + p) % 2.2
      pos[i * 3 + 2] = baseZ[i] + Math.cos(t * 2.5 + p) * 0.25
    }
    geo.attributes.position.needsUpdate = true
  }

  return { points, update }
}

function makePartyGlowTexture() {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,120,220,0.55)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

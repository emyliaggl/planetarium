import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { PLANETS } from '../data/planets'
import { getMoonsByPlanetId } from '../data/moons'
import {
  createPlanetMaterial,
  createSunMaterial,
  createRingMaterial,
  fixRingUVs,
} from './textures'
import { createRocket } from './Rocket3D'
import { createAlienParty } from './Alien3D'
import { createStarfield } from './Starfield3D'
import { createAlienShipSquadron } from './AlienShip3D'
import { createMoon } from './Moon3D'

// ============================================================================
// Système solaire 3D (Three.js brut — pas de react-three-fiber pour garder un
// bundle maîtrisé et un contrôle fin des perfs).
//
// - Soleil + 8 planètes en orbites compressées
// - Lunes majeures en orbite autour de leur planète (pivot séparé = pas de
//   spin hérité de la rotation planétaire)
// - Anneaux pour Saturne & Uranus
// - Survol = surbrillance + scale doux ; clic = ouverture modale
// - Raycaster sur la planète pour le clic (tolérance généreuse)
// - Vitesse d'animation pilotée par prop (pause / accélération)
// ============================================================================

export default function SolarSystem3D({
  onSelectPlanet,
  onSelectAlien,
  selectedId,
  speed = 1,
  showOrbits = true,
}) {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const planetMeshes = useRef([]) // [{ mesh, planet, group, glow, angle, moonsPivot }]
  const moonMeshes = useRef([]) // [{ mesh, moon, angle }]
  const rocketRef = useRef(null)
  const alienPartyRef = useRef(null) // { group, update, aliens }
  const starfieldRef = useRef(null) // { points, update }
  const shipSquadronRef = useRef(null) // { group, update, ships }
  const rafRef = useRef(0)
  const [hoveredLabel, setHoveredLabel] = useState(null) // { id, name }
  const hoveredIdRef = useRef(null)

  // garde hoveredId accessible dans la boucle de rendu
  useEffect(() => {
    hoveredIdRef.current = hoveredLabel?.id ?? null
  }, [hoveredLabel])

  const pointer = useRef({ x: 0, y: 0 })

  // ---------- Setup scène (une fois) ----------
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x03020a, 0.0035)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(
      55,
      mount.clientWidth / mount.clientHeight,
      0.1,
      2000,
    )
    camera.position.set(0, 45, 95)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    mount.appendChild(renderer.domElement)

    // ----- Lumières -----
    const ambient = new THREE.AmbientLight(0x404060, 0.55)
    scene.add(ambient)
    const sunLight = new THREE.PointLight(0xffd27f, 3.2, 600, 1.4)
    sunLight.position.set(0, 0, 0)
    scene.add(sunLight)

    // ----- Champ d'étoiles 3D (profondeur + parallax au mouvement caméra) -----
    const starfield = createStarfield({ count: 3000 })
    scene.add(starfield.points)
    starfieldRef.current = starfield

    // ----- Escadrille de vaisseaux extraterrestres en patrouille -----
    const squadron = createAlienShipSquadron({ count: 3 })
    scene.add(squadron.group)
    shipSquadronRef.current = squadron

    // ----- Soleil (texture réelle) -----
    const sunGeo = new THREE.SphereGeometry(6, 64, 64)
    const sunMat = createSunMaterial()
    const sunMesh = new THREE.Mesh(sunGeo, sunMat)
    sunMesh.userData = { planetId: 'sun' }
    scene.add(sunMesh)

    // Halo du soleil (sprite qui fait "bloom" sans postprocessing)
    const haloTex = makeGlowTexture('#ffae3b')
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffae3b,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    halo.scale.set(34, 34, 1)
    scene.add(halo)

    // ----- Planètes + lunes -----
    planetMeshes.current = []
    moonMeshes.current = []
    const orbitRings = []

    PLANETS.filter((p) => p.id !== 'sun').forEach((planet) => {
      const group = new THREE.Group() // pivot orbital
      scene.add(group)

      const radius = Math.max(0.2, planet.radius)
      const geo = new THREE.SphereGeometry(radius, 48, 48)
      const mat = createPlanetMaterial(planet)
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.x = planet.distance
      mesh.userData = { planetId: planet.id }
      group.add(mesh)

      // Halo / atmosphère douce pour la Terre & géantes gazeuses
      let glow = null
      if (planet.id === 'earth' || planet.id === 'jupiter' || planet.id === 'neptune') {
        const glowTex = makeGlowTexture(planet.color)
        glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: new THREE.Color(planet.color),
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        )
        glow.scale.set(radius * 4, radius * 4, 1)
        mesh.add(glow)
      }

      // Anneaux (Saturne / Uranus)
      if (planet.ringOuter) {
        const ringGeo = new THREE.RingGeometry(planet.ringInner, planet.ringOuter, 96)
        // Saturne : texture d'anneau réelle avec alpha + UV corrigés.
        // Uranus : anneau fin stylisé (pas de texture dédiée).
        let ringMat
        if (planet.id === 'saturn') {
          ringMat = createRingMaterial(0xffffff)
          fixRingUVs(ringGeo, planet.ringInner, planet.ringOuter)
        } else {
          ringMat = new THREE.MeshBasicMaterial({
            color: 0x9fe8e3,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.35,
          })
        }
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.rotation.x = Math.PI / 2.2
        if (planet.id === 'uranus') ring.rotation.y = Math.PI / 2.3 // Uranus "couché"
        mesh.add(ring)
      }

      // Pivot des lunes : suit la position de la planète, PAS sa rotation.
      // (sinon les lunes tourneraient avec le spin de la planète)
      const moonsPivot = new THREE.Group()
      scene.add(moonsPivot)
      // Uranus "couché" : ses lunes orbitent dans le plan équatorial incliné
      if (planet.id === 'uranus') {
        moonsPivot.rotation.z = Math.PI / 2.05
      }

      const planetMoons = getMoonsByPlanetId(planet.id)
      planetMoons.forEach((moonData) => {
        const { mesh: moonMesh, moon } = createMoon(moonData)
        const startAngle = Math.random() * Math.PI * 2
        const dist = moon.distance
        const incl = moon.inclination ?? 0
        moonMesh.position.set(
          Math.cos(startAngle) * dist,
          Math.sin(startAngle) * dist * incl,
          Math.sin(startAngle) * dist,
        )
        moonsPivot.add(moonMesh)
        moonMeshes.current.push({
          mesh: moonMesh,
          moon,
          angle: startAngle,
        })
      })

      // Anneau-orbite (fil de fer très discret)
      const orbitGeo = new THREE.RingGeometry(planet.distance - 0.05, planet.distance + 0.05, 128)
      const orbitMat = new THREE.MeshBasicMaterial({
        color: 0x6d28d9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.18,
      })
      const orbit = new THREE.Mesh(orbitGeo, orbitMat)
      orbit.rotation.x = Math.PI / 2
      scene.add(orbit)
      orbitRings.push(orbit)

      planetMeshes.current.push({
        mesh,
        planet,
        group,
        glow,
        moonsPivot,
        angle: Math.random() * Math.PI * 2,
        baseScale: 1,
      })
    })

    // ----- Fusée + astronaute en orbite terrestre -----
    // distance 24 = juste au-delà de la Terre (22). La fusée est volontairement
    // sur-dimensionnée pour rester visible de loin.
    const rocket = createRocket()
    rocket.group.scale.setScalar(1.4)
    scene.add(rocket.group)
    rocketRef.current = {
      group: rocket.group,
      update: rocket.update,
      angle: 0,
      distance: 24,
    }

    // ----- Martiens qui font la fête sur les anneaux de Saturne -----
    // On attache le groupe d'aliens au mesh de Saturne pour qu'il suive la
    // planète dans son orbite. Les aliens vivent dans le plan de l'anneau.
    const saturn = planetMeshes.current.find((p) => p.planet.id === 'saturn')
    if (saturn) {
      const party = createAlienParty({
        count: 4,
        innerRadius: saturn.planet.ringInner,
        outerRadius: saturn.planet.ringOuter,
        color: 0x84cc16, // vert martien
      })
      const ringTilt = Math.PI / 2.2
      party.group.userData.ringTilt = ringTilt
      party.group.rotation.x = ringTilt // positions dans le plan de l'anneau
      // Compense le tilt du groupe : sans ça aliens / boombox sont couchés à plat.
      // Stocké dans baseRotX pour que l'anim de danse le préserve.
      party.aliens.forEach((alien) => {
        alien.group.userData.baseRotX = -ringTilt
        alien.group.rotation.x = -ringTilt
      })
      if (party.boomSlot) {
        party.boomSlot.userData.baseRotX = -ringTilt
        party.boomSlot.rotation.x = -ringTilt
      }
      saturn.mesh.add(party.group) // attaché au mesh Saturne
      alienPartyRef.current = party
    }

    // ----- Contrôles caméra maison (orbit + zoom) -----
    const camState = {
      target: new THREE.Vector3(0, 0, 0),
      distance: 95,
      theta: 0,
      phi: Math.PI / 2.4,
      velTheta: 0,
      velPhi: 0,
    }
    const sphericalToCartesian = () => {
      const r = camState.distance
      camera.position.x = camState.target.x + r * Math.sin(camState.phi) * Math.sin(camState.theta)
      camera.position.y = camState.target.y + r * Math.cos(camState.phi)
      camera.position.z = camState.target.z + r * Math.sin(camState.phi) * Math.cos(camState.theta)
      camera.lookAt(camState.target)
    }
    sphericalToCartesian()

    let isDragging = false
    let lastX = 0
    let lastY = 0
    const dom = renderer.domElement
    dom.style.touchAction = 'none'

    const onDown = (e) => {
      isDragging = true
      lastX = e.clientX
      lastY = e.clientY
      dom.style.cursor = 'grabbing'
    }
    const onUp = () => {
      isDragging = false
      dom.style.cursor = 'grab'
    }
    const onMoveDrag = (e) => {
      if (!isDragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      camState.theta -= dx * 0.005
      camState.phi = Math.max(0.2, Math.min(Math.PI - 0.2, camState.phi - dy * 0.005))
      sphericalToCartesian()
    }
    const onWheel = (e) => {
      e.preventDefault()
      camState.distance = Math.max(20, Math.min(220, camState.distance + e.deltaY * 0.08))
      sphericalToCartesian()
    }
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointermove', onMoveDrag)
    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.style.cursor = 'grab'

    // ----- Raycaster (hover + click) -----
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const getIntersect = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect()
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      const targets = [
        sunMesh,
        ...planetMeshes.current.map((p) => p.mesh),
        ...moonMeshes.current.map((m) => m.mesh),
      ]
      const hits = raycaster.intersectObjects(targets, false)
      return hits[0] || null
    }

    const onPointerMove = (e) => {
      pointer.current = { x: e.clientX, y: e.clientY }
      const hit = getIntersect(e.clientX, e.clientY)
      const ud = hit?.object?.userData
      let next = null
      if (ud?.planetId) {
        next = {
          id: ud.planetId,
          name: PLANETS.find((p) => p.id === ud.planetId)?.name ?? ud.planetId,
        }
      } else if (ud?.moonId) {
        next = { id: ud.moonId, name: ud.moonName || ud.moonId }
      }
      const nextId = next?.id ?? null
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId
        setHoveredLabel(next)
        dom.style.cursor = next ? 'pointer' : 'grab'
      }
    }
    const onClick = (e) => {
      // évite qu'un drag court déclenche un clic
      if (isDragging) return
      const hit = getIntersect(e.clientX, e.clientY)
      const ud = hit?.object?.userData
      if (ud?.planetId) {
        onSelectPlanet?.(ud.planetId)
      } else if (ud?.moonId) {
        // Clic sur une lune → fiche lune (image + Wikipedia, sans surface)
        onSelectPlanet?.(ud.moonId)
      }
    }
    dom.addEventListener('pointermove', onPointerMove)
    dom.addEventListener('click', onClick)

    // ----- Animation loop -----
    const clock = new THREE.Clock()
    const animate = () => {
      const dt = clock.getDelta()
      sunMesh.rotation.y += 0.001 * speed
      halo.material.rotation += 0.0008 * speed

      planetMeshes.current.forEach((p) => {
        p.angle += dt * 0.1 * p.planet.orbitSpeed * speed
        const x = Math.cos(p.angle) * p.planet.distance
        const z = Math.sin(p.angle) * p.planet.distance
        p.mesh.position.set(x, 0, z)
        p.mesh.rotation.y += p.planet.rotationSpeed * speed * 2

        // Les lunes suivent la planète sans hériter de sa rotation
        if (p.moonsPivot) {
          p.moonsPivot.position.set(x, 0, z)
        }

        // scale doux au survol/sélection
        const active = hoveredIdRef.current === p.planet.id || selectedIdRef.current === p.planet.id
        const target = active ? 1.35 : 1
        p.baseScale += (target - p.baseScale) * 0.15
        p.mesh.scale.setScalar(p.baseScale)
      })

      // --- Lunes : orbites autour de leur planète hôte ---
      moonMeshes.current.forEach((m) => {
        m.angle += scaledDt * 0.35 * m.moon.orbitSpeed
        const dist = m.moon.distance
        const incl = m.moon.inclination ?? 0
        m.mesh.position.set(
          Math.cos(m.angle) * dist,
          Math.sin(m.angle) * dist * incl,
          Math.sin(m.angle) * dist,
        )
        m.mesh.rotation.y += m.moon.rotationSpeed * currentSpeed * 2
      })

      // --- Fusée : orbite autour de la Terre (distance 24), plus rapide ---
      if (rocketRef.current) {
        const r = rocketRef.current
        r.angle += dt * 0.35 * speed
        const t = clock.elapsedTime
        r.group.position.set(
          Math.cos(r.angle) * r.distance,
          Math.sin(r.angle * 0.5) * 0.4, // légère oscillation verticale
          Math.sin(r.angle) * r.distance,
        )
        r.group.rotation.y = -r.angle + Math.PI / 2 // pointe dans le sens du mouvement
        r.update(dt, t)
      }

      // --- Martiens : animation de fête ---
      if (alienPartyRef.current) {
        alienPartyRef.current.update(clock.elapsedTime)
      }

      // --- Étoiles 3D : scintillement + rotation lente ---
      if (starfieldRef.current) {
        starfieldRef.current.update(clock.elapsedTime * 1000)
      }

      // --- Vaisseaux extraterrestres : patrouille orbitale ---
      if (shipSquadronRef.current) {
        shipSquadronRef.current.update(dt, clock.elapsedTime)
      }

      renderer.render(scene, camera)
      rafRef.current = requestAnimationFrame(animate)
    }
    animate()

    // ----- Resize -----
    const onResize = () => {
      if (!mount) return
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // Cleanup
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointermove', onMoveDrag)
      dom.removeEventListener('pointerdown', onDown)
      dom.removeEventListener('pointermove', onPointerMove)
      dom.removeEventListener('click', onClick)
      dom.removeEventListener('wheel', onWheel)
      renderer.dispose()
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
      if (dom.parentNode) dom.parentNode.removeChild(dom)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // références vivantes pour la boucle sans recréer la scène
  const selectedIdRef = useRef(selectedId)
  useEffect(() => {
    selectedIdRef.current = selectedId
  }, [selectedId])

  // Masquer/afficher les orbites
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    scene.traverse((obj) => {
      if (obj.geometry?.type === 'RingGeometry' && obj.material?.opacity === 0.18) {
        obj.visible = showOrbits
      }
    })
  }, [showOrbits])

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="absolute inset-0" />
      {hoveredLabel && (
        <div
          className="pointer-events-none fixed z-30 px-3 py-1.5 rounded-full glass text-sm font-medium text-white -translate-x-1/2 -translate-y-8 transition-opacity"
          style={{ left: pointer.current.x, top: pointer.current.y }}
        >
          {hoveredLabel.name}
        </div>
      )}
    </div>
  )
}

// ----------------------------------------------------------------------------
// Texture de halo générée procéduralement (dégradé radial sur canvas 2D).
// Évite de charger des assets externes.
// ----------------------------------------------------------------------------
function makeGlowTexture(color) {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.25, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.globalAlpha = 0.9
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

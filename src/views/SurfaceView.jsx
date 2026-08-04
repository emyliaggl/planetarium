import { useEffect, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { createHostileAlien } from '../components/HostileAlien'
import { createFPSWeapon } from '../components/FPSWeapon'

// ============================================================================
// Vue "surface de planète" : niveau FPS (vue subjective) avec combat.
//
// Charge une scène propre à la planète (couleurs de sol/ciel/brouillard issues
// de planet.surface), place des extraterrestres hostiles comme gardiens, et
// donne au joueur un pistolet laser pour se défendre.
//
// Gameplay :
//   - Vue subjective (pointer-lock) : la souris vise, le clic tire.
//   - Déplacement WASD/ZQSD, Shift = sprint, Espace = saut (selon gravité).
//   - Arme : chargeur de 10, recharge R (1.5s), drop +3 munitions par alien.
//   - PV joueur : 100, régénération lente hors combat.
//   - PV aliens : selon planet.surface.alienHealth.
//   - IA : idle -> détecte (rayon 25u) -> poursuit -> attaque contact.
//   - Victoire : tous aliens vaincus. Défaite : PV = 0.
//
// Le HUD est rendu en DOM (overlay) par-dessus le canvas Three.js. L'état du
// jeu (PV, munitions, aliens restants) est synchronisé vers React via des
// setState throttlés pour éviter de re-rendre chaque frame.
// ============================================================================

const PLAYER_MAX_HP = 100
const MAG_SIZE = 10
const RELOAD_TIME = 0.7 // secondes
const AMMO_PER_DROP = 3
const DETECT_RADIUS = 25
const ATTACK_RANGE = 2.2
const ATTACK_COOLDOWN = 1.2
const REGEN_DELAY = 3 // s sans dégât avant régénération
const REGEN_RATE = 5 // PV/s
const PLAYER_SPEED = 8
const PLAYER_SPRINT = 13
const PLAYER_HEIGHT = 1.7
const LASER_DAMAGE = 12

export default function SurfaceView({ planet, onBack }) {
  const mountRef = useRef(null)
  const [hud, setHud] = useState({
    hp: PLAYER_MAX_HP,
    ammo: MAG_SIZE,
    reserve: 50,
    reloading: false,
    reloadProgress: 0,
    aliensLeft: 0,
    aliensKilled: 0,
    hitFlash: 0, // 0..1, décline (feedback dégât)
  })
  const [gameState, setGameState] = useState('playing') // 'playing' | 'won' | 'lost'
  const [locked, setLocked] = useState(false)
  const gameStateRef = useRef('playing')

  const cfg = planet.surface

  // ---------------------------------------------------------------------------
  // Setup scène (une fois par planète)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(cfg.skyColor)
    scene.fog = new THREE.FogExp2(new THREE.Color(cfg.fogColor), cfg.fogDensity)

    const camera = new THREE.PerspectiveCamera(
      75,
      mount.clientWidth / mount.clientHeight,
      0.1,
      500,
    )
    camera.position.set(0, PLAYER_HEIGHT, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    mount.appendChild(renderer.domElement)

    // ----- Lumières -----
    const hemi = new THREE.HemisphereLight(cfg.skyColor, cfg.groundColor2, 0.9)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.1)
    sun.position.set(40, 60, 20)
    scene.add(sun)
    const ambient = new THREE.AmbientLight(0xffffff, 0.25)
    scene.add(ambient)

    // ----- Sol procédural (texture canvas selon la planète) -----
    const groundTex = makeGroundTexture(cfg)
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping
    groundTex.repeat.set(40, 40)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.95,
        metalness: 0.0,
        color: 0xffffff,
      }),
    )
    ground.rotation.x = -Math.PI / 2
    scene.add(ground)

    // ----- Décors : rochers/cratères low-poly dispersés (couverture) -----
    const rockMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.groundColor2),
      roughness: 0.9,
      flatShading: true,
    })
    const obstacles = [] // pour collision
    for (let i = 0; i < 40; i++) {
      const isCrystal = cfg.atmosphere === 'gas' && Math.random() < 0.4
      const geo = isCrystal
        ? new THREE.ConeGeometry(0.6 + Math.random() * 1.2, 2 + Math.random() * 3, 5)
        : new THREE.DodecahedronGeometry(0.6 + Math.random() * 1.6, 0)
      const rock = new THREE.Mesh(geo, rockMat)
      const angle = Math.random() * Math.PI * 2
      const dist = 8 + Math.random() * 60
      rock.position.set(Math.cos(angle) * dist, geo.parameters.height ? -0.2 : 0.3, Math.sin(angle) * dist)
      rock.rotation.y = Math.random() * Math.PI
      rock.rotation.z = Math.random() * 0.4
      rock.scale.setScalar(0.8 + Math.random() * 0.6)
      scene.add(rock)
      obstacles.push({ pos: rock.position, radius: 1.4 })
    }

    // ----- Ciel : grand dôme coloré (pour les planètes à atmosphère) -----
    if (cfg.atmosphere !== 'none') {
      const skyGeo = new THREE.SphereGeometry(250, 32, 16)
      const skyMat = new THREE.ShaderMaterial({
        uniforms: {
          topColor: { value: new THREE.Color(cfg.skyColor) },
          bottomColor: { value: new THREE.Color(cfg.fogColor) },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main(){ vec4 wp = modelMatrix * vec4(position,1.0);
            vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: `
          uniform vec3 topColor; uniform vec3 bottomColor;
          varying vec3 vWorldPos;
          void main(){ float h = normalize(vWorldPos).y * 0.5 + 0.5;
            gl_FragColor = vec4(mix(bottomColor, topColor, clamp(h,0.0,1.0)), 1.0); }`,
        side: THREE.BackSide,
      })
      scene.add(new THREE.Mesh(skyGeo, skyMat))
    } else {
      // Pas d'atmosphère : ciel noir rempli d'étoiles (Points)
      const starGeo = new THREE.BufferGeometry()
      const n = 800
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        const v = new THREE.Vector3().setFromSphericalCoords(
          200, Math.acos(2 * Math.random() - 1), Math.random() * Math.PI * 2,
        )
        pos.set([v.x, v.y, v.z], i * 3)
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, sizeAttenuation: true })))
    }

    // ----- Arme (viewmodel attaché à la caméra) -----
    const weapon = createFPSWeapon()
    camera.add(weapon.group)
    scene.add(camera) // nécessaire pour que les enfants de la caméra soient rendus

    // ----- Aliens hostiles -----
    const aliens = []
    const alienColor = new THREE.Color(cfg.alienColor).getHex()
    for (let i = 0; i < cfg.alienCount; i++) {
      const a = createHostileAlien({
        color: alienColor,
        maxHealth: cfg.alienHealth,
        scale: 1.1,
      })
      const angle = (i / cfg.alienCount) * Math.PI * 2 + Math.random()
      const dist = 14 + Math.random() * 18
      a.group.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist)
      a.group.userData.baseY = 0
      a.maxHealth = cfg.alienHealth
      a.health = cfg.alienHealth
      a.state = 'idle'
      a.attackCd = 0
      a.velocity = new THREE.Vector3()
      a.wanderTarget = a.group.position.clone()
      a.wanderTimer = 0
      a.setHealth(1)
      scene.add(a.group)
      aliens.push(a)
    }

    // ---------------------------------------------------------------------------
    // État joueur (vivant, non-React pour la boucle de rendu)
    // ---------------------------------------------------------------------------
    const player = {
      hp: PLAYER_MAX_HP,
      ammo: MAG_SIZE,
      reserve: 50,
      reloading: false,
      reloadStart: 0,
      lastHit: -999,
      velocityY: 0,
      onGround: true,
      yaw: 0,
      pitch: 0,
      pos: new THREE.Vector3(0, PLAYER_HEIGHT, 0),
    }

    // Graveur la gravité gameplay (convertie vers une valeur "jouable")
    const gravity = clamp(cfg.gravity * 0.4, 6, 22)
    const jumpStrength = cfg.atmosphere === 'gas' ? 9 : 7

    // ----- Contrôles clavier -----
    const keys = {}
    const onKeyDown = (e) => {
      keys[e.code] = true
      if (e.code === 'KeyR') tryReload()
    }
    const onKeyUp = (e) => { keys[e.code] = false }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    // ----- Pointer-lock (souris = viser) -----
    const dom = renderer.domElement
    const onMouseMove = (e) => {
      if (document.pointerLockElement !== dom) return
      const sens = 0.0022
      player.yaw -= e.movementX * sens
      player.pitch -= e.movementY * sens
      player.pitch = clamp(player.pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05)
    }
    const onLockChange = () => setLocked(document.pointerLockElement === dom)
    const requestLock = () => dom.requestPointerLock()
    dom.addEventListener('click', requestLock)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onLockChange)

    // ----- Tir -----
    const raycaster = new THREE.Raycaster()
    const laserTracers = [] // { mesh, life }
    // Même horloge pour démarrer et terminer le reload (éviter performance.now vs clock)
    const nowSec = () => performance.now() / 1000
    const tryReload = () => {
      if (player.reloading || player.ammo === MAG_SIZE || player.reserve <= 0) return
      player.reloading = true
      player.reloadStart = nowSec()
    }
    const finishReload = () => {
      const needed = MAG_SIZE - player.ammo
      const taken = Math.min(needed, player.reserve)
      player.ammo += taken
      player.reserve -= taken
      player.reloading = false
    }

    const fire = () => {
      if (gameStateRef.current !== 'playing') return
      if (player.reloading) return
      if (player.ammo <= 0) { tryReload(); return }
      player.ammo--
      weapon.fire()

      // Ray depuis le centre de l'écran (on teste tous les aliens vivants)
      raycaster.setFromCamera({ x: 0, y: 0 }, camera)
      const aliveGroups = aliens.filter((a) => !a.isDead).map((a) => a.group)
      const hits = raycaster.intersectObjects(aliveGroups, true)

      // Tracer laser visible (depuis la bouche de l'arme vers le point touché)
      const origin = new THREE.Vector3()
      weapon.group.getWorldPosition(origin)
      let endPoint
      if (hits.length > 0) {
        endPoint = hits[0].point.clone()
        // Remonter la hiérarchie jusqu'au groupe d'un alien vivant.
        const hitAlien = findAlienOwner(hits[0].object)
        if (hitAlien) damageAlien(hitAlien, LASER_DAMAGE)
      } else {
        endPoint = origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(80))
      }
      spawnTracer(origin, endPoint)
    }

    // Remonte les parents d'un objet touché jusqu'à trouver le groupe d'un
    // alien vivant (les meshes d'un alien sont ses descendants).
    const findAlienOwner = (hitObj) => {
      let o = hitObj
      while (o) {
        const found = aliens.find((a) => !a.isDead && a.group === o)
        if (found) return found
        o = o.parent
      }
      return null
    }

    const damageAlien = (alien, dmg) => {
      alien.health -= dmg
      alien.hitFlash()
      alien.setHealth(alien.health / alien.maxHealth)
      if (alien.health <= 0) {
        alien.die()
        alien.dead = true
        player.reserve += AMMO_PER_DROP
      }
    }

    const spawnTracer = (from, to) => {
      const dir = new THREE.Vector3().subVectors(to, from)
      const len = dir.length()
      const geo = new THREE.CylinderGeometry(0.025, 0.025, len, 6)
      const mat = new THREE.MeshBasicMaterial({
        color: 0xc084fc, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.copy(from).add(dir.clone().multiplyScalar(0.5))
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
      scene.add(mesh)
      laserTracers.push({ mesh, life: 0.08 })
    }

    // Clic gauche = tir (uniquement quand verrouillé)
    const onMouseDown = (e) => {
      if (document.pointerLockElement === dom && e.button === 0) fire()
    }
    dom.addEventListener('mousedown', onMouseDown)

    // ---------------------------------------------------------------------------
    // Boucle de jeu
    // ---------------------------------------------------------------------------
    const clock = new THREE.Clock()
    let hudSyncTimer = 0
    let hitFlashValue = 0

    const animate = () => {
      const dt = Math.min(0.05, clock.getDelta())
      const t = clock.elapsedTime

      if (gameStateRef.current === 'playing') {
        // --- Recharge en cours ? ---
        if (player.reloading && nowSec() - player.reloadStart >= RELOAD_TIME) finishReload()

        // --- Mouvement joueur ---
        updatePlayerMovement(dt)
        // Appliquer yaw/pitch à la caméra
        camera.rotation.order = 'YXZ'
        camera.rotation.y = player.yaw
        camera.rotation.x = player.pitch

        // --- Régénération PV hors combat ---
        if (t - player.lastHit > REGEN_DELAY && player.hp < PLAYER_MAX_HP) {
          player.hp = Math.min(PLAYER_MAX_HP, player.hp + REGEN_RATE * dt)
        }

        // --- Aliens : IA ---
        let remaining = 0
        aliens.forEach((a) => {
          if (a.isDead) return
          updateAlien(a, dt, t)
          remaining++
        })

        // --- Conditions de fin ---
        if (player.hp <= 0) {
          player.hp = 0
          endGame('lost')
        } else if (remaining === 0) {
          endGame('won')
        }
      }

      // --- Arme : animation (recul + flash) ---
      weapon.update(dt)

      // --- Aliens : ambiance + chute au sol si morts ---
      aliens.forEach((a) => {
        a.update(dt, t, a.state)
      })

      // --- Tracers laser : fade ---
      for (let i = laserTracers.length - 1; i >= 0; i--) {
        const tr = laserTracers[i]
        tr.life -= dt
        tr.mesh.material.opacity = Math.max(0, tr.life / 0.08) * 0.9
        if (tr.life <= 0) {
          scene.remove(tr.mesh)
          tr.mesh.geometry.dispose()
          tr.mesh.material.dispose()
          laserTracers.splice(i, 1)
        }
      }

      // --- Hit flash décline ---
      hitFlashValue = Math.max(0, hitFlashValue - dt * 2)

      // --- Sync HUD vers React (throttled ~10 Hz) ---
      hudSyncTimer += dt
      if (hudSyncTimer > 0.1) {
        hudSyncTimer = 0
        setHud({
          hp: Math.round(player.hp),
          ammo: player.ammo,
          reserve: player.reserve,
          reloading: player.reloading,
          reloadProgress: player.reloading
            ? Math.min(1, (nowSec() - player.reloadStart) / RELOAD_TIME)
            : 0,
          aliensLeft: aliens.filter((a) => !a.isDead).length,
          aliensKilled: aliens.filter((a) => a.isDead).length,
          hitFlash: hitFlashValue,
        })
      }

      renderer.render(scene, camera)
      rafRef.current = requestAnimationFrame(animate)
    }

    // ---------------------------------------------------------------------------
    // Déplacement du joueur (WASD/ZQSD + sprint + saut + collision obstacles)
    // ---------------------------------------------------------------------------
    const updatePlayerMovement = (dt) => {
      const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
      const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw))
      const move = new THREE.Vector3()
      if (keys['KeyW'] || keys['KeyZ'] || keys['ArrowUp']) move.add(forward)
      if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward)
      if (keys['KeyD'] || keys['ArrowRight']) move.add(right)
      if (keys['KeyA'] || keys['KeyQ'] || keys['ArrowLeft']) move.sub(right)
      const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? PLAYER_SPRINT : PLAYER_SPEED
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(speed * dt)
        // Collision basique avec les obstacles
        const next = player.pos.clone().add(move)
        for (const ob of obstacles) {
          const d = Math.hypot(next.x - ob.pos.x, next.z - ob.pos.z)
          if (d < ob.radius) {
            // Repousser le long de la normale
            const push = new THREE.Vector3(next.x - ob.pos.x, 0, next.z - ob.pos.z).normalize().multiplyScalar(ob.radius - d)
            next.add(push)
          }
        }
        // Bornes de l'arène
        next.x = clamp(next.x, -190, 190)
        next.z = clamp(next.z, -190, 190)
        player.pos.x = next.x
        player.pos.z = next.z
      }

      // Saut + gravité
      if ((keys['Space']) && player.onGround) {
        player.velocityY = jumpStrength
        player.onGround = false
      }
      player.velocityY -= gravity * dt
      player.pos.y += player.velocityY * dt
      if (player.pos.y <= PLAYER_HEIGHT) {
        player.pos.y = PLAYER_HEIGHT
        player.velocityY = 0
        player.onGround = true
      }

      camera.position.copy(player.pos)
    }

    // ---------------------------------------------------------------------------
    // IA d'un alien : idle -> détecte -> poursuit -> attaque
    // ---------------------------------------------------------------------------
    const updateAlien = (a, dt, t) => {
      if (a.isDead) return
      const toPlayer = new THREE.Vector3().subVectors(player.pos, a.group.position)
      toPlayer.y = 0
      const dist = toPlayer.length()
      const alienSpeed = cfg.alienSpeed

      // Détection / changement d'état
      if (dist < DETECT_RADIUS) {
        a.state = dist < ATTACK_RANGE ? 'attack' : 'chase'
      } else {
        a.state = 'idle'
      }

      const dir = toPlayer.clone().normalize()

      if (a.state === 'chase') {
        a.group.position.addScaledVector(dir, alienSpeed * dt)
        a.group.lookAt(player.pos.x, a.group.position.y, player.pos.z)
      } else if (a.state === 'attack') {
        a.group.lookAt(player.pos.x, a.group.position.y, player.pos.z)
        a.attackCd -= dt
        if (a.attackCd <= 0) {
          a.attackCd = ATTACK_COOLDOWN
          // Infliger des dégâts au joueur
          player.hp -= cfg.alienDamage
          player.lastHit = t
          hitFlashValue = 1
        }
      } else {
        // idle : errements lents (wander)
        a.wanderTimer -= dt
        if (a.wanderTimer <= 0) {
          a.wanderTimer = 2 + Math.random() * 3
          a.wanderTarget = a.group.position.clone().add(
            new THREE.Vector3((Math.random() - 0.5) * 12, 0, (Math.random() - 0.5) * 12),
          )
        }
        const wanderDir = new THREE.Vector3().subVectors(a.wanderTarget, a.group.position)
        wanderDir.y = 0
        if (wanderDir.length() > 0.3) {
          wanderDir.normalize()
          a.group.position.addScaledVector(wanderDir, alienSpeed * 0.35 * dt)
          a.group.lookAt(a.wanderTarget.x, a.group.position.y, a.wanderTarget.z)
        }
      }

      // Garde l'alien au sol
      a.group.position.y = a.group.userData.baseY || 0
    }

    // ---------------------------------------------------------------------------
    // Fin de partie
    // ---------------------------------------------------------------------------
    const endGame = (result) => {
      if (gameStateRef.current !== 'playing') return
      gameStateRef.current = result
      setGameState(result)
      // Libérer le pointer-lock
      if (document.pointerLockElement === dom) document.exitPointerLock()
    }

    const rafRef = { current: 0 }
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
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('pointerlockchange', onLockChange)
      dom.removeEventListener('click', requestLock)
      dom.removeEventListener('mousedown', onMouseDown)
      if (document.pointerLockElement === dom) document.exitPointerLock()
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
  }, [planet.id])

  // ---------------------------------------------------------------------------
  // Rendu : canvas Three.js + overlay HUD (DOM)
  // ---------------------------------------------------------------------------
  const hpRatio = hud.hp / PLAYER_MAX_HP
  const hpColor = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#fbbf24' : '#ef4444'

  return (
    <div className="relative w-full h-full overflow-hidden bg-black select-none">
      <div ref={mountRef} className="absolute inset-0" />

      {/* Vignette de dégât */}
      {hud.hitFlash > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            boxShadow: `inset 0 0 200px rgba(239,68,68,${0.6 * hud.hitFlash})`,
            background: `radial-gradient(ellipse at center, transparent 50%, rgba(180,0,0,${0.35 * hud.hitFlash}) 100%)`,
          }}
        />
      )}

      {/* Croix centrale (viseur) */}
      {locked && gameState === 'playing' && (
        <div id="crosshair" className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
          <span className="ch-dot" />
          <span className="ch-line ch-top" />
          <span className="ch-line ch-bottom" />
          <span className="ch-line ch-left" />
          <span className="ch-line ch-right" />
        </div>
      )}

      {/* HUD : PV en bas-gauche, munitions en bas-droite, objectifs en haut */}
      {gameState === 'playing' && (
        <>
          {/* Bandeau haut : planète + aliens restants */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 glass rounded-full px-5 py-2 flex items-center gap-4">
            <span className="font-display font-semibold text-gradient">{planet.name}</span>
            <span className="text-gray-500">·</span>
            <span className="text-sm text-gray-300">
              👽 {hud.aliensLeft} restant{hud.aliensLeft > 1 ? 's' : ''} · 💀 {hud.aliensKilled} vaincu{hud.aliensKilled > 1 ? 's' : ''}
            </span>
          </div>

          {/* Bouton abandon */}
          <button
            onClick={onBack}
            className="absolute top-4 left-4 z-20 btn-ghost glass !text-xs"
          >
            ← Quitter
          </button>

          {/* PV en bas-gauche */}
          <div className="absolute bottom-6 left-6 z-20 w-56">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm">❤️</span>
              <span className="text-xs text-gray-400 uppercase tracking-wider">Santé</span>
              <span className="ml-auto text-sm font-mono font-bold" style={{ color: hpColor }}>
                {hud.hp}
              </span>
            </div>
            <div className="hud-bar">
              <div
                className="hud-bar-fill"
                style={{ width: `${hpRatio * 100}%`, background: hpColor }}
              />
            </div>
          </div>

          {/* Munitions en bas-droite */}
          <div className="absolute bottom-6 right-6 z-20 text-right">
            {hud.reloading ? (
              <div className="mb-1">
                <div className="text-xs text-amber-400 font-semibold animate-pulse">⟳ Rechargement…</div>
                <div className="hud-bar w-32 ml-auto">
                  <div className="hud-bar-fill" style={{ width: `${hud.reloadProgress * 100}%`, background: '#fbbf24' }} />
                </div>
              </div>
            ) : (
              <div className="text-3xl font-mono font-bold text-white leading-none">
                {hud.ammo}
                <span className="text-base text-gray-500">/{MAG_SIZE}</span>
              </div>
            )}
            <div className="text-xs text-gray-400 mt-1">Réserve : {hud.reserve} · [R] recharger</div>
          </div>

          {/* Aide contrôles */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 text-[11px] text-gray-500 hidden sm:block">
            Souris = viser · Clic = tirer · ZQSD/WASD = bouger · Shift = sprint · Espace = saut
          </div>
        </>
      )}

      {/* Overlay : cliquer pour jouer (pointer-lock) */}
      {!locked && gameState === 'playing' && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center cursor-pointer bg-space-deep/60 backdrop-blur-sm"
          onClick={() => mountRef.current?.querySelector('canvas')?.click()}
        >
          <div className="glass-strong rounded-3xl px-10 py-8 text-center animate-scale-in">
            <div className="text-5xl mb-3">🪐</div>
            <h2 className="font-display text-2xl font-bold text-gradient mb-2">
              Surface de {planet.name}
            </h2>
            <p className="text-gray-300 text-sm mb-4 max-w-xs">
              {cfg.alienCount} gardiens hostiles protègent ce territoire.
              Éliminez-les tous pour sécuriser la planète.
            </p>
            <div className="btn-primary glow-purple justify-center">
              🎯 Cliquez pour engager
            </div>
            <p className="text-[11px] text-gray-500 mt-3">Échap pour libérer la souris</p>
          </div>
        </div>
      )}

      {/* Écran de victoire */}
      {gameState === 'won' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-space-deep/80 backdrop-blur-md">
          <div className="glass-strong rounded-3xl px-12 py-10 text-center animate-scale-in">
            <div className="text-6xl mb-4">🏆</div>
            <h2 className="font-display text-3xl font-bold text-gradient mb-2">Planète sécurisée !</h2>
            <p className="text-gray-300 mb-6">
              Vous avez éliminé tous les gardiens de {planet.name}.
            </p>
            <button onClick={onBack} className="btn-primary glow-purple justify-center">
              ← Retour au système solaire
            </button>
          </div>
        </div>
      )}

      {/* Écran de défaite */}
      {gameState === 'lost' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-space-deep/85 backdrop-blur-md">
          <div className="glass-strong rounded-3xl px-12 py-10 text-center animate-scale-in">
            <div className="text-6xl mb-4">💀</div>
            <h2 className="font-display text-3xl font-bold mb-2" style={{ color: '#ef4444' }}>
              Vous êtes tombé
            </h2>
            <p className="text-gray-300 mb-6">
              Les gardiens de {planet.name} ont eu raison de vous.
            </p>
            <button onClick={onBack} className="btn-primary glow-purple justify-center">
              ← Retour au système solaire
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Utilitaires
// ============================================================================
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

// ----------------------------------------------------------------------------
// Texture de sol procédurale : dégradé bruité + cratères stylisés.
// Variations selon l'atmosphère de la planète (roche / glace / gaz / herbe).
// ----------------------------------------------------------------------------
function makeGroundTexture(cfg) {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')

  const c1 = cfg.groundColor
  const c2 = cfg.groundColor2

  // Fond dégradé bruité
  const grad = ctx.createLinearGradient(0, 0, size, size)
  grad.addColorStop(0, c1)
  grad.addColorStop(1, c2)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Bruit granuleux
  const img = ctx.getImageData(0, 0, size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 30
    img.data[i] = clamp255(img.data[i] + n)
    img.data[i + 1] = clamp255(img.data[i + 1] + n)
    img.data[i + 2] = clamp255(img.data[i + 2] + n)
  }
  ctx.putImageData(img, 0, 0)

  // Cratères / taches selon le type
  const craterCount = cfg.atmosphere === 'gas' ? 25 : 60
  for (let i = 0; i < craterCount; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 4 + Math.random() * (cfg.atmosphere === 'gas' ? 30 : 18)
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, hexA(c2, 0.5))
    rg.addColorStop(0.7, hexA(c2, 0.15))
    rg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rg
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Quelques highlights clairs
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    ctx.fillStyle = hexA(c1, 0.25)
    ctx.beginPath()
    ctx.arc(x, y, 1 + Math.random() * 3, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function clamp255(v) {
  return Math.max(0, Math.min(255, v))
}

// hex + alpha -> rgba string
function hexA(hex, alpha) {
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

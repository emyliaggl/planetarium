// ============================================================================
// Lunes majeures du système solaire (données scéniques compressées).
//
// Tailles / distances : unités de scène, volontairement agrandies pour la
// lisibilité à l'écran (pas à l'échelle km réelle).
// Vitesses orbitales : plus une lune est proche, plus elle tourne vite
// (approximation képlérienne).
//
// Mercure et Vénus n'ont pas de satellites naturels.
// kind: 'moon' → modale légère (image + Wikipedia, sans exploration surface).
// ============================================================================

export const MOONS = [
  // --- Terre ---
  {
    id: 'moon',
    name: 'Lune',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'earth',
    radius: 0.55,
    distance: 3.4,
    orbitSpeed: 1.15,
    rotationSpeed: 0.002,
    color: '#d8d4cc',
    emissive: '#6a6558',
    inclination: 0.09,
    blurb:
      "L'unique satellite naturel de la Terre. Elle stabilise l'axe terrestre et génère les marées océaniques.",
    wikiTitle: 'Lune',
    wikiLang: 'fr',
  },

  // --- Mars ---
  {
    id: 'phobos',
    name: 'Phobos',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'mars',
    radius: 0.28,
    distance: 1.9,
    orbitSpeed: 3.4,
    rotationSpeed: 0.01,
    color: '#b8a090',
    emissive: '#5a4838',
    inclination: 0.04,
    blurb:
      'La plus grande lune de Mars. Irrégulière et criblée de cratères, elle orbite si près qu’elle se lève à l’ouest.',
    wikiTitle: 'Phobos (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'deimos',
    name: 'Deimos',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'mars',
    radius: 0.22,
    distance: 2.7,
    orbitSpeed: 1.6,
    rotationSpeed: 0.006,
    color: '#c0b098',
    emissive: '#5a4a38',
    inclination: 0.06,
    blurb:
      'La plus petite lune de Mars. Un corps irrégulier, sombre, probablement un astéroïde capturé.',
    wikiTitle: 'Déimos (satellite)',
    wikiLang: 'fr',
  },

  // --- Jupiter (lunes galiléennes) ---
  {
    id: 'io',
    name: 'Io',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'jupiter',
    radius: 0.65,
    distance: 5.2,
    orbitSpeed: 2.4,
    rotationSpeed: 0.008,
    color: '#f0d050',
    emissive: '#8a6018',
    inclination: 0.03,
    blurb:
      'Le corps le plus volcanique du système solaire. Sa surface jaune-orangée est constamment remodelée par le soufre.',
    wikiTitle: 'Io (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'europa',
    name: 'Europe',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'jupiter',
    radius: 0.58,
    distance: 6.4,
    orbitSpeed: 1.7,
    rotationSpeed: 0.006,
    color: '#e8d8b8',
    emissive: '#6a5840',
    inclination: 0.04,
    blurb:
      'Une croûte de glace fissurée qui recouvrirait un océan d’eau liquide — candidate majeure à l’habitabilité.',
    wikiTitle: 'Europe (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'ganymede',
    name: 'Ganymède',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'jupiter',
    radius: 0.78,
    distance: 8.0,
    orbitSpeed: 1.1,
    rotationSpeed: 0.004,
    color: '#b8a890',
    emissive: '#5a4a38',
    inclination: 0.05,
    blurb:
      'La plus grande lune du système solaire, plus vaste que Mercure. Elle possède son propre champ magnétique.',
    wikiTitle: 'Ganymède (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'callisto',
    name: 'Callisto',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'jupiter',
    radius: 0.72,
    distance: 9.8,
    orbitSpeed: 0.72,
    rotationSpeed: 0.003,
    color: '#9a8a78',
    emissive: '#4a3a28',
    inclination: 0.06,
    blurb:
      'Une surface ancienne et sombre, saturée de cratères. La plus externe des lunes galiléennes.',
    wikiTitle: 'Callisto (lune)',
    wikiLang: 'fr',
  },

  // --- Saturne (au-delà des anneaux : ringOuter = 6.2) ---
  {
    id: 'enceladus',
    name: 'Encelade',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'saturn',
    radius: 0.38,
    distance: 7.4,
    orbitSpeed: 2.0,
    rotationSpeed: 0.007,
    color: '#f8f8ff',
    emissive: '#606080',
    inclination: 0.03,
    blurb:
      'Lune glacée qui éjecte des geysers d’eau depuis son pôle sud — signe d’un océan souterrain actif.',
    wikiTitle: 'Encelade (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'dione',
    name: 'Dioné',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'saturn',
    radius: 0.42,
    distance: 8.4,
    orbitSpeed: 1.45,
    rotationSpeed: 0.005,
    color: '#e0e0e0',
    emissive: '#585858',
    inclination: 0.04,
    blurb:
      'Satellite glacé de Saturne, marqué de falaises brillantes et de cratères sur une hémisphère.',
    wikiTitle: 'Dioné (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'rhea',
    name: 'Rhéa',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'saturn',
    radius: 0.5,
    distance: 9.3,
    orbitSpeed: 1.15,
    rotationSpeed: 0.004,
    color: '#d8d8d8',
    emissive: '#585858',
    inclination: 0.05,
    blurb:
      'La deuxième plus grande lune de Saturne. Un monde de glace d’eau criblé de cratères.',
    wikiTitle: 'Rhéa (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'titan',
    name: 'Titan',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'saturn',
    radius: 0.85,
    distance: 11.0,
    orbitSpeed: 0.75,
    rotationSpeed: 0.003,
    color: '#f0b060',
    emissive: '#8a4820',
    inclination: 0.04,
    blurb:
      'Seule lune du système avec une atmosphère dense. Des lacs de méthane liquide marquent sa surface.',
    wikiTitle: 'Titan (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'iapetus',
    name: 'Japet',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'saturn',
    radius: 0.48,
    distance: 12.8,
    orbitSpeed: 0.45,
    rotationSpeed: 0.002,
    color: '#9a8a78',
    emissive: '#4a3a28',
    inclination: 0.12,
    blurb:
      'Célèbre pour son contraste noir/blanc et sa crête équatoriale qui lui donne une forme de noix.',
    wikiTitle: 'Japet (lune)',
    wikiLang: 'fr',
  },

  // --- Uranus (axe ~98° : le pivot est incliné dans la scène) ---
  {
    id: 'miranda',
    name: 'Miranda',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'uranus',
    radius: 0.32,
    distance: 4.0,
    orbitSpeed: 2.1,
    rotationSpeed: 0.008,
    color: '#c0b8a8',
    emissive: '#585040',
    inclination: 0.05,
    blurb:
      'La plus petite des grandes lunes d’Uranus. Son relief chaotique évoque un monde recollé après une fracture.',
    wikiTitle: 'Miranda (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'ariel',
    name: 'Ariel',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'uranus',
    radius: 0.4,
    distance: 4.8,
    orbitSpeed: 1.55,
    rotationSpeed: 0.006,
    color: '#c8c0b0',
    emissive: '#585040',
    inclination: 0.04,
    blurb:
      'Lune brillante d’Uranus, marquée de vallées et de terrains jeunes suggérant une activité passée.',
    wikiTitle: 'Ariel (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'umbriel',
    name: 'Umbriel',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'uranus',
    radius: 0.38,
    distance: 5.6,
    orbitSpeed: 1.2,
    rotationSpeed: 0.005,
    color: '#8a8a8a',
    emissive: '#404040',
    inclination: 0.04,
    blurb:
      'La plus sombre des grandes lunes uraniennes. Sa surface ancienne reflète peu la lumière solaire.',
    wikiTitle: 'Umbriel',
    wikiLang: 'fr',
  },
  {
    id: 'titania',
    name: 'Titania',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'uranus',
    radius: 0.48,
    distance: 6.5,
    orbitSpeed: 0.9,
    rotationSpeed: 0.004,
    color: '#c0b8a8',
    emissive: '#585040',
    inclination: 0.03,
    blurb:
      'La plus grande lune d’Uranus. Canyons et failles témoignent d’une histoire géologique mouvementée.',
    wikiTitle: 'Titania (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'oberon',
    name: 'Obéron',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'uranus',
    radius: 0.46,
    distance: 7.4,
    orbitSpeed: 0.7,
    rotationSpeed: 0.003,
    color: '#b0a890',
    emissive: '#504838',
    inclination: 0.03,
    blurb:
      'La lune majeure la plus éloignée d’Uranus. Sa surface ancienne est parsemée de cratères sombres.',
    wikiTitle: 'Obéron (lune)',
    wikiLang: 'fr',
  },

  // --- Neptune ---
  {
    id: 'triton',
    name: 'Triton',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'neptune',
    radius: 0.62,
    distance: 5.2,
    orbitSpeed: -1.05,
    rotationSpeed: 0.004,
    color: '#d8c8b0',
    emissive: '#5a4a38',
    inclination: 0.22,
    blurb:
      'La plus grande lune de Neptune. Orbite rétrograde, geysers d’azote : probablement un objet capturé.',
    wikiTitle: 'Triton (lune)',
    wikiLang: 'fr',
  },
  {
    id: 'nereid',
    name: 'Néréide',
    kind: 'moon',
    type: 'Satellite naturel',
    parentId: 'neptune',
    radius: 0.3,
    distance: 8.2,
    orbitSpeed: 0.35,
    rotationSpeed: 0.002,
    color: '#b0a890',
    emissive: '#4a4030',
    inclination: 0.35,
    blurb:
      'Lune irrégulière de Neptune, sur une orbite très excentrique parmi les plus allongées du système.',
    wikiTitle: 'Néréide (lune)',
    wikiLang: 'fr',
  },
]

/** Ids ayant une texture locale dans /public/textures/. */
const LOCAL_MOON_TEXTURE_IDS = new Set(['moon'])

export function hasMoonTexture(moonId) {
  return LOCAL_MOON_TEXTURE_IDS.has(moonId)
}

/** Lunes d'une planète donnée (tableau vide si aucune). */
export function getMoonsByPlanetId(planetId) {
  if (!planetId) return []
  return MOONS.filter((m) => m.parentId === planetId)
}

/** Recherche d'une lune par id. */
export function getMoonById(id) {
  return MOONS.find((m) => m.id === id)
}

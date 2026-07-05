// ============================================================================
// Données pédagogiques sur les 5 océans du monde.
// Valeurs : NOAA / National Geographic / IOC-UNESCO (arrondies).
// Utilisées par la carte Leaflet (Earth View) et les info-bulles dynamiques.
// ============================================================================

export const OCEANS = [
  {
    id: 'pacific',
    name: 'Océan Pacifique',
    shortName: 'Pacifique',
    color: '#06b6d4',
    // Centre approximatif du bassin océanique (lat/lng)
    center: [0, -160],
    // Zone circulaire de surbrillance (rayon en degrés ~ couverture)
    radiusDeg: 45,
    area: '165 250 000 km²',
    areaNote: 'Le plus grand : ~46 % des eaux océaniques mondiales',
    avgDepth: '4 280 m',
    maxDepth: '10 935 m (fosse des Mariannes)',
    avgTemp: '19,4 °C (surface)',
    description:
      "Le plus vaste et le plus profond des océans. Il contient à lui seul plus d'eau que tous les autres réunis. Sa fosse des Mariannes plonge plus bas que l'Everest ne s'élève.",
    trivia:
      "Son nom « Mar Pacífico » lui fut donné par Magellan en 1520 après avoir traversé des eaux étonnamment calmes.",
    wikiTitle: 'Océan Pacifique',
    wikiLang: 'fr',
  },
  {
    id: 'atlantic',
    name: 'Océan Atlantique',
    shortName: 'Atlantique',
    color: '#3b82f6',
    center: [10, -35],
    radiusDeg: 32,
    area: '106 460 000 km²',
    areaNote: '2e plus grand océan',
    avgDepth: '3 646 m',
    maxDepth: '8 486 m (fosse de Porto Rico)',
    avgTemp: '17 °C (surface)',
    description:
      "En forme de « S », il sépare l'Ancien et le Nouveau Monde. La dorsale médio-atlantique, plus longue chaîne de montagnes du globe, parcourt tout son fond.",
    trivia:
      "Il s'ouvre encore d'environ 2,5 cm par an : l'Europe et l'Amérique s'éloignent lentement l'une de l'autre.",
    wikiTitle: 'Océan Atlantique',
    wikiLang: 'fr',
  },
  {
    id: 'indian',
    name: 'Océan Indien',
    shortName: 'Indien',
    color: '#14b8a6',
    center: [-20, 80],
    radiusDeg: 30,
    area: '70 560 000 km²',
    areaNote: '3e plus grand océan · le plus chaud',
    avgDepth: '3 741 m',
    maxDepth: '7 906 m (fosse de Java)',
    avgTemp: '22 °C (surface)',
    description:
      "Le plus chaud des trois grands océans. Cœur de la mousson asiatique, il abrite des écosystèmes insulaires uniques comme Madagascar et les Maldives.",
    trivia:
      "Il reçoit chaque année les deux tiers des précipitations océaniques tropicales de la planète.",
    wikiTitle: 'Océan Indien',
    wikiLang: 'fr',
  },
  {
    id: 'southern',
    name: 'Océan Austral',
    shortName: 'Austral',
    color: '#8b5cf6',
    center: [-60, 90],
    radiusDeg: 35,
    area: '21 960 000 km²',
    areaNote: 'Reconnu comme 5e océan par l'IHO en 2000',
    avgDepth: '3 270 m',
    maxDepth: '7 236 m (fosse Sandwich du Sud)',
    avgTemp: '-2 °C à 10 °C',
    description:
      "Le plus jeune officiellement. Il entoure l'Antarctique et abrite le courant circumantarctique, le plus puissant du monde, qui connecte les trois autres océans.",
    trivia:
      "Son courant transporte plus d'eau que tous les fleuves de la Terre réunis : environ 130 millions de m³/s.",
    wikiTitle: 'Océan Austral',
    wikiLang: 'fr',
  },
  {
    id: 'arctic',
    name: 'Océan Arctique',
    shortName: 'Arctique',
    color: '#a5b4fc',
    center: [85, 0],
    radiusDeg: 18,
    area: '15 558 000 km²',
    areaNote: 'Le plus petit et le moins profond',
    avgDepth: '1 205 m',
    maxDepth: '5 450 m (bassin Eurasien)',
    avgTemp: '-1,8 °C (sous la banquise)',
    description:
      "Le plus petit et le plus septentrional. En grande partie recouvert de banquise saisonnière, il se réchauffe 4× plus vite que le reste de la planète.",
    trivia:
      "Sous la glace vit une faune unique : bélugas, narvals, ours polaires et le célèbre « krill » qui nourrit tout l'écosystème.",
    wikiTitle: 'Océan Arctique',
    wikiLang: 'fr',
  },
]

export const getOceanById = (id) => OCEANS.find((o) => o.id === id)

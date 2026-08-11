#!/usr/bin/env node
// ============================================================================
// Téléchargement des textures planétaires (Solar System Scope — CC-BY 4.0).
//
// Usage :  node scripts/fetch-textures.mjs
//
// Source : https://www.solarsystemscope.com/textures/
// Licence : CC-BY 4.0 — attribution requise (voir README.md du projet).
//
// Les fichiers sont copiés dans public/textures/ et renommés {id}.jpg pour
// un mapping direct avec planets.js. L'anneau de Saturne reste en PNG (alpha).
// ============================================================================

import { createWriteStream, mkdirSync, existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipeline } from 'node:stream/promises'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, '..', 'public', 'textures')
const BASE = 'https://www.solarsystemscope.com/textures/download'

// Mapping : id planète → nom de fichier source chez SSS
const MAP = [
  { id: 'sun', src: '2k_sun.jpg', dst: 'sun.jpg' },
  { id: 'mercury', src: '2k_mercury.jpg', dst: 'mercury.jpg' },
  { id: 'venus', src: '2k_venus_surface.jpg', dst: 'venus.jpg' },
  { id: 'earth', src: '2k_earth_daymap.jpg', dst: 'earth.jpg' },
  { id: 'mars', src: '2k_mars.jpg', dst: 'mars.jpg' },
  { id: 'jupiter', src: '2k_jupiter.jpg', dst: 'jupiter.jpg' },
  { id: 'saturn', src: '2k_saturn.jpg', dst: 'saturn.jpg' },
  { id: 'uranus', src: '2k_uranus.jpg', dst: 'uranus.jpg' },
  { id: 'neptune', src: '2k_neptune.jpg', dst: 'neptune.jpg' },
  // Anneau de Saturne (alpha, donc PNG)
  { id: 'saturn_ring', src: '2k_saturn_ring_alpha.png', dst: 'saturn_ring.png' },
  // Lune de la Terre (seule texture lunaire fournie par SSS)
  { id: 'moon', src: '2k_moon.jpg', dst: 'moon.jpg' },
]

mkdirSync(OUT_DIR, { recursive: true })

async function download(item) {
  const outPath = join(OUT_DIR, item.dst)
  // Skip si déjà présent et non vide
  if (existsSync(outPath) && statSync(outPath).size > 1000) {
    console.log(`  ✓ ${item.dst} (déjà présent)`)
    return
  }
  const url = `${BASE}/${item.src}`
  console.log(`  ↓ ${item.src} → ${item.dst}`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`)
  await pipeline(res.body, createWriteStream(outPath))
  const kb = (statSync(outPath).size / 1024).toFixed(0)
  console.log(`    ✓ ${kb} KB`)
}

console.log(' Téléchargement des textures Solar System Scope (CC-BY 4.0)\n')

let ok = 0
for (const item of MAP) {
  try {
    await download(item)
    ok++
  } catch (err) {
    console.error(`  ✗ ${item.dst}: ${err.message}`)
  }
}

console.log(`\n ${ok}/${MAP.length} textures téléchargées dans public/textures/`)
console.log(' Licence : CC-BY 4.0 — https://www.solarsystemscope.com/textures/')

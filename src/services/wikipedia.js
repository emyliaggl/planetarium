// ============================================================================
// Couche d'intégration Wikipedia (REST API).
//
// Stratégie hybride :
//   1. Les données "bundled" (planets.js / oceans.js) sont la source de vérité
//      pour les chiffres. Elles chargent instantanément et fonctionnent hors-ligne.
//   2. Wikipedia est sollicité pour ENRICHIR : un extrait narratif + parfois un
//      chiffre supplémentaire. En cas d'échec réseau, on retombe gracieusement
//      sur le `blurb` / `description` déjà présent localement.
//
// Documentation API :
//   https://en.wikipedia.org/api/rest_v1/#/Page%20content/get_page_summary__title_
// ============================================================================

const BASE = 'https://fr.wikipedia.org/api/rest_v1'

/**
 * Cache mémoire simple pour éviter les refetchs lors des navigations.
 * { [title]: { data, ts } }
 */
const cache = new Map()
const CACHE_TTL = 1000 * 60 * 10 // 10 minutes

/**
 * Timeout pour ne pas bloquer l'UI si l'API est lente/injoignable.
 */
function fetchWithTimeout(url, { timeout = 6000 } = {}) {
  return new Promise((resolve, reject) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)
    fetch(url, { signal: controller.signal })
      .then((res) => {
        clearTimeout(timer)
        resolve(res)
      })
      .catch((err) => {
        clearTimeout(timer)
        reject(err)
      })
  })
}

/**
 * Récupère le résumé d'un article Wikipedia.
 * @param {string} title - Titre exact de l'article (ex: "Jupiter (planète)")
 * @param {object} [opts]
 * @returns {Promise<{extract: string, thumbnail: string|null, url: string|null, source: 'cache'|'network'|'fallback'}>}
 */
export async function fetchWikiSummary(title, opts = {}) {
  if (!title) throw new Error('fetchWikiSummary: titre requis')

  // --- Cache ---
  const cached = cache.get(title)
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return { ...cached.data, source: 'cache' }
  }

  const lang = opts.lang || 'fr'
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    title,
  )}?redirect=true`

  try {
    const res = await fetchWithTimeout(url, { timeout: opts.timeout ?? 6000 })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const json = await res.json()
    const data = {
      extract: json.extract || '',
      thumbnail: json.thumbnail?.source || json.originalimage?.source || null,
      url: json.content_urls?.desktop?.page || null,
      // Parfois Wikipedia renvoie une info-clé dans la description courte
      shortDescription: json.description || '',
    }

    cache.set(title, { data, ts: Date.now() })
    return { ...data, source: 'network' }
  } catch (err) {
    // --- Fallback silencieux : on ne casse jamais l'UI ---
    console.warn(`[wiki] échec pour "${title}":`, err.message)
    const data = {
      extract: '',
      thumbnail: null,
      url: null,
      shortDescription: '',
    }
    return { ...data, source: 'fallback' }
  }
}

/**
 * Variante "à emballer dans un hook React" :
 * enrichit un objet planète/océan en lui collant un résumé narratif.
 *
 * @param {{wikiTitle?: string, blurb?: string, description?: string}} entity
 */
export async function enrichEntity(entity) {
  if (!entity?.wikiTitle) {
    return { ...entity, wiki: { source: 'none' } }
  }
  const wiki = await fetchWikiSummary(entity.wikiTitle, { lang: entity.wikiLang || 'fr' })
  // On choisit le meilleur texte disponible : Wikipedia > bundled.
  const narrative =
    wiki.extract?.trim() || entity.blurb || entity.description || 'Aucune description disponible.'
  return { ...entity, narrative, wiki }
}

export default { fetchWikiSummary, enrichEntity }

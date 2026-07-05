import { useEffect, useState } from 'react'
import { enrichEntity } from '../services/wikipedia'

// ============================================================================
// Hook : enrichit une entité (planète/océan) via Wikipedia.
// Gère loading / error / retry. Garde les données locales tant que le fetch
// n'est pas terminé -> pas de flash vide.
//
// États : 'idle' | 'loading' | 'success' | 'fallback'
// ============================================================================

export function useWikiEnrich(entity) {
  const [state, setState] = useState({
    data: entity,
    status: 'idle',
  })

  useEffect(() => {
    if (!entity) {
      setState({ data: null, status: 'idle' })
      return
    }

    let cancelled = false
    setState((s) => ({ data: s.data || entity, status: 'loading' }))

    enrichEntity(entity)
      .then((enriched) => {
        if (cancelled) return
        const status = enriched.wiki?.source === 'fallback' ? 'fallback' : 'success'
        setState({ data: enriched, status })
      })
      .catch(() => {
        if (cancelled) return
        setState({ data: entity, status: 'fallback' })
      })

    return () => {
      cancelled = true
    }
  }, [entity?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const reload = () => {
    if (!entity) return
    setState((s) => ({ data: s.data, status: 'loading' }))
    enrichEntity(entity).then((enriched) => {
      const status = enriched.wiki?.source === 'fallback' ? 'fallback' : 'success'
      setState({ data: enriched, status })
    })
  }

  return { ...state, reload }
}

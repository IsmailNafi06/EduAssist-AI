import { useCallback, useEffect, useState } from 'react'
import { api, apiErrorMessage } from './api'

export function useResource<T>(path: string, refreshOnFocus = false) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(true)
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision((i) => i + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    setError('')
    setPending(true)
    api
      .get<T>(path, { signal })
      .then((response) => {
        if (!signal.aborted) setData(response.data)
      })
      .catch((caught) => {
        if (!signal.aborted) setError(apiErrorMessage(caught))
      })
      .finally(() => {
        if (!signal.aborted) setPending(false)
      })
    if (refreshOnFocus) window.addEventListener('focus', reload)
    return () => {
      controller.abort()
      window.removeEventListener('focus', reload)
    }
  }, [path, revision, refreshOnFocus, reload])
  return { data, pending, error, reload }
}

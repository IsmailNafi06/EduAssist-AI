import axios from 'axios'
import type { AxiosError } from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8081/api',
  timeout: 20_000,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('eduassist_token')
  if (config.url?.startsWith('/ai/')) config.timeout = 80_000
  if (config.url === '/quizzes/generate') config.timeout = 150_000
  if (token && config.url !== '/auth/login') config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = sessionStorage.getItem('eduassist_token')
    if (
      token &&
      error.response?.status === 401 &&
      error.config?.headers?.Authorization === 'Bearer ' + token
    ) {
      sessionStorage.removeItem('eduassist_token')
      window.dispatchEvent(new Event('eduassist:expired'))
    }
    return Promise.reject(error)
  },
)

export function apiErrorMessage(error: unknown, fallback = 'Une erreur est survenue.') {
  if ((error as AxiosError).code === 'ECONNABORTED')
    return 'Délai de réponse dépassé. Vérifiez le résultat avant de relancer.'
  if (axios.isAxiosError(error) && error.code === 'ERR_NETWORK')
    return 'Serveur inaccessible. Vérifiez la connexion puis réessayez.'
  const response = (error as AxiosError<{ detail?: string; title?: string }>).response
  if (response?.data?.detail) return response.data.detail
  if (response?.status === 401) return 'Votre session a expiré. Reconnectez-vous.'
  if (response?.status === 403) return 'Vous ne disposez pas des droits nécessaires.'
  if (response?.status === 429) return 'Quota ou limite de débit atteinte. Réessayez plus tard.'
  if (response?.status === 503) return 'Le service IA est désactivé ou momentanément indisponible.'
  if (response?.status === 504) return 'Le fournisseur IA a dépassé le délai.'
  return fallback
}

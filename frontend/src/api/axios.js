import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

// XSRF token from cookie — parsed once per request
api.interceptors.request.use((config) => {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  if (match) config.headers['X-XSRF-TOKEN'] = decodeURIComponent(match[1])
  return config
})

// Auto-redirect on 401 (session expired), surface all other errors
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

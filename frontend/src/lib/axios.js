import axios from 'axios'

const API = import.meta.env.VITE_API_URL

const api = axios.create({
  baseURL: API,
})

api.interceptors.request.use(async (config) => {
  try {
    const token = await window.Clerk?.session?.getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch (e) {
    console.error('Error getting token', e)
  }
  return config
})

export default api
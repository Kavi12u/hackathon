import axios from 'axios'

export const API_BASE = '/api/v1'

const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.dispatchEvent(new Event('auth-changed'))
    }
    return Promise.reject(error)
  }
)

export const uploadFiles = async (files) => {
  if (!files || files.length === 0) return []
  const formData = new FormData()
  for (const f of Array.from(files).slice(0, 4)) formData.append('files', f)
  const res = await api.post('/uploads', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  return res.data.urls || []
}

export default api

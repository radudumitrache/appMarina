import api from './axios'

// Random-test question pools (admin). A pool's id is the id of its hidden test.
export const getPools    = ()          => api.get('/admin/practice-pools/')
export const createPool  = (data)      => api.post('/admin/practice-pools/', data)
export const updatePool  = (id, data)  => api.patch(`/admin/practice-pools/${id}/`, data)
export const deletePool  = (id)        => api.delete(`/admin/practice-pools/${id}/`)

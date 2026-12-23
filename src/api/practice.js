import api from './axios'

// Student practice tests: random questions drawn from one course (its question pool, or its published tests).
export const getPracticePool    = ()                => api.get('/practice/pool/')
export const getPracticeHistory = ()                => api.get('/practice/')
export const startPractice      = (courseId, count) => api.post('/practice/', { course_id: courseId, count })
export const submitPractice     = (id, answers)     => api.post(`/practice/${id}/submit/`, { answers })

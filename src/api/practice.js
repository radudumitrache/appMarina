import api from './axios'

// Student practice tests: random auto-gradable questions from the tests the student can access.
export const getPracticePool    = ()                => api.get('/practice/pool/')
export const getPracticeHistory = ()                => api.get('/practice/')
export const startPractice      = (testIds, count)  => api.post('/practice/', { test_ids: testIds, count })
export const submitPractice     = (id, answers)     => api.post(`/practice/${id}/submit/`, { answers })

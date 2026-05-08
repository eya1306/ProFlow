import api from './axios';

// ── Auth ──
export const authAPI = {
    login: (data) => api.post('/auth/login/', data),
    register: (data) => api.post('/auth/register/', data),
    refreshToken: (data) => api.post('/auth/login/refresh/', data),
    getProfile: () => api.get('/auth/profile/'),
    updateProfile: (data) => api.put('/auth/profile/', data),
    getUsers: (search = '') => api.get('/users/', { params: { search } }),
};

// ── Projects ──
export const projectsAPI = {
    list: (params) => api.get('/projects/', { params }),
    get: (id) => api.get(`/projects/${id}/`),
    create: (data) => api.post('/projects/', data),
    update: (id, data) => api.put(`/projects/${id}/`, data),
    patch: (id, data) => api.patch(`/projects/${id}/`, data),
    patchMultipart: (id, formData) => api.patch(`/projects/${id}/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    }),
    delete: (id) => api.delete(`/projects/${id}/`),
    getMembers: (id) => api.get(`/projects/${id}/members/`),
    addMember: (id, data) => api.post(`/projects/${id}/members/`, data),
    removeMember: (projectId, memberId) =>
        api.delete(`/projects/${projectId}/members/${memberId}/`),
};

// ── Invitations ──
export const invitationsAPI = {
    list: (projectId) => api.get(`/projects/${projectId}/invitations/`),
    create: (projectId, data) => api.post(`/projects/${projectId}/invitations/`, data),
    cancel: (projectId, inviteId) => api.delete(`/projects/${projectId}/invitations/${inviteId}/`),
    get: (token) => api.get(`/invitations/${token}/`),
    accept: (token) => api.post(`/invitations/${token}/accept/`),
    reject: (token) => api.post(`/invitations/${token}/reject/`),
    myInvitations: () => api.get('/my-invitations/'),
};

// ── Columns ──
export const columnsAPI = {
    create: (data) => api.post('/columns/', data),
    update: (id, data) => api.patch(`/columns/${id}/`, data),
    delete: (id) => api.delete(`/columns/${id}/`),
};

// ── Tasks ──
export const tasksAPI = {
    list: (params) => api.get('/tasks/', { params }),
    get: (id) => api.get(`/tasks/${id}/`),
    create: (data) => api.post('/tasks/', data),
    update: (id, data) => api.put(`/tasks/${id}/`, data),
    patch: (id, data) => api.patch(`/tasks/${id}/`, data),
    delete: (id) => api.delete(`/tasks/${id}/`),
    reorder: (id, data) => api.post(`/tasks/${id}/reorder/`, data),
    getComments: (id) => api.get(`/tasks/${id}/comments/`),
    addComment: (id, data) => api.post(`/tasks/${id}/comments/`, data),
};

// ── Labels ──
export const labelsAPI = {
    list: (params) => api.get('/labels/', { params }),
    create: (data) => api.post('/labels/', data),
    update: (id, data) => api.put(`/labels/${id}/`, data),
    delete: (id) => api.delete(`/labels/${id}/`),
};

// ── Notifications ──
export const notificationsAPI = {
    list: () => api.get('/notifications/'),
    markRead: (ids) => api.post('/notifications/mark-read/', { ids }),
    unreadCount: () => api.get('/notifications/unread-count/'),
};

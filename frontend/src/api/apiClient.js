import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

const withParams = (params) => ({ params });

export const userAPI = {
  register: (email, password, fullName) =>
    api.post('/users/register', null, withParams({ email, password, fullName })),
  login: (email, password) =>
    api.post('/users/login', null, withParams({ email, password })),
  getAllUsers: () => api.get('/users'),
  updateUser: (id, fullName, profilePicture) =>
    api.put(`/users/${id}`, null, withParams({ fullName, profilePicture })),
};

export const meetingAPI = {
  createMeeting: (title, description, creatorId, scheduledTime, maxParticipants, timeZone, durationMinutes, visibility) =>
    api.post(
      '/meetings',
      null,
      withParams({ title, description, creatorId, scheduledTime, maxParticipants, timeZone, durationMinutes, visibility }),
    ),
  getMeetingByCode: (code, userId, inviteToken) => api.get(`/meetings/code/${code}`, withParams({ userId, inviteToken })),
  getMeetingsByCreator: (creatorId) => api.get(`/meetings/creator/${creatorId}`),
  getActiveMeetings: () => api.get('/meetings/status/active'),
  getAllMeetings: () => api.get('/meetings'),
  updateMeetingStatus: (id, status) =>
    api.patch(`/meetings/${id}/status`, null, withParams({ status })),
};

export const platformAPI = {
  getClientConfig: () => api.get('/platform/config'),
};

export const invitationAPI = {
  createInvitations: (meetingId, emails, sendEmail = true) =>
    api.post(`/meetings/${meetingId}/invitations`, null, withParams({ emails, sendEmail })),
  getInvitations: (meetingId) => api.get(`/meetings/${meetingId}/invitations`),
  markInvitationOpened: (inviteToken) => api.post(`/meeting-invitations/${inviteToken}/opened`),
  markInvitationAccepted: (inviteToken) => api.post(`/meeting-invitations/${inviteToken}/accepted`),
};

export const participantAPI = {
  addParticipant: (meetingId, userId, participantName, role = 'PARTICIPANT', inviteToken) =>
    api.post('/participants', null, withParams({ meetingId, userId, participantName, role, inviteToken })),
  getActiveParticipants: (meetingId) => api.get(`/participants/meeting/${meetingId}/active`),
  getMeetingParticipants: (meetingId) => api.get(`/participants/meeting/${meetingId}`),
  updateParticipantState: (participantId, params) =>
    api.patch(`/participants/${participantId}/state`, null, withParams(params)),
  updateParticipantRole: (participantId, role) =>
    api.patch(`/participants/${participantId}/role`, null, withParams({ role })),
  removeParticipant: (participantId) => api.patch(`/participants/${participantId}/remove`),
};

export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getUsers: () => api.get('/admin/users'),
  getMeetings: () => api.get('/admin/meetings'),
  getMeetingParticipants: (meetingId) => api.get(`/admin/meetings/${meetingId}/participants`),
  updateUserStatus: (userId, isActive) =>
    api.patch(`/admin/users/${userId}/status`, null, withParams({ isActive })),
  updateUserRole: (userId, role) =>
    api.patch(`/admin/users/${userId}/role`, null, withParams({ role })),
  updateMeetingControls: (meetingId, params) =>
    api.patch(`/admin/meetings/${meetingId}/controls`, null, withParams(params)),
  updateParticipantControls: (participantId, params) =>
    api.patch(`/admin/participants/${participantId}/controls`, null, withParams(params)),
  updateParticipantRole: (participantId, role) =>
    api.patch(`/admin/participants/${participantId}/role`, null, withParams({ role })),
  removeParticipant: (participantId) => api.delete(`/admin/participants/${participantId}`),
};

export default api;

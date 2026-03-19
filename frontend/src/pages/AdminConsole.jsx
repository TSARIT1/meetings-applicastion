import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI, platformAPI } from '../api/apiClient';
import InviteMeetingModal from '../components/InviteMeetingModal';

const AdminConsole = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);
  const [clientConfig, setClientConfig] = useState(null);
  const [inviteMeeting, setInviteMeeting] = useState(null);

  const loadDashboard = async (meetingIdOverride) => {
    const [overviewResponse, usersResponse, meetingsResponse, configResponse] = await Promise.all([
      adminAPI.getOverview(),
      adminAPI.getUsers(),
      adminAPI.getMeetings(),
      platformAPI.getClientConfig(),
    ]);

    setOverview(overviewResponse.data);
    setUsers(usersResponse.data);
    setMeetings(meetingsResponse.data);
    setClientConfig(configResponse.data);

    const meetingId = meetingIdOverride || selectedMeetingId || meetingsResponse.data[0]?.id;
    if (meetingId) {
      setSelectedMeetingId(meetingId);
      const participantResponse = await adminAPI.getMeetingParticipants(meetingId);
      setParticipants(participantResponse.data);
    } else {
      setParticipants([]);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const updateUserStatus = async (targetUserId, isActive) => {
    await adminAPI.updateUserStatus(targetUserId, isActive);
    await loadDashboard();
  };

  const updateUserRole = async (targetUserId, role) => {
    await adminAPI.updateUserRole(targetUserId, role);
    await loadDashboard();
  };

  const updateMeetingControls = async (meetingId, params) => {
    await adminAPI.updateMeetingControls(meetingId, params);
    await loadDashboard(meetingId);
  };

  const updateParticipant = async (participantId, params) => {
    await adminAPI.updateParticipantControls(participantId, params);
    await loadDashboard(selectedMeetingId);
  };

  const updateParticipantRole = async (participantId, role) => {
    await adminAPI.updateParticipantRole(participantId, role);
    await loadDashboard(selectedMeetingId);
  };

  const removeParticipant = async (participantId) => {
    await adminAPI.removeParticipant(participantId);
    await loadDashboard(selectedMeetingId);
  };

  return (
    <div className="app-shell">
      <div className="page-frame">
        <header className="topbar">
          <div>
            <p className="eyebrow">Super admin command center</p>
            <h1 className="page-title">Operations console</h1>
            <p className="page-subtitle">Control users, room policies, video states, microphone access, and collaboration standards.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="brand-chip">{user.email}</div>
            <button type="button" className="ghost-action" onClick={() => navigate('/dashboard')}>
              Back to workspace
            </button>
          </div>
        </header>

        {overview ? (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <div className="metric-card"><span>Total users</span><strong>{overview.totalUsers}</strong></div>
            <div className="metric-card"><span>Active users</span><strong>{overview.activeUsers}</strong></div>
            <div className="metric-card"><span>Total meetings</span><strong>{overview.totalMeetings}</strong></div>
            <div className="metric-card"><span>Live meetings</span><strong>{overview.liveMeetings}</strong></div>
            <div className="metric-card"><span>Participants live</span><strong>{overview.activeParticipants}</strong></div>
            <div className="metric-card"><span>Admin identity</span><strong>{overview.superAdminEmail}</strong></div>
          </section>
        ) : null}

        <section className="mt-8 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6">
            <div className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">People</p>
                  <h2 className="section-title">User administration</h2>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {users.map((item) => (
                  <div key={item.id} className="participant-row">
                    <div>
                      <strong>{item.fullName}</strong>
                      <span>{item.email} | {item.role} | {item.isActive ? 'Active' : 'Disabled'}</span>
                    </div>
                    <div className="participant-actions">
                      <button type="button" className="table-action" onClick={() => updateUserStatus(item.id, !item.isActive)}>
                        {item.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="table-action"
                        onClick={() => updateUserRole(item.id, item.role === 'SUPER_ADMIN' ? 'USER' : 'SUPER_ADMIN')}
                      >
                        {item.role === 'SUPER_ADMIN' ? 'Set user' : 'Set admin'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Meeting inventory</p>
                  <h2 className="section-title">Room selection</h2>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {meetings.map((meeting) => (
                  <button
                    key={meeting.id}
                    type="button"
                    className={`meeting-selector ${selectedMeetingId === meeting.id ? 'meeting-selector-active' : ''}`}
                    onClick={() => loadDashboard(meeting.id)}
                  >
                    <strong>{meeting.title}</strong>
                    <span>{meeting.platform} | {meeting.visibility} | {meeting.status} | {meeting.participantCount} participants</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {meetings.filter((item) => item.id === selectedMeetingId).map((meeting) => (
              <div key={meeting.id} className="panel">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Meeting governance</p>
                    <h2 className="section-title">{meeting.title}</h2>
                    <p className="panel-subtitle mt-2">{meeting.platform} | {meeting.visibility} | Code {meeting.meetingCode}</p>
                  </div>
                </div>

                <div className="mb-5 flex flex-wrap gap-3">
                  <button type="button" className="ghost-action" onClick={() => navigator.clipboard.writeText(meeting.joinLink)}>
                    Copy join link
                  </button>
                  <button type="button" className="primary-action" onClick={() => setInviteMeeting(meeting)}>
                    Invite guests
                  </button>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <button type="button" className="table-action justify-between" onClick={() => updateMeetingControls(meeting.id, { allowParticipantMic: !meeting.allowParticipantMic })}>
                    Participant mic
                    <span>{meeting.allowParticipantMic ? 'Open' : 'Locked'}</span>
                  </button>
                  <button type="button" className="table-action justify-between" onClick={() => updateMeetingControls(meeting.id, { allowParticipantCamera: !meeting.allowParticipantCamera })}>
                    Participant camera
                    <span>{meeting.allowParticipantCamera ? 'Open' : 'Locked'}</span>
                  </button>
                  <button type="button" className="table-action justify-between" onClick={() => updateMeetingControls(meeting.id, { allowScreenShare: !meeting.allowScreenShare })}>
                    Screen sharing
                    <span>{meeting.allowScreenShare ? 'Enabled' : 'Disabled'}</span>
                  </button>
                  <button type="button" className="table-action justify-between" onClick={() => updateMeetingControls(meeting.id, { waitingRoomEnabled: !meeting.waitingRoomEnabled })}>
                    Waiting room
                    <span>{meeting.waitingRoomEnabled ? 'On' : 'Off'}</span>
                  </button>
                  <button type="button" className="table-action justify-between md:col-span-2" onClick={() => updateMeetingControls(meeting.id, { recordingEnabled: !meeting.recordingEnabled })}>
                    Recording control
                    <span>{meeting.recordingEnabled ? 'Recording enabled' : 'Recording disabled'}</span>
                  </button>
                  <button type="button" className="table-action justify-between md:col-span-2" onClick={() => updateMeetingControls(meeting.id, { visibility: meeting.visibility === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC' })}>
                    Meeting privacy
                    <span>{meeting.visibility === 'PUBLIC' ? 'Public room' : 'Private room'}</span>
                  </button>
                </div>
              </div>
            ))}

            <div className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Live participant control</p>
                  <h2 className="section-title">Roster moderation</h2>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {participants.length ? participants.map((participant) => (
                  <div key={participant.id} className="participant-row">
                    <div>
                      <strong>{participant.participantName}</strong>
                      <span>
                        {participant.role} | Mic {participant.micEnabled ? 'on' : 'off'} | Cam {participant.cameraEnabled ? 'on' : 'off'} |
                        {' '}Share {participant.screenSharing ? 'on' : 'off'}
                      </span>
                    </div>
                    <div className="participant-actions">
                      <button type="button" className="table-action" onClick={() => updateParticipant(participant.id, { micEnabled: false, hostMuted: true })}>
                        Mute
                      </button>
                      <button type="button" className="table-action" onClick={() => updateParticipant(participant.id, { hostForceMicOn: !participant.hostForceMicOn, micEnabled: true, hostMuted: false })}>
                        {participant.hostForceMicOn ? 'Release mic' : 'Force mic on'}
                      </button>
                      <button type="button" className="table-action" onClick={() => updateParticipant(participant.id, { cameraEnabled: false })}>
                        Stop cam
                      </button>
                      <button type="button" className="table-action" onClick={() => updateParticipant(participant.id, { hostForceCameraOn: !participant.hostForceCameraOn, cameraEnabled: true })}>
                        {participant.hostForceCameraOn ? 'Release cam' : 'Force cam on'}
                      </button>
                      <button type="button" className="table-action" onClick={() => updateParticipant(participant.id, { screenSharing: !participant.screenSharing })}>
                        Toggle share
                      </button>
                      <button
                        type="button"
                        className="table-action"
                        onClick={() => updateParticipantRole(participant.id, participant.role === 'PRESENTER' ? 'PARTICIPANT' : 'PRESENTER')}
                      >
                        {participant.role === 'PRESENTER' ? 'Demote' : 'Promote'}
                      </button>
                      <button type="button" className="table-action table-action-danger" onClick={() => removeParticipant(participant.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="empty-panel">
                    <strong>No participants in the selected room.</strong>
                    <span>Select another meeting or wait for attendees to join.</span>
                  </div>
                )}
              </div>
            </div>

            {clientConfig ? (
              <div className="panel">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Infrastructure</p>
                    <h2 className="section-title">RTC readiness</h2>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="feature-row"><strong>Mode</strong><span>{clientConfig.rtc.mode}</span></div>
                  <div className="feature-row"><strong>Signal</strong><span>{clientConfig.rtc.signalUrl}</span></div>
                  <div className="feature-row"><strong>TURN</strong><span>{clientConfig.rtc.turnEnabled ? 'Configured' : 'Not configured'}</span></div>
                  <div className="feature-row"><strong>SFU endpoint</strong><span>{clientConfig.rtc.sfuUrl || 'Not configured yet'}</span></div>
                  <div className="feature-row"><strong>Email reminders</strong><span>{clientConfig.notifications.enabled ? 'Enabled' : 'Disabled'}</span></div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {inviteMeeting ? (
        <InviteMeetingModal
          meeting={inviteMeeting}
          onClose={() => setInviteMeeting(null)}
        />
      ) : null}
    </div>
  );
};

export default AdminConsole;

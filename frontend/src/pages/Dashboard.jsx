import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { meetingAPI, platformAPI } from '../api/apiClient';
import CreateMeetingModal from '../components/CreateMeetingModal';
import InviteMeetingModal from '../components/InviteMeetingModal';
import MeetingCard from '../components/MeetingCard';
import Header from '../components/Header';
import Footer from '../components/Footer';

const extractMeetingCode = (value) => {
  const input = value.trim();
  if (!input) {
    return '';
  }

  try {
    const parsed = new URL(input);
    const match = parsed.pathname.match(/\/meeting\/([^/?#]+)/i);
    return match?.[1] || input;
  } catch {
    return input.replace(/^\/meeting\//i, '').replace(/^https?:\/\/[^/]+\/meeting\//i, '').trim();
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = localStorage.getItem('userId');

  const [meetings, setMeetings] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInviteMeeting, setSelectedInviteMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [clientConfig, setClientConfig] = useState(null);

  const fetchMeetings = async (options = {}) => {
    const { background = false } = options;
    if (!background) {
      setLoading(true);
    }
    setError('');

    const [mineResult, configResult] = await Promise.allSettled([
      meetingAPI.getMeetingsByCreator(userId),
      platformAPI.getClientConfig(),
    ]);

    if (mineResult.status === 'fulfilled') {
      setMeetings(mineResult.value.data);
    } else {
      setMeetings([]);
    }

    if (configResult.status === 'fulfilled') {
      setClientConfig(configResult.value.data);
    } else {
      setClientConfig(null);
    }

    if (mineResult.status === 'rejected') {
      setError('The workspace could not load meeting data. Check that the backend is running on localhost:8080.');
    }

    if (!background) {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  useEffect(() => {
    if (!('Notification' in window) || !meetings.length) {
      return;
    }

    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    const triggerUpcomingAlerts = () => {
      const now = Date.now();
      meetings.forEach((meeting) => {
        const startTime = new Date(meeting.scheduledAt || meeting.scheduledTime).getTime();
        const diffMs = startTime - now;
        const storageKey = `meeting-alert-${meeting.id}`;
        if (diffMs > 0 && diffMs <= 60000 && !sessionStorage.getItem(storageKey)) {
          sessionStorage.setItem(storageKey, '1');
          if (Notification.permission === 'granted') {
            const notification = new Notification(`${meeting.title} is starting`, {
              body: `Join ${meeting.platform} now.`,
            });
            notification.onclick = () => navigate(`/meeting/${meeting.meetingCode}`);
          }
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          oscillator.frequency.value = 880;
          gainNode.gain.value = 0.03;
          oscillator.start();
          oscillator.stop(audioContext.currentTime + 0.25);
          oscillator.onended = () => audioContext.close().catch(() => {});
        }
      });
    };

    triggerUpcomingAlerts();
    const interval = setInterval(triggerUpcomingAlerts, 15000);
    return () => clearInterval(interval);
  }, [meetings, navigate]);

  const activeMeetings = useMemo(
    () => meetings.filter((meeting) => meeting.status === 'ONGOING'),
    [meetings]
  );

  const stats = useMemo(() => ({
    totalMeetings: meetings.length,
    liveNow: activeMeetings.length,
    scheduled: meetings.filter((meeting) => meeting.status === 'SCHEDULED').length,
    openRooms: meetings.filter((meeting) => Number(meeting.maxParticipants) === 0).length,
  }), [meetings, activeMeetings.length]);

  const upcomingMeetings = useMemo(
    () =>
      [...meetings]
        .filter((meeting) => meeting.status !== 'COMPLETED')
        .sort((left, right) => new Date(left.scheduledAt || left.scheduledTime) - new Date(right.scheduledAt || right.scheduledTime)),
    [meetings]
  );

  const handleCreateMeeting = async (meetingData) => {
    await meetingAPI.createMeeting(
      meetingData.title,
      meetingData.description,
      userId,
      meetingData.scheduledTime,
      meetingData.maxParticipants,
      meetingData.timeZone,
      meetingData.durationMinutes,
      meetingData.visibility,
    );
    await fetchMeetings({ background: true });
    setShowCreateModal(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    navigate('/login');
  };

  const handleJoinByCode = (event) => {
    event.preventDefault();
    const code = extractMeetingCode(joinCode);
    if (!code) {
      setJoinError('Enter a meeting code or paste a full invite link.');
      return;
    }
    setJoinError('');
    navigate(`/meeting/${code}`);
  };

  const quickActions = [
    {
      title: 'Launch new room',
      description: 'Create an executive review, standup, or town hall room from the planner.',
      actionLabel: 'Create meeting',
      action: () => setShowCreateModal(true),
    },
    {
      title: 'Join by link',
      description: 'Open any meeting code or full invite URL directly from the workspace.',
      actionLabel: 'Jump to room',
      action: handleJoinByCode,
      form: true,
    },
    {
      title: 'Admin controls',
      description: user.role === 'SUPER_ADMIN'
        ? 'Open the super admin console for user, room, and policy controls.'
        : 'Super admins can manage users, device policy, and room operations from one console.',
      actionLabel: user.role === 'SUPER_ADMIN' ? 'Open admin console' : 'Workspace policies',
      action: () => navigate(user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard'),
    },
  ];

  return (
    <>
      <Header user={user} onLogout={handleLogout} />
      <div className="app-shell">
        <div className="page-frame">
          <section className="workspace-hero stagger-card">
            <div className="workspace-hero-copy">
              <p className="eyebrow">Workspace cockpit</p>
              <h1 className="page-title">Run meetings with a cleaner control surface.</h1>
              <p className="page-subtitle">
                Schedule across time zones, open direct guest joins, monitor live sessions, and move between
                dashboard, invites, and room controls without friction.
              </p>
              <div className="workspace-hero-actions">
                <button type="button" className="primary-action" onClick={() => setShowCreateModal(true)}>
                  Create meeting
                </button>
                <button type="button" className="ghost-action" onClick={() => navigate('/')}>
                  View landing page
                </button>
              </div>
            </div>

            <div className="workspace-stat-grid">
              <div className="workspace-stat-card">
                <span>Rooms created</span>
                <strong>{stats.totalMeetings}</strong>
              </div>
              <div className="workspace-stat-card">
                <span>Live now</span>
                <strong>{stats.liveNow}</strong>
              </div>
              <div className="workspace-stat-card">
                <span>Scheduled</span>
                <strong>{stats.scheduled}</strong>
              </div>
              <div className="workspace-stat-card">
                <span>Open access rooms</span>
                <strong>{stats.openRooms}</strong>
              </div>
            </div>
          </section>

          {error ? <div className="alert-error mt-6">{error}</div> : null}

          <section className="workspace-main-grid">
            <div className="workspace-column">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Quick actions</p>
                  <h2 className="section-title">Keep the next step obvious</h2>
                </div>
              </div>

              <div className="quick-action-grid">
                {quickActions.map((item) => (
                  <article className="panel quick-action-card" key={item.title}>
                    <h3 className="panel-title">{item.title}</h3>
                    <p className="panel-subtitle mt-3">{item.description}</p>
                    {item.form ? (
                      <form className="quick-join-form" onSubmit={item.action}>
                        <input
                          className="input-field"
                          value={joinCode}
                          onChange={(event) => setJoinCode(event.target.value)}
                          placeholder="Paste meeting code or invite link"
                        />
                        {joinError ? <p className="form-inline-error">{joinError}</p> : null}
                        <button type="submit" className="primary-action">
                          {item.actionLabel}
                        </button>
                      </form>
                    ) : (
                      <button type="button" className="primary-action mt-5" onClick={item.action}>
                        {item.actionLabel}
                      </button>
                    )}
                  </article>
                ))}
              </div>

              <section className="workspace-block">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Upcoming</p>
                    <h2 className="section-title">Next meetings on your calendar</h2>
                  </div>
                </div>

                {loading ? (
                  <div className="empty-panel">
                    <strong>Loading schedule...</strong>
                    <span>Your upcoming meetings are being collected.</span>
                  </div>
                ) : upcomingMeetings.length ? (
                  <div className="meeting-stack">
                    {upcomingMeetings.slice(0, 3).map((meeting) => (
                      <MeetingCard
                        key={meeting.id}
                        meeting={meeting}
                        onJoin={() => navigate(`/meeting/${meeting.meetingCode}`)}
                        onInvite={() => setSelectedInviteMeeting(meeting)}
                        actionLabel={meeting.status === 'ONGOING' ? 'Join live room' : 'Open room'}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-panel">
                    <strong>No upcoming meetings yet.</strong>
                    <span>Use the planner to schedule the next room professionally.</span>
                  </div>
                )}
              </section>
            </div>

            <aside className="workspace-sidebar">
              <div className="panel">
                <p className="eyebrow">Workspace identity</p>
                <h3 className="panel-title mt-2">{user.fullName}</h3>
                <div className="identity-list">
                  <div className="identity-row">
                    <span>Role</span>
                    <strong>{user.role}</strong>
                  </div>
                  <div className="identity-row">
                    <span>Email</span>
                    <strong>{user.email}</strong>
                  </div>
                  <div className="identity-row">
                    <span>Account state</span>
                    <strong>{user.isActive ? 'Active' : 'Disabled'}</strong>
                  </div>
                </div>
              </div>

              <div className="panel">
                <p className="eyebrow">Realtime posture</p>
                <h3 className="panel-title mt-2">Platform readiness</h3>
                <div className="identity-list">
                  <div className="identity-row">
                    <span>RTC mode</span>
                    <strong>{clientConfig?.rtc?.mode?.toUpperCase() || 'Unavailable'}</strong>
                  </div>
                  <div className="identity-row">
                    <span>TURN</span>
                    <strong>{clientConfig?.rtc?.turnEnabled ? 'Configured' : 'Optional'}</strong>
                  </div>
                  <div className="identity-row">
                    <span>Signal endpoint</span>
                    <strong>{clientConfig?.rtc?.signalUrl || 'Not reachable'}</strong>
                  </div>
                  <div className="identity-row">
                    <span>Reminders</span>
                    <strong>
                      {clientConfig?.notifications?.enabled
                        ? `${clientConfig.notifications.reminderLeadMinutes} min before start`
                        : 'Disabled until SMTP is configured'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="panel">
                <p className="eyebrow">Live sessions</p>
                <h3 className="panel-title mt-2">Rooms happening now</h3>
                {activeMeetings.length ? (
                  <div className="live-room-list">
                    {activeMeetings.map((meeting) => (
                      <button
                        key={meeting.id}
                        type="button"
                        className="live-room-row"
                        onClick={() => navigate(`/meeting/${meeting.meetingCode}`)}
                      >
                        <div>
                          <strong>{meeting.title}</strong>
                          <span>{meeting.platform}</span>
                        </div>
                        <span className="status-badge status-live">Join</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="empty-panel">
                    <strong>No live rooms yet.</strong>
                    <span>Start one from the planner or wait for the next scheduled call.</span>
                  </div>
                )}
              </div>
            </aside>
          </section>

          <section className="workspace-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Meeting library</p>
                <h2 className="section-title">All rooms in your workspace</h2>
              </div>
            </div>

            {loading ? (
              <div className="empty-panel">
                <strong>Loading workspace inventory...</strong>
                <span>The dashboard is organizing your meeting library.</span>
              </div>
            ) : meetings.length ? (
              <div className="grid gap-6 lg:grid-cols-2">
                {meetings.map((meeting) => (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    onJoin={() => navigate(`/meeting/${meeting.meetingCode}`)}
                    onInvite={() => setSelectedInviteMeeting(meeting)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-panel">
                <strong>No rooms created yet.</strong>
                <span>Start with a quick room or use the planner to schedule the next call.</span>
              </div>
            )}
          </section>
        </div>
      </div>

      {showCreateModal ? (
        <CreateMeetingModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateMeeting}
        />
      ) : null}

      {selectedInviteMeeting ? (
        <InviteMeetingModal
          meeting={selectedInviteMeeting}
          onClose={() => setSelectedInviteMeeting(null)}
        />
      ) : null}

      <Footer />
    </>
  );
};

export default Dashboard;

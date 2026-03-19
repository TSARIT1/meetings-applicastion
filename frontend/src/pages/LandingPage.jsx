import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const normalizeMeetingTarget = (value) => {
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

const LandingPage = () => {
  const navigate = useNavigate();
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;

  const [joinValue, setJoinValue] = useState('');
  const [joinError, setJoinError] = useState('');

  const stats = useMemo(
    () => ({
      privacy: 'Private by default',
      guestJoin: 'Invite links for private rooms',
      calendar: 'Time-zone scheduling',
      controls: 'Admin override controls',
    }),
    []
  );

  const handleJoin = (event) => {
    event.preventDefault();
    const meetingCode = normalizeMeetingTarget(joinValue);
    if (!meetingCode) {
      setJoinError('Paste a meeting code or invite link to join.');
      return;
    }

    setJoinError('');
    navigate(`/meeting/${meetingCode}`);
  };

  return (
    <>
      <Header user={user} mode="marketing" />
      <main className="app-shell marketing-shell">
        <section className="marketing-hero">
          <div className="marketing-copy">
            <p className="eyebrow">Realtime collaboration platform</p>
            <h1 className="marketing-title">Private meeting infrastructure with a cleaner room experience.</h1>
            <p className="marketing-subtitle">
              Meet Fusion is structured for secure scheduling, invite-only access, host controls, calendar handoff,
              and deployment-ready operations instead of exposing rooms publicly on the landing page.
            </p>

            <div className="marketing-actions">
              <button type="button" className="primary-action" onClick={() => navigate(user ? '/dashboard' : '/login')}>
                {user ? 'Open your workspace' : 'Sign in to workspace'}
              </button>
              <button type="button" className="ghost-action" onClick={() => document.getElementById('privacy-controls')?.scrollIntoView({ behavior: 'smooth' })}>
                Privacy controls
              </button>
            </div>

            <form className="join-surface" onSubmit={handleJoin}>
              <div>
                <label className="field-label" htmlFor="meeting-join-link">Join by code or invite link</label>
                <input
                  id="meeting-join-link"
                  className="input-field"
                  value={joinValue}
                  onChange={(event) => setJoinValue(event.target.value)}
                  placeholder="Paste /meeting/ROOM-CODE or a full invite URL"
                />
                {joinError ? <p className="form-inline-error">{joinError}</p> : null}
              </div>
              <button type="submit" className="primary-action">Open meeting</button>
            </form>

            <div className="marketing-stat-grid">
              <div className="marketing-stat-card">
                <span>Privacy posture</span>
                <strong>{stats.privacy}</strong>
              </div>
              <div className="marketing-stat-card">
                <span>Guest access</span>
                <strong>{stats.guestJoin}</strong>
              </div>
              <div className="marketing-stat-card">
                <span>Scheduling</span>
                <strong>{stats.calendar}</strong>
              </div>
              <div className="marketing-stat-card">
                <span>Governance</span>
                <strong>{stats.controls}</strong>
              </div>
            </div>
          </div>

          <aside className="marketing-showcase panel">
            <p className="eyebrow">Workspace preview</p>
            <h2 className="panel-title mt-2">Professional from planner to private room entry</h2>
            <div className="showcase-stack">
              <div className="showcase-card">
                <strong>Private rooms first</strong>
                <span>Meetings are private by default and can be opened for public access only when the host chooses.</span>
              </div>
              <div className="showcase-card">
                <strong>Invite-based access</strong>
                <span>Private guests receive personal invite links, calendar files, and reminder notifications instead of public listing exposure.</span>
              </div>
              <div className="showcase-card">
                <strong>Admin control layer</strong>
                <span>Super admins can still audit rooms, control policies, and moderate participants across private meetings.</span>
              </div>
            </div>
          </aside>
        </section>

        <section id="product-highlights" className="marketing-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Product highlights</p>
              <h2 className="section-title">Built like a private collaboration product, not a public directory</h2>
            </div>
          </div>
          <div className="marketing-grid">
            <article className="panel feature-panel">
              <p className="eyebrow">Scheduling</p>
              <h3 className="panel-title mt-2">Calendar planner with time-zone clarity</h3>
              <p className="panel-subtitle mt-3">Plan room access, duration, timezone, and invite flow from the same schedule surface.</p>
            </article>
            <article className="panel feature-panel" id="privacy-controls">
              <p className="eyebrow">Privacy</p>
              <h3 className="panel-title mt-2">Public/private room controls with private as the default</h3>
              <p className="panel-subtitle mt-3">Private meetings require an invite link or an authorized account, while super admins can still govern room policy.</p>
            </article>
            <article className="panel feature-panel">
              <p className="eyebrow">Operations</p>
              <h3 className="panel-title mt-2">Deployment-facing structure for notifications and media services</h3>
              <p className="panel-subtitle mt-3">Designed around controlled access, email reminders, infrastructure configuration, and room administration.</p>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default LandingPage;

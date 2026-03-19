import React, { useEffect, useMemo, useState } from 'react';
import { invitationAPI } from '../api/apiClient';

const InviteMeetingModal = ({ meeting, onClose }) => {
  const [emails, setEmails] = useState('');
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const userId = localStorage.getItem('userId');

  useEffect(() => {
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);

  const joinLink = useMemo(() => meeting?.joinLink || `${window.location.origin}/meeting/${meeting?.meetingCode}`, [meeting]);
  const meetingStart = useMemo(() => {
    if (!meeting?.scheduledAt && !meeting?.scheduledTime) {
      return 'Not scheduled';
    }
    const source = new Date(meeting.scheduledAt || meeting.scheduledTime);
    const inMeetingZone = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: meeting.timeZone || undefined,
    }).format(source);
    const local = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(source);
    return `${inMeetingZone} (${meeting.timeZone || 'Local'}) · Your time ${local}`;
  }, [meeting]);

  const durationLabel = meeting?.durationMinutes === 0 ? 'No fixed end time' : `${meeting?.durationMinutes || 60} minutes`;
  const calendarDownloadUrl = useMemo(() => {
    if (!meeting?.meetingCode) {
      return '';
    }
    const params = new URLSearchParams();
    if (userId) {
      params.set('userId', userId);
    }
    const query = params.toString();
    return `${meeting.calendarDownloadUrl || `${window.location.origin}/api/meetings/code/${meeting.meetingCode}/calendar.ics`}${query ? `?${query}` : ''}`;
  }, [meeting, userId]);

  const loadInvitations = async () => {
    if (!meeting?.id) {
      return;
    }
    const response = await invitationAPI.getInvitations(meeting.id);
    setInvitations(response.data);
  };

  useEffect(() => {
    loadInvitations().catch(() => {});
  }, [meeting?.id]);

  const copyLink = async (link) => {
    await navigator.clipboard.writeText(link);
    setMessage('Invite link copied.');
  };

  const sendInvitations = async () => {
    if (!emails.trim()) {
      setMessage('Add one or more email addresses.');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      await invitationAPI.createInvitations(meeting.id, emails, true);
      setEmails('');
      setMessage('Invitations prepared. Email delivery depends on SMTP configuration.');
      await loadInvitations();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to create invitations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-shell invite-shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Invite guests</p>
            <h2 className="panel-title mt-2">{meeting.title}</h2>
            <p className="panel-subtitle mt-2">Share the browser join link or send email invitations with reminder support.</p>
          </div>
          <button type="button" className="ghost-action" onClick={onClose}>Close</button>
        </div>

        {message ? <div className="alert-error invite-banner">{message}</div> : null}

        <div className="invite-grid">
          <div className="panel">
            <p className="eyebrow">Share link</p>
            <div className="invite-link-row">
              <input className="input-field" value={joinLink} readOnly />
              <button type="button" className="primary-action" onClick={() => copyLink(joinLink)}>Copy</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {meeting?.calendarDownloadUrl ? (
                <a href={calendarDownloadUrl} className="ghost-action" target="_blank" rel="noreferrer">
                  Download .ics
                </a>
              ) : null}
              {meeting?.googleCalendarUrl ? (
                <a href={meeting.googleCalendarUrl} className="ghost-action" target="_blank" rel="noreferrer">
                  Add to Google Calendar
                </a>
              ) : null}
            </div>
            <p className="panel-subtitle mt-3">
              {meeting?.visibility === 'PUBLIC'
                ? `Anyone with the meeting link can join directly. Start time: ${meetingStart}. Duration: ${durationLabel}.`
                : `This room is private by default. Hosts, super admins, and invited guests can join. Use email invitations or personal invite links for guest access. Start time: ${meetingStart}. Duration: ${durationLabel}.`}
            </p>
          </div>

          <div className="panel">
            <p className="eyebrow">Email invitations</p>
            <textarea
              className="input-field invite-textarea"
              value={emails}
              onChange={(event) => setEmails(event.target.value)}
              placeholder="alex@company.com, design@company.com"
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="primary-action" onClick={sendInvitations} disabled={loading}>
                {loading ? 'Sending...' : 'Create invites'}
              </button>
              <button type="button" className="ghost-action" onClick={loadInvitations}>
                Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="panel mt-6">
          <p className="eyebrow">Invite log</p>
          <div className="mt-4 space-y-3">
            {invitations.length ? invitations.map((invite) => (
              <div key={invite.id} className="participant-row">
                <div>
                  <strong>{invite.email}</strong>
                  <span>{invite.status} | {invite.sentAt ? new Date(invite.sentAt).toLocaleString() : 'Pending send'}</span>
                </div>
                <div className="participant-actions">
                  <button type="button" className="table-action" onClick={() => copyLink(invite.inviteLink)}>Copy personal link</button>
                </div>
              </div>
            )) : (
              <div className="empty-panel">
                <strong>No invitations yet.</strong>
                <span>Send emails or copy the meeting link above.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InviteMeetingModal;

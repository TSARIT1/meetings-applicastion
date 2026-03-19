import React from 'react';
import { formatDistanceToNowStrict } from 'date-fns';

const toneByStatus = {
  ONGOING: 'status-live',
  COMPLETED: 'status-muted',
  SCHEDULED: 'status-upcoming',
};

const formatMeetingDateTime = (meeting, timeZone) => {
  const source = meeting.scheduledAt || meeting.scheduledTime;
  if (!source) {
    return 'Not scheduled';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(new Date(source));
};

const MeetingCard = ({ meeting, onJoin, onInvite, actionLabel = 'Open Room' }) => (
  <article className="panel hover-panel stagger-card">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="eyebrow">{meeting.platform}</p>
        <h3 className="panel-title mt-2">{meeting.title}</h3>
        <p className="panel-subtitle mt-2 max-w-xl">
          {meeting.description || 'Strategy calls, workshops, town halls, and leadership syncs in one workspace.'}
        </p>
      </div>
      <span className={`status-badge ${toneByStatus[meeting.status] || 'status-muted'}`}>
        {meeting.status}
      </span>
    </div>

    <div className="mt-6 grid grid-cols-2 gap-3 text-sm text-slate-300 md:grid-cols-4">
      <div className="data-chip">
        <span className="data-label">Code</span>
        <strong>{meeting.meetingCode}</strong>
      </div>
      <div className="data-chip">
        <span className="data-label">Host</span>
        <strong>{meeting.creatorName}</strong>
      </div>
      <div className="data-chip">
        <span className="data-label">Participants</span>
        <strong>{meeting.participantCount}/{meeting.maxParticipants > 0 ? meeting.maxParticipants : 'Open'}</strong>
      </div>
      <div className="data-chip">
        <span className="data-label">Starts</span>
        <strong>{formatMeetingDateTime(meeting, meeting.timeZone || undefined)}</strong>
      </div>
    </div>

    <div className="mt-5 flex flex-wrap gap-2 text-xs">
      <span className={`mini-pill ${meeting.allowParticipantMic ? 'mini-pill-on' : 'mini-pill-off'}`}>
        Mic {meeting.allowParticipantMic ? 'open' : 'host locked'}
      </span>
      <span className={`mini-pill ${meeting.allowParticipantCamera ? 'mini-pill-on' : 'mini-pill-off'}`}>
        Camera {meeting.allowParticipantCamera ? 'open' : 'host locked'}
      </span>
      <span className={`mini-pill ${meeting.allowScreenShare ? 'mini-pill-on' : 'mini-pill-off'}`}>
        Screen share {meeting.allowScreenShare ? 'enabled' : 'disabled'}
      </span>
      <span className={`mini-pill ${meeting.recordingEnabled ? 'mini-pill-warm' : 'mini-pill-cool'}`}>
        {meeting.recordingEnabled ? 'Recording on' : 'Recording off'}
      </span>
      <span className="mini-pill mini-pill-cool">
        {meeting.durationMinutes === 0 ? 'No fixed end' : `${meeting.durationMinutes || 60} min`}
      </span>
      <span className={`mini-pill ${meeting.visibility === 'PUBLIC' ? 'mini-pill-on' : 'mini-pill-off'}`}>
        {meeting.visibility === 'PUBLIC' ? 'Public room' : 'Private room'}
      </span>
    </div>

    <div className="mt-6 flex items-center justify-between gap-4">
      <p className="text-sm text-slate-400">
        Scheduled {formatDistanceToNowStrict(new Date(meeting.scheduledAt || meeting.scheduledTime), { addSuffix: true })}
      </p>
      <div className="participant-actions">
        {onInvite ? (
          <button type="button" onClick={onInvite} className="ghost-action">
            Invite
          </button>
        ) : null}
        {meeting.googleCalendarUrl ? (
          <a href={meeting.googleCalendarUrl} target="_blank" rel="noreferrer" className="ghost-action">
            Google Calendar
          </a>
        ) : null}
        <button type="button" onClick={onJoin} className="primary-action">
          {actionLabel}
        </button>
      </div>
    </div>
    <p className="mt-4 text-sm text-slate-500">
      Meeting time zone: {meeting.timeZone || 'Local'} · Your local time: {formatMeetingDateTime(meeting)}
    </p>
  </article>
);

export default MeetingCard;

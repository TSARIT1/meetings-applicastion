import React, { useEffect, useMemo, useState } from 'react';

const presets = [
  {
    label: 'Executive review',
    helper: 'Clean boardroom feel with presentation first controls.',
  },
  {
    label: 'Daily standup',
    helper: 'Fast scrum style layout for recurring team syncs.',
  },
  {
    label: 'Townhall',
    helper: 'Large audience mode with host controlled participation.',
  },
];

const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const commonTimeZones = [
  browserTimeZone,
  'UTC',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
].filter((value, index, array) => value && array.indexOf(value) === index);

const pad = (value) => value.toString().padStart(2, '0');

const roundToQuarterHour = (date) => {
  const next = new Date(date);
  next.setSeconds(0, 0);
  const minutes = next.getMinutes();
  const rounded = Math.ceil(minutes / 15) * 15;
  if (rounded === 60) {
    next.setHours(next.getHours() + 1, 0, 0, 0);
  } else {
    next.setMinutes(rounded, 0, 0);
  }
  return next;
};

const formatDateValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const formatTimeValue = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const initialDate = roundToQuarterHour(new Date());

const buildDateOptions = () => (
  Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    return {
      value: formatDateValue(date),
      label: new Intl.DateTimeFormat(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(date),
      helper: index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : `+${index} days`,
    };
  })
);

const buildTimeOptions = () => (
  Array.from({ length: 96 }, (_, index) => {
    const hours = Math.floor(index / 4);
    const minutes = (index % 4) * 15;
    const value = `${pad(hours)}:${pad(minutes)}`;
    const sample = new Date();
    sample.setHours(hours, minutes, 0, 0);
    return {
      value,
      label: new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      }).format(sample),
    };
  })
);

const CreateMeetingModal = ({ onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(0);
  const [scheduledDate, setScheduledDate] = useState(formatDateValue(initialDate));
  const [scheduledClock, setScheduledClock] = useState(formatTimeValue(initialDate));
  const [timeZone, setTimeZone] = useState(browserTimeZone);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [visibility, setVisibility] = useState('PRIVATE');
  const [preset, setPreset] = useState(presets[0].label);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const dateOptions = useMemo(() => buildDateOptions(), []);
  const timeOptions = useMemo(() => buildTimeOptions(), []);
  const scheduledTime = `${scheduledDate}T${scheduledClock}:00`;
  const schedulePreview = useMemo(() => {
    const localDate = new Date(`${scheduledDate}T${scheduledClock}:00`);
    return {
      meetingTime: new Intl.DateTimeFormat(undefined, {
        dateStyle: 'full',
        timeStyle: 'short',
        timeZone,
      }).format(localDate),
      localTime: new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(localDate),
    };
  }, [scheduledClock, scheduledDate, timeZone]);

  useEffect(() => {
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const parsedMaxParticipants = Number(maxParticipants);
    if (!title.trim() || !scheduledDate || !scheduledClock) {
      setError('Title and schedule are required.');
      return;
    }

    if (!Number.isInteger(parsedMaxParticipants) || parsedMaxParticipants < 0 || parsedMaxParticipants > 100000) {
      setError('Capacity must be 0 for open access or a whole number up to 100000.');
      return;
    }

    setLoading(true);
    try {
      const enrichedDescription = description.trim()
        ? `${description.trim()} | Format: ${preset}`
        : `Format: ${preset}`;

      await onCreate({
        title: title.trim(),
        description: enrichedDescription,
        maxParticipants: parsedMaxParticipants,
        scheduledTime,
        timeZone,
        durationMinutes: Number(durationMinutes) || 60,
        visibility,
      });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to create meeting.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-shell">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Create workspace</p>
            <h2 className="panel-title mt-2">Launch a polished meeting room</h2>
            <p className="panel-subtitle mt-2">Designed to feel familiar to Meet, Teams, and Zoom users while staying brand new.</p>
          </div>
          <button type="button" onClick={onClose} className="ghost-action">
            Close
          </button>
        </div>

        {error ? <div className="alert-error mt-5">{error}</div> : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-3 md:grid-cols-3">
            {presets.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`preset-card ${preset === item.label ? 'preset-card-active' : ''}`}
                onClick={() => setPreset(item.label)}
              >
                <strong>{item.label}</strong>
                <span>{item.helper}</span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="meeting-title">Meeting title</label>
              <input
                id="meeting-title"
                className="input-field"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Q2 product strategy"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="meeting-description">Agenda</label>
              <textarea
                id="meeting-description"
                className="input-field min-h-28 resize-none"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Agenda, presenters, decisions to make, or speaker notes."
              />
            </div>
            <div className="md:col-span-2">
              <label className="field-label">Calendar planner</label>
              <div className="schedule-planner">
                <div className="planner-stack">
                  <div className="quick-day-row">
                    {dateOptions.slice(0, 4).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`day-pill ${scheduledDate === option.value ? 'day-pill-active' : ''}`}
                        onClick={() => setScheduledDate(option.value)}
                      >
                        <strong>{option.helper}</strong>
                        <span>{option.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="schedule-field-grid">
                    <div>
                      <label className="field-label" htmlFor="meeting-date">Date</label>
                      <select
                        id="meeting-date"
                        className="input-field"
                        value={scheduledDate}
                        onChange={(event) => setScheduledDate(event.target.value)}
                      >
                        {dateOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="meeting-time">Time</label>
                      <select
                        id="meeting-time"
                        className="input-field"
                        value={scheduledClock}
                        onChange={(event) => setScheduledClock(event.target.value)}
                      >
                        {timeOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <aside className="schedule-preview-card">
                  <p className="eyebrow">Preview</p>
                  <h3>{schedulePreview.meetingTime}</h3>
                  <p>{timeZone}</p>
                  <div className="schedule-preview-meta">
                    <span>Your local time</span>
                    <strong>{schedulePreview.localTime}</strong>
                  </div>
                  <div className="schedule-preview-meta">
                    <span>Meeting flow</span>
                    <strong>{Number(durationMinutes) === 0 ? 'No fixed end time' : `${durationMinutes} minutes`}</strong>
                  </div>
                  <div className="schedule-preview-meta">
                    <span>Access</span>
                    <strong>{visibility === 'PUBLIC' ? 'Public link join' : 'Private by default'}</strong>
                  </div>
                </aside>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="meeting-capacity">Capacity</label>
              <input
                id="meeting-capacity"
                type="number"
                min="0"
                max="100000"
                className="input-field"
                value={maxParticipants}
                onChange={(event) => setMaxParticipants(event.target.value)}
              />
              <p className="mt-2 text-xs text-slate-500">Use `0` for open access. True internet-scale unlimited rooms still need an SFU.</p>
            </div>
            <div>
              <label className="field-label" htmlFor="meeting-timezone">Time zone</label>
              <select
                id="meeting-timezone"
                className="input-field"
                value={timeZone}
                onChange={(event) => setTimeZone(event.target.value)}
              >
                {commonTimeZones.map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="meeting-duration">Duration</label>
              <select
                id="meeting-duration"
                className="input-field"
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.target.value)}
              >
                <option value="0">No fixed end</option>
                {[30, 45, 60, 90, 120].map((minutes) => (
                  <option key={minutes} value={minutes}>{minutes} minutes</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="meeting-visibility">Meeting privacy</label>
              <select
                id="meeting-visibility"
                className="input-field"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value)}
              >
                <option value="PRIVATE">Private meeting</option>
                <option value="PUBLIC">Public meeting</option>
              </select>
              <p className="mt-2 text-xs text-slate-500">
                Private rooms are the default. Guests need a personal invite link or an authorized account unless you switch the room to public.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              Preset: {preset} · {timeZone} · {visibility} · {Number(durationMinutes) === 0 ? 'No fixed end' : `${durationMinutes} min`}
            </p>
            <div className="flex gap-3">
              <button type="button" className="ghost-action" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary-action" disabled={loading}>
                {loading ? 'Creating...' : 'Create room'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateMeetingModal;

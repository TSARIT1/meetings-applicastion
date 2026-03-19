import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import {
  adminAPI,
  invitationAPI,
  meetingAPI,
  participantAPI,
  platformAPI,
} from '../api/apiClient';

const rtcConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

const backgroundPresets = [
  {
    id: 'studio',
    label: 'Studio',
    image:
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#071120"/><stop offset="100%" stop-color="#115e59"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><circle cx="1080" cy="120" r="160" fill="rgba(89,216,255,0.2)"/><rect x="120" y="110" width="1040" height="500" rx="28" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.12)"/></svg>'
      ),
  },
  {
    id: 'boardroom',
    label: 'Boardroom',
    image:
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#241912"/><stop offset="100%" stop-color="#654321"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><rect x="80" y="90" width="1120" height="260" rx="30" fill="rgba(255,255,255,0.08)"/><ellipse cx="640" cy="585" rx="470" ry="110" fill="rgba(26,18,13,0.82)"/></svg>'
      ),
  },
  {
    id: 'skyline',
    label: 'Skyline',
    image:
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#0c1730"/><stop offset="100%" stop-color="#ec8f57"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><rect x="0" y="500" width="1280" height="220" fill="rgba(7,11,20,0.76)"/><rect x="140" y="300" width="120" height="220" fill="rgba(10,17,30,0.95)"/><rect x="320" y="240" width="180" height="280" fill="rgba(13,24,42,0.94)"/><rect x="570" y="190" width="160" height="330" fill="rgba(10,17,30,0.95)"/><rect x="790" y="260" width="130" height="260" fill="rgba(13,24,42,0.94)"/><rect x="980" y="210" width="170" height="310" fill="rgba(10,17,30,0.95)"/></svg>'
      ),
  },
];

const createMessage = (senderName, text, type = 'chat') => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  senderName,
  text,
  type,
});

const formatTime = (value) => {
  const mins = Math.floor(value / 60)
    .toString()
    .padStart(2, '0');
  const secs = (value % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const pickRecorderMimeType = () => {
  const options = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return options.find((option) => window.MediaRecorder?.isTypeSupported?.(option)) || '';
};

const Tile = ({ stream, title, subtitle, local = false }) => {
  const videoRef = useRef(null);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
      videoRef.current.volume = local ? 0 : volume;
    }
  }, [stream, local, volume]);

  return (
    <article className="video-tile room-tile">
      {stream ? (
        <video ref={videoRef} autoPlay playsInline muted={local} className="room-video" />
      ) : (
        <div className="video-placeholder room-video-placeholder">
          <strong>{title.slice(0, 1).toUpperCase()}</strong>
        </div>
      )}
      <div className="video-meta">
        <strong>{title}</strong>
        <span>{subtitle}</span>
        {!local ? (
          <label className="volume-row">
            <span>Volume</span>
            <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
          </label>
        ) : null}
      </div>
    </article>
  );
};

const MeetingRoom = () => {
  const { meetingCode } = useParams();
  const navigate = useNavigate();
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;
  const userId = Number(localStorage.getItem('userId') || user?.id || 0);
  const hasAccountSession = Boolean(user?.id);
  const inviteToken = new URLSearchParams(window.location.search).get('invite');

  const wsRef = useRef(null);
  const peersRef = useRef({});
  const localStreamRef = useRef(null);
  const previewStreamRef = useRef(null);
  const processedTrackRef = useRef(null);
  const processorVideoRef = useRef(null);
  const processorCanvasRef = useRef(null);
  const segmentationRef = useRef(null);
  const processorLoopRef = useRef(null);
  const screenStreamRef = useRef(null);
  const recorderRef = useRef(null);
  const recorderTimerRef = useRef(null);
  const recorderAnimationRef = useRef(null);
  const participantIdRef = useRef(null);

  const [meeting, setMeeting] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [participantName, setParticipantName] = useState(user?.fullName || '');
  const [currentParticipant, setCurrentParticipant] = useState(null);
  const [localPreview, setLocalPreview] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [backgroundMode, setBackgroundMode] = useState('none');
  const [backgroundPresetId, setBackgroundPresetId] = useState(backgroundPresets[0].id);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaVersion, setMediaVersion] = useState(0);
  const [clientConfig, setClientConfig] = useState(null);
  const [audioInputs, setAudioInputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);
  const [selectedAudioInput, setSelectedAudioInput] = useState('');
  const [selectedVideoInput, setSelectedVideoInput] = useState('');
  const [selectedAudioOutput, setSelectedAudioOutput] = useState('');
  const [roomDiagnostics, setRoomDiagnostics] = useState({
    permission: 'pending',
    network: navigator.onLine ? 'GOOD' : 'OFFLINE',
  });

  const isModerator = useMemo(
    () =>
      currentParticipant?.role === 'HOST' ||
      currentParticipant?.role === 'PRESENTER' ||
      user?.role === 'SUPER_ADMIN',
    [currentParticipant?.role, user?.role]
  );

  const activeParticipants = useMemo(
    () => participants.filter((participant) => participant.isActive),
    [participants]
  );

  const remoteParticipants = useMemo(
    () => activeParticipants.filter((participant) => participant.id !== currentParticipant?.id),
    [activeParticipants, currentParticipant?.id]
  );

  const appendMessage = (message) => {
    setMessages((current) => (current.some((entry) => entry.id === message.id) ? current : [...current, message]));
  };

  const fetchMeeting = async () => {
    const response = await meetingAPI.getMeetingByCode(meetingCode, userId || null, inviteToken);
    setMeeting(response.data);
    return response.data;
  };

  const fetchParticipants = async (meetingId) => {
    const response = await participantAPI.getActiveParticipants(meetingId);
    setParticipants(response.data);
    if (participantIdRef.current) {
      const self = response.data.find((participant) => participant.id === participantIdRef.current) || null;
      setCurrentParticipant(self);
      if (self) {
        setSelectedAudioInput((current) => current || self.audioInputDeviceId || '');
        setSelectedVideoInput((current) => current || self.videoInputDeviceId || '');
        setSelectedAudioOutput((current) => current || self.audioOutputDeviceId || '');
        setRoomDiagnostics((current) => ({
          ...current,
          network: self.connectionQuality || current.network,
        }));
      }
    }
    return response.data;
  };

  const getRtcConfiguration = () => ({
    iceServers:
      clientConfig?.rtc?.iceServers?.length
        ? clientConfig.rtc.iceServers.map((server) => ({
            urls: server.urls,
            username: server.username || undefined,
            credential: server.credential || undefined,
          }))
        : rtcConfiguration.iceServers,
  });

  const syncDeviceLists = async () => {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputDevices = devices.filter((device) => device.kind === 'audioinput');
    const videoInputDevices = devices.filter((device) => device.kind === 'videoinput');
    const audioOutputDevices = devices.filter((device) => device.kind === 'audiooutput');
    setAudioInputs(audioInputDevices);
    setVideoInputs(videoInputDevices);
    setAudioOutputs(audioOutputDevices);
    setSelectedAudioInput((current) => current || audioInputDevices[0]?.deviceId || '');
    setSelectedVideoInput((current) => current || videoInputDevices[0]?.deviceId || '');
    setSelectedAudioOutput((current) => current || audioOutputDevices[0]?.deviceId || '');
  };

  const sendSignal = (payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const destroyPeer = (participantId) => {
    peersRef.current[participantId]?.close();
    delete peersRef.current[participantId];
    setRemoteStreams((current) => {
      if (!current[participantId]) {
        return current;
      }
      const next = { ...current };
      delete next[participantId];
      return next;
    });
  };

  const replaceOutgoingVideoTrack = async (track) => {
    await Promise.all(
      Object.values(peersRef.current).map(async (connection) => {
        const sender = connection.getSenders().find((item) => item.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(track || null);
        }
      })
    );
  };

  const replaceOutgoingAudioTrack = async (track) => {
    await Promise.all(
      Object.values(peersRef.current).map(async (connection) => {
        const sender = connection.getSenders().find((item) => item.track?.kind === 'audio');
        if (sender) {
          await sender.replaceTrack(track || null);
        }
      })
    );
  };

  const createPeerConnection = (participantId) => {
    if (peersRef.current[participantId]) {
      return peersRef.current[participantId];
    }

    const connection = new RTCPeerConnection(getRtcConfiguration());
    peersRef.current[participantId] = connection;
    const outbound = previewStreamRef.current || localStreamRef.current;
    if (outbound) {
      outbound.getTracks().forEach((track) => connection.addTrack(track, outbound));
    }

    const remoteStream = new MediaStream();
    setRemoteStreams((current) => ({ ...current, [participantId]: remoteStream }));

    connection.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
      setRemoteStreams((current) => ({ ...current, [participantId]: remoteStream }));
    };

    connection.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({ type: 'ice-candidate', targetParticipantId: participantId, candidate: event.candidate });
      }
    };

    connection.onconnectionstatechange = () => {
      if (['failed', 'disconnected', 'closed'].includes(connection.connectionState)) {
        destroyPeer(participantId);
      }
    };

    return connection;
  };

  const createOffer = async (participantId) => {
    const connection = createPeerConnection(participantId);
    const offer = await connection.createOffer();
    await connection.setLocalDescription(offer);
    sendSignal({ type: 'offer', targetParticipantId: participantId, sdp: connection.localDescription });
  };

  const connectSocket = (participant, meetingId) => {
    const defaultProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const signalBase = clientConfig?.rtc?.signalUrl || `${defaultProtocol}://${window.location.hostname}:8080/api/ws/meetings`;
    const socket = new WebSocket(
      `${signalBase}?meetingCode=${meetingCode}&participantId=${participant.id}&participantName=${encodeURIComponent(participant.participantName)}`
    );
    wsRef.current = socket;

    socket.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'room-state') {
        (message.peers || []).forEach((peer) => {
          if (String(peer.participantId) !== String(participant.id)) {
            createPeerConnection(peer.participantId);
            if (String(participant.id).localeCompare(String(peer.participantId)) > 0) {
              createOffer(peer.participantId).catch(() => {});
            }
          }
        });
        return;
      }

      if (message.type === 'peer-joined') {
        appendMessage(createMessage('System', `${message.participantName || 'A participant'} joined.`, 'system'));
        if (String(participant.id).localeCompare(String(message.participantId)) > 0) {
          createOffer(message.participantId).catch(() => {});
        }
        fetchParticipants(meetingId).catch(() => {});
        return;
      }

      if (message.type === 'peer-left') {
        appendMessage(createMessage('System', `${message.participantName || 'A participant'} left.`, 'system'));
        destroyPeer(message.participantId);
        fetchParticipants(meetingId).catch(() => {});
        return;
      }

      if (message.type === 'offer') {
        const connection = createPeerConnection(message.fromParticipantId);
        await connection.setRemoteDescription(new RTCSessionDescription(message.sdp));
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        sendSignal({ type: 'answer', targetParticipantId: message.fromParticipantId, sdp: connection.localDescription });
        return;
      }

      if (message.type === 'answer') {
        const connection = createPeerConnection(message.fromParticipantId);
        await connection.setRemoteDescription(new RTCSessionDescription(message.sdp));
        return;
      }

      if (message.type === 'ice-candidate') {
        const connection = createPeerConnection(message.fromParticipantId);
        await connection.addIceCandidate(new RTCIceCandidate(message.candidate));
        return;
      }

      if (message.type === 'chat') {
        appendMessage(message.payload);
        return;
      }

      if (message.type === 'host-action') {
        appendMessage(createMessage('System', message.text, 'system'));
        fetchMeeting().catch(() => {});
        fetchParticipants(meetingId).catch(() => {});
      }
    };
  };

  const startLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedAudioInput ? { deviceId: { exact: selectedAudioInput } } : true,
        video: selectedVideoInput
          ? { deviceId: { exact: selectedVideoInput }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 } },
      });
      localStreamRef.current = stream;
      previewStreamRef.current = stream;
      setLocalPreview(stream);
      setRoomDiagnostics((current) => ({ ...current, permission: 'granted' }));
      await syncDeviceLists();
    } catch (mediaError) {
      setRoomDiagnostics((current) => ({ ...current, permission: 'blocked' }));
      throw mediaError;
    }
  };

  const cleanupRoom = () => {
    if (processorLoopRef.current) {
      cancelAnimationFrame(processorLoopRef.current);
      processorLoopRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    if (previewStreamRef.current && previewStreamRef.current !== localStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    previewStreamRef.current = null;
    processedTrackRef.current = null;
    Object.values(peersRef.current).forEach((connection) => connection.close());
    peersRef.current = {};
    wsRef.current?.close();
    wsRef.current = null;
    setRemoteStreams({});
    setLocalPreview(null);
  };

  const switchAudioInput = async (deviceId) => {
    if (!deviceId || !localStreamRef.current) {
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: deviceId } }, video: false });
    const nextTrack = stream.getAudioTracks()[0];
    const currentTrack = localStreamRef.current.getAudioTracks()[0];
    if (currentTrack) {
      localStreamRef.current.removeTrack(currentTrack);
      currentTrack.stop();
    }
    localStreamRef.current.addTrack(nextTrack);
    await replaceOutgoingAudioTrack(nextTrack);
    setSelectedAudioInput(deviceId);
    previewStreamRef.current = backgroundMode === 'none'
      ? localStreamRef.current
      : new MediaStream([processedTrackRef.current, nextTrack].filter(Boolean));
    setLocalPreview(previewStreamRef.current);
    await updateSelfState({ audioInputDeviceId: deviceId });
  };

  const switchVideoInput = async (deviceId) => {
    if (!deviceId || !localStreamRef.current) {
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24 } },
    });
    const nextTrack = stream.getVideoTracks()[0];
    const currentTrack = localStreamRef.current.getVideoTracks()[0];
    if (currentTrack) {
      localStreamRef.current.removeTrack(currentTrack);
      currentTrack.stop();
    }
    localStreamRef.current.addTrack(nextTrack);
    setSelectedVideoInput(deviceId);
    if (backgroundMode === 'none') {
      previewStreamRef.current = localStreamRef.current;
      setLocalPreview(localStreamRef.current);
      await replaceOutgoingVideoTrack(nextTrack);
    } else {
      setMediaVersion((current) => current + 1);
    }
    await updateSelfState({ videoInputDeviceId: deviceId });
  };

  const switchAudioOutput = async (deviceId) => {
    setSelectedAudioOutput(deviceId);
    if (typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype.setSinkId) {
      const mediaElements = document.querySelectorAll('.room-video');
      await Promise.all(
        Array.from(mediaElements).map((element) => element.setSinkId(deviceId).catch(() => {}))
      );
    }
    await updateSelfState({ audioOutputDeviceId: deviceId });
  };

  const updateSelfState = async (changes) => {
    if (!currentParticipant?.id || !meeting?.id) {
      return;
    }
    await participantAPI.updateParticipantState(currentParticipant.id, changes);
    await fetchParticipants(meeting.id);
  };

  const broadcastHostAction = (text) => sendSignal({ type: 'host-action', text });

  const refreshRoom = async (existingMeeting) => {
    const room = existingMeeting || (await fetchMeeting());
    await fetchParticipants(room.id);
  };

  const joinMeeting = async () => {
    setError('');
    let joinedParticipant = null;
    try {
      if (!meeting) {
        return;
      }
      const role = user?.role === 'SUPER_ADMIN' || userId === meeting.creatorId ? 'HOST' : 'PARTICIPANT';
      const joined = await participantAPI.addParticipant(meeting.id, userId || null, participantName || 'Guest', role, inviteToken);
      joinedParticipant = joined.data;
      participantIdRef.current = joinedParticipant.id;
      if (meeting.status !== 'ONGOING') {
        await meetingAPI.updateMeetingStatus(meeting.id, 'ONGOING');
      }
      try {
        await startLocalMedia();
      } catch (mediaError) {
        setError('Joined in viewer mode. Allow microphone and camera permissions to go live.');
      }
      await fetchParticipants(meeting.id);
      connectSocket(joinedParticipant, meeting.id);
      if (inviteToken) {
        invitationAPI.markInvitationAccepted(inviteToken).catch(() => {});
      }
      appendMessage(createMessage('System', `${joinedParticipant.participantName} joined the room.`, 'system'));
    } catch (joinError) {
      if (joinedParticipant?.id) {
        await participantAPI.removeParticipant(joinedParticipant.id).catch(() => {});
      }
      participantIdRef.current = null;
      setCurrentParticipant(null);
      cleanupRoom();
      setError(joinError.response?.data?.message || 'Failed to join this meeting.');
    }
  };

  const leaveMeeting = async () => {
    try {
      if (currentParticipant?.id) {
        await participantAPI.removeParticipant(currentParticipant.id);
      }
    } finally {
      cleanupRoom();
      navigate(hasAccountSession ? '/dashboard' : '/login');
    }
  };

  const startScreenShare = async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    screenStreamRef.current = stream;
    const track = stream.getVideoTracks()[0];
    track.onended = () => {
      const fallbackTrack = processedTrackRef.current || localStreamRef.current?.getVideoTracks?.()[0] || null;
      replaceOutgoingVideoTrack(fallbackTrack).catch(() => {});
      updateSelfState({ screenSharing: false }).catch(() => {});
    };
    await replaceOutgoingVideoTrack(track);
    await updateSelfState({ screenSharing: true });
  };

  const stopScreenShare = async () => {
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    await replaceOutgoingVideoTrack(processedTrackRef.current || localStreamRef.current?.getVideoTracks?.()[0] || null);
    await updateSelfState({ screenSharing: false });
  };

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text || !currentParticipant?.id) {
      return;
    }
    const payload = createMessage(currentParticipant?.participantName || 'You', text);
    appendMessage(payload);
    sendSignal({ type: 'chat', payload });
    setChatInput('');
  };

  const toggleRecording = async () => {
    if (isRecording) {
      recorderRef.current?.stop();
      recorderRef.current = null;
      if (recorderTimerRef.current) {
        clearInterval(recorderTimerRef.current);
        recorderTimerRef.current = null;
      }
      setIsRecording(false);
      setRecordingSeconds(0);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext('2d');
    const streams = [localPreview, ...Object.values(remoteStreams)].filter(Boolean);
    const videos = streams.map((stream) => {
      const element = document.createElement('video');
      element.srcObject = stream;
      element.autoplay = true;
      element.muted = true;
      element.playsInline = true;
      element.play().catch(() => {});
      return element;
    });

    const draw = () => {
      context.fillStyle = '#04101d';
      context.fillRect(0, 0, canvas.width, canvas.height);
      const columns = videos.length > 1 ? 2 : 1;
      const rows = Math.max(1, Math.ceil(videos.length / columns));
      const cellWidth = canvas.width / columns;
      const cellHeight = canvas.height / rows;
      videos.forEach((video, index) => {
        const x = (index % columns) * cellWidth;
        const y = Math.floor(index / columns) * cellHeight;
        context.drawImage(video, x, y, cellWidth, cellHeight);
      });
      recorderAnimationRef.current = requestAnimationFrame(draw);
    };
    draw();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioContext = AudioContextClass ? new AudioContextClass() : null;
    const destination = audioContext?.createMediaStreamDestination?.();
    if (audioContext && destination) {
      streams.forEach((stream) => {
        if (stream.getAudioTracks().length) {
          const source = audioContext.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
          source.connect(destination);
        }
      });
    }

    const mixedStream = new MediaStream([
      ...canvas.captureStream(24).getVideoTracks(),
      ...(destination ? destination.stream.getAudioTracks() : []),
    ]);
    const mimeType = pickRecorderMimeType();
    const chunks = [];
    const recorder = new MediaRecorder(mixedStream, mimeType ? { mimeType } : undefined);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size) {
        chunks.push(event.data);
      }
    };
    recorder.onstop = () => {
      if (recorderAnimationRef.current) {
        cancelAnimationFrame(recorderAnimationRef.current);
        recorderAnimationRef.current = null;
      }
      mixedStream.getTracks().forEach((track) => track.stop());
      audioContext?.close?.().catch(() => {});
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${meetingCode}-recording-${Date.now()}.webm`;
      anchor.click();
      URL.revokeObjectURL(url);
    };
    recorder.start(1000);
    setIsRecording(true);
    setRecordingSeconds(0);
    recorderTimerRef.current = setInterval(() => setRecordingSeconds((value) => value + 1), 1000);
    broadcastHostAction(`${currentParticipant?.participantName || 'Host'} started recording.`);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [room, config] = await Promise.all([fetchMeeting(), platformAPI.getClientConfig()]);
        if (active) {
          setClientConfig(config.data);
          await fetchParticipants(room.id);
          await syncDeviceLists().catch(() => {});
          if (inviteToken) {
            invitationAPI.markInvitationOpened(inviteToken).catch(() => {});
          }
        }
      } catch (loadError) {
        if (active) {
          setError(loadError.response?.data?.message || 'Unable to load the meeting room.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      cleanupRoom();
    };
  }, [meetingCode]);

  useEffect(() => {
    if (!meeting?.id || !currentParticipant?.id) {
      return undefined;
    }
    const interval = setInterval(() => {
      refreshRoom(meeting).catch(() => {});
    }, 3000);
    return () => clearInterval(interval);
  }, [meeting?.id, currentParticipant?.id]);

  useEffect(() => {
    const handleNetwork = () => {
      setRoomDiagnostics((current) => ({
        ...current,
        network: navigator.onLine ? 'GOOD' : 'OFFLINE',
      }));
    };

    const handleDeviceChange = () => {
      syncDeviceLists().catch(() => {});
    };

    window.addEventListener('online', handleNetwork);
    window.addEventListener('offline', handleNetwork);
    navigator.mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);

    return () => {
      window.removeEventListener('online', handleNetwork);
      window.removeEventListener('offline', handleNetwork);
      navigator.mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
    };
  }, []);

  useEffect(() => {
    const audioTrack = localStreamRef.current?.getAudioTracks?.()[0];
    if (audioTrack) {
      const micForced = Boolean(currentParticipant?.hostForceMicOn);
      audioTrack.enabled = (Boolean(currentParticipant?.micEnabled) && !currentParticipant?.hostMuted) || micForced;
    }
    const videoTrack = localStreamRef.current?.getVideoTracks?.()[0];
    if (videoTrack && !screenStreamRef.current) {
      videoTrack.enabled = Boolean(currentParticipant?.cameraEnabled) || Boolean(currentParticipant?.hostForceCameraOn);
    }
  }, [
    currentParticipant?.micEnabled,
    currentParticipant?.cameraEnabled,
    currentParticipant?.hostMuted,
    currentParticipant?.hostForceMicOn,
    currentParticipant?.hostForceCameraOn,
  ]);

  useEffect(() => {
    const stream = localStreamRef.current;
    const videoTrack = stream?.getVideoTracks?.()[0];
    if (!videoTrack) {
      return undefined;
    }

    if (backgroundMode === 'none') {
      previewStreamRef.current = stream;
      setLocalPreview(stream);
      replaceOutgoingVideoTrack(videoTrack).catch(() => {});
      return undefined;
    }

    if (!segmentationRef.current) {
      const segmentation = new SelfieSegmentation({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
      });
      segmentation.setOptions({ modelSelection: 1 });
      segmentationRef.current = segmentation;
    }

    const inputVideo = processorVideoRef.current || document.createElement('video');
    inputVideo.srcObject = stream;
    inputVideo.muted = true;
    inputVideo.playsInline = true;
    inputVideo.autoplay = true;
    processorVideoRef.current = inputVideo;
    inputVideo.play().catch(() => {});

    const canvas = processorCanvasRef.current || document.createElement('canvas');
    canvas.width = videoTrack.getSettings().width || 1280;
    canvas.height = videoTrack.getSettings().height || 720;
    processorCanvasRef.current = canvas;
    const context = canvas.getContext('2d');
    const image = new Image();
    image.src = backgroundPresets.find((item) => item.id === backgroundPresetId)?.image || backgroundPresets[0].image;

    segmentationRef.current.onResults((results) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = 'source-in';
      context.drawImage(inputVideo, 0, 0, canvas.width, canvas.height);
      context.globalCompositeOperation = 'destination-over';
      if (backgroundMode === 'blur') {
        context.filter = 'blur(22px)';
        context.drawImage(inputVideo, 0, 0, canvas.width, canvas.height);
        context.filter = 'none';
      } else {
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
      }
      context.globalCompositeOperation = 'source-over';
    });

    const loop = async () => {
      await segmentationRef.current.send({ image: inputVideo }).catch(() => {});
      processorLoopRef.current = requestAnimationFrame(loop);
    };
    loop();

    const processedTrack = canvas.captureStream(24).getVideoTracks()[0];
    processedTrackRef.current = processedTrack;
    const processedStream = new MediaStream([processedTrack, ...stream.getAudioTracks()]);
    previewStreamRef.current = processedStream;
    setLocalPreview(processedStream);
    replaceOutgoingVideoTrack(processedTrack).catch(() => {});

    return () => {
      if (processorLoopRef.current) {
        cancelAnimationFrame(processorLoopRef.current);
        processorLoopRef.current = null;
      }
      processedTrack.stop();
    };
  }, [backgroundMode, backgroundPresetId, currentParticipant?.id, mediaVersion]);

  useEffect(() => {
    if (!currentParticipant?.id || !meeting?.id) {
      return undefined;
    }

    const interval = setInterval(() => {
      const quality = navigator.onLine ? (wsRef.current?.readyState === WebSocket.OPEN ? 'GOOD' : 'LIMITED') : 'OFFLINE';
      const audioLevel = currentParticipant.micEnabled ? 70 : 0;
      participantAPI.updateParticipantState(currentParticipant.id, {
        connectionQuality: quality,
        audioLevel,
        audioInputDeviceId: selectedAudioInput || undefined,
        videoInputDeviceId: selectedVideoInput || undefined,
        audioOutputDeviceId: selectedAudioOutput || undefined,
      }).catch(() => {});
    }, 5000);

    return () => clearInterval(interval);
  }, [currentParticipant?.id, meeting?.id, currentParticipant?.micEnabled, selectedAudioInput, selectedVideoInput, selectedAudioOutput]);

  useEffect(() => {
    if (currentParticipant?.id && meeting?.status === 'COMPLETED') {
      cleanupRoom();
      navigate(hasAccountSession ? '/dashboard' : '/login');
    }
  }, [currentParticipant?.id, meeting?.status, navigate, hasAccountSession]);

  if (loading) {
    return (
      <div className="app-shell">
        <div className="page-frame">
          <div className="panel">Loading meeting room...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="page-frame room-page">
        <header className="topbar">
          <div>
            <p className="eyebrow">Realtime room</p>
            <h1 className="page-title">{meeting?.title || 'Meeting room'}</h1>
            <p className="page-subtitle">
              {meeting?.platform} inspired workspace with live video, chat, recording, background effects, and host controls.
            </p>
            {meeting?.scheduledAt ? (
              <p className="mt-3 text-sm text-slate-400">
                Starts {new Intl.DateTimeFormat(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                  timeZone: meeting.timeZone || undefined,
                }).format(new Date(meeting.scheduledAt))} ({meeting.timeZone})
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isRecording ? <span className="status-badge status-live">Recording {formatTime(recordingSeconds)}</span> : null}
            {!hasAccountSession ? <span className="status-badge status-upcoming">Guest access</span> : null}
            <button type="button" className="ghost-action" onClick={() => navigate(hasAccountSession ? '/dashboard' : '/login')}>
              {hasAccountSession ? 'Dashboard' : 'Login'}
            </button>
          </div>
        </header>

        {error ? <div className="alert-error">{error}</div> : null}

        {!currentParticipant ? (
          <section className="hero-band">
            <div className="hero-copy">
              <div className="brand-chip">Join live collaboration</div>
              <h2>Join directly from the meeting link, even without creating an account.</h2>
              <p>Use browser media permissions, choose a display name, and enter the room with audio, video, chat, and background tools.</p>
              <div className="mt-6 max-w-xl">
                <label className="field-label" htmlFor="room-name">Display name</label>
                <input
                  id="room-name"
                  className="input-field"
                  value={participantName}
                  onChange={(event) => setParticipantName(event.target.value)}
                  placeholder="Guest name"
                />
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className="primary-action" onClick={joinMeeting}>
                  Join meeting
                </button>
                <button type="button" className="ghost-action" onClick={() => navigate(hasAccountSession ? '/dashboard' : '/login')}>
                  {hasAccountSession ? 'Cancel' : 'Back to login'}
                </button>
              </div>
            </div>
            <div className="panel">
              <div className="space-y-3">
                <div className="feature-row"><strong>Capacity</strong><span>{meeting?.maxParticipants > 0 ? meeting.maxParticipants : 'Open access room'}</span></div>
                <div className="feature-row"><strong>Chat</strong><span>Realtime room messaging through signaling</span></div>
                <div className="feature-row"><strong>Recording</strong><span>{meeting?.recordingEnabled ? 'Enabled for this room' : 'Host controlled'}</span></div>
                <div className="feature-row"><strong>Duration</strong><span>{meeting?.durationMinutes === 0 ? 'No fixed end time' : `${meeting?.durationMinutes || 60} minutes planned`}</span></div>
                <div className="feature-row"><strong>Host controls</strong><span>Mic, camera, screen share, promotion, and room policy actions</span></div>
                {clientConfig ? (
                  <>
                    <div className="feature-row"><strong>RTC mode</strong><span>{clientConfig.rtc.mode.toUpperCase()} {clientConfig.rtc.turnEnabled ? '| TURN ready' : ''}</span></div>
                    <div className="feature-row"><strong>Email reminders</strong><span>{clientConfig.notifications.enabled ? 'Configured' : 'Waiting for SMTP setup'}</span></div>
                  </>
                ) : null}
              </div>
            </div>
          </section>
        ) : (
          <section className="room-layout">
            <div className="stage-shell">
              <div className="stage-heading">
                <div>
                  <p className="eyebrow">Live stage</p>
                  <h2 className="section-title">
                    {activeParticipants.length} participant{activeParticipants.length === 1 ? '' : 's'}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="control-chip"
                    onClick={() => updateSelfState({ micEnabled: !currentParticipant.micEnabled })}
                    disabled={!meeting.allowParticipantMic && !isModerator}
                  >
                    {currentParticipant.micEnabled ? 'Mute mic' : 'Unmute mic'}
                  </button>
                  <button
                    type="button"
                    className="control-chip"
                    onClick={() => updateSelfState({ cameraEnabled: !currentParticipant.cameraEnabled })}
                    disabled={!meeting.allowParticipantCamera && !isModerator}
                  >
                    {currentParticipant.cameraEnabled ? 'Stop camera' : 'Start camera'}
                  </button>
                  <button
                    type="button"
                    className="control-chip"
                    onClick={() => (currentParticipant.screenSharing ? stopScreenShare() : startScreenShare())}
                    disabled={!meeting.allowScreenShare && !isModerator}
                  >
                    {currentParticipant.screenSharing ? 'Stop share' : 'Share screen'}
                  </button>
                  <button type="button" className="control-chip" onClick={() => updateSelfState({ handRaised: !currentParticipant.handRaised })}>
                    {currentParticipant.handRaised ? 'Lower hand' : 'Raise hand'}
                  </button>
                  <button
                    type="button"
                    className="control-chip"
                    onClick={toggleRecording}
                    disabled={!meeting.recordingEnabled && !isModerator}
                  >
                    {isRecording ? 'Stop recording' : 'Record session'}
                  </button>
                  <button type="button" className="danger-action" onClick={leaveMeeting}>
                    Leave
                  </button>
                </div>
              </div>

              <div className="stage-grid room-stage-grid">
                <Tile
                  stream={localPreview}
                  title={currentParticipant.participantName}
                  subtitle={`${currentParticipant.role} · ${currentParticipant.micEnabled ? 'Mic on' : 'Muted'} · ${currentParticipant.cameraEnabled ? 'Camera on' : 'Camera off'}`}
                  local
                />
                {remoteParticipants.map((participant) => (
                  <Tile
                    key={participant.id}
                    stream={remoteStreams[participant.id]}
                    title={participant.participantName}
                    subtitle={`${participant.role} · ${participant.micEnabled ? 'Mic on' : 'Muted'} · ${participant.cameraEnabled ? 'Camera on' : 'Camera off'}`}
                  />
                ))}
              </div>

              <div className="panel mt-6">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Background effects</p>
                    <h3 className="panel-title mt-2">Blur or replace your room backdrop</h3>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={`ghost-action ${backgroundMode === 'none' ? 'meeting-selector-active' : ''}`} onClick={() => setBackgroundMode('none')}>
                    None
                  </button>
                  <button type="button" className={`ghost-action ${backgroundMode === 'blur' ? 'meeting-selector-active' : ''}`} onClick={() => setBackgroundMode('blur')}>
                    Blur
                  </button>
                  {backgroundPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`ghost-action ${backgroundMode === 'image' && backgroundPresetId === preset.id ? 'meeting-selector-active' : ''}`}
                      onClick={() => {
                        setBackgroundPresetId(preset.id);
                        setBackgroundMode('image');
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel mt-6">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Devices and diagnostics</p>
                    <h3 className="panel-title mt-2">Tune your local hardware</h3>
                  </div>
                </div>
                <div className="device-grid">
                  <div>
                    <label className="field-label" htmlFor="audio-input">Microphone</label>
                    <select id="audio-input" className="input-field" value={selectedAudioInput} onChange={(event) => switchAudioInput(event.target.value)}>
                      {audioInputs.map((device) => (
                        <option key={device.deviceId} value={device.deviceId}>{device.label || 'Microphone'}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="video-input">Camera</label>
                    <select id="video-input" className="input-field" value={selectedVideoInput} onChange={(event) => switchVideoInput(event.target.value)}>
                      {videoInputs.map((device) => (
                        <option key={device.deviceId} value={device.deviceId}>{device.label || 'Camera'}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="audio-output">Speaker</label>
                    <select id="audio-output" className="input-field" value={selectedAudioOutput} onChange={(event) => switchAudioOutput(event.target.value)}>
                      <option value="">Default output</option>
                      {audioOutputs.map((device) => (
                        <option key={device.deviceId} value={device.deviceId}>{device.label || 'Speaker'}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm text-slate-300">
                  <p>Permission state: {roomDiagnostics.permission}</p>
                  <p>Network quality: {roomDiagnostics.network}</p>
                  <p>Admin override: {currentParticipant.hostForceMicOn || currentParticipant.hostForceCameraOn ? 'Host is forcing one or more devices on' : 'No forced device overrides'}</p>
                </div>
              </div>
            </div>

            <aside className="room-sidebar">
              <div className="panel">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Chat</p>
                    <h3 className="panel-title mt-2">Realtime conversation</h3>
                  </div>
                </div>
                <div className="chat-log">
                  {messages.length ? messages.map((message) => (
                    <div key={message.id} className={`chat-message ${message.type === 'system' ? 'chat-message-system' : ''}`}>
                      <strong>{message.senderName}</strong>
                      <span>{message.text}</span>
                    </div>
                  )) : <div className="empty-panel"><span>No messages yet.</span></div>}
                </div>
                <div className="chat-compose">
                  <input
                    className="input-field"
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && sendChat()}
                    placeholder="Message the room"
                  />
                  <button type="button" className="primary-action" onClick={sendChat}>
                    Send
                  </button>
                </div>
              </div>

              <div className="panel">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Roster</p>
                    <h3 className="panel-title mt-2">Participants</h3>
                  </div>
                </div>
                <div className="space-y-3">
                  {activeParticipants.map((participant) => (
                    <div key={participant.id} className="participant-row">
                      <div>
                        <strong>{participant.participantName}</strong>
                        <span>{participant.role} · {participant.handRaised ? 'Hand raised' : 'Live in room'}</span>
                      </div>
                      {isModerator && participant.id !== currentParticipant.id ? (
                        <div className="participant-actions">
                          <button type="button" className="table-action" onClick={() => adminAPI.updateParticipantControls(participant.id, { micEnabled: false, hostMuted: true }).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction(`${participant.participantName} was muted by the host.`))}>
                            Mute
                          </button>
                          <button type="button" className="table-action" onClick={() => adminAPI.updateParticipantControls(participant.id, { hostForceMicOn: !participant.hostForceMicOn, micEnabled: true, hostMuted: false }).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction(`${participant.participantName}'s microphone override was updated.`))}>
                            {participant.hostForceMicOn ? 'Release mic' : 'Force mic'}
                          </button>
                          <button type="button" className="table-action" onClick={() => adminAPI.updateParticipantControls(participant.id, { cameraEnabled: false }).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction(`${participant.participantName}'s camera was stopped by the host.`))}>
                            Camera off
                          </button>
                          <button type="button" className="table-action" onClick={() => adminAPI.updateParticipantControls(participant.id, { hostForceCameraOn: !participant.hostForceCameraOn, cameraEnabled: true }).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction(`${participant.participantName}'s camera override was updated.`))}>
                            {participant.hostForceCameraOn ? 'Release cam' : 'Force cam'}
                          </button>
                          {participant.role !== 'PRESENTER' ? (
                            <button type="button" className="table-action" onClick={() => adminAPI.updateParticipantRole(participant.id, 'PRESENTER').then(() => fetchParticipants(meeting.id))}>
                              Promote
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              {isModerator ? (
                <div className="panel">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">Host controls</p>
                      <h3 className="panel-title mt-2">Room moderation</h3>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <button
                      type="button"
                      className="ghost-action w-full justify-center"
                      onClick={() =>
                        Promise.all(
                          remoteParticipants.map((participant) =>
                            adminAPI.updateParticipantControls(participant.id, { micEnabled: false, hostMuted: true })
                          )
                        ).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction('The host muted all participants.'))
                      }
                    >
                      Mute everyone
                    </button>
                    <button
                      type="button"
                      className="ghost-action w-full justify-center"
                      onClick={() =>
                        Promise.all(
                          remoteParticipants.map((participant) =>
                            adminAPI.updateParticipantControls(participant.id, { cameraEnabled: false })
                          )
                        ).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction('The host stopped participant cameras.'))
                      }
                    >
                      Stop all cameras
                    </button>
                    <button
                      type="button"
                      className="ghost-action w-full justify-center"
                      onClick={() =>
                        Promise.all(
                          remoteParticipants.map((participant) =>
                            adminAPI.updateParticipantControls(participant.id, { hostForceMicOn: true, micEnabled: true, hostMuted: false })
                          )
                        ).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction('The host forced participant microphones on.'))
                      }
                    >
                      Force all mics on
                    </button>
                    <button
                      type="button"
                      className="ghost-action w-full justify-center"
                      onClick={() =>
                        Promise.all(
                          remoteParticipants.map((participant) =>
                            adminAPI.updateParticipantControls(participant.id, { hostForceCameraOn: true, cameraEnabled: true })
                          )
                        ).then(() => fetchParticipants(meeting.id)).then(() => broadcastHostAction('The host forced participant cameras on.'))
                      }
                    >
                      Force all cameras on
                    </button>
                    <button type="button" className="ghost-action w-full justify-center" onClick={() => adminAPI.updateMeetingControls(meeting.id, { allowParticipantMic: !meeting.allowParticipantMic }).then(() => refreshRoom()).then(() => broadcastHostAction(`Participant microphones ${meeting.allowParticipantMic ? 'locked' : 'enabled'} by the host.`))}>
                      {meeting.allowParticipantMic ? 'Lock participant mics' : 'Allow participant mics'}
                    </button>
                    <button type="button" className="ghost-action w-full justify-center" onClick={() => adminAPI.updateMeetingControls(meeting.id, { allowParticipantCamera: !meeting.allowParticipantCamera }).then(() => refreshRoom()).then(() => broadcastHostAction(`Participant cameras ${meeting.allowParticipantCamera ? 'locked' : 'enabled'} by the host.`))}>
                      {meeting.allowParticipantCamera ? 'Lock participant cameras' : 'Allow participant cameras'}
                    </button>
                    <button type="button" className="ghost-action w-full justify-center" onClick={() => adminAPI.updateMeetingControls(meeting.id, { allowScreenShare: !meeting.allowScreenShare }).then(() => refreshRoom()).then(() => broadcastHostAction(`Screen sharing ${meeting.allowScreenShare ? 'disabled' : 'enabled'} by the host.`))}>
                      {meeting.allowScreenShare ? 'Disable screen share' : 'Enable screen share'}
                    </button>
                    <button type="button" className="ghost-action w-full justify-center" onClick={() => adminAPI.updateMeetingControls(meeting.id, { recordingEnabled: !meeting.recordingEnabled }).then(() => fetchMeeting()).then(() => broadcastHostAction(`Recording ${meeting.recordingEnabled ? 'disabled' : 'enabled'} by the host.`))}>
                      {meeting.recordingEnabled ? 'Disable recording' : 'Enable recording'}
                    </button>
                    <button type="button" className="danger-action w-full justify-center" onClick={() => meetingAPI.updateMeetingStatus(meeting.id, 'COMPLETED').then(() => leaveMeeting())}>
                      End meeting for all
                    </button>
                  </div>
                </div>
              ) : null}
            </aside>
          </section>
        )}
      </div>
    </div>
  );
};

export default MeetingRoom;

package com.meetingapp.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.meetingapp.service.ParticipantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.net.URI;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class MeetingSignalHandler extends TextWebSocketHandler {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Map<String, Map<String, WebSocketSession>> sessionsByMeeting = new ConcurrentHashMap<>();

    @Autowired
    private ParticipantService participantService;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        ConnectionContext context = extractContext(session);
        if (context == null) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }

        session.getAttributes().put("meetingCode", context.meetingCode());
        session.getAttributes().put("participantId", context.participantId());
        session.getAttributes().put("participantName", context.participantName());

        Map<String, WebSocketSession> meetingSessions = sessionsByMeeting.computeIfAbsent(
                context.meetingCode(),
                key -> new ConcurrentHashMap<>()
        );

        List<Map<String, String>> peers = meetingSessions.entrySet().stream()
                .filter(entry -> entry.getValue().isOpen())
                .map(entry -> {
                    Map<String, String> peer = new HashMap<>();
                    peer.put("participantId", entry.getKey());
                    peer.put("participantName", (String) entry.getValue().getAttributes().get("participantName"));
                    return peer;
                })
                .toList();

        meetingSessions.put(context.participantId(), session);

        Map<String, Object> roomState = new HashMap<>();
        roomState.put("type", "room-state");
        roomState.put("peers", peers);
        send(session, roomState);

        Map<String, Object> joined = new HashMap<>();
        joined.put("type", "peer-joined");
        joined.put("participantId", context.participantId());
        joined.put("participantName", context.participantName());
        broadcast(context.meetingCode(), context.participantId(), joined);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        Map<String, Object> payload = objectMapper.readValue(message.getPayload(), new TypeReference<>() {});
        String meetingCode = (String) session.getAttributes().get("meetingCode");
        String participantId = (String) session.getAttributes().get("participantId");
        String participantName = (String) session.getAttributes().get("participantName");

        payload.put("fromParticipantId", participantId);
        payload.put("fromParticipantName", participantName);

        String targetParticipantId = valueAsString(payload.get("targetParticipantId"));
        if (targetParticipantId != null && !targetParticipantId.isBlank()) {
            sendToParticipant(meetingCode, targetParticipantId, payload);
            return;
        }

        broadcast(meetingCode, participantId, payload);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String meetingCode = (String) session.getAttributes().get("meetingCode");
        String participantId = (String) session.getAttributes().get("participantId");
        String participantName = (String) session.getAttributes().get("participantName");

        if (meetingCode == null || participantId == null) {
            return;
        }

        Map<String, WebSocketSession> meetingSessions = sessionsByMeeting.get(meetingCode);
        if (meetingSessions != null) {
            meetingSessions.remove(participantId);
            if (meetingSessions.isEmpty()) {
                sessionsByMeeting.remove(meetingCode);
            }
        }

        Map<String, Object> left = new HashMap<>();
        left.put("type", "peer-left");
        left.put("participantId", participantId);
        left.put("participantName", participantName);
        broadcast(meetingCode, participantId, left);

        try {
            participantService.deactivateParticipant(Long.valueOf(participantId));
        } catch (NumberFormatException ignored) {
        }
    }

    private ConnectionContext extractContext(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri == null) {
            return null;
        }

        String meetingCode = UriComponentsBuilder.fromUri(uri).build().getQueryParams().getFirst("meetingCode");
        String participantId = UriComponentsBuilder.fromUri(uri).build().getQueryParams().getFirst("participantId");
        String participantName = UriComponentsBuilder.fromUri(uri).build().getQueryParams().getFirst("participantName");

        if (meetingCode == null || participantId == null || participantName == null) {
            return null;
        }

        return new ConnectionContext(meetingCode, participantId, participantName);
    }

    private void sendToParticipant(String meetingCode, String participantId, Map<String, Object> payload) throws IOException {
        Map<String, WebSocketSession> meetingSessions = sessionsByMeeting.get(meetingCode);
        if (meetingSessions == null) {
            return;
        }

        WebSocketSession targetSession = meetingSessions.get(participantId);
        if (targetSession != null && targetSession.isOpen()) {
            send(targetSession, payload);
        }
    }

    private void broadcast(String meetingCode, String excludedParticipantId, Map<String, Object> payload) throws IOException {
        Map<String, WebSocketSession> meetingSessions = sessionsByMeeting.get(meetingCode);
        if (meetingSessions == null) {
            return;
        }

        for (Map.Entry<String, WebSocketSession> entry : meetingSessions.entrySet()) {
            if (entry.getKey().equals(excludedParticipantId)) {
                continue;
            }

            WebSocketSession targetSession = entry.getValue();
            if (targetSession.isOpen()) {
                send(targetSession, payload);
            }
        }
    }

    private void send(WebSocketSession session, Map<String, Object> payload) throws IOException {
        synchronized (session) {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(payload)));
        }
    }

    private String valueAsString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private record ConnectionContext(String meetingCode, String participantId, String participantName) {
    }
}

package com.meetingapp.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.meetingapp.config.MeetingPlatformProperties;
import com.meetingapp.entity.MeetingInvitation;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class NotificationAuditPublisher {

    @Autowired
    private ObjectProvider<KafkaTemplate<String, String>> kafkaTemplateProvider;

    @Autowired
    private MeetingPlatformProperties meetingPlatformProperties;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public void publish(MeetingInvitation invitation, String notificationType, boolean delivered) {
        KafkaTemplate<String, String> kafkaTemplate = kafkaTemplateProvider.getIfAvailable();
        if (kafkaTemplate == null) {
            return;
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventType", notificationType);
        payload.put("deliveryStatus", delivered ? "DELIVERED" : "FAILED");
        payload.put("meetingId", invitation.getMeeting().getId());
        payload.put("meetingCode", invitation.getMeeting().getMeetingCode());
        payload.put("meetingVisibility", invitation.getMeeting().getVisibility());
        payload.put("recipient", invitation.getEmail());
        payload.put("inviteToken", invitation.getInviteToken());
        payload.put("occurredAt", LocalDateTime.now().toString());

        try {
            kafkaTemplate.send(
                    meetingPlatformProperties.getNotifications().getAuditTopic(),
                    invitation.getMeeting().getMeetingCode(),
                    objectMapper.writeValueAsString(payload)
            );
        } catch (JsonProcessingException ignored) {
            // Keep notification delivery resilient even if the audit payload cannot be serialized.
        } catch (Exception ignored) {
            // Kafka is optional in local development and should not block app behavior.
        }
    }
}

package com.meetingapp.service;

import com.meetingapp.config.MeetingPlatformProperties;
import com.meetingapp.dto.MeetingInvitationDTO;
import com.meetingapp.entity.Meeting;
import com.meetingapp.entity.MeetingInvitation;
import com.meetingapp.repository.MeetingInvitationRepository;
import com.meetingapp.repository.MeetingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MeetingInvitationService {

    @Autowired
    private MeetingInvitationRepository meetingInvitationRepository;

    @Autowired
    private MeetingRepository meetingRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private MeetingPlatformProperties meetingPlatformProperties;

    public List<MeetingInvitationDTO> createInvitations(Long meetingId, String emails, boolean sendEmail) {
        Optional<Meeting> meeting = meetingRepository.findById(meetingId);
        if (meeting.isEmpty()) {
            return List.of();
        }

        return Arrays.stream(Optional.ofNullable(emails).orElse("").split(","))
                .map(String::trim)
                .filter(email -> !email.isBlank())
                .map(String::toLowerCase)
                .distinct()
                .map(email -> createOrRefreshInvitation(meeting.get(), email, sendEmail))
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<MeetingInvitationDTO> getInvitations(Long meetingId) {
        return meetingInvitationRepository.findByMeetingIdOrderByCreatedAtDesc(meetingId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public Optional<MeetingInvitationDTO> markOpened(String inviteToken) {
        Optional<MeetingInvitation> invitation = meetingInvitationRepository.findByInviteToken(inviteToken);
        if (invitation.isEmpty()) {
            return Optional.empty();
        }

        MeetingInvitation entity = invitation.get();
        if (entity.getOpenedAt() == null) {
            entity.setOpenedAt(LocalDateTime.now());
            entity.setStatus("OPENED");
        }
        return Optional.of(convertToDTO(meetingInvitationRepository.save(entity)));
    }

    public Optional<MeetingInvitationDTO> markAccepted(String inviteToken) {
        Optional<MeetingInvitation> invitation = meetingInvitationRepository.findByInviteToken(inviteToken);
        if (invitation.isEmpty()) {
            return Optional.empty();
        }

        MeetingInvitation entity = invitation.get();
        entity.setAcceptedAt(LocalDateTime.now());
        entity.setStatus("ACCEPTED");
        return Optional.of(convertToDTO(meetingInvitationRepository.save(entity)));
    }

    public void sendDueReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowEnd = now.plusMinutes(meetingPlatformProperties.getNotifications().getReminderLeadMinutes());
        meetingInvitationRepository.findPendingReminders(now, windowEnd).forEach(invitation -> {
            boolean delivered = notificationService.sendReminder(invitation);
            invitation.setReminderSentAt(LocalDateTime.now());
            invitation.setStatus(delivered ? "REMINDER_SENT" : "REMINDER_PENDING");
            meetingInvitationRepository.save(invitation);
        });
    }

    private MeetingInvitation createOrRefreshInvitation(Meeting meeting, String email, boolean sendEmail) {
        MeetingInvitation invitation = meetingInvitationRepository
                .findByMeetingIdAndEmailIgnoreCase(meeting.getId(), email)
                .orElseGet(MeetingInvitation::new);

        invitation.setMeeting(meeting);
        invitation.setEmail(email);
        if (invitation.getInviteToken() == null || invitation.getInviteToken().isBlank()) {
            invitation.setInviteToken(UUID.randomUUID().toString().replace("-", ""));
        }
        invitation.setSentAt(LocalDateTime.now());
        invitation.setStatus(sendEmail ? "EMAIL_QUEUED" : "READY");

        MeetingInvitation saved = meetingInvitationRepository.save(invitation);
        if (sendEmail) {
            boolean delivered = notificationService.sendInvitation(saved);
            saved.setStatus(delivered ? "SENT" : "EMAIL_PENDING");
            saved = meetingInvitationRepository.save(saved);
        }
        return saved;
    }

    private MeetingInvitationDTO convertToDTO(MeetingInvitation invitation) {
        return new MeetingInvitationDTO(
                invitation.getId(),
                invitation.getMeeting().getId(),
                invitation.getEmail(),
                invitation.getInviteToken(),
                meetingPlatformProperties.getAppBaseUrl()
                        + "/meeting/"
                        + invitation.getMeeting().getMeetingCode()
                        + "?invite="
                        + invitation.getInviteToken(),
                invitation.getStatus(),
                invitation.getSentAt(),
                invitation.getOpenedAt(),
                invitation.getAcceptedAt(),
                invitation.getReminderSentAt()
        );
    }
}

package com.meetingapp.service;

import com.meetingapp.config.MeetingPlatformProperties;
import com.meetingapp.entity.Meeting;
import com.meetingapp.entity.MeetingInvitation;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Service
public class NotificationService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("MMM d, yyyy hh:mm a");

    @Autowired
    private ObjectProvider<JavaMailSender> mailSenderProvider;

    @Autowired
    private MeetingPlatformProperties meetingPlatformProperties;

    @Autowired
    private NotificationAuditPublisher notificationAuditPublisher;

    public boolean sendInvitation(MeetingInvitation invitation) {
        boolean delivered = sendMail(
                invitation.getEmail(),
                "Invite: " + invitation.getMeeting().getTitle(),
                buildInvitationBody(invitation.getMeeting(), invitation)
        );
        notificationAuditPublisher.publish(invitation, "INVITATION", delivered);
        return delivered;
    }

    public boolean sendReminder(MeetingInvitation invitation) {
        boolean delivered = sendMail(
                invitation.getEmail(),
                "Reminder: " + invitation.getMeeting().getTitle() + " starts soon",
                buildReminderBody(invitation.getMeeting(), invitation)
        );
        notificationAuditPublisher.publish(invitation, "REMINDER", delivered);
        return delivered;
    }

    public boolean isEmailDeliveryEnabled() {
        return meetingPlatformProperties.getNotifications().isEnabled()
                && mailSenderProvider.getIfAvailable() != null;
    }

    private boolean sendMail(String to, String subject, String body) {
        if (!isEmailDeliveryEnabled()) {
            return false;
        }

        try {
            JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
            if (mailSender == null) {
                return false;
            }

            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(meetingPlatformProperties.getNotifications().getFromEmail());
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            return true;
        } catch (Exception ex) {
            return false;
        }
    }

    private String buildInvitationBody(Meeting meeting, MeetingInvitation invitation) {
        String joinLink = buildInviteLink(meeting, invitation);
        String calendarLink = meetingPlatformProperties.getApiBaseUrl() + "/meetings/code/" + meeting.getMeetingCode() + "/calendar.ics";
        return """
                You are invited to Meet Fusion.

                Title: %s
                Host: %s
                Visibility: %s
                Starts: %s (%s)
                Join link: %s
                Calendar (.ics): %s

                This invite can be opened directly in the browser.
                """.formatted(
                meeting.getTitle(),
                meeting.getCreator().getFullName(),
                meeting.getVisibility(),
                meeting.getScheduledTime().atZone(ZoneId.of(meeting.getTimeZone())).format(TIME_FORMATTER),
                meeting.getTimeZone(),
                joinLink,
                calendarLink
        );
    }

    private String buildReminderBody(Meeting meeting, MeetingInvitation invitation) {
        return """
                Your meeting starts soon.

                Title: %s
                Host: %s
                Visibility: %s
                Starts: %s (%s)
                Join now: %s
                """.formatted(
                meeting.getTitle(),
                meeting.getCreator().getFullName(),
                meeting.getVisibility(),
                meeting.getScheduledTime().atZone(ZoneId.of(meeting.getTimeZone())).format(TIME_FORMATTER),
                meeting.getTimeZone(),
                buildInviteLink(meeting, invitation)
        );
    }

    private String buildInviteLink(Meeting meeting, MeetingInvitation invitation) {
        return meetingPlatformProperties.getAppBaseUrl()
                + "/meeting/"
                + meeting.getMeetingCode()
                + "?invite="
                + invitation.getInviteToken();
    }
}

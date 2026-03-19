package com.meetingapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeetingInvitationDTO {
    private Long id;
    private Long meetingId;
    private String email;
    private String inviteToken;
    private String inviteLink;
    private String status;
    private LocalDateTime sentAt;
    private LocalDateTime openedAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime reminderSentAt;
}

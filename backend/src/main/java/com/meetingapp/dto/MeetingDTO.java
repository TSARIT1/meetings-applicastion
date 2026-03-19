package com.meetingapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeetingDTO {
    private Long id;
    private String title;
    private String description;
    private String meetingCode;
    private String joinLink;
    private Long creatorId;
    private String creatorName;
    private String creatorEmail;
    private LocalDateTime scheduledTime;
    private String scheduledAt;
    private String endAt;
    private String timeZone;
    private Integer durationMinutes;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private Boolean isActive;
    private Integer maxParticipants;
    private String visibility;
    private String platform;
    private Boolean allowParticipantMic;
    private Boolean allowParticipantCamera;
    private Boolean allowScreenShare;
    private Boolean waitingRoomEnabled;
    private Boolean recordingEnabled;
    private String rtcMode;
    private String calendarDownloadUrl;
    private String googleCalendarUrl;
    private String status;
    private Integer participantCount;
}

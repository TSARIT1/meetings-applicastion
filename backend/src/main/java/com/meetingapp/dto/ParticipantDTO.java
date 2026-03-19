package com.meetingapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ParticipantDTO {
    private Long id;
    private Long meetingId;
    private Long userId;
    private String participantName;
    private LocalDateTime joinedTime;
    private LocalDateTime leftTime;
    private String role;
    private Boolean micEnabled;
    private Boolean cameraEnabled;
    private Boolean screenSharing;
    private Boolean handRaised;
    private Boolean hostMuted;
    private Boolean hostForceMicOn;
    private Boolean hostForceCameraOn;
    private String audioInputDeviceId;
    private String videoInputDeviceId;
    private String audioOutputDeviceId;
    private String connectionQuality;
    private Integer audioLevel;
    private Boolean isActive;
}

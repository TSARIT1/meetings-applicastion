package com.meetingapp.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "participants")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Participant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private String participantName;

    @Column(nullable = false)
    private LocalDateTime joinedTime = LocalDateTime.now();

    private LocalDateTime leftTime;

    @Column(nullable = false)
    private String role = "PARTICIPANT"; // PRESENTER, PARTICIPANT

    @Column(nullable = false)
    private Boolean micEnabled = true;

    @Column(nullable = false)
    private Boolean cameraEnabled = true;

    @Column(nullable = false)
    private Boolean screenSharing = false;

    @Column(nullable = false)
    private Boolean handRaised = false;

    @Column(nullable = false)
    private Boolean hostMuted = false;

    @Column(nullable = false)
    private Boolean hostForceMicOn = false;

    @Column(nullable = false)
    private Boolean hostForceCameraOn = false;

    private String audioInputDeviceId;

    private String videoInputDeviceId;

    private String audioOutputDeviceId;

    @Column(nullable = false)
    private String connectionQuality = "UNKNOWN";

    @Column(nullable = false)
    private Integer audioLevel = 0;

    @Column(nullable = false)
    private Boolean isActive = true;

    private LocalDateTime createdAt = LocalDateTime.now();
}

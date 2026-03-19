package com.meetingapp.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "meetings")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Meeting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String meetingCode;

    @ManyToOne
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Column(nullable = false)
    private LocalDateTime scheduledTime;

    @Column(nullable = false)
    private String timeZone = "UTC";

    @Column(nullable = false)
    private Integer durationMinutes = 60;

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    @Column(nullable = false)
    private Boolean isActive = true;

    @Column(nullable = false)
    private Integer maxParticipants = 0;

    @Column(nullable = false)
    private String visibility = "PRIVATE";

    @Column(nullable = false)
    private String platform = "Meet Fusion";

    @Column(nullable = false)
    private Boolean allowParticipantMic = true;

    @Column(nullable = false)
    private Boolean allowParticipantCamera = true;

    @Column(nullable = false)
    private Boolean allowScreenShare = true;

    @Column(nullable = false)
    private Boolean waitingRoomEnabled = false;

    @Column(nullable = false)
    private Boolean recordingEnabled = false;

    @Column(nullable = false)
    private String status = "SCHEDULED"; // SCHEDULED, ONGOING, COMPLETED

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "meeting", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Participant> participants;

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}

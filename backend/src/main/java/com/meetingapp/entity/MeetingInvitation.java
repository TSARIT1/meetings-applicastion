package com.meetingapp.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "meeting_invitations")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MeetingInvitation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "meeting_id", nullable = false)
    private Meeting meeting;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false, unique = true)
    private String inviteToken;

    @Column(nullable = false)
    private String status = "READY";

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime sentAt;
    private LocalDateTime openedAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime reminderSentAt;
}

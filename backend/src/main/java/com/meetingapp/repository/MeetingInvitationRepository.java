package com.meetingapp.repository;

import com.meetingapp.entity.MeetingInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingInvitationRepository extends JpaRepository<MeetingInvitation, Long> {
    List<MeetingInvitation> findByMeetingIdOrderByCreatedAtDesc(Long meetingId);
    Optional<MeetingInvitation> findByInviteToken(String inviteToken);
    Optional<MeetingInvitation> findByMeetingIdAndEmailIgnoreCase(Long meetingId, String email);

    @Query("""
            select invitation
            from MeetingInvitation invitation
            join invitation.meeting meeting
            where invitation.reminderSentAt is null
              and invitation.acceptedAt is null
              and meeting.status = 'SCHEDULED'
              and meeting.scheduledTime between :windowStart and :windowEnd
            """)
    List<MeetingInvitation> findPendingReminders(LocalDateTime windowStart, LocalDateTime windowEnd);
}

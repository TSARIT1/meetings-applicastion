package com.meetingapp.repository;

import com.meetingapp.entity.Participant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParticipantRepository extends JpaRepository<Participant, Long> {
    List<Participant> findByMeetingId(Long meetingId);
    List<Participant> findByUserId(Long userId);
    List<Participant> findByMeetingIdAndIsActiveTrue(Long meetingId);
    Optional<Participant> findFirstByMeetingIdAndUserIdAndIsActiveTrue(Long meetingId, Long userId);
    Optional<Participant> findFirstByMeetingIdAndParticipantNameIgnoreCaseAndIsActiveTrue(Long meetingId, String participantName);
    long countByIsActiveTrue();
}

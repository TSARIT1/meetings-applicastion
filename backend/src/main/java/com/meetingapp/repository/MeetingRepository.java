package com.meetingapp.repository;

import com.meetingapp.entity.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingRepository extends JpaRepository<Meeting, Long> {
    Optional<Meeting> findByMeetingCode(String meetingCode);
    boolean existsByMeetingCode(String meetingCode);
    List<Meeting> findByCreatorId(Long creatorId);
    List<Meeting> findByStatus(String status);
}

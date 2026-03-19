package com.meetingapp.controller;

import com.meetingapp.dto.MeetingDTO;
import com.meetingapp.service.MeetingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/meetings")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class MeetingController {

    @Autowired
    private MeetingService meetingService;

    @PostMapping
    public ResponseEntity<MeetingDTO> createMeeting(@RequestParam String title,
                                                    @RequestParam(required = false) String description,
                                                    @RequestParam Long creatorId,
                                                    @RequestParam LocalDateTime scheduledTime,
                                                    @RequestParam(defaultValue = "100") Integer maxParticipants,
                                                    @RequestParam(defaultValue = "UTC") String timeZone,
                                                    @RequestParam(defaultValue = "60") Integer durationMinutes,
                                                    @RequestParam(defaultValue = "PRIVATE") String visibility) {
        MeetingDTO meeting = meetingService.createMeeting(
                title,
                description,
                creatorId,
                scheduledTime,
                maxParticipants,
                timeZone,
                durationMinutes,
                visibility
        );
        return meeting != null ? ResponseEntity.ok(meeting) : ResponseEntity.badRequest().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<MeetingDTO> getMeetingById(@PathVariable Long id) {
        Optional<MeetingDTO> meeting = meetingService.getMeetingById(id);
        return meeting.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/code/{code}")
    public ResponseEntity<?> getMeetingByCode(@PathVariable String code,
                                              @RequestParam(required = false) Long userId,
                                              @RequestParam(required = false) String inviteToken) {
        Optional<MeetingDTO> meeting = meetingService.getMeetingByCode(code, userId, inviteToken);
        if (meeting.isPresent()) {
            return ResponseEntity.ok(meeting.get());
        }
        if (!meetingService.meetingExists(code)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.status(403).body(java.util.Map.of("message", "This private meeting requires an approved invite or authorized account."));
    }

    @GetMapping(value = "/code/{code}/calendar.ics", produces = "text/calendar")
    public ResponseEntity<String> downloadCalendarInvite(@PathVariable String code,
                                                         @RequestParam(required = false) Long userId,
                                                         @RequestParam(required = false) String inviteToken) {
        Optional<String> calendarContent = meetingService.generateCalendarInvite(code, userId, inviteToken);
        if (calendarContent.isEmpty()) {
            if (!meetingService.meetingExists(code)) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.status(403).build();
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + code + ".ics\"")
                .contentType(MediaType.parseMediaType("text/calendar"))
                .body(calendarContent.get());
    }

    @GetMapping("/creator/{creatorId}")
    public ResponseEntity<List<MeetingDTO>> getMeetingsByCreator(@PathVariable Long creatorId) {
        return ResponseEntity.ok(meetingService.getMeetingsByCreator(creatorId));
    }

    @GetMapping("/status/active")
    public ResponseEntity<List<MeetingDTO>> getActiveMeetings() {
        return ResponseEntity.ok(meetingService.getActiveMeetings());
    }

    @GetMapping
    public ResponseEntity<List<MeetingDTO>> getAllMeetings() {
        return ResponseEntity.ok(meetingService.getAllMeetings());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<MeetingDTO> updateMeetingStatus(@PathVariable Long id, @RequestParam String status) {
        MeetingDTO meeting = meetingService.updateMeetingStatus(id, status);
        return meeting != null ? ResponseEntity.ok(meeting) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteMeeting(@PathVariable Long id) {
        boolean deleted = meetingService.deleteMeeting(id);
        return deleted ? ResponseEntity.ok("Meeting deleted successfully") : ResponseEntity.notFound().build();
    }
}

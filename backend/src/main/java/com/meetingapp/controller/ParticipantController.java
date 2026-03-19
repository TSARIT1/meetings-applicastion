package com.meetingapp.controller;

import com.meetingapp.dto.ParticipantDTO;
import com.meetingapp.service.ParticipantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/participants")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class ParticipantController {

    @Autowired
    private ParticipantService participantService;

    @PostMapping
    public ResponseEntity<ParticipantDTO> addParticipant(@RequestParam Long meetingId,
                                                         @RequestParam(required = false) Long userId,
                                                         @RequestParam(required = false) String participantName,
                                                         @RequestParam(defaultValue = "PARTICIPANT") String role,
                                                         @RequestParam(required = false) String inviteToken) {
        ParticipantDTO participant = participantService.addParticipant(meetingId, userId, participantName, role, inviteToken);
        return participant != null ? ResponseEntity.ok(participant) : ResponseEntity.badRequest().build();
    }

    @GetMapping("/meeting/{meetingId}/active")
    public ResponseEntity<List<ParticipantDTO>> getActiveParticipants(@PathVariable Long meetingId) {
        return ResponseEntity.ok(participantService.getActiveParticipants(meetingId));
    }

    @GetMapping("/meeting/{meetingId}")
    public ResponseEntity<List<ParticipantDTO>> getMeetingParticipants(@PathVariable Long meetingId) {
        return ResponseEntity.ok(participantService.getMeetingParticipants(meetingId));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ParticipantDTO>> getUserMeetings(@PathVariable Long userId) {
        return ResponseEntity.ok(participantService.getUserMeetings(userId));
    }

    @PatchMapping("/{participantId}/remove")
    public ResponseEntity<ParticipantDTO> removeParticipant(@PathVariable Long participantId) {
        ParticipantDTO participant = participantService.removeParticipant(participantId);
        return participant != null ? ResponseEntity.ok(participant) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/{participantId}/state")
    public ResponseEntity<ParticipantDTO> updateParticipantState(@PathVariable Long participantId,
                                                                 @RequestParam(required = false) Boolean micEnabled,
                                                                 @RequestParam(required = false) Boolean cameraEnabled,
                                                                 @RequestParam(required = false) Boolean screenSharing,
                                                                 @RequestParam(required = false) Boolean handRaised,
                                                                 @RequestParam(required = false) Boolean hostMuted,
                                                                 @RequestParam(required = false) Boolean hostForceMicOn,
                                                                 @RequestParam(required = false) Boolean hostForceCameraOn,
                                                                 @RequestParam(required = false) String audioInputDeviceId,
                                                                 @RequestParam(required = false) String videoInputDeviceId,
                                                                 @RequestParam(required = false) String audioOutputDeviceId,
                                                                 @RequestParam(required = false) String connectionQuality,
                                                                 @RequestParam(required = false) Integer audioLevel) {
        ParticipantDTO participant = participantService.updateParticipantState(
                participantId,
                micEnabled,
                cameraEnabled,
                screenSharing,
                handRaised,
                hostMuted,
                hostForceMicOn,
                hostForceCameraOn,
                audioInputDeviceId,
                videoInputDeviceId,
                audioOutputDeviceId,
                connectionQuality,
                audioLevel
        );
        return participant != null ? ResponseEntity.ok(participant) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/{participantId}/role")
    public ResponseEntity<ParticipantDTO> updateParticipantRole(@PathVariable Long participantId,
                                                                @RequestParam String role) {
        ParticipantDTO participant = participantService.updateParticipantRole(participantId, role);
        return participant != null ? ResponseEntity.ok(participant) : ResponseEntity.notFound().build();
    }
}

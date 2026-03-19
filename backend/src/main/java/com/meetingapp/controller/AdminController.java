package com.meetingapp.controller;

import com.meetingapp.dto.AdminOverviewDTO;
import com.meetingapp.dto.MeetingDTO;
import com.meetingapp.dto.ParticipantDTO;
import com.meetingapp.dto.UserDTO;
import com.meetingapp.service.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class AdminController {

    @Autowired
    private AdminService adminService;

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDTO> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserDTO>> getUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @GetMapping("/meetings")
    public ResponseEntity<List<MeetingDTO>> getMeetings() {
        return ResponseEntity.ok(adminService.getAllMeetings());
    }

    @GetMapping("/meetings/{meetingId}/participants")
    public ResponseEntity<List<ParticipantDTO>> getMeetingParticipants(@PathVariable Long meetingId) {
        return ResponseEntity.ok(adminService.getParticipantsForMeeting(meetingId));
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<UserDTO> updateUserStatus(@PathVariable Long userId,
                                                    @RequestParam boolean isActive) {
        UserDTO updated = adminService.updateUserStatus(userId, isActive);
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/users/{userId}/role")
    public ResponseEntity<UserDTO> updateUserRole(@PathVariable Long userId,
                                                  @RequestParam String role) {
        UserDTO updated = adminService.updateUserRole(userId, role);
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/meetings/{meetingId}/controls")
    public ResponseEntity<MeetingDTO> updateMeetingControls(@PathVariable Long meetingId,
                                                            @RequestParam(required = false) Boolean allowParticipantMic,
                                                            @RequestParam(required = false) Boolean allowParticipantCamera,
                                                            @RequestParam(required = false) Boolean allowScreenShare,
                                                            @RequestParam(required = false) Boolean waitingRoomEnabled,
                                                            @RequestParam(required = false) Boolean recordingEnabled,
                                                            @RequestParam(required = false) String visibility) {
        MeetingDTO updated = adminService.updateMeetingControls(
                meetingId,
                allowParticipantMic,
                allowParticipantCamera,
                allowScreenShare,
                waitingRoomEnabled,
                recordingEnabled,
                visibility
        );
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/participants/{participantId}/controls")
    public ResponseEntity<ParticipantDTO> updateParticipantControls(@PathVariable Long participantId,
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
        ParticipantDTO updated = adminService.updateParticipantControls(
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
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @PatchMapping("/participants/{participantId}/role")
    public ResponseEntity<ParticipantDTO> updateParticipantRole(@PathVariable Long participantId,
                                                                @RequestParam String role) {
        ParticipantDTO updated = adminService.updateParticipantRole(participantId, role);
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/participants/{participantId}")
    public ResponseEntity<ParticipantDTO> removeParticipant(@PathVariable Long participantId) {
        ParticipantDTO updated = adminService.removeParticipant(participantId);
        return updated != null ? ResponseEntity.ok(updated) : ResponseEntity.notFound().build();
    }
}

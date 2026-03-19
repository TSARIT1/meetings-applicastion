package com.meetingapp.controller;

import com.meetingapp.dto.MeetingInvitationDTO;
import com.meetingapp.service.MeetingInvitationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class MeetingInvitationController {

    @Autowired
    private MeetingInvitationService meetingInvitationService;

    @PostMapping("/meetings/{meetingId}/invitations")
    public ResponseEntity<List<MeetingInvitationDTO>> createInvitations(@PathVariable Long meetingId,
                                                                        @RequestParam String emails,
                                                                        @RequestParam(defaultValue = "true") boolean sendEmail) {
        return ResponseEntity.ok(meetingInvitationService.createInvitations(meetingId, emails, sendEmail));
    }

    @GetMapping("/meetings/{meetingId}/invitations")
    public ResponseEntity<List<MeetingInvitationDTO>> getInvitations(@PathVariable Long meetingId) {
        return ResponseEntity.ok(meetingInvitationService.getInvitations(meetingId));
    }

    @PostMapping("/meeting-invitations/{inviteToken}/opened")
    public ResponseEntity<?> markInvitationOpened(@PathVariable String inviteToken) {
        return meetingInvitationService.markOpened(inviteToken)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/meeting-invitations/{inviteToken}/accepted")
    public ResponseEntity<?> markInvitationAccepted(@PathVariable String inviteToken) {
        return meetingInvitationService.markAccepted(inviteToken)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Invitation not found")));
    }
}

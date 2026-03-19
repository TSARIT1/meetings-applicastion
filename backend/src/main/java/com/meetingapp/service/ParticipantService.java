package com.meetingapp.service;

import com.meetingapp.dto.ParticipantDTO;
import com.meetingapp.entity.Participant;
import com.meetingapp.entity.Meeting;
import com.meetingapp.entity.User;
import com.meetingapp.repository.MeetingInvitationRepository;
import com.meetingapp.repository.ParticipantRepository;
import com.meetingapp.repository.MeetingRepository;
import com.meetingapp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ParticipantService {
    @Autowired
    private ParticipantRepository participantRepository;

    @Autowired
    private MeetingRepository meetingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MeetingInvitationRepository meetingInvitationRepository;

    public ParticipantDTO addParticipant(Long meetingId, Long userId, String participantName, String role, String inviteToken) {
        Optional<Meeting> meeting = meetingRepository.findById(meetingId);
        if (meeting.isEmpty()) {
            return null;
        }

        Meeting currentMeeting = meeting.get();
        if (!canJoinMeeting(currentMeeting, userId, inviteToken)) {
            return null;
        }
        String resolvedParticipantName = participantName != null && !participantName.isBlank()
                ? participantName.trim()
                : "Guest";

        if (currentMeeting.getMaxParticipants() != null
                && currentMeeting.getMaxParticipants() > 0
                && participantRepository.findByMeetingIdAndIsActiveTrue(currentMeeting.getId()).size() >= currentMeeting.getMaxParticipants()) {
            return null;
        }

        if (userId != null) {
            Optional<Participant> existingParticipant = participantRepository
                    .findFirstByMeetingIdAndUserIdAndIsActiveTrue(currentMeeting.getId(), userId);
            if (existingParticipant.isPresent()) {
                Participant entity = existingParticipant.get();
                entity.setParticipantName(resolvedParticipantName);
                entity.setRole(role != null ? role : entity.getRole());
                entity.setLeftTime(null);
                return convertToDTO(participantRepository.save(entity));
            }
        } else {
            Optional<Participant> existingParticipant = participantRepository
                    .findFirstByMeetingIdAndParticipantNameIgnoreCaseAndIsActiveTrue(currentMeeting.getId(), resolvedParticipantName);
            if (existingParticipant.isPresent()) {
                Participant entity = existingParticipant.get();
                entity.setLeftTime(null);
                return convertToDTO(participantRepository.save(entity));
            }
        }

        Participant participant = new Participant();
        participant.setMeeting(currentMeeting);
        if (userId != null) {
            Optional<User> user = userRepository.findById(userId);
            if (user.isPresent()) {
                participant.setUser(user.get());
                participant.setParticipantName(
                        resolvedParticipantName != null && !resolvedParticipantName.isBlank()
                                ? resolvedParticipantName
                                : user.get().getFullName()
                );
            } else {
                participant.setParticipantName(resolvedParticipantName);
            }
        } else {
            participant.setParticipantName(resolvedParticipantName);
        }
        participant.setRole(role != null ? role : "PARTICIPANT");
        participant.setMicEnabled(Boolean.TRUE.equals(currentMeeting.getAllowParticipantMic()));
        participant.setCameraEnabled(Boolean.TRUE.equals(currentMeeting.getAllowParticipantCamera()));
        participant.setScreenSharing(false);
        participant.setHandRaised(false);
        participant.setHostMuted(Boolean.FALSE.equals(currentMeeting.getAllowParticipantMic()));
        participant.setHostForceMicOn(false);
        participant.setHostForceCameraOn(false);
        participant.setConnectionQuality("GOOD");
        participant.setAudioLevel(0);
        participant.setIsActive(true);

        Participant saved = participantRepository.save(participant);
        return convertToDTO(saved);
    }

    public List<ParticipantDTO> getActiveParticipants(Long meetingId) {
        return participantRepository.findByMeetingIdAndIsActiveTrue(meetingId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<ParticipantDTO> getMeetingParticipants(Long meetingId) {
        return participantRepository.findByMeetingId(meetingId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<ParticipantDTO> getUserMeetings(Long userId) {
        return participantRepository.findByUserId(userId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public ParticipantDTO removeParticipant(Long participantId) {
        Optional<Participant> participant = participantRepository.findById(participantId);
        if (participant.isPresent()) {
            Participant p = participant.get();
            p.setIsActive(false);
            p.setLeftTime(LocalDateTime.now());
            Participant updated = participantRepository.save(p);
            return convertToDTO(updated);
        }
        return null;
    }

    public ParticipantDTO deactivateParticipant(Long participantId) {
        return removeParticipant(participantId);
    }

    public ParticipantDTO updateParticipantState(Long participantId,
                                                 Boolean micEnabled,
                                                 Boolean cameraEnabled,
                                                 Boolean screenSharing,
                                                 Boolean handRaised,
                                                 Boolean hostMuted,
                                                 Boolean hostForceMicOn,
                                                 Boolean hostForceCameraOn,
                                                 String audioInputDeviceId,
                                                 String videoInputDeviceId,
                                                 String audioOutputDeviceId,
                                                 String connectionQuality,
                                                 Integer audioLevel) {
        Optional<Participant> participant = participantRepository.findById(participantId);
        if (participant.isEmpty()) {
            return null;
        }

        Participant entity = participant.get();
        Meeting meeting = entity.getMeeting();

        if (micEnabled != null) {
            boolean canEnableMic = Boolean.TRUE.equals(meeting.getAllowParticipantMic()) || Boolean.TRUE.equals(entity.getHostForceMicOn());
            boolean nextMicEnabled = Boolean.TRUE.equals(micEnabled) && canEnableMic;
            entity.setMicEnabled(nextMicEnabled);
        }
        if (cameraEnabled != null) {
            boolean canEnableCamera = Boolean.TRUE.equals(meeting.getAllowParticipantCamera()) || Boolean.TRUE.equals(entity.getHostForceCameraOn());
            boolean nextCameraEnabled = Boolean.TRUE.equals(cameraEnabled) && canEnableCamera;
            entity.setCameraEnabled(nextCameraEnabled);
        }
        if (screenSharing != null) {
            boolean nextScreenSharing = Boolean.TRUE.equals(screenSharing) && Boolean.TRUE.equals(meeting.getAllowScreenShare());
            entity.setScreenSharing(nextScreenSharing);
        }
        if (handRaised != null) {
            entity.setHandRaised(handRaised);
        }
        if (hostMuted != null) {
            entity.setHostMuted(hostMuted);
            if (Boolean.TRUE.equals(hostMuted)) {
                entity.setMicEnabled(false);
            }
        }
        if (hostForceMicOn != null) {
            entity.setHostForceMicOn(hostForceMicOn);
            if (Boolean.TRUE.equals(hostForceMicOn)) {
                entity.setHostMuted(false);
                entity.setMicEnabled(true);
            }
        }
        if (hostForceCameraOn != null) {
            entity.setHostForceCameraOn(hostForceCameraOn);
            if (Boolean.TRUE.equals(hostForceCameraOn)) {
                entity.setCameraEnabled(true);
            }
        }
        if (audioInputDeviceId != null) {
            entity.setAudioInputDeviceId(audioInputDeviceId);
        }
        if (videoInputDeviceId != null) {
            entity.setVideoInputDeviceId(videoInputDeviceId);
        }
        if (audioOutputDeviceId != null) {
            entity.setAudioOutputDeviceId(audioOutputDeviceId);
        }
        if (connectionQuality != null && !connectionQuality.isBlank()) {
            entity.setConnectionQuality(connectionQuality.trim().toUpperCase());
        }
        if (audioLevel != null) {
            entity.setAudioLevel(Math.max(0, Math.min(100, audioLevel)));
        }

        return convertToDTO(participantRepository.save(entity));
    }

    public ParticipantDTO updateParticipantRole(Long participantId, String role) {
        Optional<Participant> participant = participantRepository.findById(participantId);
        if (participant.isEmpty()) {
            return null;
        }

        Participant entity = participant.get();
        entity.setRole(role == null || role.isBlank() ? entity.getRole() : role.trim().toUpperCase());
        return convertToDTO(participantRepository.save(entity));
    }

    private boolean canJoinMeeting(Meeting meeting, Long userId, String inviteToken) {
        if ("PUBLIC".equalsIgnoreCase(meeting.getVisibility())) {
            return true;
        }
        if (inviteToken != null && !inviteToken.isBlank()) {
            boolean inviteMatches = meetingInvitationRepository.findByInviteToken(inviteToken)
                    .map(invitation -> invitation.getMeeting().getId().equals(meeting.getId()))
                    .orElse(false);
            if (inviteMatches) {
                return true;
            }
        }
        if (userId == null) {
            return false;
        }

        Optional<User> requester = userRepository.findById(userId);
        if (requester.isEmpty()) {
            return false;
        }

        User user = requester.get();
        if (user.getId().equals(meeting.getCreator().getId()) || "SUPER_ADMIN".equalsIgnoreCase(user.getRole())) {
            return true;
        }

        return meetingInvitationRepository.findByMeetingIdAndEmailIgnoreCase(meeting.getId(), user.getEmail()).isPresent();
    }

    private ParticipantDTO convertToDTO(Participant participant) {
        return new ParticipantDTO(
                participant.getId(),
                participant.getMeeting().getId(),
                participant.getUser() != null ? participant.getUser().getId() : null,
                participant.getParticipantName(),
                participant.getJoinedTime(),
                participant.getLeftTime(),
                participant.getRole(),
                participant.getMicEnabled(),
                participant.getCameraEnabled(),
                participant.getScreenSharing(),
                participant.getHandRaised(),
                participant.getHostMuted(),
                participant.getHostForceMicOn(),
                participant.getHostForceCameraOn(),
                participant.getAudioInputDeviceId(),
                participant.getVideoInputDeviceId(),
                participant.getAudioOutputDeviceId(),
                participant.getConnectionQuality(),
                participant.getAudioLevel(),
                participant.getIsActive()
        );
    }
}

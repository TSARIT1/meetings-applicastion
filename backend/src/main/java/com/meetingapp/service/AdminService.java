package com.meetingapp.service;

import com.meetingapp.dto.AdminOverviewDTO;
import com.meetingapp.dto.MeetingDTO;
import com.meetingapp.dto.ParticipantDTO;
import com.meetingapp.dto.UserDTO;
import com.meetingapp.entity.Meeting;
import com.meetingapp.entity.Participant;
import com.meetingapp.entity.User;
import com.meetingapp.repository.MeetingRepository;
import com.meetingapp.repository.ParticipantRepository;
import com.meetingapp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AdminService {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MeetingRepository meetingRepository;

    @Autowired
    private ParticipantRepository participantRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private MeetingService meetingService;

    @Autowired
    private ParticipantService participantService;

    public AdminOverviewDTO getOverview() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.findAll().stream()
                .filter(user -> Boolean.TRUE.equals(user.getIsActive()))
                .count();
        long totalMeetings = meetingRepository.count();
        long liveMeetings = meetingRepository.findByStatus("ONGOING").size();
        long activeParticipants = participantRepository.countByIsActiveTrue();
        String superAdminEmail = userRepository.findByRoleIgnoreCase("SUPER_ADMIN")
                .map(User::getEmail)
                .orElse("superadmin@meetfusion.local");

        return new AdminOverviewDTO(
                totalUsers,
                activeUsers,
                totalMeetings,
                liveMeetings,
                activeParticipants,
                superAdminEmail
        );
    }

    public List<UserDTO> getAllUsers() {
        return userService.getAllUsers();
    }

    public List<MeetingDTO> getAllMeetings() {
        return meetingService.getAllMeetings();
    }

    public List<ParticipantDTO> getParticipantsForMeeting(Long meetingId) {
        return participantService.getMeetingParticipants(meetingId);
    }

    public UserDTO updateUserStatus(Long userId, boolean isActive) {
        Optional<User> user = userRepository.findById(userId);
        if (user.isEmpty()) {
            return null;
        }

        User entity = user.get();
        entity.setIsActive(isActive);
        return userService.convertToDTO(userRepository.save(entity));
    }

    public UserDTO updateUserRole(Long userId, String role) {
        Optional<User> user = userRepository.findById(userId);
        if (user.isEmpty()) {
            return null;
        }

        User entity = user.get();
        entity.setRole(role == null || role.isBlank() ? "USER" : role.trim().toUpperCase());
        return userService.convertToDTO(userRepository.save(entity));
    }

    public MeetingDTO updateMeetingControls(Long meetingId,
                                            Boolean allowParticipantMic,
                                            Boolean allowParticipantCamera,
                                            Boolean allowScreenShare,
                                            Boolean waitingRoomEnabled,
                                            Boolean recordingEnabled,
                                            String visibility) {
        Optional<Meeting> meeting = meetingRepository.findById(meetingId);
        if (meeting.isEmpty()) {
            return null;
        }

        Meeting entity = meeting.get();
        if (allowParticipantMic != null) {
            entity.setAllowParticipantMic(allowParticipantMic);
        }
        if (allowParticipantCamera != null) {
            entity.setAllowParticipantCamera(allowParticipantCamera);
        }
        if (allowScreenShare != null) {
            entity.setAllowScreenShare(allowScreenShare);
        }
        if (waitingRoomEnabled != null) {
            entity.setWaitingRoomEnabled(waitingRoomEnabled);
        }
        if (recordingEnabled != null) {
            entity.setRecordingEnabled(recordingEnabled);
        }
        if (visibility != null && !visibility.isBlank()) {
            entity.setVisibility("PUBLIC".equalsIgnoreCase(visibility) ? "PUBLIC" : "PRIVATE");
        }

        Meeting updated = meetingRepository.save(entity);

        if (Boolean.FALSE.equals(updated.getAllowParticipantMic())) {
            participantRepository.findByMeetingIdAndIsActiveTrue(updated.getId()).forEach(participant -> {
                participant.setMicEnabled(false);
                participant.setHostMuted(true);
                participantRepository.save(participant);
            });
        }

        if (Boolean.FALSE.equals(updated.getAllowParticipantCamera())) {
            participantRepository.findByMeetingIdAndIsActiveTrue(updated.getId()).forEach(participant -> {
                participant.setCameraEnabled(false);
                participantRepository.save(participant);
            });
        }

        if (Boolean.FALSE.equals(updated.getAllowScreenShare())) {
            participantRepository.findByMeetingIdAndIsActiveTrue(updated.getId()).forEach(participant -> {
                participant.setScreenSharing(false);
                participantRepository.save(participant);
            });
        }

        return meetingService.convertToDTO(updated);
    }

    public ParticipantDTO updateParticipantControls(Long participantId,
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
        return participantService.updateParticipantState(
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
    }

    public ParticipantDTO updateParticipantRole(Long participantId, String role) {
        return participantService.updateParticipantRole(participantId, role);
    }

    public ParticipantDTO removeParticipant(Long participantId) {
        return participantService.removeParticipant(participantId);
    }
}

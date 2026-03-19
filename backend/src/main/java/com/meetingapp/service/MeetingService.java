package com.meetingapp.service;

import com.meetingapp.config.MeetingPlatformProperties;
import com.meetingapp.dto.MeetingDTO;
import com.meetingapp.entity.Meeting;
import com.meetingapp.entity.User;
import com.meetingapp.repository.MeetingInvitationRepository;
import com.meetingapp.repository.MeetingRepository;
import com.meetingapp.repository.UserRepository;
import com.meetingapp.repository.ParticipantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MeetingService {
    private static final DateTimeFormatter GOOGLE_CALENDAR_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static final DateTimeFormatter ICS_LOCAL_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter ISO_OFFSET_FORMAT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    @Autowired
    private MeetingRepository meetingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ParticipantRepository participantRepository;

    @Autowired
    private MeetingInvitationRepository meetingInvitationRepository;

    @Autowired
    private MeetingPlatformProperties meetingPlatformProperties;

    public MeetingDTO createMeeting(String title,
                                    String description,
                                    Long creatorId,
                                    LocalDateTime scheduledTime,
                                    Integer maxParticipants,
                                    String timeZone,
                                    Integer durationMinutes,
                                    String visibility) {
        Optional<User> creator = userRepository.findById(creatorId);
        if (creator.isEmpty()) {
            return null;
        }

        Meeting meeting = new Meeting();
        meeting.setTitle(title);
        meeting.setDescription(description);
        meeting.setCreator(creator.get());
        meeting.setScheduledTime(scheduledTime);
        meeting.setTimeZone(resolveTimeZone(timeZone));
        meeting.setDurationMinutes(durationMinutes != null && durationMinutes >= 0 ? durationMinutes : 60);
        meeting.setMaxParticipants(maxParticipants != null && maxParticipants > 0 ? maxParticipants : 0);
        meeting.setVisibility(normalizeVisibility(visibility));
        meeting.setMeetingCode(generateMeetingCode());
        meeting.setPlatform(resolvePlatform(title, description));
        meeting.setAllowParticipantMic(true);
        meeting.setAllowParticipantCamera(true);
        meeting.setAllowScreenShare(true);
        meeting.setWaitingRoomEnabled(false);
        meeting.setRecordingEnabled(false);
        meeting.setStatus("SCHEDULED");
        meeting.setIsActive(true);

        Meeting saved = meetingRepository.save(meeting);
        return convertToDTO(saved);
    }

    public Optional<MeetingDTO> getMeetingById(Long id) {
        return meetingRepository.findById(id).map(this::convertToDTO);
    }

    public Optional<MeetingDTO> getMeetingByCode(String code, Long requesterId, String inviteToken) {
        return meetingRepository.findByMeetingCode(code)
                .filter(meeting -> hasMeetingAccess(meeting, requesterId, inviteToken))
                .map(this::convertToDTO);
    }

    public Optional<String> generateCalendarInvite(String meetingCode, Long requesterId, String inviteToken) {
        return meetingRepository.findByMeetingCode(meetingCode)
                .filter(meeting -> hasMeetingAccess(meeting, requesterId, inviteToken))
                .map(this::buildCalendarInvite);
    }

    public boolean meetingExists(String meetingCode) {
        return meetingRepository.existsByMeetingCode(meetingCode);
    }

    public List<MeetingDTO> getMeetingsByCreator(Long creatorId) {
        return meetingRepository.findByCreatorId(creatorId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<MeetingDTO> getActiveMeetings() {
        return meetingRepository.findByStatus("ONGOING").stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<MeetingDTO> getAllMeetings() {
        return meetingRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public MeetingDTO updateMeetingStatus(Long id, String status) {
        Optional<Meeting> meeting = meetingRepository.findById(id);
        if (meeting.isPresent()) {
            Meeting m = meeting.get();
            m.setStatus(status);
            if ("ONGOING".equals(status)) {
                m.setStartTime(LocalDateTime.now());
            } else if ("COMPLETED".equals(status)) {
                m.setEndTime(LocalDateTime.now());
                m.setIsActive(false);
            }
            Meeting updated = meetingRepository.save(m);
            return convertToDTO(updated);
        }
        return null;
    }

    public boolean deleteMeeting(Long id) {
        if (meetingRepository.existsById(id)) {
            meetingRepository.deleteById(id);
            return true;
        }
        return false;
    }

    private String generateMeetingCode() {
        return UUID.randomUUID().toString().substring(0, 10).toUpperCase();
    }

    public MeetingDTO convertToDTO(Meeting meeting) {
        MeetingDTO dto = new MeetingDTO();
        dto.setId(meeting.getId());
        dto.setTitle(meeting.getTitle());
        dto.setDescription(meeting.getDescription());
        dto.setMeetingCode(meeting.getMeetingCode());
        dto.setJoinLink(meetingPlatformProperties.getAppBaseUrl() + "/meeting/" + meeting.getMeetingCode());
        dto.setCreatorId(meeting.getCreator().getId());
        dto.setCreatorName(meeting.getCreator().getFullName());
        dto.setCreatorEmail(meeting.getCreator().getEmail());
        dto.setScheduledTime(meeting.getScheduledTime());
        dto.setScheduledAt(getMeetingStart(meeting).format(ISO_OFFSET_FORMAT));
        dto.setEndAt(getMeetingEnd(meeting).format(ISO_OFFSET_FORMAT));
        dto.setTimeZone(meeting.getTimeZone());
        dto.setDurationMinutes(meeting.getDurationMinutes());
        dto.setStartTime(meeting.getStartTime());
        dto.setEndTime(meeting.getEndTime());
        dto.setIsActive(meeting.getIsActive());
        dto.setMaxParticipants(meeting.getMaxParticipants());
        dto.setVisibility(meeting.getVisibility());
        dto.setPlatform(meeting.getPlatform());
        dto.setAllowParticipantMic(meeting.getAllowParticipantMic());
        dto.setAllowParticipantCamera(meeting.getAllowParticipantCamera());
        dto.setAllowScreenShare(meeting.getAllowScreenShare());
        dto.setWaitingRoomEnabled(meeting.getWaitingRoomEnabled());
        dto.setRecordingEnabled(meeting.getRecordingEnabled());
        dto.setRtcMode(meetingPlatformProperties.getRtc().getMode());
        dto.setCalendarDownloadUrl(meetingPlatformProperties.getApiBaseUrl() + "/meetings/code/" + meeting.getMeetingCode() + "/calendar.ics");
        dto.setGoogleCalendarUrl(buildGoogleCalendarUrl(meeting));
        dto.setStatus(meeting.getStatus());
        dto.setParticipantCount(participantRepository.findByMeetingIdAndIsActiveTrue(meeting.getId()).size());
        return dto;
    }

    private ZonedDateTime getMeetingStart(Meeting meeting) {
        return meeting.getScheduledTime().atZone(ZoneId.of(resolveTimeZone(meeting.getTimeZone())));
    }

    private ZonedDateTime getMeetingEnd(Meeting meeting) {
        Integer configuredDuration = meeting.getDurationMinutes();
        if (configuredDuration != null && configuredDuration == 0) {
            return getMeetingStart(meeting).plusHours(8);
        }
        return getMeetingStart(meeting).plusMinutes(configuredDuration != null ? configuredDuration : 60);
    }

    private String buildGoogleCalendarUrl(Meeting meeting) {
        ZonedDateTime start = getMeetingStart(meeting);
        ZonedDateTime end = getMeetingEnd(meeting);
        String details = urlEncode((meeting.getDescription() == null ? "" : meeting.getDescription()) +
                "\n\nJoin: " + meetingPlatformProperties.getAppBaseUrl() + "/meeting/" + meeting.getMeetingCode());

        return "https://calendar.google.com/calendar/render?action=TEMPLATE"
                + "&text=" + urlEncode(meeting.getTitle())
                + "&dates=" + GOOGLE_CALENDAR_FORMAT.format(start.withZoneSameInstant(ZoneId.of("UTC")))
                + "/" + GOOGLE_CALENDAR_FORMAT.format(end.withZoneSameInstant(ZoneId.of("UTC")))
                + "&details=" + details
                + "&location=" + urlEncode("Meet Fusion");
    }

    private String buildCalendarInvite(Meeting meeting) {
        ZonedDateTime start = getMeetingStart(meeting);
        ZonedDateTime end = getMeetingEnd(meeting);
        String joinLink = meetingPlatformProperties.getAppBaseUrl() + "/meeting/" + meeting.getMeetingCode();

        return "BEGIN:VCALENDAR\r\n"
                + "VERSION:2.0\r\n"
                + "PRODID:-//Meet Fusion//EN\r\n"
                + "CALSCALE:GREGORIAN\r\n"
                + "METHOD:PUBLISH\r\n"
                + "BEGIN:VEVENT\r\n"
                + "UID:" + meeting.getMeetingCode() + "@meetfusion.local\r\n"
                + "DTSTAMP:" + GOOGLE_CALENDAR_FORMAT.format(ZonedDateTime.now(ZoneId.of("UTC"))) + "\r\n"
                + "DTSTART;TZID=" + meeting.getTimeZone() + ":" + ICS_LOCAL_FORMAT.format(start) + "\r\n"
                + "DTEND;TZID=" + meeting.getTimeZone() + ":" + ICS_LOCAL_FORMAT.format(end) + "\r\n"
                + "SUMMARY:" + escapeIcsText(meeting.getTitle()) + "\r\n"
                + "DESCRIPTION:" + escapeIcsText((meeting.getDescription() == null ? "" : meeting.getDescription()) + "\nJoin: " + joinLink) + "\r\n"
                + "LOCATION:" + escapeIcsText("Meet Fusion") + "\r\n"
                + "URL:" + joinLink + "\r\n"
                + "END:VEVENT\r\n"
                + "END:VCALENDAR\r\n";
    }

    private String escapeIcsText(String value) {
        return value
                .replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\n", "\\n");
    }

    private String urlEncode(String value) {
        return java.net.URLEncoder.encode(value, java.nio.charset.StandardCharsets.UTF_8);
    }

    private String resolveTimeZone(String timeZone) {
        try {
            return ZoneId.of(timeZone).getId();
        } catch (DateTimeException | NullPointerException ex) {
            return ZoneId.of("UTC").getId();
        }
    }

    private String resolvePlatform(String title, String description) {
        String source = ((title == null ? "" : title) + " " + (description == null ? "" : description)).toLowerCase();
        if (source.contains("townhall") || source.contains("broadcast")) {
            return "Teams Town Hall";
        }
        if (source.contains("workshop") || source.contains("training")) {
            return "Zoom Workshop";
        }
        if (source.contains("standup") || source.contains("daily")) {
            return "Google Meet Sprint";
        }
        return "Meet Fusion";
    }

    public boolean hasMeetingAccess(Meeting meeting, Long requesterId, String inviteToken) {
        if (meeting == null) {
            return false;
        }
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
        if (requesterId == null) {
            return false;
        }

        return userRepository.findById(requesterId)
                .map(user -> user.getId().equals(meeting.getCreator().getId())
                        || "SUPER_ADMIN".equalsIgnoreCase(user.getRole()))
                .orElse(false);
    }

    private String normalizeVisibility(String visibility) {
        return "PUBLIC".equalsIgnoreCase(visibility) ? "PUBLIC" : "PRIVATE";
    }
}

package com.meetingapp.controller;

import com.meetingapp.config.MeetingPlatformProperties;
import com.meetingapp.dto.ClientConfigDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.stream.Collectors;

@RestController
@RequestMapping("/platform")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"})
public class PlatformController {

    @Autowired
    private MeetingPlatformProperties meetingPlatformProperties;

    @GetMapping("/config")
    public ResponseEntity<ClientConfigDTO> getClientConfig() {
        ClientConfigDTO.RtcConfigDTO rtcConfig = new ClientConfigDTO.RtcConfigDTO(
                meetingPlatformProperties.getRtc().getMode(),
                meetingPlatformProperties.getRtc().getSignalUrl(),
                meetingPlatformProperties.getRtc().getSfuUrl(),
                meetingPlatformProperties.getRtc().isTurnEnabled(),
                meetingPlatformProperties.getRtc().getIceServers().stream()
                        .map(server -> new ClientConfigDTO.IceServerDTO(
                                server.getUrls(),
                                server.getUsername(),
                                server.getCredential()
                        ))
                        .collect(Collectors.toList())
        );

        ClientConfigDTO.NotificationConfigDTO notificationConfig = new ClientConfigDTO.NotificationConfigDTO(
                meetingPlatformProperties.getNotifications().isEnabled(),
                meetingPlatformProperties.getNotifications().getReminderLeadMinutes()
        );

        String baseUrl = meetingPlatformProperties.getAppBaseUrl();
        return ResponseEntity.ok(new ClientConfigDTO(
                baseUrl,
                baseUrl + "/meeting",
                rtcConfig,
                notificationConfig
        ));
    }
}

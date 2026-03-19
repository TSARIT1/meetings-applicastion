package com.meetingapp.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Data
@Component
@ConfigurationProperties(prefix = "app.meeting")
public class MeetingPlatformProperties {
    private String appBaseUrl = "http://localhost:3000";
    private String apiBaseUrl = "http://localhost:8080/api";
    private Rtc rtc = new Rtc();
    private Notifications notifications = new Notifications();

    @Data
    public static class Rtc {
        private String mode = "mesh";
        private String signalUrl = "ws://localhost:8080/api/ws/meetings";
        private String sfuUrl;
        private boolean turnEnabled = false;
        private List<IceServer> iceServers = new ArrayList<>();
    }

    @Data
    public static class IceServer {
        private String urls;
        private String username;
        private String credential;
    }

    @Data
    public static class Notifications {
        private boolean enabled = false;
        private String fromEmail = "no-reply@meetfusion.local";
        private int reminderLeadMinutes = 10;
        private String auditTopic = "meeting.notifications.audit";
    }
}

package com.meetingapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ClientConfigDTO {
    private String appBaseUrl;
    private String joinBaseUrl;
    private RtcConfigDTO rtc;
    private NotificationConfigDTO notifications;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RtcConfigDTO {
        private String mode;
        private String signalUrl;
        private String sfuUrl;
        private boolean turnEnabled;
        private List<IceServerDTO> iceServers;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IceServerDTO {
        private String urls;
        private String username;
        private String credential;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NotificationConfigDTO {
        private boolean enabled;
        private int reminderLeadMinutes;
    }
}

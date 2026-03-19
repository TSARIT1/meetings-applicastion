package com.meetingapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminOverviewDTO {
    private Long totalUsers;
    private Long activeUsers;
    private Long totalMeetings;
    private Long liveMeetings;
    private Long activeParticipants;
    private String superAdminEmail;
}

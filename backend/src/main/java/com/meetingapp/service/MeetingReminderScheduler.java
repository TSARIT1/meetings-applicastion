package com.meetingapp.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class MeetingReminderScheduler {

    @Autowired
    private MeetingInvitationService meetingInvitationService;

    @Scheduled(fixedDelay = 60000)
    public void dispatchMeetingReminders() {
        meetingInvitationService.sendDueReminders();
    }
}

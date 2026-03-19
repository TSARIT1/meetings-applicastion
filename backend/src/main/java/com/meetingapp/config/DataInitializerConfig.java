package com.meetingapp.config;

import com.meetingapp.entity.User;
import com.meetingapp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializerConfig {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Bean
    public org.springframework.boot.CommandLineRunner seedSuperAdmin() {
        return args -> {
            if (userRepository.findByRoleIgnoreCase("SUPER_ADMIN").isPresent()) {
                return;
            }

            User user = new User();
            user.setEmail("superadmin@meetfusion.local");
            user.setPassword(passwordEncoder.encode("Admin@123"));
            user.setFullName("Meet Fusion Super Admin");
            user.setRole("SUPER_ADMIN");
            user.setIsActive(true);
            userRepository.save(user);
        };
    }
}

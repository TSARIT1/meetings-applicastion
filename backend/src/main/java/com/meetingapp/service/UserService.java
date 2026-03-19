package com.meetingapp.service;

import com.meetingapp.dto.UserDTO;
import com.meetingapp.entity.User;
import com.meetingapp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public UserDTO createUser(String email, String password, String fullName) {
        String normalizedEmail = normalizeEmail(email);
        String normalizedName = normalizeName(fullName);

        if (normalizedEmail.isBlank() || normalizedName.isBlank() || password == null || password.isBlank()) {
            throw new IllegalArgumentException("Email, password and full name are required");
        }

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("An account with this email already exists");
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(password));
        user.setFullName(normalizedName);
        user.setRole("USER");
        user.setIsActive(true);
        User savedUser = userRepository.save(user);
        return convertToDTO(savedUser);
    }

    public Optional<UserDTO> getUserById(Long id) {
        return userRepository.findById(id).map(this::convertToDTO);
    }

    public Optional<UserDTO> getUserByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email).map(this::convertToDTO);
    }

    public Optional<UserDTO> authenticateUser(String email, String password) {
        if (email == null || password == null) {
            return Optional.empty();
        }

        return userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .filter(user -> passwordMatches(user, password))
                .map(this::convertToDTO);
    }

    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public UserDTO updateUser(Long id, String fullName, String profilePicture) {
        Optional<User> user = userRepository.findById(id);
        if (user.isPresent()) {
            User u = user.get();
            u.setFullName(normalizeName(fullName));
            u.setProfilePicture(profilePicture);
            User updated = userRepository.save(u);
            return convertToDTO(updated);
        }
        return null;
    }

    public boolean deleteUser(Long id) {
        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return true;
        }
        return false;
    }

    public UserDTO convertToDTO(User user) {
        return new UserDTO(user.getId(), user.getEmail(), user.getFullName(),
                user.getProfilePicture(), user.getRole(), user.getIsActive());
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    private String normalizeName(String fullName) {
        return fullName == null ? "" : fullName.trim();
    }

    private boolean passwordMatches(User user, String rawPassword) {
        String storedPassword = user.getPassword();

        try {
            if (passwordEncoder.matches(rawPassword, storedPassword)) {
                return true;
            }
        } catch (IllegalArgumentException ignored) {
            // Support legacy plain-text records from the old project state.
        }

        if (storedPassword != null && storedPassword.equals(rawPassword)) {
            user.setPassword(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            return true;
        }

        return false;
    }
}

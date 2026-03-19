package com.meetingapp.repository;

import com.meetingapp.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByFullName(String fullName);
    Optional<User> findByRoleIgnoreCase(String role);
    boolean existsByEmailIgnoreCase(String email);
}

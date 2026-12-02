package com.app.bloompath.service;

import com.app.bloompath.model.User;
import com.app.bloompath.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final EmailService emailService;

    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d).{8,}$");

    private final ConcurrentHashMap<String, PendingRegistration> pendingRegistrations = new ConcurrentHashMap<>();
    private final SecureRandom secureRandom = new SecureRandom();

    public UserService(UserRepository userRepository, EmailService emailService) {
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    public void initiateRegistration(User user) {
        String email = user.getEmail() != null ? user.getEmail().trim().toLowerCase() : "";
        String name = user.getName() != null ? user.getName().trim() : "";

        if (name.isEmpty() || email.isEmpty()) {
            throw new IllegalArgumentException("Name and email are required.");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new IllegalArgumentException("Email is already registered!");
        }
        validatePassword(user.getPassword());

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        String role = normalizeRole(user.getRole());
        String hashedPassword = hashPassword(user.getPassword());

        User preparedUser = new User(name, email, hashedPassword, role);
        pendingRegistrations.put(email, new PendingRegistration(preparedUser, otp, LocalDateTime.now().plusMinutes(5)));

        emailService.sendOtpEmail(email, name, otp);
    }

    public User verifyOtpAndRegister(String emailInput, String otpInput) {
        String email = emailInput != null ? emailInput.trim().toLowerCase() : "";
        String otp = otpInput != null ? otpInput.trim() : "";

        PendingRegistration pending = pendingRegistrations.get(email);
        if (pending == null) {
            throw new IllegalArgumentException("No verification request found. Please request a new code.");
        }
        if (LocalDateTime.now().isAfter(pending.expiresAt())) {
            pendingRegistrations.remove(email);
            throw new IllegalArgumentException("Verification code has expired. Please request a new one.");
        }
        if (!pending.otp().equals(otp)) {
            throw new IllegalArgumentException("Invalid verification code! Please check and try again.");
        }

        pendingRegistrations.remove(email);
        return userRepository.save(pending.user());
    }

    public Optional<User> loginUser(String email, String rawPassword) {
        if (email == null || rawPassword == null) {
            return Optional.empty();
        }
        return userRepository.findByEmail(email.trim().toLowerCase())
                .filter(user -> user.getPassword().equals(hashPassword(rawPassword)));
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public boolean deleteUser(Long id) {
        if (!userRepository.existsById(id)) {
            return false;
        }
        userRepository.deleteById(id);
        return true;
    }

    private String normalizeRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return "OWNER";
        }
        String upper = rawRole.trim().toUpperCase();
        if ("ADMIN".equals(upper) || "OWNER".equals(upper)) {
            return upper;
        }
        return "OWNER";
    }

    private void validatePassword(String password) {
        if (password == null || !PASSWORD_PATTERN.matcher(password).matches()) {
            throw new IllegalArgumentException("Password must be at least 8 characters and include at least one letter and one number.");
        }
    }

    private String hashPassword(String password) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(password.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("Error hashing password", e);
        }
    }

    private record PendingRegistration(User user, String otp, LocalDateTime expiresAt) {
    }
}
package com.app.bloompath.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtpEmail(String toEmail, String name, String otp) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("BloomPath - Email Verification Code");
        message.setText(
                "Hello " + name + ",\n\n" +
                        "Your BloomPath verification code is: " + otp + "\n\n" +
                        "This code will expire in 5 minutes.\n" +
                        "If you did not request this code, please ignore this email.\n\n" +
                        "Best regards,\nBloomPath Team"
        );
        mailSender.send(message);
    }
}
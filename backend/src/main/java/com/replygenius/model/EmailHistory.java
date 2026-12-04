package com.replygenius.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "email_history")
public class EmailHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "original_email", nullable = false, columnDefinition = "LONGTEXT")
    private String originalEmail;

    @Column(name = "action_type", nullable = false, length = 30)
    private String actionType;

    @Column(length = 30)
    private String tone;

    @Column(name = "generated_text", nullable = false, columnDefinition = "LONGTEXT")
    private String generatedText;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public EmailHistory() {}

    public EmailHistory(String originalEmail, String actionType, String tone, String generatedText) {
        this.originalEmail = originalEmail;
        this.actionType = actionType;
        this.tone = tone;
        this.generatedText = generatedText;
    }

    public Long getId() { return id; }
    public String getOriginalEmail() { return originalEmail; }
    public String getActionType() { return actionType; }
    public String getTone() { return tone; }
    public String getGeneratedText() { return generatedText; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setOriginalEmail(String originalEmail) { this.originalEmail = originalEmail; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public void setTone(String tone) { this.tone = tone; }
    public void setGeneratedText(String generatedText) { this.generatedText = generatedText; }
}

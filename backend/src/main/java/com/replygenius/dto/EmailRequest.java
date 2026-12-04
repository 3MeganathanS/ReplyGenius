package com.replygenius.dto;

import jakarta.validation.constraints.NotBlank;

public class EmailRequest {
    @NotBlank
    private String emailText;
    private String tone = "Professional";
    private String instructions = "";

    public String getEmailText() { return emailText; }
    public void setEmailText(String emailText) { this.emailText = emailText; }
    public String getTone() { return tone; }
    public void setTone(String tone) { this.tone = tone; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
}

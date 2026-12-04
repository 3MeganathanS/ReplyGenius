package com.replygenius.dto;

public class EmailResponse {
    private String result;
    private String mode;

    public EmailResponse(String result, String mode) {
        this.result = result;
        this.mode = mode;
    }
    public String getResult() { return result; }
    public String getMode() { return mode; }
}

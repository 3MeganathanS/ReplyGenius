package com.replygenius.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.*;

@Service
public class AIEmailService {
    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper mapper = new ObjectMapper();

    public Result generate(String email, String action, String tone, String instructions) {
        String prompt = buildPrompt(email, action, tone, instructions);
        if (apiKey == null || apiKey.isBlank()) {
            return new Result(demoResult(email, action, tone), "DEMO");
        }

        try {
            Map<String, Object> part = Map.of("text", prompt);
            Map<String, Object> content = Map.of("parts", List.of(part));
            Map<String, Object> body = Map.of("contents", List.of(content));
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            String url = apiUrl + "?key=" + apiKey;
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
            JsonNode root = mapper.readTree(response.getBody());
            String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
            if (text == null || text.isBlank()) {
                throw new IllegalStateException("The AI provider returned an empty response.");
            }
            return new Result(text.trim(), "GEMINI");
        } catch (Exception ex) {
            throw new RuntimeException("AI request failed. Check the API key, internet connection, and Gemini API settings.", ex);
        }
    }

    private String buildPrompt(String email, String action, String tone, String instructions) {
        String task;
        switch (action.toLowerCase()) {
            case "summarize": task = "Summarize the email in 3 to 5 short bullet points. Include any action items or dates."; break;
            case "improve": task = "Correct grammar, spelling, clarity, and professionalism while preserving the original meaning."; break;
            default: task = "Write a suitable reply to the incoming email. Do not invent facts, promises, dates, or attachments. If important information is missing, use a polite placeholder or ask for clarification.";
        }
        return "You are ReplyGenius, an email writing assistant. " + task
                + "\nTone: " + (tone == null ? "Professional" : tone)
                + "\nExtra instructions: " + (instructions == null ? "" : instructions)
                + "\n\nIncoming email:\n" + email
                + "\n\nReturn only the requested email text. Do not claim that you sent the email.";
    }

    private String demoResult(String email, String action, String tone) {
        if ("summarize".equalsIgnoreCase(action)) {
            return "DEMO SUMMARY\n- Review the main request in the email.\n- Identify any dates, deadlines, or action items.\n- Reply with the required information.\n\nReplace this demo with a Gemini API key to get an AI-generated summary.";
        }
        if ("improve".equalsIgnoreCase(action)) {
            return "DEMO WRITING IMPROVEMENT\nPlease configure GEMINI_API_KEY to enable AI grammar correction. Your original text has not been changed.";
        }
        return "Subject: Re: Your Email\n\nDear Sender,\n\nThank you for your email. I have received your message and will review the details. I will get back to you with the necessary information soon.\n\nBest regards,\n[Your Name]\n\n[DEMO MODE: Configure GEMINI_API_KEY to generate a context-aware reply in the selected " + tone + " tone.]";
    }

    public static class Result {
        private final String text;
        private final String mode;
        public Result(String text, String mode) { this.text = text; this.mode = mode; }
        public String getText() { return text; }
        public String getMode() { return mode; }
    }
}

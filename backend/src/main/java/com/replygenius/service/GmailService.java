
package com.replygenius.service;

import com.replygenius.dto.GmailMessage;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import com.replygenius.dto.GmailDraftRequest;

@Service
public class GmailService {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public GmailService(
            OAuth2AuthorizedClientService authorizedClientService) {

        this.authorizedClientService = authorizedClientService;
        this.restClient = RestClient.create();
        this.objectMapper = new ObjectMapper();
    }

    public List<GmailMessage> getMessages(Authentication authentication)
            throws Exception {

        OAuth2AuthorizedClient client =
                authorizedClientService.loadAuthorizedClient(
                        "google",
                        authentication.getName()
                );

        if (client == null) {
            throw new IllegalStateException(
                    "Google account is not connected. Please login again."
            );
        }

        String token = client.getAccessToken().getTokenValue();

        String response = restClient.get()
                .uri("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10")
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(String.class);

        JsonNode root = objectMapper.readTree(response);
        JsonNode messages = root.path("messages");

        List<GmailMessage> result = new ArrayList<>();

        for (JsonNode message : messages) {

            String messageId = message.path("id").asText();

            // Retrieve complete email
            String details = restClient.get()
                    .uri("https://gmail.googleapis.com/gmail/v1/users/me/messages/"
                            + messageId + "?format=full")
                    .header("Authorization", "Bearer " + token)
                    .retrieve()
                    .body(String.class);

            JsonNode detailRoot = objectMapper.readTree(details);
            JsonNode payload = detailRoot.path("payload");
            JsonNode headers = payload.path("headers");

            String subject = "";
            String sender = "";
            String date = "";

            for (JsonNode header : headers) {

                String name = header.path("name").asText();
                String value = header.path("value").asText();

                if (name.equalsIgnoreCase("Subject")) {
                    subject = value;
                }

                if (name.equalsIgnoreCase("From")) {
                    sender = value;
                }

                if (name.equalsIgnoreCase("Date")) {
                    date = value;
                }
            }

            // Extract complete email body
            String emailBody = extractBody(payload);

            result.add(new GmailMessage(
                    messageId,
                    subject,
                    sender,
                    date,
                    detailRoot.path("snippet").asText(),
                    emailBody
            ));
        }

        return result;
    }

    private String extractBody(JsonNode payload) {

        StringBuilder plainText = new StringBuilder();
        StringBuilder htmlText = new StringBuilder();

        extractParts(payload, plainText, htmlText);

        if (!plainText.isEmpty()) {
            return plainText.toString().trim();
        }

        return removeHtmlTags(htmlText.toString()).trim();
    }

    private void extractParts(
            JsonNode part,
            StringBuilder plainText,
            StringBuilder htmlText) {

        String mimeType = part.path("mimeType").asText();

        JsonNode dataNode = part.path("body").path("data");

        if (!dataNode.isMissingNode() && !dataNode.asText().isEmpty()) {

            String decoded = decodeBase64(dataNode.asText());

            if (mimeType.equalsIgnoreCase("text/plain")) {
                plainText.append(decoded).append("\n");
            } else if (mimeType.equalsIgnoreCase("text/html")) {
                htmlText.append(decoded).append("\n");
            }
        }

        JsonNode parts = part.path("parts");

        if (parts.isArray()) {
            for (JsonNode child : parts) {
                extractParts(child, plainText, htmlText);
            }
        }
    }

    private String decodeBase64(String data) {

        byte[] decodedBytes = Base64.getUrlDecoder().decode(data);

        return new String(
                decodedBytes,
                java.nio.charset.StandardCharsets.UTF_8
        );
    }

    private String removeHtmlTags(String html) {

        return html.replaceAll("(?s)<(script|style)[^>]*>.*?</\\1>", " ")
                .replaceAll("<[^>]+>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replaceAll("\\s+", " ");
    }
    public String createDraft(
            Authentication authentication,
            GmailDraftRequest request) throws Exception {

        if (authentication == null || request == null) {
            throw new IllegalArgumentException("Invalid draft request.");
        }

        if (request.getTo() == null || request.getTo().isBlank()
                || request.getSubject() == null
                || request.getBody() == null) {
            throw new IllegalArgumentException(
                    "Recipient, subject and body are required.");
        }

        OAuth2AuthorizedClient client =
                authorizedClientService.loadAuthorizedClient(
                        "google",
                        authentication.getName()
                );

        if (client == null) {
            throw new IllegalStateException(
                    "Google account is not connected. Please login again.");
        }

        String token = client.getAccessToken().getTokenValue();

        String recipient = request.getTo().replaceAll("[\\r\\n]", "");
        String subject = request.getSubject().replaceAll("[\\r\\n]", "");

        String encodedSubject = "=?UTF-8?B?"
                + Base64.getEncoder().encodeToString(
                subject.getBytes(java.nio.charset.StandardCharsets.UTF_8))
                + "?=";

        String encodedBody = Base64.getMimeEncoder(
                76, "\r\n".getBytes(java.nio.charset.StandardCharsets.UTF_8)
        ).encodeToString(
                request.getBody().getBytes(
                        java.nio.charset.StandardCharsets.UTF_8)
        );

        String mimeMessage =
                "To: " + recipient + "\r\n"
                        + "Subject: " + encodedSubject + "\r\n"
                        + "MIME-Version: 1.0\r\n"
                        + "Content-Type: text/plain; charset=UTF-8\r\n"
                        + "Content-Transfer-Encoding: base64\r\n"
                        + "\r\n"
                        + encodedBody;

        String rawMessage = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(
                        mimeMessage.getBytes(
                                java.nio.charset.StandardCharsets.UTF_8)
                );

        JsonNode draftRequest = objectMapper.createObjectNode()
                .set("message",
                        objectMapper.createObjectNode()
                                .put("raw", rawMessage));

        String response = restClient.post()
                .uri("https://gmail.googleapis.com/gmail/v1/users/me/drafts")
                .header("Authorization", "Bearer " + token)
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .body(draftRequest)
                .retrieve()
                .body(String.class);

        JsonNode draftResponse = objectMapper.readTree(response);

        return draftResponse.path("id").asText();
    }
}

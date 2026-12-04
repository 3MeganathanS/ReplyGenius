
package com.replygenius.controller;

import com.replygenius.dto.GmailMessage;
import com.replygenius.service.GmailService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/gmail")
public class GmailController {

    private final GmailService gmailService;

    public GmailController(GmailService gmailService) {
        this.gmailService = gmailService;
    }

    @GetMapping("/messages")
    public ResponseEntity<?> getMessages(
            Authentication authentication) throws Exception {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity.status(401)
                    .body("Please connect your Google account again.");
        }

        List<GmailMessage> messages =
                gmailService.getMessages(authentication);

        return ResponseEntity.ok(messages);
    }
}

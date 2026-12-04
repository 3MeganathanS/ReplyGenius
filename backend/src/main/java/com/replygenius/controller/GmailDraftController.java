
package com.replygenius.controller;

import com.replygenius.dto.GmailDraftRequest;
import com.replygenius.service.GmailService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/gmail")
public class GmailDraftController {

    private final GmailService gmailService;

    public GmailDraftController(GmailService gmailService) {
        this.gmailService = gmailService;
    }

    @PostMapping("/draft")
    public ResponseEntity<?> createDraft(
            Authentication authentication,
            @RequestBody GmailDraftRequest request) {

        try {
            if (authentication == null ||
                    !authentication.isAuthenticated()) {
                return ResponseEntity.status(401)
                        .body(Map.of("error",
                                "Please connect your Google account."));
            }

            String draftId =
                    gmailService.createDraft(authentication, request);

            return ResponseEntity.ok(
                    Map.of(
                            "message", "Gmail draft saved successfully!",
                            "draftId", draftId
                    )
            );

        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error",
                            "Unable to save Gmail draft."));
        }
    }
}

package com.replygenius.controller;

import com.replygenius.dto.EmailRequest;
import com.replygenius.dto.EmailResponse;
import com.replygenius.service.AIEmailService;
import com.replygenius.service.EmailWorkflowService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class EmailController {
    private final EmailWorkflowService workflow;

    public EmailController(EmailWorkflowService workflow) {
        this.workflow = workflow;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ReplyGenius backend is running");
    }

    @PostMapping("/reply")
    public EmailResponse reply(@Valid @RequestBody EmailRequest request) {
        AIEmailService.Result result = workflow.process(request, "reply");
        return new EmailResponse(result.getText(), result.getMode());
    }

    @PostMapping("/summarize")
    public EmailResponse summarize(@Valid @RequestBody EmailRequest request) {
        AIEmailService.Result result = workflow.process(request, "summarize");
        return new EmailResponse(result.getText(), result.getMode());
    }

    @PostMapping("/improve")
    public EmailResponse improve(@Valid @RequestBody EmailRequest request) {
        AIEmailService.Result result = workflow.process(request, "improve");
        return new EmailResponse(result.getText(), result.getMode());
    }

    @PostMapping("/regenerate")
    public EmailResponse regenerate(@Valid @RequestBody EmailRequest request) {
        AIEmailService.Result result = workflow.process(request, "reply");
        return new EmailResponse(result.getText(), result.getMode());
    }

    @GetMapping("/history")
    public Object history() {
        return workflow.getHistory();
    }
}

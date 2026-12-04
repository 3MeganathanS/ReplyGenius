package com.replygenius.service;

import com.replygenius.dto.EmailRequest;
import com.replygenius.model.EmailHistory;
import com.replygenius.repository.EmailHistoryRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class EmailWorkflowService {
    private final AIEmailService aiEmailService;
    private final EmailHistoryRepository repository;

    public EmailWorkflowService(AIEmailService aiEmailService, EmailHistoryRepository repository) {
        this.aiEmailService = aiEmailService;
        this.repository = repository;
    }

    public AIEmailService.Result process(EmailRequest request, String action) {
        AIEmailService.Result result = aiEmailService.generate(
                request.getEmailText(), action, request.getTone(), request.getInstructions());
        repository.save(new EmailHistory(request.getEmailText(), action.toUpperCase(),
                request.getTone(), result.getText()));
        return result;
    }

    public List<EmailHistory> getHistory() {
        return repository.findAll(org.springframework.data.domain.Sort.by(
                org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
    }
}

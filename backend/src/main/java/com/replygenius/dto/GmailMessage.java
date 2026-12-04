
package com.replygenius.dto;

public class GmailMessage {

    private String id;
    private String subject;
    private String sender;
    private String date;
    private String snippet;
    private String body;

    public GmailMessage(
            String id,
            String subject,
            String sender,
            String date,
            String snippet,
            String body) {

        this.id = id;
        this.subject = subject;
        this.sender = sender;
        this.date = date;
        this.snippet = snippet;
        this.body = body;
    }

    public String getId() {
        return id;
    }

    public String getSubject() {
        return subject;
    }

    public String getSender() {
        return sender;
    }

    public String getDate() {
        return date;
    }

    public String getSnippet() {
        return snippet;
    }

    public String getBody() {
        return body;
    }
}


// ReplyGenius Background Service Worker

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

    if (request.action === "GENERATE_REPLY") {

        fetch("http://localhost:8080/api/reply", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                emailText: request.emailText,
                tone: request.tone,
                instructions: request.instructions
            })
        })
        .then(async response => {

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || `Request failed (${response.status}).`
                );
            }

            sendResponse({
                success: true,
                result: data.result,
                mode: data.mode
            });
        })
        .catch(error => {
            sendResponse({
                success: false,
                message: error.message || "Unable to connect to ReplyGenius backend."
            });
        });

        return true;
    }
});

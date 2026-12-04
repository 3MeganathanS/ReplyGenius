
document.addEventListener("DOMContentLoaded", () => {

    const tone = document.getElementById("tone");
    const instructions = document.getElementById("instructions");
    const generateBtn = document.getElementById("generateBtn");
    const result = document.getElementById("result");
    const status = document.getElementById("status");
    const copyBtn = document.getElementById("copyBtn");
    const insertBtn = document.getElementById("insertBtn");

    let currentEmail = null;

    function getGmailTab(callback) {
        chrome.tabs.query(
            { active: true, currentWindow: true },
            (tabs) => {
                const tab = tabs[0];

                if (!tab || !tab.url ||
                    !tab.url.startsWith("https://mail.google.com/")) {
                    status.textContent = "Please open Gmail first.";
                    return;
                }

                callback(tab);
            }
        );
    }

    generateBtn.addEventListener("click", () => {

        status.textContent = "Reading email...";
        generateBtn.disabled = true;

        getGmailTab((tab) => {

            chrome.tabs.sendMessage(
                tab.id,
                { action: "GET_EMAIL" },
                (response) => {

                    if (chrome.runtime.lastError || !response || !response.success) {
                        status.textContent =
                            response?.message || "Unable to read Gmail email.";
                        generateBtn.disabled = false;
                        return;
                    }

                    currentEmail = response;
                    status.textContent = "Generating AI reply...";

                    chrome.runtime.sendMessage(
                        {
                            action: "GENERATE_REPLY",
                            emailText: response.emailText,
                            tone: tone.value,
                            instructions: instructions.value
                        },
                        (aiResponse) => {

                            generateBtn.disabled = false;

                            if (chrome.runtime.lastError ||
                                !aiResponse || !aiResponse.success) {

                                status.textContent =
                                    aiResponse?.message || "Reply generation failed.";
                                return;
                            }

                            result.value = aiResponse.result || "";
                            status.textContent =
                                "Reply generated successfully!";
                        }
                    );
                }
            );
        });
    });

    copyBtn.addEventListener("click", async () => {

        if (!result.value.trim()) {
            status.textContent = "Generate a reply first.";
            return;
        }

        try {
            await navigator.clipboard.writeText(result.value);
            status.textContent = "Reply copied!";
        } catch (error) {
            status.textContent = "Unable to copy reply.";
        }
    });

    insertBtn.addEventListener("click", () => {

        if (!result.value.trim()) {
            status.textContent = "Generate a reply first.";
            return;
        }

        getGmailTab((tab) => {

            chrome.tabs.sendMessage(
                tab.id,
                {
                    action: "INSERT_REPLY",
                    reply: result.value
                },
                (response) => {

                    if (chrome.runtime.lastError || !response) {
                        status.textContent = "Unable to insert reply.";
                        return;
                    }

                    status.textContent = response.message;
                }
            );
        });
    });

});

(function () {
    if (window.replyGeniusLoaded) return;
    window.replyGeniusLoaded = true;

    let currentEmail = null;

    const panel = document.createElement("div");
    panel.id = "replygenius-panel";

    Object.assign(panel.style, {
        position: "fixed",
        right: "25px",
        bottom: "25px",
        width: "370px",
        maxHeight: "80vh",
        overflowY: "auto",
        zIndex: "999999",
        background: "white",
        padding: "20px",
        borderRadius: "12px",
        boxShadow: "0 4px 20px #999",
        fontFamily: "Arial, sans-serif",
        display: "none",
        color: "#222"
    });

    panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;">
            <div>
                <h2 style="margin:0;color:#673ab7;">✦ ReplyGenius</h2>
                <p style="margin:5px 0 15px;color:#666;">
                    AI Email Assistant
                </p>
            </div>
            <button id="rg-close">×</button>
        </div>

        <h3>Generate Smart Replies</h3>

        <label><b>Response Tone</b></label>
        <select id="rg-tone" style="width:100%;padding:10px;margin:8px 0 15px;">
            <option>Professional</option>
            <option>Formal</option>
            <option>Friendly</option>
            <option>Casual</option>
            <option>Concise</option>
        </select>

        <label><b>Additional Instructions</b></label>
        <textarea id="rg-instructions"
            placeholder="Enter additional instructions..."
            style="width:100%;height:65px;padding:9px;box-sizing:border-box;margin-top:8px;">
        </textarea>

        <button id="rg-generate"
            style="width:100%;padding:12px;margin-top:12px;background:#673ab7;color:white;border:none;border-radius:6px;cursor:pointer;">
            ✦ Generate Reply
        </button>

        <p id="rg-status" style="font-size:13px;color:#555;"></p>

        <label><b>Generated Reply</b></label>
        <textarea id="rg-result"
            placeholder="Your generated reply will appear here..."
            style="width:100%;height:150px;padding:9px;box-sizing:border-box;margin-top:8px;">
        </textarea>

        <div style="display:flex;gap:7px;margin-top:10px;">
            <button id="rg-copy" style="flex:1;padding:10px;">
                Copy
            </button>
            <button id="rg-insert"
                style="flex:1;padding:10px;background:#673ab7;color:white;border:none;border-radius:5px;">
                Insert
            </button>
        </div>

        <button id="rg-regenerate"
            style="width:100%;padding:10px;margin-top:9px;background:#eee;border:1px solid #ccc;border-radius:5px;">
            ↻ Regenerate Reply
        </button>

        <p style="text-align:center;color:#888;font-size:11px;">
            Powered by ReplyGenius AI
        </p>
    `;

    document.body.appendChild(panel);

    const get = (id) => panel.querySelector("#" + id);

    get("rg-close").onclick = () => {
        panel.style.display = "none";
    };

    function getEmail() {
        const subject = document.querySelector(".hP");
        const sender = document.querySelector(".gD[email]");
        const bodies = document.querySelectorAll(".a3s.aiL");

        const latestBody = bodies.length
            ? bodies[bodies.length - 1]
            : null;

        if (!latestBody) return null;

        return {
            emailText:
                `From: ${sender?.innerText || ""}\n` +
                `Subject: ${subject?.innerText || ""}\n\n` +
                latestBody.innerText
        };
    }

    function generateReply() {
        if (!currentEmail) {
            currentEmail = getEmail();
        }

        if (!currentEmail) {
            get("rg-status").textContent =
                "Please open an email before generating a reply.";
            return;
        }

        const generate = get("rg-generate");
        const regenerate = get("rg-regenerate");

        generate.disabled = true;
        regenerate.disabled = true;
        get("rg-status").textContent = "Generating AI reply...";

        chrome.runtime.sendMessage({
            action: "GENERATE_REPLY",
            emailText: currentEmail.emailText,
            tone: get("rg-tone").value,
            instructions: get("rg-instructions").value
        }, (response) => {
            generate.disabled = false;
            regenerate.disabled = false;

            if (chrome.runtime.lastError || !response || !response.success) {
                get("rg-status").textContent =
                    response?.message || "Reply generation failed.";
                return;
            }

            get("rg-result").value = response.result || "";
            get("rg-status").textContent =
                "Reply generated successfully!";
        });
    }

    get("rg-generate").onclick = generateReply;
    get("rg-regenerate").onclick = generateReply;

    get("rg-copy").onclick = async () => {
        const result = get("rg-result").value;

        if (!result.trim()) {
            get("rg-status").textContent = "Generate a reply first.";
            return;
        }

        try {
            await navigator.clipboard.writeText(result);
            get("rg-status").textContent = "Reply copied!";
        } catch (error) {
            get("rg-status").textContent = "Unable to copy reply.";
        }
    };

    get("rg-insert").onclick = () => {
        const reply = get("rg-result").value;

        if (!reply.trim()) {
            get("rg-status").textContent = "Generate a reply first.";
            return;
        }

        const editors = document.querySelectorAll(
            '[contenteditable="true"][role="textbox"]'
        );

        const editor = editors.length
            ? editors[editors.length - 1]
            : null;

        if (!editor) {
            get("rg-status").textContent =
                "Open the Gmail reply composer first.";
            return;
        }

        editor.focus();
        document.execCommand("insertText", false, reply);

        get("rg-status").textContent =
            "Reply inserted into Gmail.";
    };

    function addReplyGeniusButton() {
        const sendButtons = document.querySelectorAll(
            '[role="button"][data-tooltip^="Send"],' +
            '[role="button"][aria-label^="Send"]'
        );

        sendButtons.forEach((sendButton) => {
            const parent = sendButton.parentElement;

            if (!parent || parent.querySelector(".replygenius-gmail-button")) {
                return;
            }

            const button = document.createElement("button");
            button.className = "replygenius-gmail-button";
            button.type = "button";
            button.textContent = "✦ ReplyGenius";

            Object.assign(button.style, {
                marginRight: "10px",
                padding: "8px 12px",
                background: "#673ab7",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: "bold"
            });

            button.addEventListener("click", () => {
                currentEmail = getEmail();
                panel.style.display = "block";

                if (!currentEmail) {
                    get("rg-status").textContent =
                        "Please open the email you want to reply to.";
                } else {
                    get("rg-status").textContent =
                        "Email ready for ReplyGenius.";
                }
            });

            parent.insertBefore(button, sendButton);
        });
    }

    const observer = new MutationObserver(() => {
        addReplyGeniusButton();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    addReplyGeniusButton();
})();


const chat = document.getElementById("chat");
const messageInput = document.getElementById("message-input");
const chatForm = document.getElementById("chat-form");
const sendButton = document.getElementById("send-btn");
const welcomeMessage = document.getElementById("welcome");

const CHAT_ENDPOINT = "/chat";

// Get current time
function getTime() {
    return new Intl.DateTimeFormat([], {
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date());
}

// Scroll to latest message
function scrollToLatest() {
    chat.scrollTop = chat.scrollHeight;
}

// Display messages
function addMessage(text, sender, extraClass = "") {

    if (welcomeMessage && welcomeMessage.isConnected) {
        welcomeMessage.remove();
    }

    const row = document.createElement("div");
    row.className = `message-row ${sender} ${extraClass}`.trim();

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    bubble.textContent = text;

    const time = document.createElement("span");
    time.className = "message-time";
    time.textContent = getTime();

    bubble.appendChild(time);
    row.appendChild(bubble);

    chat.appendChild(row);

    scrollToLatest();

    return row;
}

// AI typing indicator
function showTyping() {

    if (welcomeMessage && welcomeMessage.isConnected) {
        welcomeMessage.remove();
    }

    const row = document.createElement("div");
    row.className = "message-row bot typing";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = "AI is typing...";

    row.appendChild(bubble);
    chat.appendChild(row);

    scrollToLatest();

    return row;
}

// Connect to Flask and Gemini API
async function getBotReply(message) {

    const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            message: message
        })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to connect to Gemini.");
    }

    if (!data.reply) {
        throw new Error("Gemini returned an empty response.");
    }

    return data.reply;
}

// Send user message
async function sendMessage() {

    const message = messageInput.value.trim();

    if (message === "" || sendButton.disabled) {
        return;
    }

    // Display user message
    addMessage(message, "user");

    // Clear input
    messageInput.value = "";

    // Disable input while waiting
    sendButton.disabled = true;
    messageInput.disabled = true;

    // Show typing indicator
    const typingRow = showTyping();

    try {

        // Get Gemini response
        const reply = await getBotReply(message);

        // Remove typing indicator
        typingRow.remove();

        // Display AI response
        addMessage(reply, "bot");

    } catch (error) {

        // Remove typing indicator
        typingRow.remove();

        // Display error
        addMessage(
            "Sorry! Something went wrong. " + error.message,
            "bot"
        );

        console.error("Chat error:", error);

    } finally {

        // Enable input again
        sendButton.disabled = false;
        messageInput.disabled = false;
        messageInput.focus();
    }
}

// Handle Send button and Enter key
chatForm.addEventListener("submit", function(event) {

    event.preventDefault();

    sendMessage();

});

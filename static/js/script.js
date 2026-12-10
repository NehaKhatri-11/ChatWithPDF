
// ==========================================
// ChatWithPDF - Multiple PDF Support
// ==========================================


// ==========================================
// 1. HTML Elements
// ==========================================

const pdfFile = document.getElementById("pdfFile");
const pdfList = document.getElementById("pdfList");
const selectedFile = document.getElementById("selectedFile");

const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");

const uploadScreen = document.getElementById("uploadScreen");
const chatScreen = document.getElementById("chatScreen");

const pdfViewer = document.getElementById("pdfViewer");
const pdfName = document.getElementById("pdfName");

const chatMessages = document.getElementById("chatMessages");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");


// ==========================================
// 2. Global Variables
// ==========================================

let selectedFiles = [];
let currentSessionId = null;
let currentPdfUrls = [];


// ==========================================
// 3. Select and Add PDF Files
// ==========================================

pdfFile.addEventListener("change", () => {

    const newFiles = Array.from(pdfFile.files);

    for (const file of newFiles) {

        // Validate PDF
        if (
            file.type !== "application/pdf" &&
            !file.name.toLowerCase().endsWith(".pdf")
        ) {

            alert(`${file.name} is not a valid PDF.`);
            continue;

        }

        // Prevent duplicate files
        const alreadyExists = selectedFiles.some(existingFile =>

            existingFile.name === file.name &&
            existingFile.size === file.size &&
            existingFile.lastModified === file.lastModified

        );

        if (!alreadyExists) {

            selectedFiles.push(file);

        }

    }

    // Clear input to allow selecting the same file again
    pdfFile.value = "";

    // Refresh selected PDF list
    updateSelectedFiles();

});


// ==========================================
// 4. Display Selected PDFs with Remove Button
// ==========================================

function updateSelectedFiles() {

    // Clear previous list
    selectedFile.innerHTML = "";

    if (selectedFiles.length === 0) {

        selectedFile.textContent = "No files selected";
        return;

    }

    selectedFiles.forEach((file, index) => {

        // Create file row
        const fileRow = document.createElement("div");

        fileRow.className =
            "flex items-center justify-between gap-3 bg-white border rounded-lg p-3 mb-2";

        // PDF filename
        const fileName = document.createElement("span");

        fileName.className =
            "text-sm text-slate-700 truncate flex-1";

        fileName.textContent = `📄 ${file.name}`;

        // Remove button
        const removeBtn = document.createElement("button");

        removeBtn.type = "button";
        removeBtn.textContent = "×";

        removeBtn.title = "Remove PDF";

        removeBtn.className =
            "text-red-500 hover:text-white hover:bg-red-500 border border-red-300 rounded-full w-7 h-7 flex items-center justify-center font-bold text-lg transition flex-shrink-0";

        // Remove selected PDF
        removeBtn.addEventListener("click", (event) => {

            event.preventDefault();
            event.stopPropagation();

            selectedFiles.splice(index, 1);

            updateSelectedFiles();

        });

        fileRow.appendChild(fileName);
        fileRow.appendChild(removeBtn);

        selectedFile.appendChild(fileRow);

    });

}


// ==========================================
// 5. Upload All Selected PDFs
// ==========================================

uploadBtn.addEventListener("click", async () => {

    if (selectedFiles.length === 0) {

        uploadStatus.textContent =
            "Please select at least one PDF.";

        uploadStatus.className =
            "mt-4 text-sm text-red-600";

        return;

    }

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";

    uploadStatus.textContent =
        "Processing your PDFs...";

    uploadStatus.className =
        "mt-4 text-sm text-blue-600";


    try {

        // Create FormData
        const formData = new FormData();

        // Append remaining selected PDFs
        for (const file of selectedFiles) {

            formData.append("files", file);

        }

        // Send PDFs to FastAPI
        const response = await fetch("/upload/", {

            method: "POST",
            body: formData

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "PDF upload failed."
            );

        }

        // Store session ID
        currentSessionId = data.session_id;


        // Display uploaded PDF names
        pdfName.textContent = data.documents
            .map(document => document.filename)
            .join(", ");


        // ==================================
        // Create PDF List and Previews
        // ==================================

        // Revoke old preview URLs
        currentPdfUrls.forEach(url => {

            URL.revokeObjectURL(url);

        });

        currentPdfUrls = [];

        pdfList.innerHTML = "";


        selectedFiles.forEach((file, index) => {

            // Create PDF preview URL
            const pdfUrl = URL.createObjectURL(file);

            currentPdfUrls.push(pdfUrl);

            // Create PDF button
            const button = document.createElement("button");

            button.type = "button";

            button.className =
                "w-full text-left p-3 rounded-lg bg-white border hover:bg-blue-50 transition text-sm font-medium";

            button.textContent = `📄 ${file.name}`;


            // Open selected PDF
            button.addEventListener("click", () => {

                pdfViewer.src = pdfUrl;

                pdfName.textContent = file.name;

                // Remove previous selection styling
                pdfList.querySelectorAll("button").forEach(btn => {

                    btn.classList.remove(
                        "border-blue-500",
                        "bg-blue-50"
                    );

                });

                // Highlight selected PDF
                button.classList.add(
                    "border-blue-500",
                    "bg-blue-50"
                );

            });


            pdfList.appendChild(button);


            // Open first PDF by default
            if (index === 0) {

                pdfViewer.src = pdfUrl;

                pdfName.textContent = file.name;

                button.classList.add(
                    "border-blue-500",
                    "bg-blue-50"
                );

            }

        });


        // ==================================
        // Switch to Chat Workspace
        // ==================================

        uploadScreen.style.display = "none";

        chatScreen.classList.remove("hidden");
        chatScreen.style.display = "flex";


        // Log upload information
        console.log("PDFs uploaded successfully!");

        console.log("Session ID:", currentSessionId);

        console.log("Documents:", data.documents);


    } catch (error) {

        uploadStatus.textContent = error.message;

        uploadStatus.className =
            "mt-4 text-sm text-red-600";

    } finally {

        uploadBtn.disabled = false;

        uploadBtn.textContent = "Upload and Chat";

    }

});


// ==========================================
// 6. Add Chat Message
// ==========================================

function addMessage(message, sender) {

    const messageDiv = document.createElement("div");

    if (sender === "user") {

        messageDiv.className =
            "bg-blue-600 text-white p-4 rounded-xl max-w-[85%] ml-auto text-sm whitespace-pre-wrap break-words";

    } else {

        messageDiv.className =
            "bg-slate-100 text-slate-800 p-4 rounded-xl max-w-[85%] text-sm whitespace-pre-wrap break-words";

    }

    messageDiv.textContent = message;

    chatMessages.appendChild(messageDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageDiv;

}


// ==========================================
// Text-to-Speech (TTS)
// ==========================================

let currentAudio = null;
let currentAudioButton = null;
let currentAudioUrl = null;


// Speaker SVG icon
const speakerIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="19" height="19"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
</svg>`;

// Pause SVG icon
const pauseIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="19" height="19"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round">
    <rect x="6" y="4" width="4" height="16" rx="1"/>
    <rect x="14" y="4" width="4" height="16" rx="1"/>
</svg>`;


function resetAudioButton(button) {
    if (!button) return;

    button.innerHTML = speakerIcon;
    button.title = "Listen to response";
}


function addSpeechButton(messageDiv, messageText) {

    const speakerBtn = document.createElement("button");

    speakerBtn.type = "button";
    speakerBtn.innerHTML = speakerIcon;
    speakerBtn.title = "Listen to response";

    // Minimal speaker icon styling
    speakerBtn.className =
        "mt-1 ml-2 p-1 text-slate-500 hover:text-blue-600 transition cursor-pointer";

    speakerBtn.addEventListener("click", async () => {

        // Pause or resume current audio
        if (currentAudio && currentAudioButton === speakerBtn) {

            if (currentAudio.paused) {
                await currentAudio.play();
                speakerBtn.innerHTML = pauseIcon;
                speakerBtn.title = "Pause audio";
            } else {
                currentAudio.pause();
                speakerBtn.innerHTML = speakerIcon;
                speakerBtn.title = "Resume audio";
            }

            return;
        }

        // Stop previous audio
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        }

        resetAudioButton(currentAudioButton);

        if (currentAudioUrl) {
            URL.revokeObjectURL(currentAudioUrl);
            currentAudioUrl = null;
        }

        speakerBtn.disabled = true;
        speakerBtn.style.opacity = "0.5";

        try {

            const response = await fetch("/tts/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    text: messageText
                })
            });

            if (!response.ok) {
                throw new Error("Speech generation failed.");
            }

            const audioBlob = await response.blob();

            currentAudioUrl = URL.createObjectURL(audioBlob);
            currentAudio = new Audio(currentAudioUrl);
            currentAudioButton = speakerBtn;

            currentAudio.onended = () => {

                resetAudioButton(speakerBtn);

                URL.revokeObjectURL(currentAudioUrl);

                currentAudio = null;
                currentAudioButton = null;
                currentAudioUrl = null;

            };

            await currentAudio.play();

            speakerBtn.innerHTML = pauseIcon;
            speakerBtn.title = "Pause audio";

        } catch (error) {

            console.error("TTS Error:", error);

            resetAudioButton(speakerBtn);

            if (currentAudioUrl) {
                URL.revokeObjectURL(currentAudioUrl);
                currentAudioUrl = null;
            }

            currentAudio = null;
            currentAudioButton = null;

        } finally {

            speakerBtn.disabled = false;
            speakerBtn.style.opacity = "1";

        }

    });

    // Place speaker icon BELOW the response bubble
    messageDiv.insertAdjacentElement("afterend", speakerBtn);

}

// ==========================================
// 7. Create Animated Thinking Indicator
// ==========================================

function showThinkingIndicator(container) {

    const wrapper = document.createElement("div");

    wrapper.className =
        "flex items-center gap-3";

    const text = document.createElement("span");

    text.textContent = "Thinking";

    text.className =
        "text-sm font-medium text-slate-600";

    const dots = document.createElement("div");

    dots.className = "flex items-center gap-1";

    for (let i = 0; i < 3; i++) {

        const dot = document.createElement("span");

        dot.className =
            "w-2 h-2 bg-blue-500 rounded-full animate-bounce";

        dot.style.animationDelay = `${i * 0.2}s`;

        dots.appendChild(dot);

    }

    wrapper.appendChild(text);
    wrapper.appendChild(dots);

    container.appendChild(wrapper);

    chatMessages.scrollTop = chatMessages.scrollHeight;

}


// ==========================================
// 8. Send Question to Backend
// ==========================================

async function sendQuestion() {

    const question = questionInput.value.trim();

    if (!question) {
        return;
    }

    if (!currentSessionId) {

        alert("Please upload PDFs first.");
        return;

    }

    // Display user question
    addMessage(question, "user");

    questionInput.value = "";

    // Create bot message container
    const botMessage = addMessage("", "bot");

    // Show animated thinking indicator
    showThinkingIndicator(botMessage);

    sendBtn.disabled = true;

    questionInput.disabled = true;

    sendBtn.textContent = "Thinking...";


    try {

        // Send question and session ID
        const response = await fetch("/chat/", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                question: question,
                session_id: currentSessionId

            })

        });


        if (!response.ok) {

            const errorData = await response.json();

            throw new Error(
                errorData.detail || "Unable to get an answer."
            );

        }


        if (!response.body) {

            throw new Error(
                "Streaming response is not available."
            );

        }


        // ==================================
        // Read Streaming Response
        // ==================================

        const reader = response.body.getReader();

        const decoder = new TextDecoder();

        let answer = "";

        let firstChunkReceived = false;


        while (true) {

            const { done, value } = await reader.read();

            if (done) {
                break;
            }

            const chunk = decoder.decode(value, {
                stream: true
            });

            if (!chunk) {
                continue;
            }


            // Remove thinking indicator
            // when first answer chunk arrives
            if (!firstChunkReceived) {

                botMessage.innerHTML = "";

                firstChunkReceived = true;

            }


            // Add incoming text
            answer += chunk;

            // Display streamed answer
            botMessage.textContent = answer;

            chatMessages.scrollTop =
                chatMessages.scrollHeight;

        }


        // Flush remaining decoder content
        const remainingText = decoder.decode();

        if (remainingText) {

            if (!firstChunkReceived) {

                botMessage.innerHTML = "";

                firstChunkReceived = true;

            }

            answer += remainingText;

        }


        botMessage.textContent =
            answer || "No response received.";


        // Add Text-to-Speech button after AI response
        if (answer.trim()) {
        addSpeechButton(botMessage, answer.trim());
    }

    } catch (error) {

        botMessage.textContent =
            "Error: " + error.message;

        botMessage.classList.add("text-red-600");

    } finally {

        sendBtn.disabled = false;

        questionInput.disabled = false;

        sendBtn.textContent = "Send";

        questionInput.focus();

    }

}


// ==========================================
// 9. Send Button Click
// ==========================================

sendBtn.addEventListener("click", sendQuestion);


// ==========================================
// 10. Press Enter to Send
// ==========================================

questionInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendQuestion();

    }

});



// ==========================================
// 11. Speech-to-Text (STT)
// ==========================================

// Get HTML elements
const micBtn = document.getElementById("micBtn");
const speechStatus = document.getElementById("speechStatus");

// Microphone SVG icon
const micIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="22" height="22"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <rect x="9" y="2" width="6" height="12" rx="3"/>
    <path d="M5 10v2a7 7 0 0 0 14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="22"/>
    <line x1="8" y1="22" x2="16" y2="22"/>
</svg>`;

// Stop SVG icon
const stopIcon = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="22" height="22"
     viewBox="0 0 24 24"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="2"/>
</svg>`;

// Browser speech recognition support
const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;
let speechBaseText = "";

// Set initial microphone icon
micBtn.innerHTML = micIcon;

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    // When microphone starts
    recognition.onstart = () => {

        isListening = true;

        // Show red recording button
        micBtn.innerHTML = stopIcon;

        micBtn.classList.remove(
            "text-slate-500",
            "hover:text-blue-600"
        );

        micBtn.classList.add(
        "bg-slate-800",
        "text-white",
        "hover:bg-slate-700",
        "rounded-full",
        "p-2"
    );

        speechStatus.textContent = "Listening... Speak now.";
    };

    // When speech is recognized
    recognition.onresult = (event) => {

        let finalTranscript = "";
        let interimTranscript = "";

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const transcript = event.results[i][0].transcript;

            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        questionInput.value =
            speechBaseText +
            finalTranscript +
            interimTranscript;

        if (finalTranscript) {

            speechBaseText =
                questionInput.value.trim() + " ";


        }
    };

    // When microphone stops
    recognition.onend = () => {

        isListening = false;

        // Restore original microphone icon
        micBtn.innerHTML = micIcon;

        // Restore original button styling
        micBtn.classList.remove(
        "bg-slate-800",
        "text-white",
        "hover:bg-slate-700",
        "rounded-full",
        "p-2"
    );
        micBtn.classList.add(
            "text-slate-500",
            "hover:text-blue-600"
        );

        // Hide status message when recording stops
        speechStatus.textContent="";
    };

    // Handle errors
    recognition.onerror = (event) => {

        console.error("Speech Recognition Error:", event.error);

        if (event.error === "not-allowed") {

            speechStatus.textContent =
                "Microphone permission denied. Please allow microphone access.";

        } else if (event.error === "no-speech") {

            speechStatus.textContent =
                "No speech detected. Please try again.";

        } else {

            speechStatus.textContent =
                "Speech recognition error: " + event.error;
        }
    };

    // Microphone button click
    micBtn.addEventListener("click", () => {

        if (isListening) {

            recognition.stop();

        } else {

            speechBaseText = questionInput.value.trim();

            if (speechBaseText) {
                speechBaseText += " ";
            }

            try {

                recognition.start();

            } catch (error) {

                speechStatus.textContent =
                    "Unable to start microphone. Please try again.";
            }
        }
    });

} else {

    micBtn.disabled = true;

    micBtn.title = "Speech recognition is not supported";

    speechStatus.textContent =
        "Your browser does not support speech recognition. Try Chrome or Edge.";
}

let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let chatHistory = []; // Store {role: 'user'|'model', content: string}

// Initialize with welcome message
document.addEventListener('DOMContentLoaded', () => {
  // Load saved language from landing page (for chat messages only, not UI)
  const savedLang = localStorage.getItem('preferredLanguage') || 'en';
  const langSelect = document.getElementById('language-select');
  if (langSelect) {
    langSelect.value = savedLang;
  }

  // Add welcome message (always in English)
  addMessage("Hello! I'm your AI Data Analyst. Ask me about your <b>Orders</b> data.", "bot", false, true);
});

// 1. Fetch Deepgram Key (Ephemeral/Proxy in production, Env key here)
async function getDeepgramKey() {
  try {
    const res = await fetch("/api/deepgram-token");
    const data = await res.json();
    return data.key;
  } catch (err) {
    console.error("Failed to get Deepgram key", err);
    return null;
  }
}

// 2. Chat Logic
async function askQuestion(overrideText = null, isVoice = false) {
  const input = document.getElementById("questionInput");
  const chatBox = document.getElementById("chat-box");
  const question = overrideText || input.value.trim();

  if (!question) return;

  // Add User Message
  addMessage(question, "user");
  input.value = "";

  // Loading indicator...
  const loadingId = addMessage("Thinking...", "bot", true);

  try {
    const lang = document.getElementById("language-select").value;

    // Prepare history (limit to last 10 items)
    const historyContext = chatHistory.slice(-10);

    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, language: lang, history: historyContext }),
    });

    const data = await response.json();

    // Generate Audio for the final answer (Text or SQL-result)
    // Generate Audio for the final answer (Text or SQL-result)
    // Update History
    chatHistory.push({ role: "user", content: data.englishQuestion || data.question || question }); // Use English Question
    if (data.answer) {
      // If we have an englishAnswer (from backend) use it, otherwise use the display answer (fallback)
      chatHistory.push({ role: "model", content: data.englishAnswer || data.answer });
    }

    // Remove loading
    const loadingElem = document.getElementById(loadingId);
    if (loadingElem) loadingElem.remove();

    // Show Answer
    let botHTML = "";
    if (data.answer) {
      botHTML += `<div>${data.answer}</div>`;
    }
    if (!botHTML) botHTML = "I didn't get that.";

    addMessage(botHTML, "bot", false, true); // true = interpret HTML

    // Play Audio logic (Only if input was from Voice)
    if (data.audio && isVoice) {
      playAudio(data.audio);
    }

  } catch (err) {
    console.error(err);
    const loadingElem = document.getElementById(loadingId);
    if (loadingElem) loadingElem.remove();
    addMessage("Error connecting to server.", "bot");
  }
}

// Helper: Add message to chat
function addMessage(text, sender, isLoading = false, isHTML = false) {
  const chatBox = document.getElementById("chat-box");

  // Create message wrapper
  const wrapper = document.createElement("div");
  wrapper.classList.add("message-wrapper", sender);
  if (isLoading) wrapper.id = "msg-" + Date.now();

  // Create avatar
  const avatar = document.createElement("div");
  avatar.classList.add("avatar", sender);
  if (sender === "bot") {
    const avatarImg = document.createElement("img");
    avatarImg.src = "assets/bot.svg";
    avatarImg.alt = "AI Assistant";
    avatar.appendChild(avatarImg);
  }

  // Create message content container
  const contentContainer = document.createElement("div");
  contentContainer.style.flex = "1";

  // Create message bubble
  const message = document.createElement("div");
  message.classList.add("message", sender);
  if (isLoading) {
    message.classList.add("loading");
    message.innerHTML = `<span>Analyzing</span><div class="typing-indicator"><span></span><span></span><span></span></div>`;
  } else {
    if (isHTML) message.innerHTML = text;
    else message.innerText = text;
  }

  contentContainer.appendChild(message);

  // Add timestamp for non-loading messages
  if (!isLoading) {
    const time = document.createElement("div");
    time.classList.add("message-time");
    time.innerText = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    contentContainer.appendChild(time);
  }

  // Assemble wrapper
  wrapper.appendChild(avatar);
  wrapper.appendChild(contentContainer);

  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;
  return wrapper.id;
}

// Helper: Play Audio
function playAudio(audioData) {
  if (!audioData) return;
  console.log("🎵 Playing audio...", audioData.substring(0, 50) + "...");

  let src = "";
  if (audioData.startsWith("http")) {
    src = audioData;
  } else {
    src = "data:audio/mp3;base64," + audioData;
  }

  const audio = new Audio(src);
  audio.play().catch(e => console.error("❌ Audio play failed", e));
}

// 3. Voice Logic
async function toggleVoice() {
  if (isRecording) {
    stopVoice();
  } else {
    startVoice();
  }
}

async function startVoice() {
  const micBtn = document.getElementById("mic-btn");
  audioChunks = [];

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.start();
    isRecording = true;
    micBtn.classList.add("recording");
    micBtn.innerHTML = '<img src="assets/mic.svg" alt="" /><span class="btn-text">Stop</span>';

    mediaRecorder.ondataavailable = (event) => {
      audioChunks.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
      await sendAudioToDeepgram(audioBlob);
    };

  } catch (err) {
    console.error("Mic error:", err);
    alert("Microphone access denied.");
  }
}

function stopVoice() {
  if (mediaRecorder && isRecording) {
    mediaRecorder.stop();
    isRecording = false;
    const micBtn = document.getElementById("mic-btn");
    micBtn.classList.remove("recording");
    micBtn.innerHTML = '<img src="assets/mic.svg" alt="" /><span class="btn-text">Speak</span>';
  }
}

async function sendAudioToDeepgram(audioBlob) {
  const key = await getDeepgramKey();
  if (!key) {
    addMessage("Error: No key for voice.", "bot");
    return;
  }

  const loadingId = addMessage("Listening...", "bot", true); // Temporary status

  try {
    const lang = document.getElementById("language-select").value;
    const response = await fetch(`https://api.deepgram.com/v1/listen?model=nova-2&language=${lang}`, {
      method: "POST",
      headers: {
        "Authorization": `Token ${key}`,
        "Content-Type": "audio/webm",
      },
      body: audioBlob,
    });

    const data = await response.json();
    const transcript = data.results?.channels[0]?.alternatives[0]?.transcript;

    // Remove "Listening..." message by ID
    const loadingElem = document.getElementById(loadingId);
    if (loadingElem) loadingElem.remove();

    if (transcript) {
      // Automatically ask
      askQuestion(transcript, true);
    } else {
      addMessage("No speech detected.", "bot");
    }

  } catch (err) {
    console.error("Deepgram error:", err);
    addMessage("Voice processing failed.", "bot");
  }
}

// Allow Enter key to send
document.getElementById("questionInput").addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    askQuestion();
  }
});

// Language switcher
document.getElementById("language-select").addEventListener("change", async function (e) {
  await i18n.loadLanguage(e.target.value);
  console.log(`Language switched to: ${e.target.value}`);
});

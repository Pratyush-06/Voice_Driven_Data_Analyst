async function askQuestion() {
  const input = document.getElementById("questionInput");
  const chatBox = document.getElementById("chat-box");

  const question = input.value.trim();
  if (!question) return;

  // Show user message
  chatBox.innerHTML += `
    <div class="message user">You: ${question}</div>
  `;
  input.value = "";

  try {
    const response = await fetch("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    const data = await response.json();
    console.log("FRONTEND RECEIVED:", data);

    let botHTML = "";

    // ✅ ALWAYS prefer answer
    if (data.answer) {
      botHTML += `<div>${data.answer}</div>`;
    }

    // ✅ Show data table if rows exist
    if (data.rows && data.rows.length > 0) {
      botHTML += `<pre>${JSON.stringify(data.rows, null, 2)}</pre>`;
    }

    // ✅ Final fallback (very rare)
    if (!botHTML) {
      botHTML = "I couldn’t understand that. Try another question.";
    }

    chatBox.innerHTML += `
      <div class="message bot">Bot: ${botHTML}</div>
    `;

    chatBox.scrollTop = chatBox.scrollHeight;

  } catch (err) {
    chatBox.innerHTML += `
      <div class="message bot">Bot: Server error. Try again.</div>
    `;
  }
}
let mediaRecorder;
let audioChunks = [];

async function startVoice() {
  audioChunks = [];

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  mediaRecorder = new MediaRecorder(stream);

  mediaRecorder.start();
  console.log("🎙 Recording started");

  mediaRecorder.ondataavailable = (event) => {
    audioChunks.push(event.data);
  };

  mediaRecorder.onstop = async () => {
    console.log("🎙 Recording stopped");

    const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
    sendAudioToDeepgram(audioBlob);
  };

  // Auto-stop after 5 seconds
  setTimeout(() => {
    mediaRecorder.stop();
  }, 5000);
}
async function sendAudioToDeepgram(audioBlob) {
  const response = await fetch(
    "https://api.deepgram.com/v1/listen?model=nova-2&language=en",
    {
      method: "POST",
      headers: {
        "Authorization": "Token YOUR_DEEPGRAM_API_KEY",
        "Content-Type": "audio/webm",
      },
      body: audioBlob,
    }
  );

  const data = await response.json();
  console.log("🎧 Deepgram response:", data);

  const transcript =
    data.results?.channels[0]?.alternatives[0]?.transcript;

  if (transcript) {
    document.getElementById("questionInput").value = transcript;
    askQuestion(); // 🔥 reuse your existing text flow
  }
}

import axios from "axios";

export async function generateSpeech(text) {
    try {
        const response = await axios.post(
            "https://api.murf.ai/v1/speech/generate",
            {
                voiceId: process.env.MURF_VOICE_ID || "en-US-ken", // Default to Ken if not set
                style: "Promo",
                text: text,
                rate: 0,
                pitch: 0,
                sampleRate: 48000,
                format: "MP3",
                encodeAsBase64: true, // Get base64 directly to send to frontend
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "api-key": process.env.MURF_API_KEY,
                },
            }
        );

        return response.data;
    } catch (error) {
        console.error("Murf TTS Error:", error.response?.data || error.message);
        return null; // Fail gracefully
    }
}

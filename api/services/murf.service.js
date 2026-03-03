import axios from "axios";

export async function generateSpeech(text, voiceId = "en-US-ken") {
    try {
        const response = await axios.post(
            "https://api.murf.ai/v1/speech/generate",
            {
                voiceId: voiceId,
                style: "Promo",
                text: text,
                rate: 0,
                pitch: 0,
                sampleRate: 48000,
                format: "MP3",
                encodeAsBase64: true,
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
        return null;
    }
}

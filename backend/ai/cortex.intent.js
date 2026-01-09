import { executeQuery } from "../services/snowflake.service.js";

/**
 * AI response generator (TEXT or SQL)
 */
export async function generateAIResponse(question) {
  const prompt = `
You are a Snowflake data assistant.

Rules:
- If the user greets (hi, hello, hey), reply with a friendly sentence.
- If the question needs data, generate ONLY valid Snowflake SQL.
- No markdown. No explanations.

Table: ORDERS
Columns:
O_ORDERKEY, O_CUSTKEY, O_ORDERDATE, O_TOTALPRICE, O_ORDERSTATUS

User question: "${question}"
`;

  const cortexSQL = `
SELECT snowflake.cortex.complete(
  'llama3-70b',
  '${prompt.replace(/'/g, "''")}'
) AS RESPONSE;
`;

  const rows = await executeQuery(cortexSQL);
  const response = rows[0]?.RESPONSE;

  console.log("🧠 Cortex raw response:\n", response);

  if (!response) {
    return { type: "text", text: "I couldn’t understand that." };
  }

  const lower = response.toLowerCase();

  // SQL detected
  if (lower.includes("select")) {
    const sql = response
      .substring(lower.indexOf("select"))
      .trim();
    return { type: "sql", sql };
  }

  // Otherwise treat as text
  const textResponse = response.trim();

  // Generate Audio
  let audioData = null;
  try {
    console.log("🔊 Generating TTS for:", textResponse);
    const { generateSpeech } = await import("../services/murf.service.js");
    const speechResult = await generateSpeech(textResponse);

    console.log("🔊 Murf Result keys:", Object.keys(speechResult || {}));

    if (speechResult?.encodedAudio) {
      audioData = speechResult.encodedAudio;
    } else if (speechResult?.audioFile) {
      audioData = speechResult.audioFile;
    }
  } catch (e) {
    console.error("❌ TTS generation failed:", e.message);
  }

  return {
    type: "text",
    text: textResponse,
    audio: audioData
  };
}
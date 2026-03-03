import { executeQuery } from "../services/snowflake.service.js";

/**
 * AI response generator (TEXT or SQL)
 */
export async function generateAIResponse(question, language = 'en', history = []) {
  let englishQuestion = question;

  // 1. INPUT: Translate to English if needed
  if (language !== 'en') {
    const translateSQL = `
      SELECT SNOWFLAKE.CORTEX.TRANSLATE(
        '${question.replace(/'/g, "''")}',
        '${language}',
        'en'
      ) AS TRANSLATED;
    `;
    const rows = await executeQuery(translateSQL);
    if (rows[0]?.TRANSLATED) {
      englishQuestion = rows[0].TRANSLATED;
      console.log(`🌐 Translated [${language}->en]: "${question}" -> "${englishQuestion}"`);
    }
  }

  // Format History
  let historyText = "";
  if (history && history.length > 0) {
    historyText = history.map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join("\n");
    historyText += "\n";
  }

  const prompt = `
You are a Snowflake data assistant.

Rules:
- If the user greets (hi, hello, hey), reply with a friendly sentence.
- If the question needs data, generate ONLY valid Snowflake SQL.
- No markdown. No explanations.
- Use the provided conversation history to understand context (e.g. "it", "that", "previous").

Table: ORDERS
Columns:
O_ORDERKEY, O_CUSTKEY, O_ORDERDATE, O_TOTALPRICE, O_ORDERSTATUS

IMPORTANT DATA CONTEXT:
- This is sample TPC-H data from the 1990s (1992-1998).
- O_ORDERDATE ranges from 1992 to 1998.
- When user asks for "recent", "last year", "this year", or "previous month", use dates from 1995-1998 range.
- Do NOT use current dates (2023, 2024, 2025, 2026) - the data is historical.

History:
${historyText}

User question: "${englishQuestion}"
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
    // Return SQL immediately (Caller handles execution and result generation)
    return { type: "sql", sql, language, englishQuestion };
  }

  // Otherwise treat as text
  let textResponse = response.trim();
  const englishAnswer = textResponse; // Store original English answer

  // 2. OUTPUT: Translate back to target language if needed
  if (language !== 'en') {
    const translateBackSQL = `
      SELECT SNOWFLAKE.CORTEX.TRANSLATE(
        '${textResponse.replace(/'/g, "''")}',
        'en',
        '${language}'
      ) AS TRANSLATED;
    `;
    const transRows = await executeQuery(translateBackSQL);
    if (transRows[0]?.TRANSLATED) {
      textResponse = transRows[0].TRANSLATED;
      console.log(`🌐 Translated back [en->${language}]: "${textResponse}"`);
    }
  }

  // Generate Audio
  let audioData = null;
  try {
    console.log("Generating TTS for:", textResponse);
    const { generateSpeech } = await import("../services/murf.service.js");

    // Select Voice ID based on language
    const voiceMap = {
      'en': 'en-US-ken',
      'es': 'es-MX-Carlos',
      'fr': 'fr-FR-Josephine',
      'de': 'de-DE-Jan',
      'it': 'it-IT-Valerio',
      'ja': 'ja-JP-Sakura',
      'hi': 'hi-IN-Kabir'
    };
    const voiceId = voiceMap[language] || 'en-US-ken';

    const speechResult = await generateSpeech(textResponse, voiceId);

    console.log("Murf Result keys:", Object.keys(speechResult || {}));

    if (speechResult?.encodedAudio) {
      audioData = speechResult.encodedAudio;
    } else if (speechResult?.audioFile) {
      audioData = speechResult.audioFile;
    }
  } catch (e) {
    console.error("TTS generation failed:", e.message);
  }

  return {
    type: "text",
    text: textResponse,
    englishQuestion,
    englishAnswer,
    audio: audioData
  };
};

/**
 * Summarize data using Cortex (for Intent Chaining)
 */
export async function summarizeData(question, rows) {
  const dataContext = JSON.stringify(rows).substring(0, 10000); // Limit context size

  const prompt = `
You are a Data Analyst.
User Question: "${question}"
Data Retrieved: ${dataContext}

CONTEXT: This is historical TPC-H sample data from 1992-1998, not current data.

Task: Answer the user's question based on the data. Be concise and natural.
`;

  const cortexSQL = `
    SELECT snowflake.cortex.complete(
      'llama3-70b',
      '${prompt.replace(/'/g, "''")}'
    ) AS RESPONSE;
  `;

  const queryRows = await executeQuery(cortexSQL);
  const response = queryRows[0]?.RESPONSE;
  return response ? response.trim() : "Here is the data.";
}
import express from "express";
import { executeQuery, getOrdersSample } from "../services/snowflake.service.js";
import { generateAIResponse } from "../ai/cortex.intent.js";

const router = express.Router();

// Test route
router.get("/orders", async (req, res) => {
  const data = await getOrdersSample();
  res.json(data);
});

// Chat route
router.post("/ask", async (req, res) => {
  const { question, language = 'en', history = [] } = req.body || {};

  if (!question) {
    return res.json({ answer: "Please ask a question." });
  }

  try {
    // Pass language and history to AI
    const ai = await generateAIResponse(question, language, history);

    // Generate Audio for the final answer (Text or SQL-result)
    let finalAnswer = "";
    let englishAnswer = ai.englishAnswer; // Might be undefined if SQL

    if (ai.type === "text") {
      finalAnswer = ai.text;
    } else {
      // SQL reply
      const rows = await executeQuery(ai.sql);

      // Intent Chaining: Use AI to answer based on data
      const { summarizeData } = await import("../ai/cortex.intent.js");
      englishAnswer = await summarizeData(ai.englishQuestion || question, rows);
      finalAnswer = englishAnswer;

      // Translate SQL answer back if needed
      if (language !== 'en') {
        const translateBackSQL = `
          SELECT SNOWFLAKE.CORTEX.TRANSLATE(
            '${finalAnswer.replace(/'/g, "''")}',
            'en',
            '${language}'
          ) AS TRANSLATED;
        `;
        const transRows = await executeQuery(translateBackSQL);
        if (transRows[0]?.TRANSLATED) {
          finalAnswer = transRows[0].TRANSLATED;
        }
      }
    }

    // Call Murf
    let audioData = null;
    try {
      if (ai.audio) {
        audioData = ai.audio;
      } else {
        console.log("Generating TTS for result:", finalAnswer);
        const { generateSpeech } = await import("../services/murf.service.js");

        // Voice Map (duplicated from intent for now)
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

        const speechResult = await generateSpeech(finalAnswer, voiceId);
        if (speechResult?.encodedAudio) {
          audioData = speechResult.encodedAudio;
        } else if (speechResult?.audioFile) {
          audioData = speechResult.audioFile;
        }
      }
    } catch (e) {
      console.error("TTS Error:", e.message);
    }

    res.json({
      question: ai.englishQuestion || question, // Return English question if translated
      answer: finalAnswer, // Return translated answer for display
      englishAnswer: englishAnswer, // Return English answer for history
      rows: ai.rows || [], // If we had rows from SQL
      audio: audioData
    });

  } catch (err) {
    res.json({
      answer: "Something went wrong.",
      error: err.message,
    });
  }
});

function generateAnswerFromResult(sql, rows) {
  const lowerSQL = sql.toLowerCase();

  if (!rows || rows.length === 0) {
    return "No data found for this query.";
  }

  const firstRow = rows[0];
  const firstValue = Object.values(firstRow)[0];

  // COUNT
  if (lowerSQL.includes("count(")) {
    return `There are ${firstValue} total orders.`;
  }

  // SUM
  if (lowerSQL.includes("sum(")) {
    return `The total order value is ${firstValue}.`;
  }

  // AVG
  if (lowerSQL.includes("avg(")) {
    return `The average order value is ${firstValue}.`;
  }

  // MAX
  if (lowerSQL.includes("max(")) {
    return `The maximum value is ${firstValue}.`;
  }

  // MIN
  if (lowerSQL.includes("min(")) {
    return `The minimum value is ${firstValue}.`;
  }

  // Latest orders
  if (lowerSQL.includes("order by o_orderdate")) {
    return `Here are the latest ${rows.length} orders.`;
  }

  // Default fallback
  return "Here is the result for your query.";
}


export default router;

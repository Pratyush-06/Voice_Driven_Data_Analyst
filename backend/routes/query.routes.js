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
  const { question } = req.body || {};

  if (!question) {
    return res.json({ answer: "Please ask a question." });
  }

  try {
    const ai = await generateAIResponse(question);

    // TEXT reply
    if (ai.type === "text") {
      return res.json({
        question,
        answer: ai.text,
      });
    }

    // SQL reply
    const rows = await executeQuery(ai.sql);

    const answer = generateAnswerFromResult(ai.sql, rows);

    res.json({
      question,
      answer,
      rows,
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

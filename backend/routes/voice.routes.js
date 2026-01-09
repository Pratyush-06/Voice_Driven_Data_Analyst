import express from "express";

const router = express.Router();

router.get("/deepgram-token", async (req, res) => {
    // In a production environment, you should generate a temporary key here
    // using the Deepgram API (POST /v1/projects/:project_id/keys).
    // For this demo, we will send the env key.
    // WARNING: This exposes your main API Key to the client.
    res.json({ key: process.env.DEEPGRAM_API_KEY });
});

export default router;

import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import { transcribeWithGemini } from "./transcribe.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: "50mb" }));

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.post("/transcribe", async (req, res) => {
  try {
    const { audio } = req.body;
    if (!audio) return res.status(400).json({ error: "No audio provided" });

    const transcript = await transcribeWithGemini(audio);
    res.json({ transcript });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Transcription failed" });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Gemini backend running on port ${process.env.PORT}`);
});
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { InferenceClient } from "@huggingface/inference";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ quiet: true });
dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

const app = express();
const PORT = Number(process.env.BACKEND_PORT ?? 8787);
const HF_TOKEN = (process.env.HF_TOKEN ?? "").trim();
const hfClient = HF_TOKEN ? new InferenceClient(HF_TOKEN) : null;

const requestSchema = z.object({
  description: z.string().min(3, "Description is too short").max(600),
  imageBase64: z.string().min(20, "Image payload is missing"),
});

const keywordWeights: Readonly<Record<string, number>> = {
  tree: 1.2,
  trees: 1.2,
  plantation: 1.3,
  solar: 1.4,
  wind: 1.3,
  compost: 1.1,
  recycle: 1.2,
  recycling: 1.2,
  biogas: 1.4,
  organic: 1,
  mangrove: 1.5,
  forest: 1.3,
  water: 1,
  rainwater: 1.1,
  conservation: 1.2,
  clean: 0.8,
  energy: 1,
  emission: 1,
};

function stripBase64Prefix(input: string): string {
  const commaIndex = input.indexOf(",");
  return commaIndex >= 0 ? input.slice(commaIndex + 1) : input;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function scoreKeywords(text: string): number {
  const normalized = text.toLowerCase();
  return Object.entries(keywordWeights).reduce((score, [keyword, weight]) => {
    return normalized.includes(keyword) ? score + weight : score;
  }, 0);
}

function creditsFromScore(score: number): number {
  return Math.round(clamp(score * 35, 15, 300));
}

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, provider: hfClient ? "huggingface" : "fallback" });
});

app.post("/api/analyze", async (request, response) => {
  const parsedInput = requestSchema.safeParse(request.body);

  if (!parsedInput.success) {
    response.status(400).json({
      message: "Invalid request payload",
      details: parsedInput.error.issues,
    });
    return;
  }

  const { description, imageBase64 } = parsedInput.data;

  let caption = description;
  let keywordScoreBoost = 0;

  if (hfClient) {
    try {
      const rawImage = stripBase64Prefix(imageBase64);
      const imageBytes = Buffer.from(rawImage, "base64");
      const imageArrayBuffer = imageBytes.buffer.slice(
        imageBytes.byteOffset,
        imageBytes.byteOffset + imageBytes.byteLength
      );

      const visionResult = await hfClient.imageToText({
        model: "Salesforce/blip-image-captioning-base",
        data: imageArrayBuffer,
      });

      if (visionResult.generated_text && visionResult.generated_text.trim().length > 0) {
        caption = visionResult.generated_text.trim();
        keywordScoreBoost = 1.4;
      }
    } catch {
      // Graceful fallback below.
    }
  }

  const blendedText = `${description} ${caption}`;
  const keywordScore = scoreKeywords(blendedText) + keywordScoreBoost;
  const confidence = clamp(keywordScore / 10, 0.15, 0.98);
  const suggestedCredits = creditsFromScore(keywordScore);
  const isValid = confidence >= 0.35;

  response.json({
    caption,
    suggestedCredits,
    confidence,
    isValid,
  });
});

app.listen(PORT, () => {
  console.log(`[ai-backend] listening on http://localhost:${PORT}`);
});

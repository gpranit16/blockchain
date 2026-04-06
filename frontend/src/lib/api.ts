import type { AnalyzeResponse } from "./types";

interface AnalyzeInput {
  description: string;
  imageBase64: string;
}

export async function analyzeActivity(payload: AnalyzeInput): Promise<AnalyzeResponse> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || "AI analysis request failed");
  }

  return (await response.json()) as AnalyzeResponse;
}


import "server-only";
import OpenAI from "openai";

export function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  return new OpenAI({
    apiKey,
    timeout: 30000,
    maxRetries: 2,
  });
}

export const AI_MODEL =
  process.env.OPENAI_MODEL || "gpt-4.1-mini";

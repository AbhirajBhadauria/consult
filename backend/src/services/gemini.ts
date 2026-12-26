import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const AI_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

type AIRequest = {
  model?: string;
  store?: boolean;
  max_output_tokens?: number;
  instructions?: string;
  input: string;
  text?: {
    format?: {
      type: string;
      name?: string;
      strict?: boolean;
      schema?: Record<string, unknown>;
    };
  };
};

export function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const ai = new GoogleGenAI({ apiKey });

  return {
    responses: {
      async create(options: AIRequest) {
        try {
          const response = await ai.models.generateContent({
            model: AI_MODEL,

            contents: options.input,

            config: {
              systemInstruction: options.instructions,
              responseMimeType: "application/json",
              maxOutputTokens: 4096,
            },
          });

          const output = response.text || "";

          if (!output) {
            throw new Error("Gemini returned an empty response");
          }

          return {
            status: "completed",
            output_text: output,
          };
        } catch (error) {
          console.error(
            "GEMINI ERROR:",
            error instanceof Error ? error.name : "Unknown",
            "STATUS:",
            typeof error === "object" &&
              error !== null &&
              "status" in error
              ? error.status
              : "Unknown"
          );

          throw error;
        }
      },
    },
  };
}
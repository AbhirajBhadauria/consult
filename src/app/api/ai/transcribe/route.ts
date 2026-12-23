
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    {
      error: "Voice transcription is currently unavailable.",
    },
    {
      status: 503,
    }
  );
}

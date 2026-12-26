export async function transcribe() {
  return Response.json(
    {
      error: "Voice transcription is currently unavailable.",
    },
    {
      status: 503,
    }
  );
}

import { z } from "zod";
import { createSupabaseServer } from "../services/supabase.js";
import { getOpenAI } from "../services/openai.js";

const schema = z.object({
  audioBase64: z.string().min(16).max(14_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  mimeType: z.enum(["audio/webm","audio/wav","audio/mpeg","audio/mp4","audio/ogg","audio/x-m4a"]),
  language: z.enum(["en","hi","auto"]).default("auto"),
});
const extensions = {"audio/webm":"webm","audio/wav":"wav","audio/mpeg":"mp3","audio/mp4":"mp4","audio/ogg":"ogg","audio/x-m4a":"m4a"} as const;

export async function transcribe(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const supabase = await createSupabaseServer(authorization);
    const {data:{user},error} = await supabase.auth.getUser(authorization?.slice(7));
    if (error || !user) return Response.json({error:"Please log in first."},{status:401});
    const parsed = schema.safeParse(await request.json().catch(()=>null));
    if (!parsed.success) return Response.json({error:"Provide supported audio (maximum 10 MB)."}, {status:400});
    const {audioBase64,mimeType,language}=parsed.data;
    const audio = Buffer.from(audioBase64,"base64");
    if (audio.length<12 || audio.length>10*1024*1024) return Response.json({error:"Invalid audio size."},{status:400});
    const {data:card}=await supabase.rpc("get_my_seller_card");
    if (!card) return Response.json({error:"Complete your seller profile first."},{status:403});
    const {data:allowed,error:limitError}=await supabase.rpc("consume_ai_request");
    if(limitError || !allowed) return Response.json({error:"AI request unavailable or daily limit reached."},{status:limitError?503:429});
    if(!process.env.OPENAI_API_KEY) return Response.json({error:"Transcription is not configured."},{status:503});
    const file = new File([new Uint8Array(audio)],"recording."+extensions[mimeType],{type:mimeType});
    const result = await getOpenAI().audio.transcriptions.create({
      file,model:process.env.OPENAI_TRANSCRIPTION_MODEL||"gpt-4o-mini-transcribe",
      ...(language!=="auto"?{language}:{}),
    });
    const {data:safe,error:privacyError}=await supabase.rpc("sanitize_my_text",{p_text:result.text.slice(0,10000),p_mode:"masked"});
    if(privacyError || typeof safe!=="string") return Response.json({error:"Privacy pre-check failed."},{status:502});
    return Response.json({text:safe});
  }catch {
    return Response.json({error:"Unable to transcribe this recording."},{status:502});
  }
}

import { z } from "zod";
import { createSupabaseServer } from "../services/supabase.js";
import { mask } from "./mask.controller.js";
const schema=z.object({title:z.string().trim().min(5).max(150),description:z.string().trim().min(10).max(5000),platform:z.string().max(80),topic:z.string().max(80),identity:z.enum(["public","anonymous"]).default("anonymous"),mode:z.enum(["open","masked","very_masked"]).default("masked")});
export async function reviewQuestion(request:Request){
  try{
    const auth=request.headers.get("authorization"),supabase=await createSupabaseServer(auth);
    const {data:{user},error}=await supabase.auth.getUser(auth?.slice(7));
    if(error||!user)return Response.json({error:"Login required."},{status:401});
    const parsed=schema.safeParse(await request.json().catch(()=>null));
    if(!parsed.success)return Response.json({error:"Complete all question fields."},{status:400});
    let {title,description}=parsed.data; let aiApplied=false;
    if(process.env.OPENAI_API_KEY){
      const result=await mask(new Request("http://localhost/api/ai/mask",{method:"POST",headers:{authorization:auth!,"content-type":"application/json"},body:JSON.stringify({title,description,mode:parsed.data.mode})}));
      if(result.ok){
        const payload=await result.json();
        title=payload.title;description=payload.description;aiApplied=true;
      }
    }
    const {data,error:reviewError}=await supabase.rpc("prepare_question_review",{p_title:title,p_description:description,p_platform:parsed.data.platform,p_topic:parsed.data.topic,p_identity:parsed.data.identity,p_privacy:parsed.data.mode});
    if(reviewError)return Response.json({error:reviewError.message},{status:400});
    return Response.json({...data,aiApplied,warning:aiApplied?null:"Rule-based masking only. Carefully review names, supplier details, financial figures, and locations before approving."});
  }catch{return Response.json({error:"Unable to prepare privacy review."},{status:502})}
}

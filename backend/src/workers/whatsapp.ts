import "dotenv/config";
import {createClient} from "@supabase/supabase-js";
import {z} from "zod";

// Run separately from the public API; never set the service key in the frontend.
const schema=z.object({id:z.string().uuid(),number:z.string().regex(/^\+[1-9][0-9]{7,14}$/),type:z.enum(["matched_question","outcome_reminder"]),question_id:z.string().uuid()});
type Job=z.infer<typeof schema>;
async function main(){
 const url=process.env.SUPABASE_URL,serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const token=process.env.WHATSAPP_ACCESS_TOKEN,sender=process.env.WHATSAPP_SENDER_ID,version=process.env.WHATSAPP_GRAPH_VERSION;
 const templates={matched_question:process.env.WHATSAPP_MATCH_TEMPLATE,outcome_reminder:process.env.WHATSAPP_OUTCOME_TEMPLATE};
 if(!url||!serviceKey||!token||!sender||!version||!templates.matched_question||!templates.outcome_reminder){
   console.log("WhatsApp worker disabled: required environment variables are missing.");return;
 }
 if(new URL(url).protocol!=="https:"||!/^\d+$/.test(sender)||!/^v\d+\.\d+$/.test(version))throw Error("Invalid worker configuration");
 const client=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {data,error}=await client.rpc("claim_whatsapp_jobs",{p_limit:10});
 if(error)throw Error("Unable to claim jobs");
 const jobs=z.array(schema).parse(data);
 let accepted=0;
 for(const job of jobs){
   let success=false,reason="Provider delivery request failed";
   try{
     // Approved templates are generic: no private question text or seller context leaves Consult.
     const response=await fetch("https://graph.facebook.com/"+version+"/"+sender+"/messages",{
       method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},
       body:JSON.stringify({messaging_product:"whatsapp",to:job.number.slice(1),type:"template",template:{name:templates[job.type],language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||"en"}}}),
       redirect:"error",signal:AbortSignal.timeout(15000),
     });
     success=response.ok;reason=success?"":"Provider HTTP "+response.status;
   }catch{/* retry; do not log number, token, or upstream payload */}
   const {error:markError}=await client.rpc("finish_whatsapp_job",{p_id:job.id,p_success:success,p_error:reason||null});
   if(markError)throw Error("Unable to mark job result");
   if(success)accepted++;
 }
 console.log("WhatsApp jobs processed:",jobs.length,"accepted by provider:",accepted);
}
main().catch(()=>{console.error("WhatsApp worker failed");process.exitCode=1});

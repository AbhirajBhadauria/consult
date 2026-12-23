import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createSupabaseServer } from "../services/supabase.js";

const uploadSchema=z.object({imageBase64:z.string().min(16).max(7_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),mimeType:z.enum(["image/png","image/jpeg","image/webp"])});
const evidenceSchema=z.object({objectPath:z.string().min(40).max(180).regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(png|jpg|webp)$/i)});
const bucket="seller-verification";
function validImage(b:Buffer,mime:string){
  if(b.length<12 || b.length>5*1024*1024)return false;
  if(mime==="image/png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(mime==="image/jpeg")return b[0]===255&&b[1]===216&&b[2]===255;
  return b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP";
}
export async function uploadVerification(request:Request){
  try{
    const token=request.headers.get("authorization");
    const supabase=await createSupabaseServer(token);
    const {data:{user},error}=await supabase.auth.getUser(token?.slice(7));
    if(error||!user)return Response.json({error:"Login required."},{status:401});
    const parsed=uploadSchema.safeParse(await request.json().catch(()=>null));
    if(!parsed.success)return Response.json({error:"Upload a PNG, JPEG, or WebP screenshot (maximum 5 MB)."},{status:400});
    const {imageBase64,mimeType}=parsed.data, bytes=Buffer.from(imageBase64,"base64");
    if(!validImage(bytes,mimeType))return Response.json({error:"Invalid image."},{status:400});
    const {data:card,error:cardError}=await supabase.rpc("get_my_seller_card");
    if(cardError||!card)return Response.json({error:"Complete your seller profile."},{status:403});
    if(card.verified)return Response.json({error:"Already verified."},{status:409});
    const {data:existing,error:existingError}=await supabase.rpc("get_my_verification");
    if(existingError)return Response.json({error:"Unable to load verification status."},{status:503});
    if(Array.isArray(existing)&&existing.some(x=>x.status==="pending"))return Response.json({error:"Verification already pending."},{status:409});
    const ext=mimeType==="image/png"?"png":mimeType==="image/jpeg"?"jpg":"webp";
    const objectPath=user.id+"/"+randomUUID()+"."+ext;
    const {error:uploadError}=await supabase.storage.from(bucket).upload(objectPath,bytes,{contentType:mimeType,upsert:false});
    if(uploadError)return Response.json({error:"Evidence upload failed."},{status:502});
    const {data:id,error:submitError}=await supabase.rpc("submit_verification",{p_object_path:objectPath});
    if(submitError || !id)return Response.json({error:"Evidence saved but request not submitted; contact support."},{status:409});
    return Response.json({id,status:"pending"},{status:201});
  }catch{return Response.json({error:"Unable to submit verification."},{status:502})}
}
export async function getEvidence(request:Request){
  try{
    const token=request.headers.get("authorization");
    const supabase=await createSupabaseServer(token);
    const {data:{user},error}=await supabase.auth.getUser(token?.slice(7));
    if(error||!user)return Response.json({error:"Login required."},{status:401});
    const parsed=evidenceSchema.safeParse(await request.json().catch(()=>null));
    if(!parsed.success)return Response.json({error:"Invalid evidence identifier."},{status:400});
    const {data:admin}=await supabase.rpc("is_admin");
    if(!admin)return Response.json({error:"Administrator access required."},{status:403});
    const {data,error:issue}=await supabase.storage.from(bucket).createSignedUrl(parsed.data.objectPath,60);
    if(issue||!data)return Response.json({error:"Evidence unavailable."},{status:404});
    return Response.json({signedUrl:data.signedUrl,expiresIn:60});
  }catch{return Response.json({error:"Unable to retrieve evidence."},{status:502})}
}

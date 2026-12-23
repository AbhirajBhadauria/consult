import {useEffect,useState} from "react";
import PageShell from "@/components/PageShell";
import Link from "@/lib/routing";
import {supabase} from "@/lib/supabase";
import {apiFetch} from "@/lib/api";
type Outcome={question_id:string;title:string;due_at:string;ready:boolean;result:string|null};
type Card={verified:boolean;category:string;platforms:string[];order_band:string;region:string;reputation:{helpful_votes:number;accepted_answers:number;successful_outcomes:number}};
type Verification={id:string;status:string;submitted_at:string;review_note?:string};
export default function SellerToolsPage(){
 const [card,setCard]=useState<Card|null>(null),[outcomes,setOutcomes]=useState<Outcome[]>([]),[verification,setVerification]=useState<Verification[]>([]),[number,setNumber]=useState(""),[optIn,setOptIn]=useState(false),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[file,setFile]=useState<File|null>(null);
 async function load(){
   const [c,o,v,w]=await Promise.all([supabase.rpc("get_my_seller_card"),supabase.rpc("get_my_outcomes"),supabase.rpc("get_my_verification"),supabase.rpc("get_whatsapp_preference")]);
   if(c.error){setMessage(c.error.message);return}
   setCard(c.data);setOutcomes(Array.isArray(o.data)?o.data:[]);setVerification(Array.isArray(v.data)?v.data:[]);setOptIn(Boolean(w.data?.opted_in));setNumber(w.data?.number||"");
 }
 useEffect(()=>{void load()},[]);
 async function action(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage("");try{await fn();await load()}catch(e){setMessage(e instanceof Error?e.message:"Request failed.");}finally{setBusy(false)}}
 async function upload(){
   if(!file)return;
   if(file.size>5*1024*1024)throw Error("Screenshot must be under 5 MB.");
   const imageBase64=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=()=>resolve(String(r.result).split(",")[1]);r.readAsDataURL(file)});
   const r=await apiFetch("/api/verification/upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({imageBase64,mimeType:file.type})});
   const data=await r.json();if(!r.ok)throw Error(data.error||"Upload failed.");setFile(null);setMessage("Verification submitted for private admin review.");
 }
 const section="space-y-3 rounded-xl border border-[#dce4d8] bg-white p-5";
 return <PageShell title="Seller tools"><div className="mx-auto max-w-3xl space-y-4 text-[#183c35]">
 <section className={section}><h2 className="text-lg font-bold">Anonymous seller card</h2>{card?<><p>{[card.category,card.platforms?.join(", "),card.order_band,card.region].filter(Boolean).join(" · ")}</p><p>{card.verified?"Verified seller":"Verification optional"}</p><div className="grid grid-cols-3 gap-2 text-sm"><div>Helpful votes<br/><b>{card.reputation?.helpful_votes||0}</b></div><div>Accepted solutions<br/><b>{card.reputation?.accepted_answers||0}</b></div><div>Successful outcomes<br/><b>{card.reputation?.successful_outcomes||0}</b></div></div></>:<Link href="/onboarding">Complete your profile</Link>}<Link href="/onboarding" className="text-sm underline">Edit profile</Link></section>
 <section className={section}><h2 className="text-lg font-bold">Seller evidence verification</h2><p className="text-sm">Upload a marketplace dashboard screenshot. Remove customer names, addresses, payment details and unnecessary information first. Evidence is private and reviewed by administrators only.</p>{verification.map(x=><p key={x.id} className="text-sm">{x.status} · {new Date(x.submitted_at).toLocaleDateString()}{x.review_note?" · "+x.review_note:""}</p>)}{!card?.verified&&!verification.some(x=>x.status==="pending")&&<><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)} /><button disabled={!file||busy} onClick={()=>void action(upload)} className="block rounded-lg bg-[#102e25] px-4 py-2 text-white disabled:opacity-40">Submit screenshot</button></>}</section>
 <section className={section}><h2 className="text-lg font-bold">30-day outcomes</h2>{outcomes.length===0&&<p className="text-sm">When you accept a solution, your outcome check-in appears here.</p>}{outcomes.map(o=><div key={o.question_id} className="border-t py-3"><Link href={"/thread/"+o.question_id} className="font-semibold">{o.title}</Link><p className="text-xs">Due {new Date(o.due_at).toLocaleDateString()}</p>{o.result?<p>{o.result.replaceAll("_"," ")}</p>:o.ready?<div className="mt-2 flex flex-wrap gap-2">{[["worked","Worked"],["partly_worked","Partly worked"],["did_not_work","Didn't work"]].map(([value,label])=><button key={value} disabled={busy} className="rounded border px-3 py-2 text-sm" onClick={()=>void action(async()=>{const {error}=await supabase.rpc("submit_outcome",{p_question:o.question_id,p_result:value});if(error)throw Error(error.message);setMessage("Outcome saved.")})}>{label}</button>)}</div>:<p className="text-sm">Check back after 30 days.</p>}</div>)}</section>
 <section className={section}><h2 className="text-lg font-bold">Optional WhatsApp notifications</h2><p className="text-sm">This is not phone verification. It is an optional delivery preference; email remains your login method.</p><label className="block text-sm">WhatsApp number (international format)<input value={number} onChange={e=>{setNumber(e.target.value);setConsent(false)}} placeholder="+91…" className="ml-2 rounded border p-2"/></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I own this number and consent to matched-question and outcome reminders by WhatsApp.</label><div className="flex gap-2"><button disabled={!consent||busy} className="rounded border px-3 py-2" onClick={()=>void action(async()=>{const {error}=await supabase.rpc("set_whatsapp_preference",{p_number:number,p_opted_in:true});if(error)throw Error(error.message);setMessage("Preference saved. Delivery requires an enabled provider.")})}>Enable</button>{optIn&&<button disabled={busy} className="rounded border px-3 py-2" onClick={()=>void action(async()=>{const {error}=await supabase.rpc("set_whatsapp_preference",{p_number:number,p_opted_in:false});if(error)throw Error(error.message);setMessage("WhatsApp disabled.")})}>Disable</button>}</div></section>
 {message&&<p role="status" className="rounded border p-3 text-sm">{message}</p>}
 </div></PageShell>
}

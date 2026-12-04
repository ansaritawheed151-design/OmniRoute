import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
const app=express(), root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const port=Number(process.env.PORT||8787), primaryUrl=process.env.NEXORA_OMNIROUTE_BASE_URL, primaryKey=process.env.NEXORA_OMNIROUTE_API_KEY, fallbackUrl=process.env.NEXORA_FREELLMAPI_BASE_URL, fallbackKey=process.env.NEXORA_FREELLMAPI_API_KEY, model=process.env.NEXORA_DEFAULT_MODEL||"auto";
app.disable("x-powered-by"); app.use(express.json({limit:"100kb"}));
app.get("/health",(_req,res)=>res.json({ok:true,service:"nexora-api",providers:{primary:!!(primaryUrl&&primaryKey),fallback:!!(fallbackUrl&&fallbackKey)}}));
async function ask(base,key,message){
 const r=await fetch(base.replace(/\\/+$/,"")+"/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+key},body:JSON.stringify({model,messages:[{role:"user",content:message}]}),signal:AbortSignal.timeout(45000)});
 if(!r.ok) throw Object.assign(new Error("Provider HTTP "+r.status),{status:r.status});
 const data=await r.json(); return data.choices?.[0]?.message?.content??"Provider returned an empty response.";
}
app.post("/api/chat",async(req,res)=>{
 const message=typeof req.body?.message==="string"?req.body.message.trim():"";
 if(!message||message.length>20000)return res.status(400).json({error:"Message must be 1–20000 characters"});
 try{
  if(!primaryUrl||!primaryKey)throw new Error("Primary provider is not configured");
  return res.json({reply:await ask(primaryUrl,primaryKey,message),provider:"omniroute"});
 }catch(e){
  if(e.status>=400&&e.status<500)return res.status(502).json({error:"Primary provider rejected the request"});
  try{
   if(!fallbackUrl||!fallbackKey)throw new Error("Fallback provider is not configured");
   return res.json({reply:await ask(fallbackUrl,fallbackKey,message),provider:"freellmapi"});
  }catch{return res.status(503).json({error:"AI providers unavailable or not configured"});}
 }
});
app.use(express.static(path.join(root,"dist"),{index:false}));
app.get("*",(req,res)=>res.sendFile(path.join(root,"dist","index.html")));
app.listen(port,"0.0.0.0",()=>console.log("NEXORA listening on "+port));
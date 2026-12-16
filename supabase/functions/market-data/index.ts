import { createClient } from 'npm:@supabase/supabase-js@2';
const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return reply({error:'POST only'},405);
 try{
 const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return reply({error:'Unauthorized'},401);
 const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false}});
 const {data,error}=await sb.auth.getUser(token);if(error||!data.user)return reply({error:'Unauthorized'},401);
 const pairs={'BTC/EUR':'XBTEUR','ETH/EUR':'ETHEUR'};
 const rows=await Promise.all(Object.entries(pairs).map(async([s,p])=>{
 const url=`https://api.kraken.com/0/public/OHLC?pair=${p}&interval=1440`;
 const res=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('Kraken HTTP '+res.status);
 const j=await res.json();if(j.error?.length)throw Error(j.error.join(', '));const arr=Object.entries(j.result).filter(([k])=>k!=='last');if(arr.length!==1||!Array.isArray(arr[0][1]))throw Error('Kraken format');
 const a=arr[0][1] as unknown[][];if(a.length<2)throw Error('Kraken nema sveće');
 return [s,a.slice(0,-1).map(r=>{const t=Number(r[0]);if(t%86400)throw Error('Nije UTC dnevna sveća');return {day:new Date(t*1000).toISOString().slice(0,10),o:Number(r[1]),h:Number(r[2]),l:Number(r[3]),c:Number(r[4]),v:Number(r[6]),source:url};})];}));
 return reply({candles:Object.fromEntries(rows)});
 }catch(e){return reply({error:String(e)},502);}
});

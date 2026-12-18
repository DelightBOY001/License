import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
const API_VERSION='2025-01-01';
export const PRICE=499;
const idPattern=/^[a-f0-9]{32}$/i;
export function validId(value){return typeof value==='string' && idPattern.test(value.trim())?value.trim().toLowerCase():null;}
export function safeOrigin(req){
 const origin=req.headers.origin;
 if(!origin)return true;
 try{return new URL(origin).host===req.headers.host;}catch{return false;}
}
export function claimHash(secret){return createHash('sha256').update(secret).digest('hex');}
export function equalHash(left,right){
 if(typeof left!=='string'||typeof right!=='string'||left.length!==right.length)return false;
 return timingSafeEqual(Buffer.from(left),Buffer.from(right));
}
export function paymentReady(env=process.env){
 return Boolean(env.CASHFREE_CLIENT_ID && env.CASHFREE_CLIENT_SECRET && env.KARAN_PRIVATE_KEY_BASE64);
}
export function endpoint(env=process.env){
 return env.CASHFREE_ENV==='production'?'https://api.cashfree.com/pg':'https://sandbox.cashfree.com/pg';
}
export async function cashfree(path,options={},env=process.env){
 const response=await fetch(endpoint(env)+path,{
  ...options,
  headers:{'x-api-version':API_VERSION,'x-client-id':env.CASHFREE_CLIENT_ID,
   'x-client-secret':env.CASHFREE_CLIENT_SECRET,'Content-Type':'application/json',
   ...options.headers},
  signal:AbortSignal.timeout(10000)
 });
 if(!response.ok)throw new Error('Cashfree request failed '+response.status);
 return response.json();
}
export function newClaim(){return randomBytes(32).toString('base64url');}
export function orderMatches(order,id,secret){
 const creation=Date.parse(order.created_at||'');
 return order.order_status==='PAID' && Number(order.order_amount)===PRICE &&
  order.order_currency==='INR' && order.order_tags?.activation_id===id &&
  equalHash(order.order_tags?.claim_hash,claimHash(secret)) &&
  Number.isFinite(creation) && creation>Date.now()-31*86400000 && creation<Date.now()+60000;
}
export function orderExpiry(order){return Math.floor(Date.parse(order.created_at)/1000)+30*86400;}

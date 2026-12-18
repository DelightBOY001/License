import {cashfree,orderMatches,orderExpiry,validId,safeOrigin,paymentReady} from './payment.js';
import {signLicense} from './sign.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Use POST.'});
 if(!safeOrigin(req))return res.status(403).json({error:'Request origin rejected.'});
 if(!paymentReady())return res.status(503).json({error:'License delivery is being configured.'});
 if(!String(req.headers['content-type']||'').startsWith('application/json'))
  return res.status(415).json({error:'Send JSON.'});
 if(Number(req.headers['content-length']||0)>2048)return res.status(413).json({error:'Request too large.'});
 let body=req.body;
 if(typeof body==='string'){try{body=JSON.parse(body);}catch{return res.status(400).json({error:'Invalid request.'});}}
 const id=validId(body?.activationId),orderId=body?.orderId,claim=body?.claim;
 if(!id || typeof orderId!=='string'|| !/^karan_[a-f0-9]{32}$/.test(orderId) ||
    typeof claim!=='string'|| !/^[a-zA-Z0-9_-]{43}$/.test(claim))
  return res.status(400).json({error:'Invalid payment details.'});
 try{
  const order=await cashfree('/orders/'+orderId);
  if(order.order_status!=='PAID')return res.status(202).json({error:'Payment is not complete yet.'});
  if(order.order_id!==orderId || !orderMatches(order,id,claim))
   return res.status(403).json({error:'Payment does not match this activation ID.'});
  const expiry=orderExpiry(order);
  if(expiry<=Math.floor(Date.now()/1000))return res.status(410).json({error:'This license has expired.'});
  const license=signLicense(id,expiry);
  return res.status(200).json({license,activationId:id,expiresAt:new Date(expiry*1000).toISOString(),days:30});
 }catch{return res.status(502).json({error:'Could not confirm payment. Try again in a moment.'});}
}

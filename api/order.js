import {randomUUID} from 'node:crypto';
import {cashfree,newClaim,claimHash,validId,safeOrigin,paymentReady,PRICE} from './payment.js';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Use POST.'});
 if(!safeOrigin(req))return res.status(403).json({error:'Request origin rejected.'});
 if(!paymentReady())return res.status(503).json({error:'Payment checkout is being configured.'});
 if(!String(req.headers['content-type']||'').startsWith('application/json'))
  return res.status(415).json({error:'Send JSON.'});
 if(Number(req.headers['content-length']||0)>2048)return res.status(413).json({error:'Request too large.'});
 let body=req.body;
 if(typeof body==='string'){try{body=JSON.parse(body);}catch{return res.status(400).json({error:'Invalid request.'});}}
 const id=validId(body?.activationId);
 const phone=body?.phone;
 if(!id || typeof phone!=='string' || !/^[6-9][0-9]{9}$/.test(phone))
  return res.status(400).json({error:'Enter the activation ID and a valid 10-digit Indian phone number.'});
 const claim=newClaim(),orderId='karan_'+randomUUID().replaceAll('-','');
 const host=req.headers.host;
 if(!host || !/^[a-z0-9.:-]+$/i.test(host))return res.status(400).json({error:'Invalid site host.'});
 const origin=(req.headers['x-forwarded-proto']==='https'?'https':'http')+'://'+host;
 try{
  const order=await cashfree('/orders',{method:'POST',body:JSON.stringify({
   order_id:orderId,order_amount:PRICE,order_currency:'INR',
   customer_details:{customer_id:id,customer_phone:phone},
   order_meta:{return_url:origin+'/?order_id={order_id}#license'},
   order_tags:{activation_id:id,claim_hash:claimHash(claim)}
  })});
  if(!order.payment_session_id || order.order_id!==orderId)
   return res.status(502).json({error:'Checkout could not be started.'});
  return res.status(200).json({orderId,paymentSessionId:order.payment_session_id,claim,mode:process.env.CASHFREE_ENV==='production'?'production':'sandbox'});
 }catch{return res.status(502).json({error:'Payment service is unavailable. Please try again.'});}
}

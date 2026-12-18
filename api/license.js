import {createPrivateKey,createPublicKey,sign,verify,timingSafeEqual,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const publicKey = createPublicKey({key:readFileSync(new URL('./karan-issuer.pub',import.meta.url)),format:'der',type:'spki'});
const digest = value => createHash('sha256').update(value).digest();

export function issueLicense(body, env=process.env, now=Math.floor(Date.now()/1000)) {
  if (!env.KARAN_PURCHASE_CODE || !env.KARAN_PRIVATE_KEY_BASE64)
    return {status:503,data:{error:'License delivery is being configured. Please try again later.'}};
  if (!body || typeof body.code!=='string' || typeof body.activationId!=='string' ||
      body.code.length>128 || !/^[a-f0-9]{32}$/i.test(body.activationId.trim()))
    return {status:400,data:{error:'Enter your purchase code and the 32-character activation ID copied from Karan.'}};
  if (!timingSafeEqual(digest(body.code),digest(env.KARAN_PURCHASE_CODE)))
    return {status:403,data:{error:'That purchase code is incorrect. Check the code supplied by the seller.'}};
  const id=body.activationId.trim().toLowerCase();
  const expiry=now+30*86400;
  try {
    const key=createPrivateKey({key:Buffer.from(env.KARAN_PRIVATE_KEY_BASE64,'base64'),format:'der',type:'pkcs8'});
    const payload='KARAN2.'+id+'.'+expiry;
    const signature=sign(null,Buffer.from(payload,'ascii'),key);
    if(!verify(null,Buffer.from(payload,'ascii'),publicKey,signature))throw new Error('Issuer mismatch');
    return {status:200,data:{license:payload+'.'+signature.toString('base64url'),activationId:id,expiresAt:new Date(expiry*1000).toISOString(),days:30}};
  } catch {
    return {status:503,data:{error:'License delivery is temporarily unavailable. Contact the seller.'}};
  }
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Use POST.'});}
  if(req.headers.origin){
    try {
      const host=req.headers.host;
      if(new URL(req.headers.origin).host!==host)return res.status(403).json({error:'Request origin rejected.'});
    }catch{return res.status(403).json({error:'Request origin rejected.'});}
  }
  if(!String(req.headers['content-type']||'').startsWith('application/json'))
    return res.status(415).json({error:'Send JSON.'});
  if(Number(req.headers['content-length']||0)>2048)return res.status(413).json({error:'Request too large.'});
  let body=req.body;
  if(typeof body==='string'){
    if(body.length>2048)return res.status(413).json({error:'Request too large.'});
    try{body=JSON.parse(body);}catch{return res.status(400).json({error:'Invalid request.'});}
  }
  const result=issueLicense(body);
  return res.status(result.status).json(result.data);
}

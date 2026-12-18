import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash,createPublicKey,verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {orderMatches,orderExpiry,PRICE,claimHash,validId} from '../api/payment.js';
import {signLicense} from '../api/sign.js';
const id='0123456789abcdef0123456789abcdef';
const secret=randomBytes(32).toString('base64url');
const created='2026-12-18T10:00:00Z';
const base={order_id:'karan_'+'a'.repeat(32),order_status:'PAID',order_amount:PRICE,order_currency:'INR',created_at:created,order_tags:{activation_id:id,claim_hash:claimHash(secret)}};
test('order binding prevents foreign IDs, wrong secret, wrong price, unpaid orders',()=>{
 const now=Date.now;Date.now=()=>Date.parse(created)+1000;
 try{
  assert.ok(orderMatches(base,id,secret));
  for(const changed of [{order_status:'ACTIVE'},{order_amount:1},{order_currency:'USD'},{order_tags:{...base.order_tags,activation_id:'f'.repeat(32)}}])
   assert.equal(orderMatches({...base,...changed},id,secret),false);
  assert.equal(orderMatches(base,id,randomBytes(32).toString('base64url')),false);
  assert.equal(orderExpiry(base),Math.floor(Date.parse(created)/1000)+30*86400);
  assert.equal(validId(' '+id.toUpperCase()+' '),id);
 }finally{Date.now=now;}
});
test('a paid order produces a client-verifiable key with fixed expiry',()=>{
 const expiry=orderExpiry(base),token=signLicense(id,expiry);
 const parts=token.split('.');
 const publicKey=createPublicKey({key:readFileSync(new URL('../api/karan-issuer.pub',import.meta.url)),format:'der',type:'spki'});
 assert.ok(verify(null,Buffer.from(parts.slice(0,3).join('.')),publicKey,Buffer.from(parts[3],'base64url')));
 assert.equal(Number(parts[2]),expiry);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import orderHandler from '../api/order.js';
import claimHandler from '../api/claim.js';
import {claimHash} from '../api/payment.js';
const id='0123456789abcdef0123456789abcdef';
function reply(){
 return {headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
}
const headers={origin:'https://karan.example',host:'karan.example','x-forwarded-proto':'https','content-type':'application/json'};
test('create order fixes the payable amount on the server',async()=>{
 const original=global.fetch;
 const saved={...process.env};
 process.env.CASHFREE_CLIENT_ID='test';
 process.env.CASHFREE_CLIENT_SECRET='test';
 process.env.KARAN_PRIVATE_KEY_BASE64='test';
 global.fetch=async(_url,request)=>{
  const body=JSON.parse(request.body);
  assert.equal(body.order_amount,499);
  assert.equal(body.order_currency,'INR');
  assert.equal(body.customer_details.customer_id,id);
  assert.equal(body.customer_details.customer_phone,'9876543210');
  assert.equal(body.order_tags.activation_id,id);
  assert.match(body.order_tags.claim_hash,/^[a-f0-9]{64}$/);
  return {ok:true,json:async()=>({order_id:body.order_id,payment_session_id:'session_test'})};
 };
 try{
  const res=reply();
  await orderHandler({method:'POST',headers,body:{activationId:id,phone:'9876543210',amount:1}},res);
  assert.equal(res.code,200);
  assert.match(res.body.claim,/^[a-zA-Z0-9_-]{43}$/);
  assert.equal(res.body.mode,'sandbox');
 }finally{global.fetch=original;for(const key of ['CASHFREE_CLIENT_ID','CASHFREE_CLIENT_SECRET','KARAN_PRIVATE_KEY_BASE64']){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}}
});
test('unpaid order never returns a license',async()=>{
 const saved={...process.env},original=global.fetch;
 process.env.CASHFREE_CLIENT_ID='test';process.env.CASHFREE_CLIENT_SECRET='test';process.env.KARAN_PRIVATE_KEY_BASE64='test';
 global.fetch=async()=>({ok:true,json:async()=>({order_status:'ACTIVE'})});
 try{
  const res=reply();
  await claimHandler({method:'POST',headers,body:{activationId:id,orderId:'karan_'+'a'.repeat(32),claim:'a'.repeat(43)}},res);
  assert.equal(res.code,202);
  assert.equal(res.body.license,undefined);
 }finally{global.fetch=original;for(const key of ['CASHFREE_CLIENT_ID','CASHFREE_CLIENT_SECRET','KARAN_PRIVATE_KEY_BASE64']){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}}
});

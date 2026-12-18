import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPublicKey,verify,generateKeyPairSync} from 'node:crypto';
import handler,{issueLicense} from '../api/license.js';
const id='0123456789abcdef0123456789abcdef';
const key=createPublicKey({key:readFileSync(new URL('../api/karan-issuer.pub',import.meta.url)),type:'spki',format:'der'});
const env={KARAN_PURCHASE_CODE:'test-code',KARAN_PRIVATE_KEY_BASE64:process.env.KARAN_PRIVATE_KEY_BASE64};
test('valid license has exact duration, valid Ed25519 signature and normalized ID',()=>{
 assert.ok(env.KARAN_PRIVATE_KEY_BASE64,'Set the signing key environment variable for integration tests');
 const issued=issueLicense({code:'test-code',activationId:id.toUpperCase()},env,1800000000);
 assert.equal(issued.status,200);
 const token=issued.data.license,parts=token.split('.');
 assert.equal(parts[0],'KARAN2');assert.equal(parts[1],id);assert.equal(Number(parts[2]),1800000000+30*86400);
 assert.equal(parts[3].length,86);
 assert.ok(verify(null,Buffer.from(parts.slice(0,3).join('.')),key,Buffer.from(parts[3],'base64url')));
 assert.equal(issued.data.days,30);
});
test('wrong purchase code, malformed ID and missing server settings fail',()=>{
 assert.equal(issueLicense({code:'wrong',activationId:id},env).status,403);
 for(const activationId of ['player-name','../private','x'.repeat(32),'a'.repeat(33)])
  assert.equal(issueLicense({code:'test-code',activationId},env).status,400);
 assert.equal(issueLicense({},{}).status,503);
});
test('mismatched private signing key fails closed',()=>{
 const other=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'der'}).toString('base64');
 assert.equal(issueLicense({code:'test-code',activationId:id},{...env,KARAN_PRIVATE_KEY_BASE64:other}).status,503);
});
test('HTTP method, origin, body length, content type and malformed JSON',async()=>{
 for(const [request,expected] of [
  [{method:'GET',headers:{}},405],
  [{method:'POST',headers:{origin:'https://foreign.example',host:'karan.example'}},403],
  [{method:'POST',headers:{'content-type':'text/plain'}},415],
  [{method:'POST',headers:{'content-type':'application/json','content-length':'5000'}},413],
  [{method:'POST',headers:{'content-type':'application/json'},body:'{oops'},400]
 ]){
  const response={headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},json(body){this.body=body;return this;}};
  await handler(request,response);assert.equal(response.code,expected);assert.equal(response.headers['Cache-Control'],'no-store');
 }
});

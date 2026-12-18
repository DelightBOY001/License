import {createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
const publicKey=createPublicKey({key:readFileSync(new URL('./karan-issuer.pub',import.meta.url)),format:'der',type:'spki'});
export function signLicense(id,expiry,env=process.env){
 const key=createPrivateKey({key:Buffer.from(env.KARAN_PRIVATE_KEY_BASE64||'','base64'),format:'der',type:'pkcs8'});
 const payload='KARAN2.'+id+'.'+expiry;
 const signature=sign(null,Buffer.from(payload,'ascii'),key);
 if(!verify(null,Buffer.from(payload,'ascii'),publicKey,signature))throw new Error('Issuer mismatch');
 return payload+'.'+signature.toString('base64url');
}

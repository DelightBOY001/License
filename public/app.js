const form=document.querySelector('#redeem-form');
const status=document.querySelector('#form-status');
const submit=document.querySelector('#redeem-button');
const result=document.querySelector('#license-result');
const keyField=document.querySelector('#license-key');
let delivery=null;
document.querySelector('#show-code').addEventListener('click',event=>{
 const input=document.querySelector('#purchase-code');
 const show=input.type==='password'; input.type=show?'text':'password';
 event.currentTarget.textContent=show?'Hide':'Show';
 event.currentTarget.setAttribute('aria-label',show?'Hide purchase code':'Show purchase code');
 event.currentTarget.setAttribute('aria-pressed',String(show));
});
document.querySelector('#activation-id').addEventListener('input',event=>{
 event.target.value=event.target.value.trim();
});
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!form.reportValidity())return;
 submit.disabled=true;submit.textContent='Generating your key…';
 status.textContent='';result.hidden=true;delivery=null;keyField.value='';document.querySelector('#copy-key').textContent='Copy key';
 try{
  const response=await fetch('/api/license',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:form.elements.code.value,activationId:form.elements.activationId.value}),signal:AbortSignal.timeout(20000)});
  let data;
  try{data=await response.json();}catch{throw new Error('The license service did not respond. Please try again.');}
  if(!response.ok)throw new Error(data.error||'Unable to generate the license.');
  delivery=data;keyField.value=data.license;
  document.querySelector('#expiry').textContent='Valid until '+new Date(data.expiresAt).toLocaleString()+'.';
  form.elements.code.value='';result.hidden=false;
  result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
  keyField.focus();
 }catch(error){status.textContent=error.name==='TimeoutError'?'The request timed out. Please try again.':error.message;}
 finally{submit.disabled=false;submit.textContent='Generate my license ↗';}
});
document.querySelector('#copy-key').addEventListener('click',async event=>{
 if(!delivery)return;
 try{await navigator.clipboard.writeText(delivery.license);event.currentTarget.textContent='Copied';}
 catch{keyField.focus();keyField.select();status.textContent='Select the key and press Ctrl+C to copy.';}
});
document.querySelector('#download-key').addEventListener('click',()=>{
 if(!delivery)return;
 const file=new Blob([delivery.license+'\n'],{type:'text/plain'});
 const url=URL.createObjectURL(file),link=document.createElement('a');
 link.href=url;link.download='Karan-license.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
const payButton=document.querySelector('#pay-button');
const payStatus=document.querySelector('#pay-status');
const pendingKey='karan_payment_pending';
function showLicense(data){
 delivery=data;
 keyField.value=data.license;
 document.querySelector('#expiry').textContent='Valid until '+new Date(data.expiresAt).toLocaleString()+'.';
 result.hidden=false;
 document.querySelector('#copy-key').textContent='Copy key';
 result.scrollIntoView({behavior:'smooth',block:'center'});
}
async function claimPayment(pending){
 const response=await fetch('/api/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending),signal:AbortSignal.timeout(20000)});
 const data=await response.json();
 if(response.status===202){payStatus.textContent='Payment is processing. Use Check payment again in a moment.';payButton.textContent='Check payment';return;}
 if(!response.ok)throw new Error(data.error||'Payment could not be verified.');
 showLicense(data);sessionStorage.removeItem(pendingKey);payStatus.textContent='Payment confirmed. Your key is ready.';
 payButton.textContent='Pay ₹499 securely ↗';
}
payButton.addEventListener('click',async()=>{
 const existing=sessionStorage.getItem(pendingKey);
 if(existing){
  try{payButton.disabled=true;await claimPayment(JSON.parse(existing));}
  catch(error){payStatus.textContent=error.message;}
  finally{payButton.disabled=false;}
  return;
 }
 const activationId=document.querySelector('#pay-id'),phone=document.querySelector('#pay-phone');
 if(!activationId.reportValidity()||!phone.reportValidity())return;
 if(!/^[a-f0-9]{32}$/i.test(activationId.value.trim())|| !/^[6-9][0-9]{9}$/.test(phone.value.trim())){
  payStatus.textContent='Enter a valid activation ID and 10-digit Indian phone number.';return;
 }
 payButton.disabled=true;payStatus.textContent='Opening Cashfree checkout…';
 try{
  const response=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({activationId:activationId.value.trim(),phone:phone.value.trim()}),signal:AbortSignal.timeout(20000)});
  const order=await response.json();
  if(!response.ok)throw new Error(order.error||'Could not start checkout.');
  sessionStorage.setItem(pendingKey,JSON.stringify({orderId:order.orderId,claim:order.claim,activationId:activationId.value.trim().toLowerCase()}));
  if(typeof Cashfree!=='function')throw new Error('Cashfree checkout did not load. Refresh and check payment.');
  await Cashfree({mode:order.mode}).checkout({paymentSessionId:order.paymentSessionId,redirectTarget:'_self'});
 }catch(error){payStatus.textContent=error.message;}
 finally{payButton.disabled=false;}
});
if(new URLSearchParams(location.search).has('order_id')){
 const pending=sessionStorage.getItem(pendingKey);
 if(pending){payButton.textContent='Check payment';claimPayment(JSON.parse(pending)).catch(error=>{payStatus.textContent=error.message;});}
 else payStatus.textContent='Payment returned. This browser no longer has the checkout session. Contact support with your Cashfree order ID.';
}

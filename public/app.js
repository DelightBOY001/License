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

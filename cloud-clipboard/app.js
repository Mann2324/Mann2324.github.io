// Public Supabase settings go here after creating your project. Never place a service-role key here.
const SUPABASE_URL="https://splqzyadrkzraoaemzam.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_u-geS5rgyf7-QEtvs8BV4w_SriKjz9I";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const $=id=>document.getElementById(id);let type="text",selectedFile=null;
const b64=b=>{let s="";new Uint8Array(b).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function encrypt(data,key){const iv=crypto.getRandomValues(new Uint8Array(12));const k=await crypto.subtle.importKey("raw",key,{name:"AES-GCM"},false,["encrypt"]);const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,data);return new Blob([iv,cipher],{type:"application/octet-stream"})}
async function decrypt(blob,key){const bytes=new Uint8Array(await blob.arrayBuffer());const iv=bytes.slice(0,12),cipher=bytes.slice(12);const k=await crypto.subtle.importKey("raw",key,{name:"AES-GCM"},false,["decrypt"]);return crypto.subtle.decrypt({name:"AES-GCM",iv},k,cipher)}
async function api(action,body={}){const {data,error}=await sb.functions.invoke("clipboard",{body:{action,...body}});if(error)throw Error(error.message);if(data?.error)throw Error(data.error);return data}
function status(t,bad=false){$("sendStatus").textContent=t;$("sendStatus").style.color=bad?"#c43d4b":""}
function setType(t){type=t;document.querySelectorAll(".type-card").forEach(x=>x.classList.toggle("selected",x.dataset.type===t));$("textArea").hidden=t!=="text";$("fileArea").hidden=t==="text";$("sendBtn").textContent=t==="text"?"↑ Send text":t==="image"?"↑ Send image":"↑ Send file";$("fileLabel").textContent=t==="image"?"Upload image":"Upload file";$("dropIcon").textContent=t==="image"?"📷":"📁";$("fileHint").textContent=t==="image"?"PNG, JPG, GIF and other image formats":"Any file type up to 100 MB";$("payloadFile").accept=t==="image"?"image/*":"";selectedFile=null;$("fileName").textContent=""}
document.querySelectorAll(".type-card").forEach(x=>x.onclick=()=>setType(x.dataset.type));
function showTransferView(view){const sending=view==="send";$("sendPanel").hidden=!sending;$("retrievePanel").hidden=sending;$("sendTab").classList.toggle("active",sending);$("retrieveTab").classList.toggle("active",!sending);$("sendTab").setAttribute("aria-selected",String(sending));$("retrieveTab").setAttribute("aria-selected",String(!sending));}
$("sendTab").onclick=()=>showTransferView("send");
$("retrieveTab").onclick=()=>showTransferView("retrieve");

$("payloadFile").onchange=e=>{selectedFile=e.target.files[0]||null;$("fileName").textContent=selectedFile?selectedFile.name+" · "+(selectedFile.size/1048576).toFixed(2)+" MB":""};
function useDroppedFile(file){if(!file)return;if(file.size>100*1024*1024){status("Maximum file size is 100 MB.",true);return;}selectedFile=file;type=file.type.startsWith("image/")?"image":"file";document.querySelectorAll(".type-card").forEach(x=>x.classList.toggle("selected",x.dataset.type===type));$("textArea").hidden=true;$("fileArea").hidden=false;$("sendBtn").textContent=type==="image"?"↑ Send image":"↑ Send file";$("fileLabel").textContent=type==="image"?"Upload image":"Upload file";$("dropIcon").textContent=type==="image"?"📷":"📁";$("fileHint").textContent=type==="image"?"PNG, JPG, GIF and other image formats":"Any file type up to 100 MB";$("payloadFile").accept=type==="image"?"image/*":"";$("fileName").textContent=file.name+" · "+(file.size/1048576).toFixed(2)+" MB";status("File ready to send.");}
// Accept file drops anywhere on the page, not only on the small drop box.
let activeFileDrag=0;
function hasDraggedFiles(e){return Array.from(e.dataTransfer?.types||[]).includes("Files");}
document.addEventListener("dragenter",e=>{if(!hasDraggedFiles(e))return;e.preventDefault();activeFileDrag++;const z=document.querySelector(".drop");if(z&&!$("fileArea").hidden)z.classList.add("drag-over");});
document.addEventListener("dragover",e=>{if(!hasDraggedFiles(e))return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect="copy";const z=document.querySelector(".drop");if(z&&!$("fileArea").hidden)z.classList.add("drag-over");});
document.addEventListener("dragleave",e=>{if(!hasDraggedFiles(e))return;e.preventDefault();activeFileDrag=Math.max(0,activeFileDrag-1);if(activeFileDrag===0)document.querySelector(".drop")?.classList.remove("drag-over");});
document.addEventListener("drop",e=>{if(!hasDraggedFiles(e))return;e.preventDefault();activeFileDrag=0;document.querySelector(".drop")?.classList.remove("drag-over");const file=e.dataTransfer.files?.[0];if(file)useDroppedFile(file);});
window.addEventListener("dragover",e=>{if(hasDraggedFiles(e))e.preventDefault();});
window.addEventListener("drop",e=>{if(hasDraggedFiles(e))e.preventDefault();});

async function send(){try{let plain,name="",mime="text/plain";if(type==="text"){plain=new TextEncoder().encode($("payload").value);if(!plain.length)throw Error("Paste some text first.");}else{if(!selectedFile)throw Error("Choose a file first.");if(selectedFile.size>100*1024*1024)throw Error("Maximum file size is 100 MB.");plain=await selectedFile.arrayBuffer();name=selectedFile.name;mime=selectedFile.type||"application/octet-stream"}$("sendBtn").disabled=true;status("Encrypting in your browser…");const key=crypto.getRandomValues(new Uint8Array(32));const encrypted=await encrypt(plain,key);status("Creating secure transfer…");const created=await api("create",{kind:type,file_name:name,mime_type:mime,encrypted_size:encrypted.size,encryption_key:b64(key)});if(!created||typeof created!=="object")throw Error("Clipboard function returned an invalid response.");if(typeof created.path!=="string"||!created.path)throw Error("Supabase did not return an upload path. Check the clipboard Edge Function response.");if(typeof created.token!=="string"||!created.token)throw Error("Supabase did not return a signed upload token. Check the Edge Function and Storage bucket.");status("Uploading encrypted data…");const {data:up,error:upErr}=await sb.storage.from("clipboard-encrypted").uploadToSignedUrl(created.path,created.token,encrypted,{contentType:"application/octet-stream",upsert:false});if(upErr)throw upErr;const finished=await api("finish",{code:created.code,path:created.path});$("newCode").textContent=created.code;$("expiryText").textContent="Expires: "+new Date(finished.expires_at).toLocaleString();$("created").hidden=false;status("Done. Share the six-digit code.");$("payload").value="";$("payloadFile").value="";selectedFile=null;$("fileName").textContent="";}catch(e){status(e.message,true)}finally{$("sendBtn").disabled=false}}
$("sendBtn").onclick=send;
async function retrieve(){try{const code=$("retrieveCode").value.trim();if(!/^\d{6}$/.test(code))throw Error("Enter the six-digit code.");$("retrieveBtn").disabled=true;const d=await api("retrieve",{code});const response=await fetch(d.url);if(!response.ok)throw Error("Could not download encrypted transfer.");const blob=await response.blob();const key=unb64(d.encryption_key);if(key.length!==32)throw Error("Invalid transfer key.");const plain=await decrypt(blob,key);const out=$("retrieved");out.innerHTML="";const meta=document.createElement("p");meta.className="privacy";meta.textContent="Decrypted successfully · "+(d.file_name||"Text transfer");out.append(meta);if(d.kind==="text"){const ta=document.createElement("textarea");ta.value=new TextDecoder().decode(plain);ta.readOnly=true;ta.style.height="130px";out.append(ta);const c=document.createElement("button");c.className="primary full";c.textContent="Copy text";c.onclick=()=>navigator.clipboard.writeText(ta.value);out.append(c)}else{const blobOut=new Blob([plain],{type:d.mime_type||"application/octet-stream"});const url=URL.createObjectURL(blobOut);if(d.kind==="image"){const im=document.createElement("img");im.src=url;im.style.maxWidth="100%";im.style.marginTop="12px";out.append(im)}const link=document.createElement("a");link.href=url;link.download=d.file_name||"download";link.textContent="Download file";link.className="primary full";link.style.display="block";link.style.textAlign="center";link.style.textDecoration="none";link.style.marginTop="12px";out.append(link)}}catch(e){$("retrieved").textContent=e.message}finally{$("retrieveBtn").disabled=false}}
$("retrieveBtn").onclick=retrieve;
$("copyCode").onclick=()=>navigator.clipboard.writeText($("newCode").textContent);


// Load the currently active manually managed advertisement.
let currentAdId=null;
async function loadAdvertisement(){
  try{
    const d=await api("get_ads");
    const ad=(d.ads||[])[0];
    if(!ad)return;
    currentAdId=ad.id;
    const slot=$("ad-home"),content=$("ad-content");
    content.innerHTML="";
    const label=document.createElement("span");label.className="ad-label";label.textContent="ADVERTISEMENT";content.append(label);
    if(ad.image_url){const img=document.createElement("img");img.className="ad-image";img.src=ad.image_url;img.alt=ad.title||"Sponsored advertisement";img.loading="lazy";content.append(img)}
    const title=document.createElement("strong");title.textContent=ad.title||"Sponsored";content.append(title);
    if(ad.description){const desc=document.createElement("small");desc.textContent=ad.description;content.append(desc)}
    if(ad.advertiser){const by=document.createElement("small");by.className="ad-by";by.textContent="Sponsored by "+ad.advertiser;content.append(by)}
    if(ad.target_url){const link=document.createElement("a");link.className="ad-visit";link.href=ad.target_url;link.target="_blank";link.rel="noopener noreferrer sponsored";link.textContent="Learn more";link.addEventListener("click",()=>{api("ad_click",{ad_id:currentAdId}).catch(()=>{})});content.append(link)}
    slot.hidden=false;
  }catch(e){console.warn("Advertisement could not be loaded",e)}
}
const closeAdButton=$("closeAd");if(closeAdButton){closeAdButton.addEventListener("click",()=>{$("ad-home").hidden=true;});}
loadAdvertisement();


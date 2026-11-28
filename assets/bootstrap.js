(()=>{
"use strict";
const files=["data/book-1.json","data/book-2.json","data/book-3.json","data/book-4.json","data/book-5.json"];
const scripts=[["source-typography.js",false],["core-app.js",false],["study-enhancements.js",false],["mobile-navigation.js",false],["firebase-config.js",false],["discussions.js",true],["reader.js",false],["pwa.js",false]];
let busy=false;
function add(path,module){return new Promise((resolve,reject)=>{const node=document.createElement("script");node.src="./assets/"+path+"?v=13.3";if(module)node.type="module";node.onload=resolve;node.onerror=()=>reject(Error("Cannot load "+path));document.body.appendChild(node);});}
async function start(){
 if(busy||document.body.classList.contains("access-locked"))return;busy=true;
 try{
  const chunks=await Promise.all(files.map(async file=>{const res=await fetch("./"+file);if(!res.ok)throw Error(file+" HTTP "+res.status);return res.json();}));
  const data=chunks.flat().sort((a,b)=>a.id-b.id);
  if(data.length!==1187||new Set(data.map(q=>q.id)).size!==1187)throw Error("Question bank failed integrity check.");
  window.__FINAL_SBAS_QUESTIONS__=data;window.__FINAL_SBAS_BANK_READY__=true;
  for(const [path,module] of scripts)await add(path,module);
  window.dispatchEvent(new CustomEvent("finalsba:bank-ready",{detail:{count:data.length}}));
 }catch(error){
  busy=false;console.error("FinalSBA load",error);const app=document.getElementById("app");
  if(app){app.replaceChildren();const main=document.createElement("main");main.className="loading-view page-width";const h=document.createElement("h1");h.textContent="Unable to load the question bank";const p=document.createElement("p");p.textContent=error?.message||"Network or offline content unavailable.";const b=document.createElement("button");b.type="button";b.className="primary-button";b.textContent="Retry loading";b.onclick=start;main.append(h,p,b);app.append(main);}
 }
}
window.addEventListener("finalsba:unlocked",start);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
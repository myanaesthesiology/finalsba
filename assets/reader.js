(()=>{
"use strict";
const QUESTIONS=window.__FINAL_SBAS_QUESTIONS__||[];
const PREF="final-sbas-reader-settings-v13";
const saved=(()=>{try{return JSON.parse(localStorage.getItem(PREF)||"{}")}catch{return {}}})();
const settings={theme:saved.theme||"light",size:Number(saved.size)||16,density:saved.density||"comfortable"};
const container=document.createElement("div");container.id="reader-controls-root";
container.innerHTML='<div class="reader-toolbar" role="toolbar" aria-label="Reader settings"><button type="button" data-search title="Search questions (Ctrl+K)">⌕ <span>Search</span></button><button type="button" data-small aria-label="Decrease reading text size">A−</button><button type="button" data-large aria-label="Increase reading text size">A+</button><button type="button" data-theme title="Change light or dark theme">◐</button><button type="button" data-density title="Toggle reading density">☷</button><button type="button" data-offline title="Prepare offline figures">⇩</button></div><div class="reader-dialog" data-search-dialog role="dialog" aria-modal="true" aria-labelledby="reader-search-title" hidden><div class="reader-dialog-card"><div class="reader-dialog-top"><h2 id="reader-search-title">Search all 1,187 questions</h2><button type="button" data-close-search aria-label="Close search">×</button></div><label class="reader-search-label" for="reader-query">Clinical term, topic, book, question ID or explanation</label><input id="reader-query" type="search" autocomplete="off" placeholder="e.g. difficult airway, ICU, Q161" aria-controls="reader-results"><p class="reader-search-count" data-search-count>Enter a search term to find questions.</p><ol id="reader-results" class="reader-results"></ol></div></div><div class="reader-lightbox" data-lightbox role="dialog" aria-modal="true" aria-label="Zoomable clinical figure" hidden><div class="reader-lightbox-bar"><button type="button" data-zoom-out aria-label="Zoom out">−</button><button type="button" data-zoom-in aria-label="Zoom in">+</button><button type="button" data-zoom-reset>Reset</button><button type="button" data-lightbox-close aria-label="Close figure">×</button></div><div class="reader-lightbox-stage"><img alt="" draggable="false"></div><p class="reader-lightbox-caption"></p></div><div class="reader-toast" role="status" aria-live="polite" hidden></div>';
document.body.appendChild(container);
const $=q=>container.querySelector(q);
const toolbar=$(".reader-toolbar"),dlg=$("[data-search-dialog]"),input=$("#reader-query"),results=$("#reader-results"),count=$("[data-search-count]");
const lightbox=$("[data-lightbox]"),largeImage=lightbox.querySelector("img"),caption=lightbox.querySelector(".reader-lightbox-caption");
function persist(){try{localStorage.setItem(PREF,JSON.stringify(settings))}catch{}}
const contrastPreference=matchMedia("(prefers-color-scheme: dark)");
function updateContrast(){document.documentElement.classList.toggle("reader-contrast-dark",settings.theme==="dark"||(settings.theme==="system"&&contrastPreference.matches));}
if(contrastPreference.addEventListener)contrastPreference.addEventListener("change",updateContrast);
else contrastPreference.addListener(updateContrast);
function apply(){document.documentElement.dataset.readerTheme=settings.theme;document.documentElement.dataset.readerDensity=settings.density;document.documentElement.style.setProperty("--reader-font-size",settings.size+"px");updateContrast();persist();}
apply();
function toast(message){const el=$(".reader-toast");el.textContent=message;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,4200);}
function openSearch(){dlg.hidden=false;document.documentElement.classList.add("reader-modal-open");input.focus();runSearch();}
function closeSearch(){dlg.hidden=true;document.documentElement.classList.remove("reader-modal-open");}
function normalized(t){return String(t??"").toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g," ");}
const searchIndex=QUESTIONS.map(q=>{
 const src=q.original_source||{};
 const keywords=[q.id,"q"+q.id,q.category,src.book_title,src.book_short_title,src.source_group,src.source_question_number,q.question,...(q.options||[]),src.original_answer_explanation].join(" ");
 return {q,text:normalized(keywords)};
});
function runSearch(){
 const value=input.value.trim();results.replaceChildren();
 if(!value){count.textContent="Search question stems, options, original explanations, topics and source books.";return;}
 const parts=normalized(value).split(/\s+/).filter(Boolean);
 const found=searchIndex.filter(entry=>parts.every(part=>entry.text.includes(part))).slice(0,80);
 const total=searchIndex.reduce((n,e)=>n+(parts.every(p=>e.text.includes(p))?1:0),0);
 count.textContent=total+" matching question"+(total===1?"":"s")+(total>80?" · showing first 80":"");
 const frag=document.createDocumentFragment();
 for(const item of found){const q=item.q,s=q.original_source||{},li=document.createElement("li"),btn=document.createElement("button");
 btn.type="button";btn.className="reader-search-result";
 const heading=document.createElement("strong");heading.textContent="Q"+q.id+" · "+q.category+" · "+(s.book_short_title||s.book_title||"Source");
 const body=document.createElement("span");body.textContent=String(q.question||"").slice(0,225);
 const flag=document.createElement("small");flag.textContent=(q.answer_review?.review_status||"").includes("outdated")?"Context-sensitive answer · check review":"Open full question, answer and discussion";
 btn.append(heading,body,flag);btn.onclick=()=>{closeSearch();location.hash="#/discussion/"+q.id;};li.append(btn);frag.append(li);}
 results.append(frag);
}
let debounce;input.addEventListener("input",()=>{clearTimeout(debounce);debounce=setTimeout(runSearch,110);});
$("[data-search]").onclick=openSearch;$("[data-close-search]").onclick=closeSearch;
dlg.addEventListener("click",e=>{if(e.target===dlg)closeSearch();});
$("[data-small]").onclick=()=>{settings.size=Math.max(14,settings.size-1);apply();toast("Reading text "+settings.size+"px");};
$("[data-large]").onclick=()=>{settings.size=Math.min(22,settings.size+1);apply();toast("Reading text "+settings.size+"px");};
$("[data-theme]").onclick=()=>{settings.theme=settings.theme==="light"?"dark":settings.theme==="dark"?"system":"light";apply();toast("Theme: "+settings.theme);};
$("[data-density]").onclick=()=>{settings.density=settings.density==="comfortable"?"compact":"comfortable";apply();toast("Reading density: "+settings.density);};
$("[data-offline]").onclick=async()=>{
 if(!("serviceWorker" in navigator)){toast("Offline figures require service-worker support.");return;}
 const urls=[...new Set(QUESTIONS.flatMap(q=>[q.visual_content?.image_url,...(q.original_source?.explanation_image_urls||[])].filter(Boolean)))];
 try{const reg=await navigator.serviceWorker.ready;if(!reg.active)throw Error("No active offline worker");reg.active.postMessage({type:"CACHE_FIGURES",urls});toast("Preparing "+urls.length+" external figures for offline use…");}
 catch(e){toast("Offline preparation unavailable: "+e.message);}
};
navigator.serviceWorker?.addEventListener("message",event=>{if(event.data?.type==="CACHE_FIGURES_RESULT")toast("Offline figures: "+event.data.cached+" saved, "+event.data.failed+" unavailable.");});
let scale=1,dx=0,dy=0,lastDistance=null,dragStart=null;const pointers=new Map();
function updateZoom(){largeImage.style.transform="translate("+dx+"px,"+dy+"px) scale("+scale+")";}
function zoom(value){scale=Math.min(8,Math.max(1,value));if(scale===1){dx=0;dy=0;}updateZoom();}
function openFigure(image){if(!image.src)return;largeImage.src=image.currentSrc||image.src;largeImage.alt=image.alt||"Clinical figure";caption.textContent=image.closest("figure")?.querySelector("figcaption")?.textContent||image.alt||"Clinical figure · pinch or use +/− to zoom";lightbox.hidden=false;document.documentElement.classList.add("reader-modal-open");zoom(1);$("[data-lightbox-close]").focus();}
function closeFigure(){lightbox.hidden=true;largeImage.removeAttribute("src");document.documentElement.classList.remove("reader-modal-open");pointers.clear();}
$("[data-lightbox-close]").onclick=closeFigure;$("[data-zoom-in]").onclick=()=>zoom(scale*1.3);$("[data-zoom-out]").onclick=()=>zoom(scale/1.3);$("[data-zoom-reset]").onclick=()=>zoom(1);
lightbox.addEventListener("wheel",event=>{event.preventDefault();zoom(scale*(event.deltaY<0?1.12:0.88));},{passive:false});
lightbox.addEventListener("pointerdown",e=>{if(e.target!==largeImage)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});largeImage.setPointerCapture(e.pointerId);dragStart={x:e.clientX,y:e.clientY,dx,dy};});
lightbox.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const ps=[...pointers.values()];
 if(ps.length===2){const distance=Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y);if(lastDistance)zoom(scale*distance/lastDistance);lastDistance=distance;}
 else if(ps.length===1&&scale>1&&dragStart){dx=dragStart.dx+e.clientX-dragStart.x;dy=dragStart.dy+e.clientY-dragStart.y;updateZoom();}
});
function endPointer(e){pointers.delete(e.pointerId);lastDistance=null;dragStart=null;}
lightbox.addEventListener("pointerup",endPointer);lightbox.addEventListener("pointercancel",endPointer);
largeImage.addEventListener("dblclick",()=>zoom(scale>1?1:2));
let lastFocus=null;
document.addEventListener("keydown",e=>{
 const editable=e.target.closest("input,textarea,select,[contenteditable]");
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openSearch();return;}
 if(e.key==="/"&&!editable&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();openSearch();return;}
 if(e.key==="Escape"){if(!lightbox.hidden){closeFigure();return;}if(!dlg.hidden){closeSearch();return;}}
 if(!editable&&e.altKey&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
   const button=document.querySelector(e.key==="ArrowRight"?'button[data-question-next]:not(:disabled)':'button[data-question-prev]:not(:disabled)');
   if(button){e.preventDefault();button.click();}
 }
});
window.addEventListener("hashchange",()=>{if(!dlg.hidden)closeSearch();});
function showImageError(img){
 if(img.dataset.readerFailed)return;img.dataset.readerFailed="1";img.style.display="none";
 const holder=document.createElement("div");holder.className="reader-image-error";
 const span=document.createElement("span");span.textContent="Figure unavailable. Check network access or prepare it for offline viewing.";
 const retry=document.createElement("button");retry.type="button";retry.textContent="Retry figure";retry.onclick=()=>{img.style.display="";holder.remove();img.dataset.readerFailed="";img.src=img.src.split("#")[0]+"#retry-"+Date.now();};
 holder.append(span,retry);img.insertAdjacentElement("afterend",holder);
}
const readerImageAlt=new Map();
for(const q of QUESTIONS){
 const v=q.visual_content||{};
 if(v.image_url)readerImageAlt.set(v.image_url,v.image_alt||"Clinical source figure for question "+q.id);
 const urls=q.original_source?.explanation_image_urls||[];
 urls.forEach((url,i)=>readerImageAlt.set(url,"Explanation figure "+(i+1)+" for question "+q.id));
}
function enhanceContent(){
 document.querySelectorAll(".question-visual img,.explanation-image-grid img,.original-source-card img,.discussion-source-answer img").forEach(img=>{
 if(img.dataset.readerEnhanced)return;img.dataset.readerEnhanced="1";
 const preciseAlt=readerImageAlt.get(img.currentSrc||img.src);
 if(preciseAlt)img.alt=preciseAlt;
 if(!img.closest("figure")&&!img.parentElement.querySelector(".reader-figure-caption")){
  const figureCaption=document.createElement("p");figureCaption.className="reader-figure-caption";
  figureCaption.textContent=img.alt||"Clinical figure";img.insertAdjacentElement("afterend",figureCaption);
 }
 img.tabIndex=0;img.setAttribute("role","button");img.setAttribute("aria-label",(img.alt||"Clinical figure")+". Tap to enlarge.");
 img.addEventListener("click",()=>openFigure(img));img.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFigure(img);}});
 img.addEventListener("error",()=>showImageError(img));if(img.complete&&img.naturalWidth===0&&img.src)showImageError(img);
 });
 document.querySelectorAll(".sba-table-wrapper,.source-data-table").forEach(el=>{if(el.dataset.readerHint)return;el.dataset.readerHint="1";el.tabIndex=0;el.setAttribute("role","region");el.setAttribute("aria-label",el.getAttribute("aria-label")||"Horizontally scrollable clinical table");
 const hint=document.createElement("p");hint.className="reader-swipe-hint";hint.textContent="↔ Swipe to view full table";el.prepend(hint);});
}
let queued=false;const observer=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;enhanceContent();});});
observer.observe(document.body,{childList:true,subtree:true});enhanceContent();
let prevY=window.scrollY;window.addEventListener("scroll",()=>{
 const y=window.scrollY,d=y-prevY;
 if(Math.abs(d)>8){const hide=y>170&&d>0&&!document.querySelector(".question-nav.is-open");document.documentElement.classList.toggle("reader-scrolling-down",hide);toolbar.classList.toggle("reader-toolbar-hidden",hide);}
 prevY=y;
},{passive:true});
})();

const FIREBASE_VERSION = "12.17.1";
const QUESTIONS = Array.isArray(window.__FINAL_SBAS_QUESTIONS__) ? window.__FINAL_SBAS_QUESTIONS__ : [];
const questionById = new Map(QUESTIONS.map((q) => [Number(q.id), q]));
const config = window.FINAL_SBA_FIREBASE_CONFIG || {};
const configured = Boolean(config.apiKey && config.projectId && config.appId && !String(config.apiKey).startsWith("PASTE_") && !String(config.projectId).startsWith("PASTE_"));
const adjectives = [
  "Brilliant","Calm","Capable","Careful","Cheerful","Clear","Clever","Confident","Curious","Diligent","Focused","Gentle","Insightful","Keen","Kind","Lucid","Mindful","Patient","Precise","Prepared","Quick","Resilient","Sharp","Steady","Thoughtful","Thorough","Vigilant","Wise"
];
const medications = [
  "Propofol","Sevoflurane","Desflurane","Isoflurane","Ketamine","Sugammadex","Rocuronium","Cisatracurium","Atracurium","Dexmedetomidine","Remifentanil","Fentanyl","Lidocaine","Bupivacaine","Levobupivacaine","Neostigmine","Glycopyrrolate","Ondansetron","Dexamethasone","Phenylephrine","Ephedrine","Norepinephrine"
];
const discussionState = { firebase:null, authPromise:null, uid:null, mounts:new Map(), threads:[], myQuestionIds:new Set(), listScope:"all", groupMode:"recent" };

function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, (ch) => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[ch])); }
function hashString(value) { let h1=0x811c9dc5; for (let i=0;i<value.length;i++){ h1 ^= value.charCodeAt(i); h1 = Math.imul(h1,0x01000193); } return h1>>>0; }
function pseudonymForUid(uid) {
  const h1 = hashString(uid);
  const h2 = hashString(uid.split("").reverse().join(""));
  const adjective = adjectives[h1 % adjectives.length];
  const medication = medications[h2 % medications.length];
  const number = 100 + ((Math.imul(h1 ^ h2, 2654435761) >>> 0) % 900);
  return `${adjective} ${medication} ${number}`;
}
function initialsForName(name) { return name.split(/\s+/).slice(0,2).map((part)=>part[0]||"").join("").toUpperCase(); }
function questionMeta(question) {
  const source = question?.original_source || {};
  return {
    topic: question?.category || "Other",
    book: source.book_short_title || source.book_title || "Question bank",
    sourceGroup: source.source_group || "",
    snippet: String(question?.question || "").replace(/\s+/g," ").trim().slice(0,220)
  };
}
function relativeTime(date) {
  if (!date) return "just now";
  const seconds = Math.max(0, Math.round((Date.now()-date.getTime())/1000));
  if (seconds < 60) return "just now";
  const minutes=Math.floor(seconds/60); if(minutes<60) return `${minutes} min ago`;
  const hours=Math.floor(minutes/60); if(hours<24) return `${hours} h ago`;
  const days=Math.floor(hours/24); if(days<30) return `${days} d ago`;
  return date.toLocaleDateString(undefined,{day:"numeric",month:"short",year:date.getFullYear()!==new Date().getFullYear()?"numeric":undefined});
}
function timestampDate(value) { try { return value?.toDate ? value.toDate() : value instanceof Date ? value : null; } catch { return null; } }

async function loadFirebase() {
  if (!configured) throw new Error("Firebase discussion service has not been configured yet.");
  if (discussionState.firebase) return discussionState.firebase;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`)
  ]);
  const app = appMod.initializeApp(config);
  const auth = authMod.getAuth(app);
  try { await authMod.setPersistence(auth, authMod.browserLocalPersistence); } catch {}
  const db = fsMod.getFirestore(app);
  discussionState.firebase = {app,auth,db,authMod,fsMod};
  return discussionState.firebase;
}
async function ensureAnonymousUser() {
  if (discussionState.uid) return discussionState.uid;
  if (discussionState.authPromise) return discussionState.authPromise;
  discussionState.authPromise = (async()=>{
    const {auth,authMod} = await loadFirebase();
    if (!auth.currentUser) await authMod.signInAnonymously(auth);
    discussionState.uid = auth.currentUser?.uid || null;
    if (!discussionState.uid) throw new Error("Anonymous sign-in did not complete.");
    return discussionState.uid;
  })().finally(()=>{ discussionState.authPromise=null; });
  return discussionState.authPromise;
}

function questionIdFromExplanation(panel) {
  const card = panel.closest(".question-card");
  const id = Number((card?.id || "").match(/(?:book-)?question-(\d+)$/)?.[1]);
  return id || Number(panel.dataset.bookExplanationFor) || null;
}
function setupMessageHtml() {
  return `<div class="discussion-status">Discussion is built into this version but Firebase is not configured yet. Add the normal Firebase Web app configuration in the marked <strong>FINAL_SBA_FIREBASE_CONFIG</strong> block, then enable Anonymous Authentication and publish the supplied Firestore rules.</div>`;
}
function offlineMessageHtml() { return `<div class="discussion-status offline">You are offline. The question bank remains available, but shared discussion requires an internet connection.</div>`; }
function baseDiscussionHtml(questionId) {
  return `<div class="discussion-head"><div><h4>Discussion <span data-discussion-count>0</span></h4><p>User-contributed discussion may contain errors. Verify against authoritative sources.</p></div><button class="discussion-open-page" type="button" data-open-discussion-page="${questionId}">Open thread →</button></div><div data-discussion-content></div>`;
}

function ensureDiscussionEmbeds(root=document) {
  root.querySelectorAll?.(".explanation-panel, .book-explanation").forEach((panel)=>{
    if (panel.querySelector(":scope > .discussion-embed")) return;
    const questionId = questionIdFromExplanation(panel);
    if (!questionId || !questionById.has(questionId)) return;
    const section=document.createElement("section"); section.className="discussion-embed"; section.dataset.discussionQuestionId=questionId; section.innerHTML=baseDiscussionHtml(questionId); panel.appendChild(section); mountDiscussion(section, questionId);
  });
}

async function mountDiscussion(container, questionId) {
  if (discussionState.mounts.has(container)) return;
  const content=container.querySelector("[data-discussion-content]");
  if (!configured) { content.innerHTML=setupMessageHtml(); return; }
  if (!navigator.onLine) { content.innerHTML=offlineMessageHtml(); return; }
  content.innerHTML='<div class="discussion-status">Loading discussion…</div>';
  try {
    const uid=await ensureAnonymousUser();
    const fb=await loadFirebase();
    const q=fb.fsMod.query(fb.fsMod.collection(fb.db,"comments"),fb.fsMod.where("questionId","==",Number(questionId)));
    const unsubscribe=fb.fsMod.onSnapshot(q,(snapshot)=>{
      const comments=snapshot.docs.map((d)=>({id:d.id,...d.data()})).filter((c)=>c.status!=="hidden");
      comments.sort((a,b)=>(timestampDate(a.createdAt)?.getTime()||0)-(timestampDate(b.createdAt)?.getTime()||0));
      renderDiscussion(container,questionId,comments,uid);
    },(error)=>{ content.innerHTML=`<div class="discussion-status error">Unable to load discussion. ${escapeHtml(error.message||"")}</div>`; });
    discussionState.mounts.set(container,unsubscribe);
  } catch(error) { content.innerHTML=`<div class="discussion-status error">Unable to start discussion. ${escapeHtml(error.message||"")}</div>`; }
}

function renderDiscussion(container, questionId, comments, uid) {
  const content=container.querySelector("[data-discussion-content]");
  const active=comments.filter((c)=>c.status==="active");
  const count=container.querySelector("[data-discussion-count]"); if(count) count.textContent=String(active.length);
  const byId=new Map(comments.map((c)=>[c.id,c]));
  const roots=comments.filter((c)=>!c.rootId && !c.parentId);
  const replies=comments.filter((c)=>c.rootId || c.parentId);
  const name=pseudonymForUid(uid);
  const commentHtml=(comment,isReply=false)=>{
    const deleted=comment.status==="deleted";
    const author=pseudonymForUid(comment.authorUid||"anonymous");
    const mine=comment.authorUid===uid;
    return `<article class="discussion-comment${isReply?" reply":""}" data-comment-id="${escapeHtml(comment.id)}"><span class="discussion-avatar" aria-hidden="true">${escapeHtml(initialsForName(author))}</span><div class="discussion-comment-content"><div class="discussion-comment-header"><strong>${escapeHtml(author)}</strong><span>${escapeHtml(relativeTime(timestampDate(comment.createdAt)))}</span></div><p class="discussion-comment-text${deleted?" deleted":""}">${deleted?"<em>Comment deleted by author.</em>":escapeHtml(comment.body)}</p>${deleted?"":`<div class="discussion-comment-actions"><button type="button" data-reply-comment="${escapeHtml(comment.id)}">Reply</button>${mine?`<button type="button" data-delete-comment="${escapeHtml(comment.id)}">Delete</button>`:`<button type="button" data-report-comment="${escapeHtml(comment.id)}">Report</button>`}</div>`}</div></article>`;
  };
  let list="";
  for(const root of roots){
    list += commentHtml(root,false);
    for(const reply of replies.filter((r)=>(r.rootId||r.parentId)===root.id || r.rootId===root.id)) list += commentHtml(reply,true);
  }
  // Orphan replies are still shown rather than disappearing if a malformed/old parent is absent.
  for(const reply of replies.filter((r)=>!byId.has(r.rootId||r.parentId))) list += commentHtml(reply,true);
  content.innerHTML=`${comments.length?`<div class="discussion-list">${list}</div>`:'<div class="discussion-empty">No comments yet. Start the discussion for this question.</div>'}<div data-reply-note></div><form class="discussion-composer" data-discussion-form><textarea maxlength="1000" placeholder="Add a comment…" aria-label="Add an anonymous comment"></textarea><div class="discussion-composer-footer"><small>Posting as <strong class="discussion-name">${escapeHtml(name)}</strong>. <span class="discussion-char-count"><span data-char-count>0</span>/1000</span></small><button class="discussion-post" type="submit">Post anonymously</button></div></form>`;
  const form=content.querySelector("[data-discussion-form]");
  const textarea=form.querySelector("textarea");
  textarea.addEventListener("input",()=>{ content.querySelector("[data-char-count]").textContent=textarea.value.length; });
  form.addEventListener("submit",async(event)=>{
    event.preventDefault(); const body=textarea.value.trim(); if(!body) return;
    const replyId=form.dataset.replyTo||null; const parent=replyId?byId.get(replyId):null;
    const button=form.querySelector("button[type=submit]"); button.disabled=true;
    try { await createComment(questionId,body,parent); textarea.value=""; form.dataset.replyTo=""; content.querySelector("[data-reply-note]").innerHTML=""; content.querySelector("[data-char-count]").textContent="0"; }
    catch(error){ alert(`Unable to post comment: ${error.message||error}`); }
    finally{ button.disabled=false; }
  });
  content.querySelectorAll("[data-reply-comment]").forEach((button)=>button.addEventListener("click",()=>{
    const target=byId.get(button.dataset.replyComment); if(!target) return;
    form.dataset.replyTo=target.id; content.querySelector("[data-reply-note]").innerHTML=`<div class="discussion-reply-note">Replying to <strong>${escapeHtml(pseudonymForUid(target.authorUid))}</strong><button type="button" data-cancel-reply>Cancel</button></div>`;
    content.querySelector("[data-cancel-reply]")?.addEventListener("click",()=>{ form.dataset.replyTo=""; content.querySelector("[data-reply-note]").innerHTML=""; });
    textarea.focus();
  }));
  content.querySelectorAll("[data-delete-comment]").forEach((button)=>button.addEventListener("click",async()=>{ if(confirm("Delete your comment? Replies will remain visible.")) { try{await softDeleteComment(questionId,button.dataset.deleteComment);}catch(error){alert(`Unable to delete comment: ${error.message||error}`);} } }));
  content.querySelectorAll("[data-report-comment]").forEach((button)=>button.addEventListener("click",async()=>{ try{await reportComment(questionId,button.dataset.reportComment); button.textContent="Reported ✓"; button.disabled=true;}catch(error){alert(`Unable to report comment: ${error.message||error}`);} }));
}

async function createComment(questionId,body,parent=null){
  const uid=await ensureAnonymousUser(); const fb=await loadFirebase(); const question=questionById.get(Number(questionId)); const meta=questionMeta(question);
  const commentRef=fb.fsMod.doc(fb.fsMod.collection(fb.db,"comments")); const threadRef=fb.fsMod.doc(fb.db,"threads",String(questionId));
  await fb.fsMod.runTransaction(fb.db,async(tx)=>{
    const thread=await tx.get(threadRef); const count=thread.exists()?Number(thread.data().commentCount)||0:0;
    tx.set(commentRef,{questionId:Number(questionId),authorUid:uid,body:body.slice(0,1000),parentId:parent?.id||null,rootId:parent?(parent.rootId||parent.id):null,status:"active",createdAt:fb.fsMod.serverTimestamp()});
    tx.set(threadRef,{questionId:Number(questionId),topic:meta.topic,book:meta.book,sourceGroup:meta.sourceGroup,questionSnippet:meta.snippet,commentCount:count+1,lastActivityAt:fb.fsMod.serverTimestamp()},{merge:true});
  });
}
async function softDeleteComment(questionId,commentId){
  const uid=await ensureAnonymousUser(); const fb=await loadFirebase(); const commentRef=fb.fsMod.doc(fb.db,"comments",commentId); const threadRef=fb.fsMod.doc(fb.db,"threads",String(questionId));
  await fb.fsMod.runTransaction(fb.db,async(tx)=>{ const [comment,thread]=await Promise.all([tx.get(commentRef),tx.get(threadRef)]); if(!comment.exists()) throw new Error("Comment not found."); if(comment.data().authorUid!==uid) throw new Error("You can delete only your own comment."); tx.update(commentRef,{body:"",status:"deleted",deletedAt:fb.fsMod.serverTimestamp()}); if(thread.exists()) tx.update(threadRef,{commentCount:Math.max(0,(Number(thread.data().commentCount)||1)-1),lastActivityAt:fb.fsMod.serverTimestamp()}); });
}
async function reportComment(questionId,commentId){
  const uid=await ensureAnonymousUser(); const fb=await loadFirebase(); const reportRef=fb.fsMod.doc(fb.db,"reports",`${commentId}_${uid}`); await fb.fsMod.setDoc(reportRef,{questionId:Number(questionId),commentId,reporterUid:uid,createdAt:fb.fsMod.serverTimestamp()});
}

function discussionHeader(){
  return `<header class="site-header"><div class="header-inner"><button class="brand" type="button" data-discussion-nav="home"><span class="brand-mark">F</span><span><strong>Final SBAs</strong><small>Final FRCA Question Bank</small></span></button><nav class="main-nav" aria-label="Main navigation"><button type="button" data-discussion-nav="study-topic">Study by Topic</button><button type="button" data-discussion-nav="mock">Mock exam</button><button type="button" data-discussion-nav="books">Original books</button><button type="button" data-discussion-nav="discussions">Discussions</button></nav></div></header>`;
}
function discussionFooter(){ return `<footer class="site-footer"><div class="page-width footer-inner"><div><strong>Final SBAs</strong><span>Focused practice for the Final FRCA.</span></div><p>Discussion is user-contributed and must not replace authoritative clinical or examination sources.</p></div></footer>`; }
function discussionRoot(){ let root=document.getElementById("discussion-app"); if(!root){root=document.createElement("div");root.id="discussion-app";root.className="discussion-page-shell";document.body.appendChild(root);} return root; }
function hideOtherAppsForDiscussion(){ document.getElementById("app")?.setAttribute("hidden",""); document.getElementById("original-book-app")?.remove(); document.getElementById("study-topic-app")?.remove(); document.getElementById("autosaved-session-app")?.remove(); }
function showCoreAfterDiscussion(){
  document.getElementById("discussion-app")?.remove();
  const app=document.getElementById("app");
  if(!app) return;
  const routeRoot = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean)[0] || "";
  const customRoute = routeRoot === "study-topic" || routeRoot === "books";
  const customApp = document.getElementById("study-topic-app") || document.getElementById("original-book-app") || document.getElementById("autosaved-session-app");
  // The custom Study-by-Topic and Original-Books pages live outside React's
  // #app root. Do not reveal React Home over those pages when the Discussion
  // router observes the same hashchange.
  app.hidden = customRoute || Boolean(customApp);
}

async function loadDiscussionIndex(){
  const root=discussionRoot(); const body=root.querySelector("[data-discussion-index-body]");
  if(!configured){body.innerHTML=setupMessageHtml();return;}
  if(!navigator.onLine){body.innerHTML=offlineMessageHtml();return;}
  body.innerHTML='<div class="discussion-status">Loading discussions…</div>';
  try{
    const uid=await ensureAnonymousUser(); const fb=await loadFirebase();
    const [threadsSnap,mySnap]=await Promise.all([
      fb.fsMod.getDocs(fb.fsMod.query(fb.fsMod.collection(fb.db,"threads"),fb.fsMod.orderBy("lastActivityAt","desc"),fb.fsMod.limit(1000))),
      fb.fsMod.getDocs(fb.fsMod.query(fb.fsMod.collection(fb.db,"comments"),fb.fsMod.where("authorUid","==",uid)))
    ]);
    discussionState.threads=threadsSnap.docs.map((d)=>({id:d.id,...d.data()})).filter((t)=>(Number(t.commentCount)||0)>0);
    discussionState.myQuestionIds=new Set(mySnap.docs.map((d)=>Number(d.data().questionId)).filter(Boolean));
    renderDiscussionIndexList();
  }catch(error){body.innerHTML=`<div class="discussion-status error">Unable to load discussions. ${escapeHtml(error.message||"")}</div>`;}
}
function renderDiscussionIndexList(){
  const root=discussionRoot(); const body=root.querySelector("[data-discussion-index-body]"); if(!body)return;
  let threads=[...discussionState.threads]; if(discussionState.listScope==="mine") threads=threads.filter((t)=>discussionState.myQuestionIds.has(Number(t.questionId)));
  if(!threads.length){body.innerHTML='<div class="discussion-empty">No discussions in this view yet.</div>';return;}
  const card=(t)=>`<button class="discussion-thread-card" type="button" data-thread-question="${Number(t.questionId)}"><div><small>${escapeHtml(t.topic||"Other")} · ${escapeHtml(t.book||"Question bank")}</small><strong>Q${Number(t.questionId)} · ${escapeHtml(t.questionSnippet||questionById.get(Number(t.questionId))?.question||"")}</strong></div><p>${Number(t.commentCount)||0} comment${Number(t.commentCount)===1?"":"s"} · Last activity ${escapeHtml(relativeTime(timestampDate(t.lastActivityAt)))}</p><b>Open →</b></button>`;
  if(discussionState.groupMode==="recent") { body.innerHTML=`<div class="discussion-thread-list">${threads.map(card).join("")}</div>`; return; }
  const key=discussionState.groupMode==="topic"?"topic":"book"; const groups=new Map(); for(const t of threads){const label=t[key]||"Other";(groups.get(label)||groups.set(label,[]).get(label)).push(t);} body.innerHTML=[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([label,items])=>`<section class="discussion-group"><h2>${escapeHtml(label)}</h2><div class="discussion-thread-list">${items.map(card).join("")}</div></section>`).join("");
}
function renderDiscussionsPage(){
  hideOtherAppsForDiscussion(); const root=discussionRoot(); root.innerHTML=`${discussionHeader()}<main class="page-width inner-page discussion-page"><div class="page-heading"><p class="eyebrow">Community learning</p><h1>Discussions</h1><p>Browse questions with user discussion. Comments are shared across Study, Test, Timed, Mock and Original Book modes for the same canonical question.</p></div><div class="discussion-page-toolbar"><div class="discussion-tabs" data-scope-tabs><button class="active" data-discussion-scope="all">All discussions</button><button data-discussion-scope="mine">My discussions</button></div><div class="discussion-tabs" data-group-tabs><button class="active" data-discussion-group="recent">Recent</button><button data-discussion-group="topic">By topic</button><button data-discussion-group="book">By book</button></div></div><div data-discussion-index-body></div></main>${discussionFooter()}`; bindDiscussionPageNav(root); loadDiscussionIndex();
}

function sourceTextHtml(text){
  let references=false;
  return String(text||"").trim().split(/\n\s*\n/).filter(Boolean).map(block=>{
    const lines=block.split(/\n/).map(s=>s.trim()).filter(Boolean);
    if(!lines.length)return "";
    if(/^REFERENCES?\s*:?\s*$/i.test(lines[0])){references=true;return "<h3>References</h3>";}
    if(references)return '<p class="discussion-reference">'+escapeHtml(lines.join(" "))+"</p>";
    if(lines.every(s=>/^(?:[•\-–]|\d+[.)])\s+/.test(s)))return "<ul>"+lines.map(s=>"<li>"+escapeHtml(s.replace(/^(?:[•\-–]|\d+[.)])\s+/,""))+"</li>").join("")+"</ul>";
    return "<p>"+lines.map(escapeHtml).join("<br>")+"</p>";
  }).join("");
}
function sourceAnswerHtml(q){
  const s=q.original_source||{},r=q.answer_review||{},v=q.visual_content||{},key=String(q.reviewed_answer||q.answer||s.answer_letter_in_source||"Not recorded");
  const answer=(q.options||[]).find(opt=>String(opt).toUpperCase().startsWith(key.toUpperCase()+"."));
  const fig=v.image_url?'<figure class="question-visual"><img loading="lazy" src="'+escapeHtml(v.image_url)+'" alt="'+escapeHtml(v.image_alt||"Clinical figure")+'"><figcaption>'+escapeHtml(v.image_alt||"Source figure")+"</figcaption></figure>":"";
  const table=v.responsive_html?'<div class="question-visual">'+v.responsive_html+"</div>":"";
  const expl=(s.explanation_image_urls||[]).map((url,i)=>'<figure class="question-visual"><img loading="lazy" src="'+escapeHtml(url)+'" alt="Explanation figure '+(i+1)+'"><figcaption>Explanation figure '+(i+1)+"</figcaption></figure>").join("");
  return '<section class="discussion-source-answer" aria-label="Answer and explanation"><h2>Answer &amp; explanation</h2><p class="discussion-correct-answer"><strong>Answer: '+escapeHtml(key)+"</strong>"+(answer?" — "+escapeHtml(answer):"")+'</p><p class="discussion-review-status">Source review: '+escapeHtml(String(r.review_status||"not recorded").replaceAll("_"," "))+" · "+escapeHtml(r.reviewed_on||"date not recorded")+"</p>"+fig+table+
  '<div class="discussion-explanation-prose">'+sourceTextHtml(s.original_answer_explanation)+"</div>"+expl+
  '<p class="source-line">'+escapeHtml(s.book_title||"Original book")+" · "+escapeHtml(s.source_group||"")+" · Question "+escapeHtml(s.source_question_number||q.id)+" · Answer page(s) "+escapeHtml((s.answer_printed_pages||s.answer_pdf_pages||[]).join(", ")||"not recorded")+"</p>"+
  '<p class="ai-caveat">Transcribed source text requires checking against the original book and current guidance. This is not a new clinical review.</p></section>';
}

function renderDiscussionQuestionPage(questionId){
  hideOtherAppsForDiscussion(); const root=discussionRoot(); const q=questionById.get(Number(questionId)); if(!q){root.innerHTML=`${discussionHeader()}<main class="page-width inner-page"><div class="empty-state">Question not found.</div></main>${discussionFooter()}`;bindDiscussionPageNav(root);return;}
  const meta=questionMeta(q); root.innerHTML=`${discussionHeader()}<main class="page-width inner-page discussion-page discussion-question-page"><div class="breadcrumbs"><ol><li><button type="button" data-discussion-nav="discussions">Discussions</button></li><li>Q${q.id}</li></ol></div><div class="page-heading"><p class="eyebrow">${escapeHtml(meta.topic)} · ${escapeHtml(meta.book)}</p><h1>Question ${q.id}</h1><p>This dedicated thread uses the same discussion as every appearance of this question in the question bank.</p></div><article class="question-card" id="discussion-question-${q.id}"><div class="question-kicker"><span>Q${q.id}</span><span class="question-source">${escapeHtml(meta.book)}${meta.sourceGroup?` · ${escapeHtml(meta.sourceGroup)}`:""}</span></div><h2>${escapeHtml(q.question)}</h2><div class="discussion-readonly-options">${(q.options||[]).map((option,index)=>`<div class="discussion-readonly-option"><span>${String.fromCharCode(65+index)}</span><span>${escapeHtml(String(option).replace(/^[A-E]\.\s*/,""))}</span></div>`).join("")}</div>${sourceAnswerHtml(q)}<div class="question-actions"><button class="secondary-button" type="button" data-open-study-question="${q.id}">Open question bank →</button></div></article><section class="discussion-embed" data-discussion-question-id="${q.id}">${baseDiscussionHtml(q.id)}</section></main>${discussionFooter()}`; bindDiscussionPageNav(root); mountDiscussion(root.querySelector(".discussion-embed"),q.id);
}
function bindDiscussionPageNav(root){
  root.querySelectorAll("[data-discussion-nav]").forEach((button)=>button.addEventListener("click",()=>{const route=button.dataset.discussionNav; location.hash=route==="home"?"#/":`#/${route}`;}));
  root.querySelectorAll("[data-discussion-scope]").forEach((button)=>button.addEventListener("click",()=>{discussionState.listScope=button.dataset.discussionScope;root.querySelectorAll("[data-discussion-scope]").forEach((b)=>b.classList.toggle("active",b===button));renderDiscussionIndexList();}));
  root.querySelectorAll("[data-discussion-group]").forEach((button)=>button.addEventListener("click",()=>{discussionState.groupMode=button.dataset.discussionGroup;root.querySelectorAll("[data-discussion-group]").forEach((b)=>b.classList.toggle("active",b===button));renderDiscussionIndexList();}));
  root.addEventListener("click",(event)=>{const thread=event.target.closest("[data-thread-question]");if(thread)location.hash=`#/discussion/${thread.dataset.threadQuestion}`; const open=event.target.closest("[data-open-study-question]");if(open){const q=questionById.get(Number(open.dataset.openStudyQuestion)); if(q) location.hash=`#/study-topic`;}});
}
function renderDiscussionRoute(){
  const parts=location.hash.replace(/^#\/?/,"").split("/").filter(Boolean);
  if(parts[0]==="discussions") renderDiscussionsPage(); else if(parts[0]==="discussion"&&parts[1]) renderDiscussionQuestionPage(Number(parts[1])); else showCoreAfterDiscussion();
}

document.addEventListener("click",(event)=>{ const open=event.target.closest("[data-open-discussion-page]"); if(open){event.preventDefault();location.hash=`#/discussion/${open.dataset.openDiscussionPage}`;} });
const explanationObserver=new MutationObserver(()=>{ ensureDiscussionEmbeds(document); for(const [element,unsubscribe] of discussionState.mounts){if(!element.isConnected){try{unsubscribe?.();}catch{} discussionState.mounts.delete(element);}} });
explanationObserver.observe(document.body,{childList:true,subtree:true});
ensureDiscussionEmbeds(document);
window.addEventListener("hashchange",()=>setTimeout(renderDiscussionRoute,0));
window.addEventListener("online",()=>{ensureDiscussionEmbeds(document); if(location.hash.startsWith("#/discussions")||location.hash.startsWith("#/discussion/")) renderDiscussionRoute();});
renderDiscussionRoute();

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const root=process.cwd();
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const manifest=JSON.parse(read("data/bank-index.json"));
const groups=manifest.books.map(entry=>JSON.parse(read(entry.path)));
const questions=groups.flat().sort((a,b)=>a.id-b.id);
assert.equal(questions.length,1187,"Question count must not change");
assert.equal(new Set(questions.map(q=>q.id)).size,1187,"Question IDs must remain unique");
assert.deepEqual(questions.map(q=>q.id),Array.from({length:1187},(_,i)=>i+1),"Question IDs must remain stable and contiguous");
for(const [i,entry] of manifest.books.entries())assert.equal(groups[i].length,entry.count,"Book count mismatch: "+entry.name);
for(const q of questions){
  assert.equal(typeof q.question,"string","Missing stem Q"+q.id);
  assert.ok(Array.isArray(q.options),"Missing options Q"+q.id);
  assert.ok(q.original_source?.book_title,"Missing source book Q"+q.id);
  assert.ok(q.original_source?.original_answer_explanation,"Missing explanation Q"+q.id);
  assert.ok(q.answer_review?.reviewed_on,"Historical review date missing Q"+q.id);
}
const html=read("index.html");
assert.ok(!html.includes('id="question-data"'),"Question payload must not be in HTML shell");
assert.ok(!html.includes("Work through 1187 single best answer"),"Homepage redundant copy restored");
assert.ok(html.includes("assets/bootstrap.js"),"Missing loader");
for(const file of ["assets/source-typography.js","assets/contrast.css","assets/core-app.js","assets/study-enhancements.js","assets/discussions.js","assets/reader.js","assets/pwa.js","assets/app.css","assets/reader.css","service-worker.js"])assert.ok(read(file).length>100,"Missing asset "+file);
assert.ok(read("assets/discussions.js").includes("sourceAnswerHtml(q)"),"Discussion answer missing");
assert.ok(read("assets/reader.js").includes("original_answer_explanation"),"Full-text explanation index missing");
assert.ok(read("service-worker.js").includes("CACHE_FIGURES"),"Offline image cache missing");
console.log("PASS: 1,187 IDs; all five books; explanations, review dates, app assets, discussion answer and offline image support.");

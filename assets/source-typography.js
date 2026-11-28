/* Renders only structural markers already present in extracted source text.
   Does not infer the layout of an unavailable source PDF. */
(function(root){
"use strict";
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const bull=/^\s*(?:[•●▪◦*]|[-–])\s+(.+)$/;
const num=/^\s*(\d{1,3})[.)]\s+(.+)$/;
const heading=/^(?:Further reading|References?|Suggested reading|Bibliography|Key points)\s*:?\s*$/i;
const answer=/^(?:Answer\s*:?\s*[A-E]\b|\d{1,3}\.\s*[A-E]\b)/i;
const clean=s=>String(s??"").replace(/\r\n?/g,"\n").replace(/\u00a0/g," ").trim();
function render(input){
 const output=[];let references=false;
 const blocks=clean(input).split(/\n\s*\n/);
 const para=(texts,cls="")=>{
  const value=texts.map(x=>x.trim()).filter(Boolean).join(" ").replace(/[ \t]{2,}/g," ");
  if(value)output.push("<p"+(cls?' class="'+cls+'"':"")+">"+escape(value)+"</p>");
 };
 for(const block of blocks){
  const lines=block.split("\n").map(x=>x.trim()).filter(Boolean);
  if(!lines.length)continue;
  if(heading.test(lines[0])){
   references=/reading|reference|bibliography/i.test(lines[0]);
   output.push('<h4 class="source-format-heading">'+escape(lines.shift())+"</h4>");
   if(!lines.length)continue;
  }
  if(references){
   let citation=[];
   for(const line of lines){
    if(/^\d{1,3}[.)]\s+/.test(line)&&citation.length){para(citation,"source-format-reference");citation=[];}
    citation.push(line);
   }
   if(citation.length)para(citation,"source-format-reference");
   continue;
  }
  if(lines.length===1&&answer.test(lines[0])){para(lines,"source-format-answer");continue;}
  let text=[],list=[],type="",start=1;
  const flushText=()=>{if(text.length)para(text);text=[];};
  const flushList=()=>{
   if(list.length){
    const startAttr=type==="ol"&&start!==1?' start="'+start+'"':"";
    output.push("<"+type+' class="source-format-list"'+startAttr+">"+
      list.map(x=>"<li>"+escape(x)+"</li>").join("")+"</"+type+">");
   }
   list=[];type="";start=1;
  };
  for(const line of lines){
   const b=line.match(bull),n=line.match(num);
   const kind=b?"ul":n&&!answer.test(line)?"ol":"";
   if(!kind){flushList();text.push(line);continue;}
   flushText();
   if(type&&type!==kind)flushList();
   if(!type){type=kind;start=n?Number(n[1]):1;}
   list.push(b?b[1]:n[2]);
  }
  flushText();flushList();
 }
 return output.join("\n");
}
root.FinalSbaSourceTypography=Object.freeze({render,normalise:clean});
})(typeof window!=="undefined"?window:globalThis);

import { proofSchema } from './proof-schema.mjs';
import { proofPages } from './proof-pages.mjs';
import { proofHeader } from './proof-header.mjs';
import { proofContinue } from './proof-continue.mjs';
import { proofUnits } from './proof-units.mjs';
import { proofSplit } from './proof-split.mjs';
import { proofIssues } from './proof-issues.mjs';
import { proofExport } from './proof-export.mjs';
const root=document.querySelector('main'), id=n=>document.getElementById(n);
function node(parent,tag,text='',cls=''){
  const n=document.createElement(tag);
  n.className=cls;n.textContent=text;parent.append(n);return n;
}
const box=(el,cls='panel')=>node(el,'div','',cls);
const label=(el,text)=>node(el,'span',text,'flag');
function action(parent,text,key,fn,primary=false,disabled=false){
  const b=node(parent,'button',text,primary?'primary':'');
  b.type='button';b.id=key;b.disabled=disabled;b.onclick=fn;return b;
}
function pick(parent,name,key,choices,current,change){
  const wrap=node(parent,'label',name+' ');
  const el=node(wrap,'select');el.id=key;
  for(const [k,v] of choices)el.add(new Option(v,String(k)));
  el.value=String(current);el.onchange=()=>change(el.value);return el;
}
function page(title,caption){
  root.replaceChildren();const h=node(root,'header');
  node(h,'b',document.body.dataset.edition);
  node(h,'span','虚构样例 · 仅本页有效');
  node(root,'h1',title);node(root,'p',caption,'meta');
}
function save(name,data,mime='text/plain'){
  const a=document.createElement('a');a.download=name;
  a.href=URL.createObjectURL(new Blob([data],{type:mime+';charset=utf-8'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1200);
}
function focus(key){const t=id(key);if(t){t.focus({preventScroll:true});t.scrollIntoView({block:'nearest'});}}

import {extraction} from './demo.mjs';
const tables=extraction.tables.map(t=>({doc:'sample',id:'t'+t.table_number,page:t.page,header:t.data[0],rows:t.data.slice(1)}));
let selected=1,history=[tables.map(t=>[t.id])],onlyOpen=false,pinned=null;
const flags=[];
function flag(i,row,kind){flags.push({id:'q'+flags.length,table:tables[i].id,page:tables[i].page,row,kind,state:'open'});}
for(const issue of proofSchema(tables)){
 if(issue.kind==='width'){
  const t=tables[issue.index];
  t.rows.forEach((r,i)=>{if(t.header.length!==r.length)flag(issue.index,i+2,'width');});
 }
}
for(const [i,t]of tables.entries()){
 if(t.header.some(x=>!x))flag(i,1,'header');
 for(const n of proofHeader(t.header,t.rows))flag(i,n+1,'header');
 if(i){
  const prev=tables[i-1];
  if(proofContinue(prev,t).adjacent)flag(i,1,'continuation');
  const tags=x=>({unit:x.header[1],footnote:x.rows.some(r=>r.some(v=>v?.includes('*')))});
  for(const diff of proofUnits(tags(prev),tags(t)))if(['unit','footnote'].includes(diff))flag(i,1,diff);
 }
}
const types={unit:'计量单位改变',footnote:'脚注范围变化',width:'列数不齐',continuation:'可能是续表',header:'表头重复或缺失'};
function proofView(){
 page('逐页核对表格','模拟提取结果 · 只标疑点，保留原始值和原始顺序。');
 const stats=proofIssues(flags,0,'none');
 const toolbar=box(root,'actions');
 pick(toolbar,'当前表格','proof-select',tables.map((x,i)=>[i,'表 '+(i+1)+' · 第 '+x.page+' 页']),selected,x=>{pinned=null;selected=+x;proofView();});
 action(toolbar,onlyOpen?'查看所有疑点':'只看待核对','proof-filter',()=>{onlyOpen=!onlyOpen;proofView();});
 node(root,'p','全稿 '+stats.total+' 处疑点 · 待核对 '+stats.open);
 const t=tables[selected],grid=box(root,'extra-grid');
 const paper=node(grid,'article','','paper');
 node(paper,'small','虚构原页 · 第 '+t.page+' 页');
 node(paper,'h2','山地降雨观测');
 const table=node(paper,'table');
 for(const [i,row]of [t.header,...t.rows].entries()){
   const line=node(table,'tr');line.id='line-'+i;
   if(pinned===i)line.className='highlighted';
   if(i){
     const ref=proofPages(tables.map(t=>({...t,rows:t.rows.length})),t.doc,t.id,i);
     if(!ref||ref.page!==t.page)throw Error('page mismatch');
   }
   for(let j=0;j<Math.max(row.length,t.header.length);j++){
     const cell=node(line,i?'td':'th',row[j]??'');
     if(row[j]==null)node(cell,'small',j>=row.length?'缺列':i?'空值':'缺表头','proof-badge');
   }
 }
 node(paper,'p','底色标签为校对标记。空值、缺列与零分别显示。星号保留原表的脚注标记。');
 const info=node(grid,'article');
 if(selected){
   const prev=tables[selected-1],evidence=proofContinue(prev,t);
   node(info,'h2','第 '+t.page+' 页与第 '+prev.page+' 页对照');
   node(info,'p','上页 · '+prev.page+'　'+prev.header.map(v=>v||'缺表头').join(' · '));
   node(info,'p','本页 · '+t.page+'　'+t.header.map(v=>v||'缺表头').join(' · '));
   node(info,'p',(evidence.adjacent?'相邻页':'页码间断')+' · '+(evidence.width?'列数相同':'列数不同')+' · '+evidence.matching+' 列表头一致');
   const joined=history.at(-1).some(g=>g.includes(prev.id)&&g.includes(t.id));
   action(info,joined?'重新拆开':'确认是同一张表','proof-join',()=>{
     history=proofSplit(history,prev.id,t.id,joined?'split':'join');proofView();
   },false);
   action(info,'撤销上次分组','proof-undo',()=>{history=proofSplit(history,prev.id,t.id,'undo');proofView();},false,history.length<2);
 }
 node(info,'p','人工分组（页码）　'+history.at(-1).map(g=>g.map(id=>tables.find(t=>t.id===id).page).join(' + ')).join('　/　'));
 const list=box(root,'focus-panel');
 node(list,'h2','第 '+t.page+' 页疑点');
 for(const [i,r]of flags.entries()){
   if(r.table!==t.id||(onlyOpen&&r.state!=='open'))continue;
   const line=box(list,'row');
   node(line,'strong','第 '+r.row+' 行 · '+types[r.kind]);
   action(line,'回到原行','locate-'+i,()=>{
     pinned=r.row-1;proofView();const row=id('line-'+pinned);row.tabIndex=-1;row.focus();row.scrollIntoView({block:'center'});
   });
   action(line,r.state==='open'?'已核对':'重新打开','mark-'+i,()=>{
     const result=proofIssues(flags,i,r.state==='open'?'resolve':'reopen');
     flags[i]={...flags[i],state:result.rows[i].state};proofView();
   });
 }
 action(root,'下载复查单','extra-export',()=>save('checks.json',JSON.stringify(proofExport(flags)),'application/json'),true);
}
proofView();

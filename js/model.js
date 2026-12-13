/* Model catatan: aturan murni (tanpa localStorage, tanpa DOM). */
import {uid} from './utils.js';

export const SCHEMA=3;
export const STAGE1='Tahap 1';

/* ---------- Sistem Target: model, progres, status ----------
   note.type: 'note' (Biasa) | 'target' | 'chain' (Berantai).
   note.goal tetap disimpan (= type bukan 'note') supaya backup lama dan baru saling terbaca.
   note.plan (opsional): {deadline:ms|null, items:[{id,text,done}], stages:[{id,title,items:[...]}]}
   Target memakai items, Berantai memakai stages. Pada Biasa, plan disimpan tapi tidak ditampilkan. */
export function typeOf(n){
  if(!n.goal)return 'note';
  var st=n.plan&&n.plan.stages;
  return (st&&st.length)||n.type==='chain'?'chain':'target';
}
/* pindahkan pekerjaan langsung ke tahap pertama (dibuat kalau belum ada), di urutan paling atas */
export function toStages(p){
  if(!p||!p.items||!p.items.length)return;
  if(!p.stages.length)p.stages.push({id:uid(),title:STAGE1,items:[]});
  p.stages[0].items=p.items.concat(p.stages[0].items);
  p.items=[];
}
/* lebur semua tahapan jadi satu daftar sesuai urutan */
export function toFlat(p){
  if(!p||!p.stages||!p.stages.length)return;
  p.stages.forEach(function(s){p.items=p.items.concat(s.items)});
  p.stages=[];
}
/* aman dijalankan berulang; tidak mengubah 'updated' dan tidak membuang apa pun */
export function normalizeNote(n){
  if(n.plan){
    if(!Array.isArray(n.plan.items))n.plan.items=[];
    if(!Array.isArray(n.plan.stages))n.plan.stages=[];
    n.plan.stages.forEach(function(s){if(!Array.isArray(s.items))s.items=[]});
  }
  n.type=typeOf(n);n.goal=n.type!=='note';
  if(n.type==='chain')toStages(n.plan);
  return n;
}
export function cleanItems(a){
  return (Array.isArray(a)?a:[]).filter(function(x){return x&&x.id}).map(function(x){
    return Object.assign({},x,{id:String(x.id),text:String(x.text||'').slice(0,200),done:!!x.done})});
}
export function cleanPlan(p){
  if(!p||typeof p!=='object')return null;
  var st=(Array.isArray(p.stages)?p.stages:[]).filter(function(s){return s&&s.id}).map(function(s){
    return Object.assign({},s,{id:String(s.id),title:String(s.title||'').slice(0,80),items:cleanItems(s.items)})});
  var dl=+p.deadline;
  return Object.assign({},p,{deadline:dl>0?dl:null,items:cleanItems(p.items),stages:st});
}
export function countItems(items){
  var d=0;items.forEach(function(i){if(i.done)d++});
  return {total:items.length,done:d,pct:items.length?Math.round(d/items.length*100):0};
}
/* progres keseluruhan: semua pekerjaan di target + semua tahapan, bobot sama.
   Tahapan tanpa pekerjaan tidak ikut dihitung. */
export function progress(n){
  var p=n&&n.goal&&n.plan,all=[];
  if(p){all=all.concat(p.items||[]);(p.stages||[]).forEach(function(s){all=all.concat(s.items||[])})}
  var r=countItems(all);r.has=r.total>0;return r;
}
export function stageProgress(s){var r=countItems(s.items||[]);r.has=r.total>0;return r}
/* Target ber-checklist: selesai = semua tercentang. Tanpa checklist: pakai done manual. */
export function isDone(n){
  if(!n||!n.goal)return false;
  var pr=progress(n);
  return pr.has?pr.done===pr.total:!!n.done;
}
/* status turunan (tidak disimpan): belum | proses | selesai */
export function statusOf(n){
  if(!n||!n.goal)return null;
  if(isDone(n))return 'selesai';
  return progress(n).done>0?'proses':'belum';
}
/* terlambat = penanda tambahan, bukan status: deadline lewat dan belum selesai */
export function isLate(n){
  return !!(n&&n.goal&&n.plan&&n.plan.deadline&&!isDone(n)&&n.plan.deadline<Date.now());
}

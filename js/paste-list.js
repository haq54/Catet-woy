/* Tempel daftar: baca teks berbaris menjadi pekerjaan atau tahapan. */
import {$,uid,toast} from './utils.js';
import {ui} from './state.js';
import {openLayer,closeLayer} from './nav.js';
import {ensurePlan,getList,renderPlan,flushPending} from './plan-editor.js';

function parseList(t){
  var out=[];
  String(t).split(/\r?\n/).forEach(function(line){
    var s=line.replace(/\t/g,' ').trim(),done=false,mk=false,h=false;
    var hm=s.match(/^#{1,6}\s+/);if(hm){h=true;s=s.slice(hm[0].length)}
    var b=s.replace(/^(?:[•▪●○◦·–—]\s*|[-*+](?:\s+|$)|\d{1,3}[.)]\s+)/,'');
    if(b!==s){mk=true;s=b}
    var m=s.match(/^(?:[\[(]\s*([xX✓✔]?)\s*[\])]|([☐☑✅✓✔]))\s*/);
    if(m){mk=true;done=!!(m[1]||(m[2]&&m[2]!=='☐'));s=s.slice(m[0].length)}
    s=s.trim();
    if(s)out.push({text:s.slice(0,200),done:done,head:h||!mk});
  });
  return out;
}
/* Berantai: ada baris bertanda (pekerjaan) DAN baris tanpa tanda (nama tahapan) -> mode bertahap.
   Kalau tidak campur, semua baris jadi pekerjaan seperti biasa. */
function parsePaste(text,key){
  var r=parseList(text),tasks=r.filter(function(x){return !x.head}).length,heads=r.length-tasks;
  var res={all:r,staged:key!=='root'&&tasks>0&&heads>0,groups:[],heads:heads,tasks:tasks};
  if(!res.staged)return res;
  var cur={title:null,items:[]};res.groups=[cur];
  r.forEach(function(x){
    if(!x.head){cur.items.push({text:x.text,done:x.done});return}
    var t=x.text.replace(/\s*:\s*$/,'').slice(0,80);
    if(cur.title===null&&!cur.items.length&&res.groups.length===1){cur.title=t;return}
    cur={title:t,items:[]};res.groups.push(cur);
  });
  return res;
}
function pasteCount(){
  var p=parsePaste($('pmt').value,ui.pasteKey),r=p.all,t='';
  if(p.staged)t='Terdeteksi '+p.heads+' nama tahapan dan '+p.tasks+' pekerjaan';
  else if(r.length){var d=r.filter(function(x){return x.done}).length;t=r.length+' pekerjaan akan ditambahkan'+(d?' ('+d+' sudah selesai)':'')}
  $('pmc').textContent=t;
}
export function openPaste(key){
  flushPending();ui.pasteKey=key;$('pmt').value='';
  $('pmsub').textContent='Satu baris = satu pekerjaan. Penanda seperti -, •, 1. atau [ ] dibuang otomatis. Baris berpenanda [x] atau ✅ dihitung sudah selesai.'
    +(key!=='root'?' Kalau di antara baris bertanda ada baris tanpa tanda (tanpa angka atau simbol), baris itu dibaca sebagai nama tahapan.':'');
  pasteCount();
  $('pm').classList.add('on');openLayer('paste',function(){$('pm').classList.remove('on')});setTimeout(function(){$('pmt').focus()},50);
}
function closePaste(){$('pm').classList.remove('on');closeLayer('paste')}

/* pasang listener satu kali dari app.js */
export function initPasteList(){
  $('pmt').addEventListener('input',pasteCount);
  $('pmx').addEventListener('click',closePaste);
  $('pm').addEventListener('click',function(e){if(e.target===$('pm'))closePaste()});
  $('pmok').addEventListener('click',function(){
    var k=ui.pasteKey,p=ui.cur&&parsePaste($('pmt').value,k),l=ui.cur&&getList(k);
    if(!l||!p||!p.all.length){toast('Tidak ada baris untuk ditambahkan');return}
    if(p.staged){
      var pl=ensurePlan(),idx=pl.stages.findIndex(function(s){return s.id===k}),cur=pl.stages[idx],at=idx+1;
      p.groups.forEach(function(g,gi){
        var its=g.items.map(function(x){return {id:uid(),text:x.text,done:x.done}});
        if(gi===0&&(g.title===null||!cur.title.trim())){
          if(g.title!==null)cur.title=g.title;
          cur.items=cur.items.concat(its);
        }else{
          var ns={id:uid(),title:g.title||'',items:its};pl.stages.splice(at++,0,ns);
        }
      });
      toast(p.heads+' tahapan, '+p.tasks+' pekerjaan ditambahkan');
    }else{
      p.all.forEach(function(x){l.push({id:uid(),text:x.text,done:x.done})});
      toast(p.all.length+' pekerjaan ditambahkan');
    }
    closePaste();renderPlan();
  });
}

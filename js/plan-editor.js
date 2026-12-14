/* Editor rencana target: deadline, daftar pekerjaan, tahapan. */
import {$,uid,esc} from './utils.js';
import {cleanPlan,progress,stageProgress,isDone} from './model.js';
import {ui} from './state.js';
import {tanya} from './exit-prompt.js';
var openPasteCb=function(){};

function pad2(n){return (n<10?'0':'')+n}
export function ensurePlan(){if(!ui.cur.plan)ui.cur.plan={deadline:null,items:[],stages:[]};return ui.cur.plan}
export function getList(key){
  var p=ensurePlan();if(key==='root')return p.items;
  var st=p.stages.filter(function(x){return x.id===key})[0];return st?st.items:null;
}
function dlParts(ms){
  if(!ms)return {d:'',t:''};var x=new Date(ms),t=pad2(x.getHours())+':'+pad2(x.getMinutes());
  return {d:x.getFullYear()+'-'+pad2(x.getMonth()+1)+'-'+pad2(x.getDate()),t:t==='23:59'?'':t};
}
function dlInfo(p){
  if(!p||!p.deadline)return {t:'',c:''};
  if(isDone({goal:true,done:ui.cur&&ui.cur.done,plan:p}))return {t:'Target selesai',c:''};
  var diff=p.deadline-Date.now(),h;
  if(diff<0){h=Math.max(1,Math.floor(-diff/36e5));return {t:'Terlambat '+(h<24?h+' jam':Math.floor(h/24)+' hari'),c:'late'}}
  if(diff<864e5*3){h=Math.max(1,Math.floor(diff/36e5));return {t:'Mendekati tenggat · '+(h<24?h+' jam lagi':Math.ceil(diff/864e5)+' hari lagi'),c:'soon'}}
  return {t:Math.ceil(diff/864e5)+' hari lagi',c:''};
}
function readDeadline(){
  var d=$('pdate').value,t=$('ptime').value||'23:59',p=ensurePlan();
  if(!d)p.deadline=null;
  else{var a=d.split('-'),b=t.split(':');p.deadline=new Date(+a[0],+a[1]-1,+a[2],+b[0],+b[1]).getTime()}
  var i=dlInfo(p),el=$('pdinfo');el.textContent=i.t;el.className='dlinfo '+i.c;
}
var CHK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>';
function itemsHtml(list,key){
  var h='';
  list.forEach(function(it){
    h+='<div class="pi"><button class="pck'+(it.done?' on':'')+'" data-ck="1" data-l="'+key+'" data-i="'+it.id+'" role="checkbox" aria-checked="'+it.done+'" aria-label="Tandai pekerjaan">'+CHK+'</button>'
      +'<textarea class="pit'+(it.done?' dn':'')+'" rows="1" data-it="1" data-l="'+key+'" data-i="'+it.id+'" maxlength="200" placeholder="Pekerjaan" aria-label="Nama pekerjaan">'+esc(it.text)+'</textarea>'
      +'<button class="pbt" data-rm="1" data-l="'+key+'" data-i="'+it.id+'" aria-label="Hapus pekerjaan">×</button></div>';
  });
  return h+'<div class="pi"><input class="pit add" data-add="'+key+'" maxlength="200" placeholder="+ Tambah pekerjaan" aria-label="Tambah pekerjaan"><button class="pbt" data-addb="'+key+'" aria-label="Tambah">＋</button></div>'
    +'<button class="btn wide" data-paste="'+key+'">Tempel daftar</button>';
}
function barHtml(r){return '<div class="pbar'+(r.has&&r.done===r.total?' full':'')+'"><i style="width:'+r.pct+'%"></i></div>'}
export function renderPlan(){
  var box=$('eplan');
  if(!ui.cur||ui.cur.type==='note'){box.hidden=true;box.innerHTML='';return}
  var chain=ui.cur.type==='chain';
  var p=ui.cur.plan||{deadline:null,items:[],stages:[]};
  var r=progress({goal:true,plan:p}),dp=dlParts(p.deadline),di=dlInfo(p);
  var h='<div class="lbl">Deadline (opsional)</div>'
    +'<div class="dl"><input type="date" id="pdate" value="'+dp.d+'" aria-label="Tanggal deadline"><input type="time" id="ptime" value="'+dp.t+'" aria-label="Jam deadline (opsional)"><button class="btn" id="pdclr">Hapus</button></div>'
    +'<div class="dlinfo '+di.c+'" id="pdinfo">'+di.t+'</div>'
    +'<div class="lbl">Progres</div>'+barHtml(r)
    +'<div class="ptxt">'+(r.has?r.done+' dari '+r.total+' pekerjaan · '+r.pct+'%':'Belum ada pekerjaan.')+'</div>';
  if(!chain){
    h+='<div class="lbl">Pekerjaan</div>'+itemsHtml(p.items,'root');
  }else{
    h+='<div class="lbl">Tahapan</div>'+(p.stages.length?'':'<div class="sub">Tambahkan tahapan pertama, lalu isi pekerjaannya.</div>');
    p.stages.forEach(function(st,i){
      var sr=stageProgress(st),col=!!ui.col[st.id],full=sr.has&&sr.done===sr.total;
      h+='<div class="stg'+(col?' col':'')+'"><div class="pi">'
        +'<button class="pbt tgl'+(col?'':' open')+'" data-tg="'+st.id+'" aria-expanded="'+(!col)+'" aria-label="'+(col?'Buka':'Lipat')+' tahapan">▸</button>'
        +'<textarea class="pit stt" rows="1" data-st="'+st.id+'" maxlength="80" placeholder="Nama tahapan" aria-label="Nama tahapan">'+esc(st.title)+'</textarea>'
        +'<span class="cnt'+(full?' ok':'')+'" aria-label="Progres tahapan">'+(sr.has?sr.done+'/'+sr.total:'0')+'</span>'
        +'<button class="pbt" data-up="'+st.id+'"'+(i===0?' disabled':'')+' aria-label="Naikkan tahapan">▲</button>'
        +'<button class="pbt" data-dn="'+st.id+'"'+(i===p.stages.length-1?' disabled':'')+' aria-label="Turunkan tahapan">▼</button>'
        +'<button class="pbt" data-rs="'+st.id+'" aria-label="Hapus tahapan">×</button></div>'
        +(col?barHtml(sr):itemsHtml(st.items,st.id))+'</div>';
    });
    h+='<button class="btn wide" id="padds">+ Tambah tahapan</button>';
  }
  box.innerHTML=h;box.hidden=false;growAll();
}
function grow(el){if(!el.scrollHeight)return;el.style.height='auto';el.style.height=el.scrollHeight+'px'}
export function growAll(){[].forEach.call($('eplan').querySelectorAll('textarea.pit'),grow)}
function focusEl(sel){var el=$('eplan').querySelector(sel);if(el)el.focus()}
export function flushPending(){
  [].forEach.call($('eplan').querySelectorAll('[data-add]'),function(inp){
    var t=inp.value.trim(),l=t&&getList(inp.dataset.add);
    if(l){l.push({id:uid(),text:t.slice(0,200),done:false});inp.value=''}
  });
}
function addItem(key){
  var inp=$('eplan').querySelector('[data-add="'+key+'"]');if(!inp)return;
  var t=inp.value.trim();if(!t){inp.focus();return}
  var l=getList(key);if(!l)return;
  l.push({id:uid(),text:t.slice(0,200),done:false});
  renderPlan();focusEl('[data-add="'+key+'"]');
}
/* rapikan plan sebelum disimpan: buang pekerjaan/tahapan kosong, hapus plan kosong */
export function tidyPlan(c){
  var p=cleanPlan(c.plan);
  if(p){
    p.items=p.items.filter(function(x){return x.text.trim()});
    p.stages=p.stages.map(function(st){st.items=st.items.filter(function(x){return x.text.trim()});return st})
      .filter(function(st){return st.title.trim()||st.items.length});
    if(!p.deadline&&!p.items.length&&!p.stages.length)p=null;
  }
  if(p)c.plan=p;else delete c.plan;
  if(c.goal)c.done=isDone(c);
}

/* pasang listener satu kali dari app.js; openPaste diberikan dari paste-list */
export function initPlanEditor(openPaste){
  openPasteCb=openPaste;
  $('eplan').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var d=b.dataset,l,p,i,k;
    if(b.id==='pdclr'){$('pdate').value='';$('ptime').value='';readDeadline();return}
    if(b.id==='padds'){p=ensurePlan();k=uid();p.stages.push({id:k,title:'',items:[]});renderPlan();focusEl('[data-st="'+k+'"]');return}
    if(d.addb){addItem(d.addb);return}
    if(d.tg){ui.col[d.tg]=!ui.col[d.tg];renderPlan();return}
    if(d.paste){openPasteCb(d.paste);return}
    if(d.ck||d.rm){
      l=getList(d.l);if(!l)return;i=l.findIndex(function(x){return x.id===d.i});if(i<0)return;
      if(d.ck)l[i].done=!l[i].done;else l.splice(i,1);
      renderPlan();return;
    }
    if(d.up||d.dn||d.rs){
      p=ensurePlan();k=d.up||d.dn||d.rs;i=p.stages.findIndex(function(x){return x.id===k});if(i<0)return;
      if(d.rs){
        var st=p.stages[i];
        var buang=function(){var j=p.stages.indexOf(st);if(j>=0){p.stages.splice(j,1);renderPlan()}};
        if(st.items.length||st.title)tanya('Hapus tahapan ini?',st.items.length?st.items.length+' pekerjaan di dalamnya ikut terhapus.':'','Hapus',buang);
        else buang();
        return;
      }else{
        var j=d.up?i-1:i+1;if(j<0||j>=p.stages.length)return;
        var tmp=p.stages[i];p.stages[i]=p.stages[j];p.stages[j]=tmp;
      }
      renderPlan();
    }
  });
  $('eplan').addEventListener('input',function(e){
    var t=e.target,d=t.dataset,l;
    if(t.tagName==='TEXTAREA'){if(t.value.indexOf('\n')>=0)t.value=t.value.replace(/\s*\n+\s*/g,' ');grow(t)}
    if(d.it){l=getList(d.l);var it=l&&l.filter(function(x){return x.id===d.i})[0];if(it)it.text=t.value}
    else if(d.st){var st=ensurePlan().stages.filter(function(x){return x.id===d.st})[0];if(st)st.title=t.value}
  });
  $('eplan').addEventListener('change',function(e){if(e.target.id==='pdate'||e.target.id==='ptime')readDeadline()});
  $('eplan').addEventListener('keydown',function(e){
    if(e.key!=='Enter')return;var d=e.target.dataset;
    if(d.add){e.preventDefault();addItem(d.add)}
    else if(d.it){e.preventDefault();focusEl('[data-add="'+d.l+'"]')}
    else if(d.st){e.preventDefault();focusEl('[data-add="'+d.st+'"]')}
  });
}

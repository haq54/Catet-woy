(function(){
'use strict';
var KEY='catetwoy.v1';
var PREMIG_KEY=KEY+'.pra-jenis';
var SCHEMA=3;
var STAGE1='Tahap 1';
var COLORS=['#E8A94B','#7FB5FF','#B79CFF','#6FCF97','#FF8FA3','#5CD6D0','#F2C94C','#FF9F6B'];
var DEF_FOLDERS=[
  {id:'ide',name:'Ide',emoji:'💡',color:'#E8A94B'},
  {id:'tugas',name:'Tugas',emoji:'✅',color:'#6FCF97'},
  {id:'prompt',name:'Prompt',emoji:'✨',color:'#B79CFF'}
];
var S=load();
migrate();
var ui={folder:'all',mode:'all',q:'',cur:null,col:{},pasteKey:null,fsig:'',recenter:true,hold:true,lock:false,down:false,editFolder:null,color:COLORS[0]};
var $=function(i){return document.getElementById(i)};

function load(){
  try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.notes)&&Array.isArray(d.folders))return d}catch(e){}
  return {schema:SCHEMA,notes:[],folders:JSON.parse(JSON.stringify(DEF_FOLDERS))};
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Penyimpanan penuh. Ekspor backup dulu.')}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function folder(id){return S.folders.find(function(f){return f.id===id})}

/* ---------- Sistem Target: model, progres, status ----------
   note.type: 'note' (Biasa) | 'target' | 'chain' (Berantai).
   note.goal tetap disimpan (= type bukan 'note') supaya backup lama dan baru saling terbaca.
   note.plan (opsional): {deadline:ms|null, items:[{id,text,done}], stages:[{id,title,items:[...]}]}
   Target memakai items, Berantai memakai stages. Pada Biasa, plan disimpan tapi tidak ditampilkan. */
function typeOf(n){
  if(!n.goal)return 'note';
  var st=n.plan&&n.plan.stages;
  return (st&&st.length)||n.type==='chain'?'chain':'target';
}
/* pindahkan pekerjaan langsung ke tahap pertama (dibuat kalau belum ada), di urutan paling atas */
function toStages(p){
  if(!p||!p.items||!p.items.length)return;
  if(!p.stages.length)p.stages.push({id:uid(),title:STAGE1,items:[]});
  p.stages[0].items=p.items.concat(p.stages[0].items);
  p.items=[];
}
/* lebur semua tahapan jadi satu daftar sesuai urutan */
function toFlat(p){
  if(!p||!p.stages||!p.stages.length)return;
  p.stages.forEach(function(s){p.items=p.items.concat(s.items)});
  p.stages=[];
}
/* aman dijalankan berulang; tidak mengubah 'updated' dan tidak membuang apa pun */
function normalizeNote(n){
  if(n.plan){
    if(!Array.isArray(n.plan.items))n.plan.items=[];
    if(!Array.isArray(n.plan.stages))n.plan.stages=[];
    n.plan.stages.forEach(function(s){if(!Array.isArray(s.items))s.items=[]});
  }
  n.type=typeOf(n);n.goal=n.type!=='note';
  if(n.type==='chain')toStages(n.plan);
  return n;
}
/* migrasi sekali saja, ditandai S.schema. Data asli disalin dulu sebelum ditimpa. */
function migrate(){
  if(S.schema>=SCHEMA)return;
  try{
    var raw=localStorage.getItem(KEY);
    if(raw&&S.notes.length&&!localStorage.getItem(PREMIG_KEY))localStorage.setItem(PREMIG_KEY,raw);
  }catch(e){}
  S.notes.forEach(function(n){if(n)normalizeNote(n)});
  S.schema=SCHEMA;
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
}
function cleanItems(a){
  return (Array.isArray(a)?a:[]).filter(function(x){return x&&x.id}).map(function(x){
    return Object.assign({},x,{id:String(x.id),text:String(x.text||'').slice(0,200),done:!!x.done})});
}
function cleanPlan(p){
  if(!p||typeof p!=='object')return null;
  var st=(Array.isArray(p.stages)?p.stages:[]).filter(function(s){return s&&s.id}).map(function(s){
    return Object.assign({},s,{id:String(s.id),title:String(s.title||'').slice(0,80),items:cleanItems(s.items)})});
  var dl=+p.deadline;
  return Object.assign({},p,{deadline:dl>0?dl:null,items:cleanItems(p.items),stages:st});
}
function countItems(items){
  var d=0;items.forEach(function(i){if(i.done)d++});
  return {total:items.length,done:d,pct:items.length?Math.round(d/items.length*100):0};
}
/* progres keseluruhan: semua pekerjaan di target + semua tahapan, bobot sama.
   Tahapan tanpa pekerjaan tidak ikut dihitung. */
function progress(n){
  var p=n&&n.goal&&n.plan,all=[];
  if(p){all=all.concat(p.items||[]);(p.stages||[]).forEach(function(s){all=all.concat(s.items||[])})}
  var r=countItems(all);r.has=r.total>0;return r;
}
function stageProgress(s){var r=countItems(s.items||[]);r.has=r.total>0;return r}
/* Target ber-checklist: selesai = semua tercentang. Tanpa checklist: pakai done manual. */
function isDone(n){
  if(!n||!n.goal)return false;
  var pr=progress(n);
  return pr.has?pr.done===pr.total:!!n.done;
}
/* status turunan (tidak disimpan): belum | proses | selesai */
function statusOf(n){
  if(!n||!n.goal)return null;
  if(isDone(n))return 'selesai';
  return progress(n).done>0?'proses':'belum';
}
/* terlambat = penanda tambahan, bukan status: deadline lewat dan belum selesai */
function isLate(n){
  return !!(n&&n.goal&&n.plan&&n.plan.deadline&&!isDone(n)&&n.plan.deadline<Date.now());
}
function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2000)}
function copyText(txt){
  if(!txt){toast('Catatan masih kosong');return}
  var ok=function(){toast('Tersalin')};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(ok,fb)}else fb();
  function fb(){var a=document.createElement('textarea');a.value=txt;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('Gagal menyalin')}a.remove()}
}

/* ---------- Indikator target di kartu ---------- */
function planText(n){
  var p=n.goal&&n.plan;if(!p)return '';var a=[];
  (p.items||[]).forEach(function(i){a.push(i.text)});
  (p.stages||[]).forEach(function(s){a.push(s.title);(s.items||[]).forEach(function(i){a.push(i.text)})});
  return a.join(' ');
}
function dlChip(n){
  var p=n.plan;if(!p||!p.deadline)return '';
  var d=new Date(p.deadline).toLocaleDateString('id-ID',{day:'numeric',month:'short'});
  if(isLate(n))return '<span class="dlc late">Terlambat · '+d+'</span>';
  var soon=p.deadline-Date.now()<864e5*3;
  return '<span class="dlc'+(soon?' soon':'')+'">'+(soon?'⏰ ':'')+d+'</span>';
}
function stageLine(n){
  var stg=(n.plan&&n.plan.stages)||[];if(typeOf(n)!=='chain'||!stg.length)return '';
  var act=stg.length-1,i;
  for(i=0;i<stg.length;i++){var sp=stageProgress(stg[i]);if(!(sp.has&&sp.done===sp.total)){act=i;break}}
  var t=(stg[act].title||'').trim();
  return '<div class="stl"><b>Tahap '+(act+1)+'/'+stg.length+'</b>'+(t?' · '+esc(t):'')+'</div>';
}
function goalMeter(n){
  var pr=progress(n),p=n.plan,stg=(p&&p.stages)||[];
  /* target lama tanpa checklist/deadline: tampilan sama seperti dulu */
  if(!pr.has&&!(p&&p.deadline))return stageLine(n)+'<span class="state todo">Belum tuntas</span>';
  var h=stageLine(n)+'<div class="gm">',label;
  if(stg.length>=2&&stg.length<=10){
    var act=-1,i;
    for(i=0;i<stg.length;i++){var sp=stageProgress(stg[i]);if(!(sp.has&&sp.done===sp.total)){act=i;break}}
    var t='';
    for(i=0;i<stg.length;i++){
      var sq=stageProgress(stg[i]),cls=i<act||act<0?'d done':(i===act?'d act':'d');
      if(i>0)t+='<i class="s'+(act<0||i<=act?' on':'')+'"></i>';
      t+='<span class="'+cls+'"'+(i===act?' style="--p:'+Math.round(sq.pct*3.6)+'deg"':'')+'></span>';
    }
    label='Tahap '+((act<0?stg.length:act+1))+' dari '+stg.length+', progres '+pr.pct+'%';
    h+='<div class="trk" role="img" aria-label="'+label+'">'+t+'</div>';
  }else if(pr.has){
    h+='<div class="trk" role="img" aria-label="Progres '+pr.pct+'%"><span class="d'+(pr.done>0?' done':'')+'"></span>'
      +'<i class="s'+(pr.pct===100?' full':'')+'"><b style="width:'+pr.pct+'%"></b></i>'
      +'<span class="d'+(pr.pct===100?' done':'')+'"></span></div>';
  }
  var sk=statusOf(n),left=pr.has
    ?'<span class="st '+sk+'">'+(sk==='proses'?'Dalam proses':'Belum dimulai')+' · '+pr.done+'/'+pr.total+'</span>'
    :'<span class="st">Belum tuntas</span>';
  return h+'<div class="gt">'+left+dlChip(n)+'</div></div>';
}

/* ---------- Render ---------- */
function folderSig(){return S.folders.map(function(f){return [f.id,f.name,f.emoji,f.color].join('|')}).join('~')}
function renderFolders(){
  var box=$('folders'),sig=folderSig();
  if(sig!==ui.fsig){
    ui.fsig=sig;
    var h='<button class="fcap" style="--c:#ECE8E1" data-f="all" role="tab">Semua</button>';
    S.folders.forEach(function(f){
      h+='<button class="fcap" style="--c:'+f.color+'" data-f="'+f.id+'" role="tab">'+esc(f.emoji)+' '+esc(f.name)+'</button>';
    });
    box.innerHTML=h;ui.recenter=true;ui.hold=true;
  }
  [].forEach.call(box.children,function(el){el.setAttribute('aria-selected',el.dataset.f===ui.folder)});
  fxFolders();
  if(ui.recenter)requestAnimationFrame(doRecenter);
}
/* pulihkan posisi tengah; selama belum selesai, hasil geser otomatis diabaikan (ui.hold) */
function doRecenter(){
  var box=$('folders');if(!box.clientWidth)return;
  centerOn(ui.folder,false);ui.recenter=false;ui.hold=false;clearTimeout(ui.st);
}
/* efek visual mengikuti posisi geser yang sebenarnya: terang & menonjol di tengah, meredup ke tepi */
function fxFolders(){
  var box=$('folders'),W=box.clientWidth,mid=W/2+box.scrollLeft,best=null,bd=1e9,rows=[];
  [].forEach.call(box.children,function(el){
    var d=Math.abs(el.offsetLeft+el.offsetWidth/2-mid);rows.push([el,d]);
    if(d<bd){bd=d;best=el}
  });
  rows.forEach(function(r){
    var k=Math.min(r[1]/(W*.42||1),1);
    r[0].style.opacity=(1-k*.55).toFixed(2);
    r[0].style.transform='scale('+(1-k*.07).toFixed(3)+')';
    r[0].classList.toggle('mid',r[0]===best);
  });
  return best;
}
function centerOn(id,smooth){
  var box=$('folders'),el=box.querySelector('[data-f="'+id+'"]');if(!el||!box.clientWidth)return;
  var left=el.offsetLeft+el.offsetWidth/2-box.clientWidth/2;
  if(smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches)box.scrollTo({left:left,behavior:'smooth'});
  else{box.scrollTo({left:left,behavior:'auto'});fxFolders()}
}
function syncModes(){
  [].forEach.call($('chips').children,function(c){var on=c.dataset.m===ui.mode;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
}
function render(){
  renderFolders();syncModes();
  var q=ui.q.trim().toLowerCase();
  var list=S.notes.filter(function(n){
    if(ui.folder!=='all'&&n.folder!==ui.folder)return false;
    if(ui.mode!=='all'&&typeOf(n)!==ui.mode)return false;
    if(q&&(n.title+' '+n.body+' '+planText(n)).toLowerCase().indexOf(q)<0)return false;
    return true;
  });
  list.sort(function(a,b){
    var da=isDone(a)?1:0,db=isDone(b)?1:0;
    return da-db||b.updated-a.updated;
  });
  var h='';
  list.forEach(function(n){
    var f=folder(n.folder);
    var badge=f?'<span class="badge" style="background:'+f.color+'26;color:'+f.color+'">'+esc(f.emoji)+' '+esc(f.name)+'</span>':'<span></span>';
    var act=n.goal
      ?'<span class="tick'+(isDone(n)?' on':'')+'" data-tick="'+n.id+'" role="checkbox" aria-checked="'+isDone(n)+'" aria-label="Tandai tuntas"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span>'
      :'<span class="copy" data-copy="'+n.id+'" role="button" aria-label="Salin isi"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></span>';
    var dn=isDone(n);
    var st=n.goal?(dn?'<span class="state ok">TUNTAS</span>':goalMeter(n)):'';
    h+='<div class="note'+(dn?' done':'')+(isLate(n)?' late':'')+(typeOf(n)==='chain'?' chain':'')+'" data-open="'+n.id+'" tabindex="0" role="button">'
      +'<div class="top">'+badge+act+'</div>'
      +(n.title?'<h3>'+esc(n.title)+'</h3>':(!n.body&&!n.goal?'<h3>Tanpa judul</h3>':''))
      +(n.body?'<p>'+esc(n.body.slice(0,600))+'</p>':'')
      +st+'</div>';
  });
  $('list').innerHTML=h;
  var e=$('empty');
  if(list.length){e.hidden=true}else{
    e.hidden=false;
    e.innerHTML=(S.notes.length&&(q||ui.folder!=='all'||ui.mode!=='all'))
      ?'<b>Tidak ketemu</b>Coba kata kunci, folder, atau filter lain.'
      :'<b>Belum ada catatan</b>Ketuk tombol + untuk mulai mencatat.';
  }
  $('count').textContent=S.notes.length+' catatan';$('ver').textContent='Versi: '+APP_BUILD;$('premig').hidden=!premigData();
  var goals=S.notes.filter(function(n){return n.goal}).length,done=S.notes.filter(isDone).length;
  $('stat').textContent=S.notes.length+' catatan · '+S.folders.length+' folder · '+done+'/'+goals+' target tuntas';
}

/* ---------- Editor: rencana target (deadline, pekerjaan, tahapan) ---------- */
var APP_BUILD='2026-12-12 · Modular tahap 2 (CSS eksternal)';
function premigData(){try{return localStorage.getItem(PREMIG_KEY)}catch(e){return null}}
function pad2(n){return (n<10?'0':'')+n}
function ensurePlan(){if(!ui.cur.plan)ui.cur.plan={deadline:null,items:[],stages:[]};return ui.cur.plan}
function getList(key){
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
function renderPlan(){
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
function growAll(){[].forEach.call($('eplan').querySelectorAll('textarea.pit'),grow)}
function focusEl(sel){var el=$('eplan').querySelector(sel);if(el)el.focus()}
function flushPending(){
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
$('eplan').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;var d=b.dataset,l,p,i,k;
  if(b.id==='pdclr'){$('pdate').value='';$('ptime').value='';readDeadline();return}
  if(b.id==='padds'){p=ensurePlan();k=uid();p.stages.push({id:k,title:'',items:[]});renderPlan();focusEl('[data-st="'+k+'"]');return}
  if(d.addb){addItem(d.addb);return}
  if(d.tg){ui.col[d.tg]=!ui.col[d.tg];renderPlan();return}
  if(d.paste){openPaste(d.paste);return}
  if(d.ck||d.rm){
    l=getList(d.l);if(!l)return;i=l.findIndex(function(x){return x.id===d.i});if(i<0)return;
    if(d.ck)l[i].done=!l[i].done;else l.splice(i,1);
    renderPlan();return;
  }
  if(d.up||d.dn||d.rs){
    p=ensurePlan();k=d.up||d.dn||d.rs;i=p.stages.findIndex(function(x){return x.id===k});if(i<0)return;
    if(d.rs){
      var st=p.stages[i];
      if((st.items.length||st.title)&&!confirm('Hapus tahapan ini'+(st.items.length?' beserta '+st.items.length+' pekerjaannya':'')+'?'))return;
      p.stages.splice(i,1);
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
/* rapikan plan sebelum disimpan: buang pekerjaan/tahapan kosong, hapus plan kosong */
function tidyPlan(c){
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

/* ---------- Editor ---------- */
function openEditor(id){
  var n=id?S.notes.find(function(x){return x.id===id}):null;
  if(!n){
    n={id:uid(),title:'',body:'',folder:(ui.folder!=='all'?ui.folder:''),type:'note',goal:false,done:false,created:Date.now(),updated:Date.now(),isNew:true};
  }
  ui.cur=normalizeNote(JSON.parse(JSON.stringify(n)));
  /* tahapan yang sudah tuntas otomatis terlipat saat editor dibuka */
  ui.col={};if(ui.cur.plan)ui.cur.plan.stages.forEach(function(s){var r=stageProgress(s);if(r.has&&r.done===r.total)ui.col[s.id]=true});
  $('et').value=n.title;$('eb').value=n.body;
  renderType();renderEdFolders();
  $('emeta').textContent=n.isNew?'':'Diubah '+new Date(n.updated).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
  $('edel').style.display=n.isNew?'none':'';
  $('ed').classList.add('on');document.body.style.overflow='hidden';growAll();
  if(n.isNew)setTimeout(function(){$('et').focus()},50);
}
function renderType(){
  var c=ui.cur,t=c.type,p=c.plan;
  [].forEach.call($('etype').children,function(b){var on=b.dataset.type===t;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
  var hidden=t==='note'&&p&&(p.deadline||p.items.length||p.stages.length);
  $('etypeinfo').textContent=hidden?'Data target tetap tersimpan dan muncul lagi kalau jenisnya diubah kembali.'
    :{note:'Catatan polos.',target:'Satu daftar pekerjaan dengan progres.',chain:'Pekerjaan dibagi ke beberapa tahapan.'}[t];
  renderPlan();
}
function setType(t){
  var c=ui.cur;if(!c||c.type===t)return;
  flushPending();
  var p=c.plan;
  if(t==='target'&&p&&p.stages.length){
    /* satu tahap bernama bawaan tidak punya nama yang hilang, jadi tidak perlu ditanya */
    var named=p.stages.length>1||['',STAGE1].indexOf(p.stages[0].title.trim())<0;
    if(named&&!confirm('Ubah ke Target? '+p.stages.length+' tahapan dilebur jadi satu daftar. Nama tahapan akan hilang; pekerjaan dan status centangnya tetap.'))return;
    toFlat(p);
  }
  if(t==='chain')toStages(p);
  c.type=t;c.goal=t!=='note';
  renderType();
}
function renderEdFolders(){
  var h='<button class="cap'+(!ui.cur.folder?' on':'')+'" style="--c:#ECE8E1" data-ef="">Tanpa folder</button>';
  S.folders.forEach(function(f){h+='<button class="cap'+(ui.cur.folder===f.id?' on':'')+'" style="--c:'+f.color+'" data-ef="'+f.id+'">'+esc(f.emoji)+' '+esc(f.name)+'</button>'});
  $('efold').innerHTML=h;
}
function closeEditor(keep){
  var c=ui.cur;if(!c)return;
  flushPending();
  c.title=$('et').value.trim();c.body=$('eb').value;tidyPlan(c);
  var idx=S.notes.findIndex(function(x){return x.id===c.id});
  if(keep!==false){
    if(!c.title&&!c.body.trim()&&!c.plan){if(idx>=0)S.notes.splice(idx,1)}
    else{
      var old=idx>=0?S.notes[idx]:null;
      var changed=!old||old.title!==c.title||old.body!==c.body||old.folder!==c.folder||old.goal!==c.goal||typeOf(old)!==c.type||JSON.stringify(old.plan||null)!==JSON.stringify(c.plan||null);
      if(changed)c.updated=Date.now();
      delete c.isNew;
      if(idx>=0)S.notes[idx]=c;else S.notes.push(c);
    }
    save();
  }
  ui.cur=null;$('ed').classList.remove('on');document.body.style.overflow='';render();
}

/* ---------- Folder manager ---------- */
function openFM(){ui.editFolder=null;resetFForm();renderFList();$('fm').classList.add('on')}
function resetFForm(){
  $('fe').value='📁';$('fn').value='';ui.color=COLORS[S.folders.length%COLORS.length];
  $('fform').textContent=ui.editFolder?'Ubah folder':'Folder baru';
  $('fsave').textContent=ui.editFolder?'Simpan perubahan':'Tambah folder';
  var h='';COLORS.forEach(function(c){h+='<button style="background:'+c+'" data-c="'+c+'" class="'+(c===ui.color?'on':'')+'" aria-label="Warna '+c+'"></button>'});
  $('fc').innerHTML=h;
}
function renderFList(){
  var h='';
  S.folders.forEach(function(f){
    var n=S.notes.filter(function(x){return x.folder===f.id}).length;
    h+='<div class="fi"><span class="dot" style="background:'+f.color+'"></span><span class="nm">'+esc(f.emoji)+' '+esc(f.name)+' <small style="color:var(--dim)">('+n+')</small></span>'
      +'<button class="btn" data-fe="'+f.id+'">Ubah</button><button class="btn bad" data-fd="'+f.id+'">Hapus</button></div>';
  });
  $('flist').innerHTML=h||'<div class="meta">Belum ada folder.</div>';
}

/* ---------- Events ---------- */
$('q').addEventListener('input',function(e){ui.q=e.target.value;render()});
/* Folder: geser (swipe) dan ketuk tetap sinkron.
   - geser: folder yang berhenti di tengah jadi aktif setelah gerakan selesai
   - ketuk: folder aktif langsung, lalu baris bergeser halus; selama itu hasil geser dikunci */
function settle(){
  if(ui.down||ui.lock||ui.hold)return;
  var el=fxFolders();if(!el)return;
  if(el.dataset.f!==ui.folder){ui.folder=el.dataset.f;render()}
}
function unlock(){ui.lock=false;clearTimeout(ui.lockT);settle()}
(function(){
  var box=$('folders');
  box.addEventListener('scroll',function(){
    if(!ui.raf)ui.raf=requestAnimationFrame(function(){ui.raf=0;fxFolders()});
    clearTimeout(ui.st);ui.st=setTimeout(function(){ui.lock?0:settle()},130);
  },{passive:true});
  box.addEventListener('scrollend',function(){if(ui.lock)unlock();else settle()});
  box.addEventListener('touchstart',function(){ui.down=true;ui.lock=false;clearTimeout(ui.lockT)},{passive:true});
  ['touchend','touchcancel'].forEach(function(t){box.addEventListener(t,function(){ui.down=false;clearTimeout(ui.st);ui.st=setTimeout(settle,160)},{passive:true})});
  box.addEventListener('click',function(e){
    var b=e.target.closest('[data-f]');if(!b)return;
    ui.folder=b.dataset.f;ui.lock=true;clearTimeout(ui.lockT);ui.lockT=setTimeout(unlock,900);
    render();centerOn(ui.folder,true);
  });
  var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(doRecenter,80)});
  window.addEventListener('load',doRecenter);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(doRecenter);
})();
$('fadd').addEventListener('click',openFM);
/* sub-filter jenis: eksklusif, ketuk yang aktif = matikan (kembali ke semua jenis) */
$('chips').addEventListener('click',function(e){
  var b=e.target.closest('[data-m]');if(!b)return;
  ui.mode=ui.mode===b.dataset.m?'all':b.dataset.m;render();
});
$('list').addEventListener('click',function(e){
  var t=e.target.closest('[data-tick]');
  if(t){e.stopPropagation();var n=S.notes.find(function(x){return x.id===t.dataset.tick});if(n){if(progress(n).has){toast('Selesai otomatis saat semua checklist tercentang');return}n.done=!n.done;n.updated=Date.now();save();render();toast(n.done?'Target tuntas':'Dibuka kembali')}return}
  var c=e.target.closest('[data-copy]');
  if(c){e.stopPropagation();var m=S.notes.find(function(x){return x.id===c.dataset.copy});if(m)copyText(m.body||m.title);return}
  var o=e.target.closest('[data-open]');if(o)openEditor(o.dataset.open);
});
$('list').addEventListener('keydown',function(e){
  if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.open){e.preventDefault();openEditor(e.target.dataset.open)}
});
$('add').addEventListener('click',function(){openEditor()});
[].forEach.call(document.querySelectorAll('.tab'),function(t){
  t.addEventListener('click',function(){
    [].forEach.call(document.querySelectorAll('.tab'),function(x){x.classList.toggle('on',x===t)});
    $('v-notes').classList.toggle('on',t.dataset.v==='notes');$('v-set').classList.toggle('on',t.dataset.v==='set');
    window.scrollTo(0,0);
    if(t.dataset.v==='notes')requestAnimationFrame(doRecenter);
  });
});
$('back').addEventListener('click',function(){closeEditor(true)});
$('etype').addEventListener('click',function(e){var b=e.target.closest('[data-type]');if(b)setType(b.dataset.type)});
$('efold').addEventListener('click',function(e){var b=e.target.closest('[data-ef]');if(b){ui.cur.folder=b.dataset.ef;renderEdFolders()}});
$('ecopy').addEventListener('click',function(){copyText($('eb').value||$('et').value)});
$('edel').addEventListener('click',function(){
  if(!confirm('Hapus catatan ini?'))return;
  var i=S.notes.findIndex(function(x){return x.id===ui.cur.id});if(i>=0)S.notes.splice(i,1);save();closeEditor(false);toast('Catatan dihapus');
});
$('eb').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.max(this.scrollHeight,window.innerHeight*.42)+'px'});

$('mng').addEventListener('click',openFM);
$('fclose').addEventListener('click',function(){$('fm').classList.remove('on')});
$('fm').addEventListener('click',function(e){if(e.target===$('fm'))$('fm').classList.remove('on')});
$('fc').addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(b){ui.color=b.dataset.c;[].forEach.call($('fc').children,function(x){x.classList.toggle('on',x===b)})}});
$('fsave').addEventListener('click',function(){
  var name=$('fn').value.trim(),emoji=$('fe').value.trim()||'📁';
  if(!name){toast('Isi nama folder dulu');$('fn').focus();return}
  if(ui.editFolder){var f=folder(ui.editFolder);f.name=name;f.emoji=emoji;f.color=ui.color;toast('Folder diperbarui')}
  else{S.folders.push({id:uid(),name:name,emoji:emoji,color:ui.color});toast('Folder ditambahkan')}
  ui.editFolder=null;save();resetFForm();renderFList();render();
});
$('flist').addEventListener('click',function(e){
  var ed=e.target.closest('[data-fe]'),dl=e.target.closest('[data-fd]');
  if(ed){var f=folder(ed.dataset.fe);ui.editFolder=f.id;resetFForm();$('fe').value=f.emoji;$('fn').value=f.name;ui.color=f.color;
    [].forEach.call($('fc').children,function(x){x.classList.toggle('on',x.dataset.c===f.color)});$('fn').focus()}
  if(dl){
    var id=dl.dataset.fd,n=S.notes.filter(function(x){return x.folder===id}).length;
    if(!confirm('Hapus folder ini?'+(n?' '+n+' catatan di dalamnya akan menjadi tanpa folder.':'')))return;
    S.folders=S.folders.filter(function(x){return x.id!==id});
    S.notes.forEach(function(x){if(x.folder===id)x.folder=''});
    if(ui.folder===id)ui.folder='all';
    save();renderFList();render();
  }
});

/* ---------- Tempel daftar ---------- */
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
function openPaste(key){
  flushPending();ui.pasteKey=key;$('pmt').value='';
  $('pmsub').textContent='Satu baris = satu pekerjaan. Penanda seperti -, •, 1. atau [ ] dibuang otomatis. Baris berpenanda [x] atau ✅ dihitung sudah selesai.'
    +(key!=='root'?' Kalau di antara baris bertanda ada baris tanpa tanda (tanpa angka atau simbol), baris itu dibaca sebagai nama tahapan.':'');
  pasteCount();
  $('pm').classList.add('on');setTimeout(function(){$('pmt').focus()},50);
}
$('pmt').addEventListener('input',pasteCount);
$('pmx').addEventListener('click',function(){$('pm').classList.remove('on')});
$('pm').addEventListener('click',function(e){if(e.target===$('pm'))$('pm').classList.remove('on')});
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
  $('pm').classList.remove('on');renderPlan();
});

/* ---------- Backup ---------- */
function download(text,name){
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
}
$('exp').addEventListener('click',function(){
  download(JSON.stringify({app:'catet-woy',version:SCHEMA,exported:new Date().toISOString(),notes:S.notes,folders:S.folders},null,2),
    'catet-woy-backup-'+new Date().toISOString().slice(0,10)+'.json');
  toast('Backup diekspor');
});
$('premigb').addEventListener('click',function(){
  var raw=premigData();if(raw)download(raw,'catet-woy-sebelum-migrasi.json');
});
$('imp').addEventListener('click',function(){$('file').click()});
$('file').addEventListener('change',function(e){
  var f=e.target.files[0];if(!f)return;var r=new FileReader();
  r.onload=function(){
    try{
      var d=JSON.parse(r.result);
      if(!d||!Array.isArray(d.notes))throw 0;
      var fids={};S.folders.forEach(function(x){fids[x.id]=1});
      (d.folders||[]).forEach(function(x){if(x&&x.id&&!fids[x.id]){S.folders.push({id:String(x.id),name:String(x.name||'Folder'),emoji:String(x.emoji||'📁'),color:String(x.color||COLORS[0])});fids[x.id]=1}});
      var nids={};S.notes.forEach(function(x){nids[x.id]=x});var add=0,upd=0;
      d.notes.forEach(function(x){
        if(!x||!x.id)return;
        var n={id:String(x.id),title:String(x.title||''),body:String(x.body||''),folder:fids[x.folder]?x.folder:'',type:x.type,goal:!!x.goal,done:!!x.done,created:+x.created||Date.now(),updated:+x.updated||Date.now()};
        var pl=cleanPlan(x.plan);if(pl)n.plan=pl;
        normalizeNote(n);
        var o=nids[n.id];
        if(!o){S.notes.push(n);add++}else if(n.updated>o.updated){S.notes[S.notes.indexOf(o)]=n;upd++}
      });
      save();render();toast(add+' catatan baru, '+upd+' diperbarui');
    }catch(err){toast('File backup tidak valid')}
    $('file').value='';
  };
  r.readAsText(f);
});
$('wipe').addEventListener('click',function(){
  if(!confirm('Hapus SEMUA catatan? Tindakan ini tidak bisa dibatalkan.'))return;
  if(!confirm('Yakin? Pastikan sudah ekspor backup.'))return;
  S.notes=[];save();try{localStorage.removeItem(PREMIG_KEY)}catch(e){}render();toast('Semua catatan dihapus');
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){if($('pm').classList.contains('on'))$('pm').classList.remove('on');else if($('fm').classList.contains('on'))$('fm').classList.remove('on');else if(ui.cur)closeEditor(true)}
});
window.addEventListener('pagehide',function(){if(ui.cur){flushPending();var c=ui.cur;c.title=$('et').value.trim();c.body=$('eb').value;tidyPlan(c);/* draft aman: simpan jika ada isi */
  if(c.title||c.body.trim()||c.plan){var i=S.notes.findIndex(function(x){return x.id===c.id});c.updated=Date.now();delete c.isNew;if(i>=0)S.notes[i]=c;else S.notes.push(c);save()}}});

/* ---------- PWA ---------- */
function icon(size){
  var c=document.createElement('canvas');c.width=c.height=size;var x=c.getContext('2d');
  x.fillStyle='#121214';x.fillRect(0,0,size,size);
  x.fillStyle='#E8A94B';var p=size*.24,w=size*.52;
  x.beginPath();x.roundRect?x.roundRect(p,p*.9,w,size*.6,size*.07):x.rect(p,p*.9,w,size*.6);x.fill();
  x.strokeStyle='#121214';x.lineWidth=size*.04;x.lineCap='round';
  for(var i=0;i<3;i++){x.beginPath();x.moveTo(p+size*.07,size*.33+i*size*.12);x.lineTo(p+w-size*.07,size*.33+i*size*.12);x.stroke()}
  return c.toDataURL('image/png');
}
try{
  var i192=icon(192),i512=icon(512),base=new URL('./',location.href).href;
  var l=document.createElement('link');l.rel='apple-touch-icon';l.href=icon(180);document.head.appendChild(l);
  var man={name:'Catet Woy',short_name:'Catet Woy',description:'Catatan ringan, offline, dan rapi.',start_url:base,scope:base,display:'standalone',orientation:'portrait',background_color:'#121214',theme_color:'#121214',lang:'id',
    icons:[{src:i192,sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:i512,sizes:'512x512',type:'image/png',purpose:'any maskable'}]};
  var m=document.createElement('link');m.rel='manifest';m.href=URL.createObjectURL(new Blob([JSON.stringify(man)],{type:'application/manifest+json'}));document.head.appendChild(m);
}catch(e){}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){
  window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){})});
}

render();
})();

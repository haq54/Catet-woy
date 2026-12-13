import {$,uid,esc,toast,copyText} from './utils.js';
import {SCHEMA,STAGE1,typeOf,toStages,toFlat,normalizeNote,cleanPlan,progress,stageProgress,isDone} from './model.js';
import {PREMIG_KEY,COLORS,save,folder,premigData,S,ui} from './state.js';
import {doRecenter,initFolders} from './folders.js';
import {render,initRender} from './render.js';
import {initFolderManager} from './folder-manager.js';
(function(){
'use strict';


/* ---------- Editor: rencana target (deadline, pekerjaan, tahapan) ---------- */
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

/* ---------- Events ---------- */
initRender();initFolders(render);initFolderManager();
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
/* Manifest dan ikon kini berkas sungguhan: manifest.json dan icon-*.png (dirujuk dari index.html). */
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){
  window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){})});
}

render();
})();

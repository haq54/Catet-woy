/* Editor catatan: buka, ubah jenis, tutup dan simpan. */
import {$,uid,esc,toast,copyText} from './utils.js';
import {STAGE1,typeOf,toStages,toFlat,normalizeNote,stageProgress} from './model.js';
import {save,sinkron,folder,S,ui} from './state.js';
import {openLayer,closeLayer} from './nav.js';
import {render} from './render.js';
import {renderPlan,growAll,flushPending,tidyPlan} from './plan-editor.js';
import {tanya} from './exit-prompt.js';

/* isi editor saat dibuka atau terakhir disimpan, untuk tahu siapa yang mengubah catatan */
var dasar='';
function salin(x){return JSON.parse(JSON.stringify(x))}
function sidik(n){
  var c=salin(n);tidyPlan(c);
  return JSON.stringify([String(c.title||'').trim(),String(c.body||'').replace(/\r\n?/g,'\n'),c.folder||'',typeOf(c),!!(c.goal&&c.done),c.plan||null]);
}
/* salinan catatan sesuai isi layar; ui.cur tidak diubah */
function bacaEditor(){
  var c=salin(ui.cur);c.title=$('et').value.trim();c.body=$('eb').value;
  return c;
}
/* pekerjaan yang sudah diketik tapi belum ditambahkan ikut masuk ke draf */
function ikutkanKetikan(c){
  [].forEach.call($('eplan').querySelectorAll('[data-add]'),function(inp){
    var t=inp.value.trim(),k=inp.dataset.add;if(!t)return;
    if(!c.plan)c.plan={deadline:null,items:[],stages:[]};
    var st=c.plan.stages.filter(function(x){return x.id===k})[0],l=k==='root'?c.plan.items:st&&st.items;
    if(l)l.push({id:uid(),text:t.slice(0,200),done:false});
  });
}
function tulis(c){
  sinkron();
  tidyPlan(c);
  if(c.folder&&!folder(c.folder))c.folder='';
  var milik=sidik(c),baru=!!ui.cur.isNew;
  if(!baru&&milik===dasar)return; /* tidak diubah di sini: biarkan versi yang tersimpan */
  var idx=S.notes.findIndex(function(x){return x.id===c.id}),lama=idx>=0?S.notes[idx]:null;
  var sidikLama=lama?sidik(lama):null,diubahLain=!!lama&&!baru&&sidikLama!==dasar;
  if(!c.title&&!c.body.trim()&&!c.plan){
    if(lama&&!diubahLain){S.notes.splice(idx,1);save()}
    return;
  }
  if(diubahLain&&sidikLama!==milik){
    /* diubah di dua tempat: simpan dua-duanya */
    c.id=uid();c.title=((c.title||'Tanpa judul')+' (salinan)').slice(0,120);idx=-1;
    toast('Catatan ini juga diubah di jendela lain. Disimpan sebagai salinan.');
  }
  if(idx<0||sidikLama!==milik)c.updated=Date.now();
  delete c.isNew;
  if(idx>=0)S.notes[idx]=c;else S.notes.push(c);
  if(save()){
    delete ui.cur.isNew;ui.cur.id=c.id;ui.cur.updated=c.updated;$('et').value=c.title;
    dasar=sidik(c);
  }
}
/* aplikasi ditinggal atau ditutup saat editor terbuka */
function simpanDraf(){
  if(!ui.cur)return;
  var c=bacaEditor();ikutkanKetikan(c);tidyPlan(c);
  if(c.title||c.body.trim()||c.plan||!ui.cur.isNew)tulis(c);
}

/* bar "Urungkan" setelah catatan dihapus, tampil 10 detik */
var barUrung=null,urungT=0;
function tutupUrung(){clearTimeout(urungT);barUrung.classList.remove('on');barUrung.style.pointerEvents='none';barUrung.style.visibility='hidden'}
function tawarkanUrung(n,i){
  if(!barUrung){barUrung=document.createElement('button');barUrung.className='toast';barUrung.style.whiteSpace='nowrap';document.body.appendChild(barUrung)}
  barUrung.innerHTML='Catatan dihapus · <b>Urungkan</b>';
  barUrung.classList.add('on');barUrung.style.pointerEvents='auto';barUrung.style.visibility='visible';
  clearTimeout(urungT);urungT=setTimeout(tutupUrung,10000);
  barUrung.onclick=function(){
    tutupUrung();sinkron();
    if(S.notes.some(function(x){return x.id===n.id}))return;
    if(n.folder&&!folder(n.folder))n.folder='';
    S.notes.splice(Math.min(i,S.notes.length),0,n);save();render();
  };
}
export function openEditor(id){
  sinkron();
  var n=id?S.notes.find(function(x){return x.id===id}):null;
  if(!n){
    var jenis=ui.mode!=='all'?ui.mode:'note'; /* ikut filter yang aktif */
    n={id:uid(),title:'',body:'',folder:(ui.folder!=='all'?ui.folder:''),type:jenis,goal:jenis!=='note',done:false,created:Date.now(),updated:Date.now(),isNew:true};
  }
  ui.cur=normalizeNote(JSON.parse(JSON.stringify(n)));
  /* tahapan yang sudah tuntas otomatis terlipat saat editor dibuka */
  ui.col={};if(ui.cur.plan)ui.cur.plan.stages.forEach(function(s){var r=stageProgress(s);if(r.has&&r.done===r.total)ui.col[s.id]=true});
  $('et').value=n.title;$('eb').value=n.body;
  renderType();renderEdFolders();
  $('emeta').textContent=n.isNew?'':'Diubah '+new Date(n.updated).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
  $('edel').style.display=n.isNew?'none':'';
  $('ed').classList.add('on');document.body.style.overflow='hidden';growAll();
  dasar=sidik(bacaEditor());
  openLayer('editor',function(){closeEditor(true)});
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
    if(named){
      tanya('Ubah ke Target?',p.stages.length+' tahapan dilebur jadi satu daftar. Nama tahapan akan hilang; pekerjaan dan status centangnya tetap.','Ubah',function(){
        if(ui.cur!==c)return;
        toFlat(p);pakaiJenis(c,t);
      });
      return;
    }
    toFlat(p);
  }
  if(t==='chain')toStages(p);
  pakaiJenis(c,t);
}
function pakaiJenis(c,t){
  c.type=t;c.goal=t!=='note';
  renderType();
}
function renderEdFolders(){
  var h='<button class="cap'+(!ui.cur.folder?' on':'')+'" style="--c:#ECE8E1" data-ef="">Tanpa folder</button>';
  S.folders.forEach(function(f){h+='<button class="cap'+(ui.cur.folder===f.id?' on':'')+'" style="--c:'+f.color+'" data-ef="'+f.id+'">'+esc(f.emoji)+' '+esc(f.name)+'</button>'});
  $('efold').innerHTML=h;
}
function closeEditor(keep){
  if(!ui.cur)return;
  flushPending();
  if(keep!==false)tulis(bacaEditor());
  ui.cur=null;$('ed').classList.remove('on');document.body.style.overflow='';render();
  closeLayer('editor');
}

function hapusCatatan(){
  sinkron();
  flushPending();var c=bacaEditor();tidyPlan(c);delete c.isNew; /* yang dikembalikan: isi terakhir di layar */
  var i=S.notes.findIndex(function(x){return x.id===c.id});if(i>=0)S.notes.splice(i,1);save();closeEditor(false);tawarkanUrung(c,Math.max(i,0));
}

/* pasang listener satu kali dari app.js */
export function initEditor(){
  $('back').addEventListener('click',function(){closeEditor(true)});
  $('etype').addEventListener('click',function(e){var b=e.target.closest('[data-type]');if(b)setType(b.dataset.type)});
  $('efold').addEventListener('click',function(e){var b=e.target.closest('[data-ef]');if(b){ui.cur.folder=b.dataset.ef;renderEdFolders()}});
  $('ecopy').addEventListener('click',function(){copyText($('eb').value||$('et').value)});
  $('edel').addEventListener('click',function(){
    var id=ui.cur.id;
    tanya('Hapus catatan ini?','','Hapus',function(){
      if(ui.cur&&ui.cur.id===id)hapusCatatan();
    });
  });
  $('eb').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.max(this.scrollHeight,window.innerHeight*.42)+'px'});
  window.addEventListener('pagehide',simpanDraf);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')simpanDraf()});
}

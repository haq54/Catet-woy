/* Editor catatan: buka, ubah jenis, tutup dan simpan. */
import {$,uid,esc,toast,copyText} from './utils.js';
import {STAGE1,typeOf,toStages,toFlat,normalizeNote,stageProgress} from './model.js';
import {save,folder,S,ui} from './state.js';
import {openLayer,closeLayer} from './nav.js';
import {render} from './render.js';
import {renderPlan,growAll,flushPending,tidyPlan} from './plan-editor.js';

export function openEditor(id){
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
  closeLayer('editor');
}

/* pasang listener satu kali dari app.js */
export function initEditor(){
  $('back').addEventListener('click',function(){closeEditor(true)});
  $('etype').addEventListener('click',function(e){var b=e.target.closest('[data-type]');if(b)setType(b.dataset.type)});
  $('efold').addEventListener('click',function(e){var b=e.target.closest('[data-ef]');if(b){ui.cur.folder=b.dataset.ef;renderEdFolders()}});
  $('ecopy').addEventListener('click',function(){copyText($('eb').value||$('et').value)});
  $('edel').addEventListener('click',function(){
    if(!confirm('Hapus catatan ini?'))return;
    var i=S.notes.findIndex(function(x){return x.id===ui.cur.id});if(i>=0)S.notes.splice(i,1);save();closeEditor(false);toast('Catatan dihapus');
  });
  $('eb').addEventListener('input',function(){this.style.height='auto';this.style.height=Math.max(this.scrollHeight,window.innerHeight*.42)+'px'});
  window.addEventListener('pagehide',function(){if(ui.cur){flushPending();var c=ui.cur;c.title=$('et').value.trim();c.body=$('eb').value;tidyPlan(c);/* draft aman: simpan jika ada isi */
    if(c.title||c.body.trim()||c.plan){var i=S.notes.findIndex(function(x){return x.id===c.id});c.updated=Date.now();delete c.isNew;if(i>=0)S.notes[i]=c;else S.notes.push(c);save()}}});
}

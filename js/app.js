import {$,toast,copyText} from './utils.js';
import {SCHEMA,normalizeNote,cleanPlan,progress} from './model.js';
import {KEY,PREMIG_KEY,COLORS,save,folder,premigData,sinkron,rusakData,buangRusak,S} from './state.js';
import {openLayer,closeLayer,initNav} from './nav.js';
import {exitPrompt,initExitPrompt,tanya} from './exit-prompt.js';
import {doRecenter,initFolders} from './folders.js';
import {render,initRender} from './render.js';
import {initPlanEditor} from './plan-editor.js';
import {openPaste,initPasteList} from './paste-list.js';
import {openEditor,initEditor} from './editor.js';
import {initFolderManager} from './folder-manager.js';
(function(){
'use strict';


/* ---------- Events ---------- */
initExitPrompt();initNav(exitPrompt);initRender();initFolders(render);initFolderManager();initPlanEditor(openPaste);initPasteList();initEditor();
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
function showTab(v){
  [].forEach.call(document.querySelectorAll('.tab'),function(x){x.classList.toggle('on',x.dataset.v===v)});
  $('v-notes').classList.toggle('on',v==='notes');$('v-set').classList.toggle('on',v==='set');
  window.scrollTo(0,0);
  if(v==='notes')requestAnimationFrame(doRecenter);
}
[].forEach.call(document.querySelectorAll('.tab'),function(t){
  t.addEventListener('click',function(){
    var v=t.dataset.v;showTab(v);
    /* Pengaturan = satu tingkat riwayat, supaya tombol back HP kembali ke Catatan */
    if(v==='set')openLayer('set',function(){showTab('notes')});else closeLayer('set');
  });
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
function hapusSemua(){
  S.notes=[];buangRusak();save();try{localStorage.removeItem(PREMIG_KEY)}catch(e){}$('rusak').hidden=true;render();toast('Semua catatan dihapus');
}
$('wipe').addEventListener('click',function(){
  tanya('Hapus semua catatan?','Tindakan ini tidak bisa dibatalkan.','Hapus',function(){
    tanya('Yakin?','Pastikan sudah ekspor backup.','Hapus semua',hapusSemua);
  });
});

/* ---------- PWA ---------- */
/* Manifest dan ikon kini berkas sungguhan: manifest.json dan icon-*.png (dirujuk dari index.html). */
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){
  window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){})});
}

/* ---------- Keamanan data ---------- */
window.addEventListener('storage',function(e){if(e.key===KEY&&sinkron())render()});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&sinkron())render()});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
$('rusakb').addEventListener('click',function(){var raw=rusakData();if(raw!==null)download(raw,'catet-woy-data-rusak.json')});
$('rusak').hidden=rusakData()===null;

render();
if(rusakData()!==null)toast('Ada data yang gagal dibaca. Buka Pengaturan.');
})();

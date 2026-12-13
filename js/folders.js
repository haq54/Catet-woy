/* Strip folder di atas daftar: gambar, posisi tengah, geser dan ketuk.
   Tidak mengimpor render.js (menghindari siklus); fungsi render diberikan lewat initFolders(). */
import {$,esc} from './utils.js';
import {S,ui} from './state.js';
import {openLayer,closeLayer} from './nav.js';
var renderCb=function(){};

function folderSig(){return S.folders.map(function(f){return [f.id,f.name,f.emoji,f.color].join('|')}).join('~')}
export function renderFolders(){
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
  syncFolderLayer();
}
/* folder selain "Semua" = satu tingkat riwayat: back kembali ke "Semua" lebih dulu */
function syncFolderLayer(){
  if(ui.folder!=='all')openLayer('folder',backToAll);else closeLayer('folder');
}
function backToAll(){
  ui.folder='all';ui.lock=true;clearTimeout(ui.lockT);ui.lockT=setTimeout(unlock,900);
  renderCb();centerOn(ui.folder,true);
}
/* pulihkan posisi tengah; selama belum selesai, hasil geser otomatis diabaikan (ui.hold) */
export function doRecenter(){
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
/* Folder: geser (swipe) dan ketuk tetap sinkron.
   - geser: folder yang berhenti di tengah jadi aktif setelah gerakan selesai
   - ketuk: folder aktif langsung, lalu baris bergeser halus; selama itu hasil geser dikunci */
function settle(){
  if(ui.down||ui.lock||ui.hold)return;
  var el=fxFolders();if(!el)return;
  if(el.dataset.f!==ui.folder){ui.folder=el.dataset.f;renderCb()}
}
function unlock(){ui.lock=false;clearTimeout(ui.lockT);settle()}

/* pasang listener satu kali dari app.js */
export function initFolders(onRender){
  renderCb=onRender;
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
      renderCb();centerOn(ui.folder,true);
    });
    var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(doRecenter,80)});
    window.addEventListener('load',doRecenter);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(doRecenter);
  })();
}

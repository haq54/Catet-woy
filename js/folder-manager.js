/* Pengelola folder (dialog tambah, ubah, hapus). */
import {$,uid,esc,toast} from './utils.js';
import {COLORS,save,folder,S,ui} from './state.js';
import {render} from './render.js';
import {openLayer,closeLayer} from './nav.js';
import {tanya} from './exit-prompt.js';

/* ---------- Folder manager ---------- */
function openFM(){ui.editFolder=null;resetFForm();renderFList();$('fm').classList.add('on');openLayer('fm',function(){$('fm').classList.remove('on')})}
function closeFM(){$('fm').classList.remove('on');closeLayer('fm')}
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

/* pasang listener satu kali dari app.js */
export function initFolderManager(){
  $('fadd').addEventListener('click',openFM);
  $('mng').addEventListener('click',openFM);
  $('fclose').addEventListener('click',closeFM);
  $('fm').addEventListener('click',function(e){if(e.target===$('fm'))closeFM()});
  $('fc').addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(b){ui.color=b.dataset.c;[].forEach.call($('fc').children,function(x){x.classList.toggle('on',x===b)})}});
  $('fsave').addEventListener('click',function(){
    var name=$('fn').value.trim(),emoji=$('fe').value.trim()||'📁';
    if(!name){toast('Isi nama folder dulu');$('fn').focus();return}
if(ui.editFolder&&folder(ui.editFolder)){var f=folder(ui.editFolder);f.name=name;f.emoji=emoji;f.color=ui.color;toast('Folder diperbarui')}
    else{S.folders.push({id:uid(),name:name,emoji:emoji,color:ui.color});toast('Folder ditambahkan')}
    ui.editFolder=null;save();resetFForm();renderFList();render();
  });
  $('flist').addEventListener('click',function(e){
    var ed=e.target.closest('[data-fe]'),dl=e.target.closest('[data-fd]');
    if(ed){var f=folder(ed.dataset.fe);ui.editFolder=f.id;resetFForm();$('fe').value=f.emoji;$('fn').value=f.name;ui.color=f.color;
      [].forEach.call($('fc').children,function(x){x.classList.toggle('on',x.dataset.c===f.color)});$('fn').focus()}
    if(dl){
      var id=dl.dataset.fd,n=S.notes.filter(function(x){return x.folder===id}).length;
      tanya('Hapus folder ini?',n?n+' catatan di dalamnya akan menjadi tanpa folder.':'','Hapus',function(){
        S.folders=S.folders.filter(function(x){return x.id!==id});
        S.notes.forEach(function(x){if(x.folder===id)x.folder=''});
        if(ui.folder===id)ui.folder='all';
        save();renderFList();render();
      });
    }
  });
}

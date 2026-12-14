/* Dialog aplikasi: "Keluar dari Catet Woy?" saat back di halaman awal, dan konfirmasi pengganti confirm() bawaan. */
import {$} from './utils.js';
import {stayInApp,leaveApp,openLayer,closeLayer} from './nav.js';

var open=false;
var SUB='Tekan back sekali lagi untuk keluar, atau tetap di sini.';
export const exitPrompt={
  show:function(){open=true;$('xmsub').textContent=SUB;$('xm').classList.add('on');setTimeout(function(){$('xmstay').focus()},50)},
  hide:function(){open=false;$('xm').classList.remove('on')},
  isOpen:function(){return open}
};

/* pasang listener satu kali dari app.js */
export function initExitPrompt(){
  function stay(){exitPrompt.hide();stayInApp()}
  $('xmstay').addEventListener('click',stay);
  $('xm').addEventListener('click',function(e){if(e.target===$('xm'))stay()});
  $('xmleave').addEventListener('click',function(){
    leaveApp();
    setTimeout(function(){
      if(open)$('xmsub').textContent='Browser tidak mengizinkan aplikasi menutup dirinya sendiri. Tekan tombol back sekali lagi untuk keluar.';
    },300);
  });
}

/* tanya(judul, keterangan, teks tombol, fungsi kalau disetujui). Tombol back atau ketuk di luar = batal. */
var kotak=null,setuju=null;
function tutup(){kotak.classList.remove('on');setuju=null}
function batal(){tutup();closeLayer('tanya')}
export function tanya(judul,ket,label,ya){
  if(!kotak){
    kotak=document.createElement('div');kotak.className='modal';kotak.id='tny';
    kotak.setAttribute('role','dialog');kotak.setAttribute('aria-modal','true');kotak.setAttribute('aria-labelledby','tnyt');
    kotak.innerHTML='<div class="panel"><h2 id="tnyt"></h2><div class="sub" id="tnys"></div>'
      +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" id="tnyn">Batal</button><button class="btn" id="tnyy"></button></div></div>';
    document.body.appendChild(kotak);
    $('tnyn').addEventListener('click',batal);
    kotak.addEventListener('click',function(e){if(e.target===kotak)batal()});
    $('tnyy').addEventListener('click',function(){var f=setuju;batal();if(f)f()});
  }
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur(); /* tutup keyboard */
  $('tnyt').textContent=judul;$('tnys').textContent=ket;$('tnys').hidden=!ket;
  var y=$('tnyy');y.textContent=label;y.className='btn '+(label==='Ubah'?'pri':'bad');
  setuju=ya;kotak.classList.add('on');openLayer('tanya',tutup);
}

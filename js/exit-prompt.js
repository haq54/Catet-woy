/* Pertanyaan "Keluar dari Catet Woy?" saat back ditekan di halaman awal. */
import {$} from './utils.js';
import {stayInApp,leaveApp} from './nav.js';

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

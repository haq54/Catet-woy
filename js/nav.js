/* Tombol back bawaan HP.
   Browser mengabaikan entri riwayat yang dibuat tanpa ketukan (geser tidak dihitung ketukan).
   Karena itu riwayat browser hanya dipakai sebagai CADANGAN: setiap ketukan, entrinya diisi penuh.
   Urutan back ditentukan aplikasi sendiri, satu tekan = satu langkah:
     modal/Pengaturan -> folder sebelumnya -> "Semua" -> dialog keluar -> keluar.
   Cara pakai: openLayer(nama, fungsiTutupTampilan) saat layar dibuka; closeLayer(nama) saat ditutup. */
var CADANGAN=25;
var stack=[];
export const folderHistory=[];
var folderBack=function(){return false};
var exit=null,pos=0,lewat=false;

export function setFolderBack(fn){folderBack=fn}
export function hasLayers(){return stack.length>0}
export function hasLayer(name){return stack.some(function(l){return l.name===name})}
export function openLayer(name,closeUi){
  if(!hasLayer(name))stack.push({name:name,close:closeUi});
}
export function closeLayer(name){
  for(var i=stack.length-1;i>=0;i--){
    if(stack[i].name===name){stack.splice(i,1);return}
  }
}
/* dipanggil folders.js; riwayat browser tidak lagi mengikuti keadaan layar, jadi tidak ada yang dikerjakan */
export function navSync(){}
export function navSchedule(){}

function isi(sampai){
  if(lewat)return;
  try{while(pos<sampai){history.pushState({cw:pos+1},'');pos++}}catch(e){}
}
function exitOpen(){return !!(exit&&exit.isOpen())}
/* mundur satu langkah tampilan */
function backOne(){
  if(stack.length){var l=stack.pop();try{l.close()}catch(e){}return}
  if(folderBack())return;
  if(!exit)return;
  exit.show();
  /* habiskan cadangan, supaya back berikutnya langsung keluar */
  if(pos>0){lewat=true;history.go(-pos)}
}

export function goBack(){
  if(exitOpen())stayInApp();
  else if(stack.length)backOne();
}
/* "Tetap di sini" (dipanggil dari ketukan) */
export function stayInApp(){
  if(exitOpen())exit.hide();
  isi(CADANGAN);
}
/* "Keluar": coba tutup; kalau tidak diizinkan, back sekali lagi */
export function leaveApp(){
  try{window.close()}catch(e){}
  try{history.back()}catch(e){}
}
export function initNav(exitUi){
  exit=exitUi;
  try{history.scrollRestoration='manual'}catch(e){}
  var st=history.state;
  if(st&&typeof st.cw==='number')pos=st.cw;
  else try{history.replaceState({cw:0},'')}catch(e){}

  window.addEventListener('popstate',function(e){
    var n=(e.state&&e.state.cw)||0,mundur=n<pos;
    pos=n;
    if(lewat){lewat=false;return}
    if(!mundur)return;
    if(exitOpen()){if(pos>0)history.go(-pos);return}
    backOne();
  });
  function ketuk(e){
    if(e.isTrusted&&e.key!=='Escape'&&!exitOpen())isi(CADANGAN);
  }
  window.addEventListener('click',ketuk,true);
  window.addEventListener('keydown',ketuk,true);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')goBack()});
  isi(1);
}

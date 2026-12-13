/* Tombol back bawaan HP, berbasis kedalaman layar.
   Kedalaman 0 = pintu keluar (dialog konfirmasi tampil; back berikutnya keluar aplikasi)
   Kedalaman 1 = halaman utama "Semua"
   Kedalaman 2+ = satu per langkah folderHistory, lalu satu per layar/modal (Pengaturan, editor, dialog)
   Satu-satunya sumber kebenaran: navTarget(). navSync() menyamakan riwayat browser dengannya.
   Cara pakai: openLayer(nama, fungsiTutupTampilan) saat layar dibuka; closeLayer(nama) saat ditutup. */
var stack=[];
export const folderHistory=[];
var folderBack=function(){return false};
var exit=null,navDalam=0,navLewat=false,queued=false,ready=false;

export function setFolderBack(fn){folderBack=fn}
export function hasLayers(){return stack.length>0}
export function hasLayer(name){return stack.some(function(l){return l.name===name})}
export function openLayer(name,closeUi){
  if(hasLayer(name))return;
  stack.push({name:name,close:closeUi});
  navSchedule();
}
export function closeLayer(name){
  for(var i=stack.length-1;i>=0;i--){
    if(stack[i].name===name){stack.splice(i,1);navSchedule();return}
  }
}

function navTarget(){
  if(exit&&exit.isOpen())return 0;
  return 1+folderHistory.length+stack.length;
}
export function navSync(){
  if(!ready||navLewat)return;
  var t=navTarget();
  try{
    if(t>navDalam){
      while(navDalam<t){history.pushState({cw:navDalam+1},'');navDalam++}
    }else if(t<navDalam){
      navLewat=true;
      history.go(t-navDalam);
      navDalam=t;
    }
  }catch(e){navLewat=false}
}
/* ditunda ke microtask: tutup lalu buka dalam satu aksi tidak mengutak-atik riwayat */
export function navSchedule(){
  if(queued)return;
  queued=true;
  Promise.resolve().then(function(){queued=false;navSync()});
}
/* mundur satu langkah tampilan */
function backOne(){
  if(stack.length){var l=stack.pop();try{l.close()}catch(e){}return}
  if(folderBack())return;
  if(exit)exit.show();
}

export function goBack(){
  if(exit&&exit.isOpen()){stayInApp();return}
  if(stack.length)history.back();
}
/* "Tetap di sini": tutup dialog, kembali ke kedalaman 1 */
export function stayInApp(){
  if(exit&&exit.isOpen())exit.hide();
  navSync();
}
/* "Keluar": coba tutup; kalau tidak diizinkan, back sekali lagi */
export function leaveApp(){
  try{window.close()}catch(e){}
  try{history.back()}catch(e){}
}
export function initNav(exitUi){
  exit=exitUi;
  /* setelah muat ulang, lanjutkan dari kedalaman entri yang sedang aktif */
  var st=history.state;
  if(st&&typeof st.cw==='number')navDalam=st.cw;
  else{navDalam=0;try{history.replaceState({cw:0},'')}catch(e){}}

  window.addEventListener('popstate',function(e){
    var n=(e.state&&e.state.cw)||0;
    navDalam=n;
    if(navLewat){navLewat=false;navSync();return}
    if(n>0&&exit&&exit.isOpen())exit.hide();
    for(var k=navTarget()-n;k>0;k--)backOne();
    navSync();
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')goBack()});
  new MutationObserver(navSchedule).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','hidden','open']});
  ready=true;
  navSync();
}

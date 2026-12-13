/* Tombol back bawaan HP.
   - Setiap layar bertingkat (editor, dialog, Pengaturan, folder terbuka) memakai satu entri riwayat,
     jadi back menutup layar paling atas dulu.
   - Entri paling bawah adalah "titik keluar": back dari halaman awal tiba di sana dan memunculkan
     pertanyaan keluar. Aplikasi web tidak bisa menutup dirinya sendiri, jadi keluar yang sebenarnya
     tetap lewat back sekali lagi.
   Cara pakai: openLayer(nama, fungsiTutupTampilan) saat layar dibuka; closeLayer(nama) saat ditutup lewat tombol di layar. */
var stack=[];
var noop=function(){};
export function hasLayers(){return stack.some(function(l){return !l.dead})}
export function hasLayer(name){return stack.some(function(l){return l.name===name&&!l.dead})}
export function openLayer(name,closeUi){
  if(hasLayer(name))return;
  stack.push({name:name,close:closeUi,dead:false});
  try{history.pushState({cw:stack.length},'')}catch(e){}
}
export function closeLayer(name){
  var i=-1;stack.forEach(function(l,k){if(l.name===name&&!l.dead)i=k});
  if(i<0)return;
  if(i===stack.length-1){stack.pop();try{history.go(-1)}catch(e){}return}
  /* layar ini ada di bawah layar lain: entri riwayatnya dibiarkan dan dilewati nanti */
  stack[i].dead=true;stack[i].close=noop;
}
export function goBack(){if(hasLayers())history.back()}
/* dari titik keluar kembali ke dasar aplikasi (pilihan "Tetap di sini") */
export function stayInApp(){try{history.pushState({cw:0},'')}catch(e){}}
/* pilihan "Keluar": coba tutup; kalau tidak diizinkan, back sekali lagi dari pengguna */
export function leaveApp(){
  try{window.close()}catch(e){}
  try{history.back()}catch(e){}
}
export function initNav(exit){
  /* entri sekarang jadi titik keluar, lalu dasar aplikasi dipasang di atasnya
     (juga membersihkan entri lama kalau halaman dimuat ulang di tengah layar terbuka) */
  try{history.replaceState({cwBase:1},'');history.pushState({cw:0},'')}catch(e){}
  window.addEventListener('popstate',function(){
    var st=history.state;
    if(st&&st.cwBase){
      while(stack.length){var l0=stack.pop();try{l0.close()}catch(e){}}
      if(exit)exit.show();
      return;
    }
    if(exit&&exit.isOpen())exit.hide();
    var n=(st&&st.cw)||0,closed=0,vis=false;
    while(stack.length>n){var l=stack.pop();if(!l.dead)vis=true;closed++;try{l.close()}catch(e){}}
    /* lewati layar "mati" di atas tumpukan, supaya tidak ada back yang terasa tidak berbuat apa-apa */
    var skip=0;
    while(stack.length&&stack[stack.length-1].dead){stack.pop();skip++}
    if(skip)history.go(-skip);
    else if(closed&&!vis)history.go(-1);
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')goBack()});
}

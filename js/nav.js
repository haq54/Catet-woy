/* Tombol back bawaan HP. Setiap layar bertingkat (editor, dialog, Pengaturan) memakai satu entri riwayat,
   jadi back menutup layar paling atas dan baru keluar aplikasi saat tidak ada layar terbuka.
   Cara pakai: openLayer(nama, fungsiTutupTampilan) saat layar dibuka; closeLayer(nama) saat ditutup lewat tombol di layar. */
var stack=[];
export function hasLayers(){return stack.length>0}
export function hasLayer(name){return stack.some(function(l){return l.name===name})}
export function openLayer(name,closeUi){
  if(hasLayer(name))return;
  stack.push({name:name,close:closeUi});
  try{history.pushState({cw:stack.length},'')}catch(e){}
}
export function closeLayer(name){
  var i=-1;stack.forEach(function(l,k){if(l.name===name)i=k});
  if(i<0)return;
  var n=stack.length-i;stack.length=i;
  try{history.go(-n)}catch(e){}
}
export function goBack(){if(stack.length)history.back()}
export function initNav(){
  /* muat ulang di tengah layar terbuka: entri riwayat lama tidak punya layar lagi */
  try{if(history.state&&history.state.cw)history.replaceState(null,'')}catch(e){}
  window.addEventListener('popstate',function(){
    var n=(history.state&&history.state.cw)||0;
    while(stack.length>n){var l=stack.pop();try{l.close()}catch(e){}}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')goBack()});
}

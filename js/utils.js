/* Alat kecil tanpa pengetahuan soal data catatan. Tidak mengimpor modul lain. */
export const $=function(i){return document.getElementById(i)};
export function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
export function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
export function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2000)}
export function copyText(txt){
  if(!txt){toast('Catatan masih kosong');return}
  var ok=function(){toast('Tersalin')};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(txt).then(ok,fb)}else fb();
  function fb(){var a=document.createElement('textarea');a.value=txt;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('Gagal menyalin')}a.remove()}
}

/* Kartu catatan dan penggambaran daftar. */
import {$,esc} from './utils.js';
import {typeOf,progress,stageProgress,isDone,statusOf,isLate} from './model.js';
import {folder,premigData,S,ui} from './state.js';
import {APP_BUILD} from './version.js';
import {renderFolders} from './folders.js';

/* ---------- Indikator target di kartu ---------- */
function planText(n){
  var p=n.goal&&n.plan;if(!p)return '';var a=[];
  (p.items||[]).forEach(function(i){a.push(i.text)});
  (p.stages||[]).forEach(function(s){a.push(s.title);(s.items||[]).forEach(function(i){a.push(i.text)})});
  return a.join(' ');
}
function dlChip(n){
  var p=n.plan;if(!p||!p.deadline)return '';
  var d=new Date(p.deadline).toLocaleDateString('id-ID',{day:'numeric',month:'short'});
  if(isLate(n))return '<span class="dlc late">Terlambat · '+d+'</span>';
  var soon=p.deadline-Date.now()<864e5*3;
  return '<span class="dlc'+(soon?' soon':'')+'">'+(soon?'⏰ ':'')+d+'</span>';
}
function stageLine(n){
  var stg=(n.plan&&n.plan.stages)||[];if(typeOf(n)!=='chain'||!stg.length)return '';
  var act=stg.length-1,i;
  for(i=0;i<stg.length;i++){var sp=stageProgress(stg[i]);if(!(sp.has&&sp.done===sp.total)){act=i;break}}
  var t=(stg[act].title||'').trim();
  return '<div class="stl"><b>Tahap '+(act+1)+'/'+stg.length+'</b>'+(t?' · '+esc(t):'')+'</div>';
}
function goalMeter(n){
  var pr=progress(n),p=n.plan,stg=(p&&p.stages)||[];
  /* target lama tanpa checklist/deadline: tampilan sama seperti dulu */
  if(!pr.has&&!(p&&p.deadline))return stageLine(n)+'<span class="state todo">Belum tuntas</span>';
  var h=stageLine(n)+'<div class="gm">',label;
  if(stg.length>=2&&stg.length<=10){
    var act=-1,i;
    for(i=0;i<stg.length;i++){var sp=stageProgress(stg[i]);if(!(sp.has&&sp.done===sp.total)){act=i;break}}
    var t='';
    for(i=0;i<stg.length;i++){
      var sq=stageProgress(stg[i]),cls=i<act||act<0?'d done':(i===act?'d act':'d');
      if(i>0)t+='<i class="s'+(act<0||i<=act?' on':'')+'"></i>';
      t+='<span class="'+cls+'"'+(i===act?' style="--p:'+Math.round(sq.pct*3.6)+'deg"':'')+'></span>';
    }
    label='Tahap '+((act<0?stg.length:act+1))+' dari '+stg.length+', progres '+pr.pct+'%';
    h+='<div class="trk" role="img" aria-label="'+label+'">'+t+'</div>';
  }else if(pr.has){
    h+='<div class="trk" role="img" aria-label="Progres '+pr.pct+'%"><span class="d'+(pr.done>0?' done':'')+'"></span>'
      +'<i class="s'+(pr.pct===100?' full':'')+'"><b style="width:'+pr.pct+'%"></b></i>'
      +'<span class="d'+(pr.pct===100?' done':'')+'"></span></div>';
  }
  var sk=statusOf(n),left=pr.has
    ?'<span class="st '+sk+'">'+(sk==='proses'?'Dalam proses':'Belum dimulai')+' · '+pr.done+'/'+pr.total+'</span>'
    :'<span class="st">Belum tuntas</span>';
  return h+'<div class="gt">'+left+dlChip(n)+'</div></div>';
}


function syncModes(){
  [].forEach.call($('chips').children,function(c){var on=c.dataset.m===ui.mode;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
}
export function render(){
  renderFolders();syncModes();
  var q=ui.q.trim().toLowerCase();
  var list=S.notes.filter(function(n){
    if(ui.folder!=='all'&&n.folder!==ui.folder)return false;
    if(ui.mode!=='all'&&typeOf(n)!==ui.mode)return false;
    if(q&&(n.title+' '+n.body+' '+planText(n)).toLowerCase().indexOf(q)<0)return false;
    return true;
  });
  list.sort(function(a,b){
    var da=isDone(a)?1:0,db=isDone(b)?1:0;
    return da-db||b.updated-a.updated;
  });
  var h='';
  list.forEach(function(n){
    var f=folder(n.folder);
    var badge=f?'<span class="badge" style="background:'+f.color+'26;color:'+f.color+'">'+esc(f.emoji)+' '+esc(f.name)+'</span>':'<span></span>';
    var act=n.goal
      ?'<span class="tick'+(isDone(n)?' on':'')+'" data-tick="'+n.id+'" role="checkbox" aria-checked="'+isDone(n)+'" aria-label="Tandai tuntas"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span>'
      :'<span class="copy" data-copy="'+n.id+'" role="button" aria-label="Salin isi"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></span>';
    var dn=isDone(n);
    var st=n.goal?(dn?'<span class="state ok">TUNTAS</span>':goalMeter(n)):'';
    h+='<div class="note'+(dn?' done':'')+(isLate(n)?' late':'')+(typeOf(n)==='chain'?' chain':'')+'" data-open="'+n.id+'" tabindex="0" role="button">'
      +'<div class="top">'+badge+act+'</div>'
      +(n.title?'<h3>'+esc(n.title)+'</h3>':(!n.body&&!n.goal?'<h3>Tanpa judul</h3>':''))
      +(n.body?'<p>'+esc(n.body.slice(0,600))+'</p>':'')
      +st+'</div>';
  });
  $('list').innerHTML=h;
  var e=$('empty');
  if(list.length){e.hidden=true}else{
    e.hidden=false;
    e.innerHTML=(S.notes.length&&(q||ui.folder!=='all'||ui.mode!=='all'))
      ?'<b>Tidak ketemu</b>Coba kata kunci, folder, atau filter lain.'
      :'<b>Belum ada catatan</b>Ketuk tombol + untuk mulai mencatat.';
  }
  $('count').textContent=S.notes.length+' catatan';$('ver').textContent='Versi: '+APP_BUILD;$('premig').hidden=!premigData();
  var goals=S.notes.filter(function(n){return n.goal}).length,done=S.notes.filter(isDone).length;
  $('stat').textContent=S.notes.length+' catatan · '+S.folders.length+' folder · '+done+'/'+goals+' target tuntas';
}

/* pasang listener pencarian dan filter jenis */
export function initRender(){
  $('q').addEventListener('input',function(e){ui.q=e.target.value;render()});
  /* sub-filter jenis: eksklusif, ketuk yang aktif = matikan (kembali ke semua jenis) */
  $('chips').addEventListener('click',function(e){
    var b=e.target.closest('[data-m]');if(!b)return;
    ui.mode=ui.mode===b.dataset.m?'all':b.dataset.m;render();
  });
}

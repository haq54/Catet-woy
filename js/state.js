/* Penyimpanan dan state bersama. S dan ui adalah objek tunggal: jangan ditimpa, ubah isinya saja. */
import {toast} from './utils.js';
import {SCHEMA,normalizeNote} from './model.js';

export const KEY='catetwoy.v1';
export const PREMIG_KEY=KEY+'.pra-jenis';
export const RUSAK_KEY=KEY+'.rusak';
export const COLORS=['#E8A94B','#7FB5FF','#B79CFF','#6FCF97','#FF8FA3','#5CD6D0','#F2C94C','#FF9F6B'];
export const DEF_FOLDERS=[
  {id:'ide',name:'Ide',emoji:'💡',color:'#E8A94B'},
  {id:'tugas',name:'Tugas',emoji:'✅',color:'#6FCF97'},
  {id:'prompt',name:'Prompt',emoji:'✨',color:'#B79CFF'}
];

/* terakhir: isi penyimpanan yang sudah dikenal jendela ini. kunci: jangan menulis apa pun. */
var terakhir=null,mentah=null,kunci=false;
function urai(raw){
  try{var d=JSON.parse(raw);if(d&&Array.isArray(d.notes)&&Array.isArray(d.folders))return d}catch(e){}
  return null;
}
function kosong(){return {schema:SCHEMA,notes:[],folders:JSON.parse(JSON.stringify(DEF_FOLDERS))}}
export function load(){
  var raw;
  try{raw=localStorage.getItem(KEY)}catch(e){kunci=true;return kosong()}
  if(raw===null)return kosong();
  var d=urai(raw);
  if(d){terakhir=raw;return d}
  /* data ada tapi tidak terbaca: salin dulu. Kalau tidak bisa disalin, kunci supaya tidak tertimpa. */
  mentah=raw;
  try{
    var lama=localStorage.getItem(RUSAK_KEY);
    if(lama!==null&&lama!==raw)kunci=true;else localStorage.setItem(RUSAK_KEY,raw);
  }catch(e){kunci=true}
  return kosong();
}
export function save(){
  if(kunci){toast('Tidak disimpan, supaya data lama tidak tertimpa. Buka Pengaturan.');return false}
  try{var raw=JSON.stringify(S);localStorage.setItem(KEY,raw);terakhir=raw;return true}
  catch(e){toast('Penyimpanan penuh. Ekspor backup dulu.');return false}
}
/* ambil perubahan yang disimpan jendela lain (APK dan ikon Chrome berbagi penyimpanan); true kalau ada */
export function sinkron(){
  if(kunci)return false;
  var raw;
  try{raw=localStorage.getItem(KEY)}catch(e){return false}
  if(raw===null||raw===terakhir)return false;
  var d=urai(raw);if(!d)return false;
  terakhir=raw;
  d.notes.forEach(function(n){if(n)normalizeNote(n)});
  S.schema=d.schema;S.notes=d.notes;S.folders=d.folders;
  return true;
}
export function rusakData(){
  if(mentah!==null)return mentah;
  try{return localStorage.getItem(RUSAK_KEY)}catch(e){return null}
}
export function buangRusak(){mentah=null;kunci=false;try{localStorage.removeItem(RUSAK_KEY)}catch(e){}}
export function folder(id){return S.folders.find(function(f){return f.id===id})}
export function premigData(){try{return localStorage.getItem(PREMIG_KEY)}catch(e){return null}}

/* migrasi sekali saja, ditandai S.schema. Data asli disalin dulu sebelum ditimpa. */
export function migrate(){
  if(S.schema>=SCHEMA)return;
  try{
    var raw=localStorage.getItem(KEY);
    if(raw&&S.notes.length&&!localStorage.getItem(PREMIG_KEY))localStorage.setItem(PREMIG_KEY,raw);
  }catch(e){}
  S.notes.forEach(function(n){if(n)normalizeNote(n)});
  S.schema=SCHEMA;
  save();
}

export const S=load();
migrate();
export const ui={folder:'all',mode:'all',q:'',cur:null,col:{},pasteKey:null,fsig:'',recenter:true,hold:true,lock:false,down:false,editFolder:null,color:COLORS[0]};

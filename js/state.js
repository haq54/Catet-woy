/* Penyimpanan dan state bersama. S dan ui adalah objek tunggal: jangan ditimpa, ubah isinya saja. */
import {toast} from './utils.js';
import {SCHEMA,normalizeNote} from './model.js';

export const KEY='catetwoy.v1';
export const PREMIG_KEY=KEY+'.pra-jenis';
export const COLORS=['#E8A94B','#7FB5FF','#B79CFF','#6FCF97','#FF8FA3','#5CD6D0','#F2C94C','#FF9F6B'];
export const DEF_FOLDERS=[
  {id:'ide',name:'Ide',emoji:'💡',color:'#E8A94B'},
  {id:'tugas',name:'Tugas',emoji:'✅',color:'#6FCF97'},
  {id:'prompt',name:'Prompt',emoji:'✨',color:'#B79CFF'}
];

export function load(){
  try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.notes)&&Array.isArray(d.folders))return d}catch(e){}
  return {schema:SCHEMA,notes:[],folders:JSON.parse(JSON.stringify(DEF_FOLDERS))};
}
export function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Penyimpanan penuh. Ekspor backup dulu.')}}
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
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
}

export const S=load();
migrate();
export const ui={folder:'all',mode:'all',q:'',cur:null,col:{},pasteKey:null,fsig:'',recenter:true,hold:true,lock:false,down:false,editFolder:null,color:COLORS[0]};

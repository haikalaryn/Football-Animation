const fs=require('node:fs'),path=require('node:path')
const {parsePrompt}=require('../assets/prompt.js')
const {validateCustomPlan}=require('../assets/custom.js')
const {compileScript}=require('./compile-plan.cjs')
const {readCharacter}=require('./convert.cjs')
// Usage: <out> [--plan plan.json] [--player 10=character.glb] ["prompt"]. A plan renders a custom play;
// the prompt then only adds kits, camera and format modifiers.
// --player 10=hero.glb, 7,9=hero.fbx, or a group: opponents=, team=, all= (lawan=, tim=, semua=). Shirts left out keep the low-poly template.
function readCharacters(args){
 const list=[],rest=[],used=new Set()
 for(let i=0;i<args.length;i++){
  if(args[i]!=='--player'){rest.push(args[i]);continue}
  const m=/^([\d,\s]+|lawan|tim|semua|opponents|team|all)=(.+)$/i.exec(args[++i]||'')
  if(!m)throw Error('--player butuh nomor dan file, misalnya --player 10=karakter.glb atau --player lawan=karakter.glb')
  const scope=/^[a-z]+$/i.test(m[1])?({opponents:'lawan',team:'tim',all:'semua'}[m[1].toLowerCase()]||m[1].toLowerCase()):'',numbers=scope?[]:m[1].split(',').map(s=>Number(s.trim())),file=m[2]
  for(const n of numbers){
   if(!Number.isInteger(n)||n<1||n>11)throw Error('--player memakai nomor 1 sampai 11, bukan '+n+'.')
   if(used.has(n))throw Error('Nomor '+n+' diberi dua karakter.')
   used.add(n)
  }
  if(!/\.(glb|fbx)$/i.test(file))throw Error(path.basename(file)+' harus berupa .glb atau .fbx. Untuk .gltf, ekspor ulang sebagai satu file .glb.')
  if(!fs.existsSync(file))throw Error('File karakter tidak ditemukan: '+file)
  list.push({scope,numbers,name:path.basename(file),data:readCharacter(file).toString('base64')})
 }
 return {list,rest}
}
function readConfig(args){
 const i=args.indexOf('--plan')
 let plan=null
 if(i>=0){
  const file=args[i+1]
  if(!file)throw Error('--plan butuh path file JSON.')
  plan=JSON.parse(fs.readFileSync(file,'utf8'))
  // A script ("actions") compiles to a plan; a plan is used as written.
  if(plan.actions)plan=compileScript(plan)
  validateCustomPlan(plan)
  args=args.filter((_,j)=>j!==i&&j!==i+1)
 }
 const text=args.join(' ')
 try{
  // With a plan the prompt carries modifiers only; anchor it to a neutral preset.
  const config=parsePrompt(plan?'overlap '+text.replace(/\b(?:penalt[iy])\b/g,''):text)
  if(plan&&(config.outcome||config.shotHeight!=null)&&!plan.goal)throw Error('Hasil dan tinggi tembakan butuh plan dengan goal:true.')
  return plan?{...config,kind:'custom',custom:plan,who:plan.players[0].n}:config
 }catch(err){
  if(plan)throw err
  err.message+='\n[Untuk agent] Ini batas library, bukan batas skill. Bangun adegannya: coba rangkaian aksi, atau tulis plan JSON (lihat assets/examples/penalty.json) lalu jalankan dengan --plan. Lihat SKILL.md "When the request goes beyond the library".'
  throw err
 }
}
module.exports={readConfig,readCharacters}

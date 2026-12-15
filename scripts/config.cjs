const fs=require('node:fs'),path=require('node:path')
const {parsePrompt}=require('../assets/prompt.js')
const {validateCustomPlan}=require('../assets/custom.js')
const {compileScript}=require('./compile-plan.cjs')
// Usage: <out> [--plan plan.json] ["prompt"]. A plan renders a custom play;
// the prompt then only adds kits, camera and format modifiers.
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
module.exports={readConfig}

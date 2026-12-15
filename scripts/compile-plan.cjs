// Compiles a high-level scene script into a custom plan (assets/custom.js format).
// The script names movements and ball actions; the compiler derives keyframes,
// even-paced mid-run keys, headings, ball arrival times and receiver touches.
// CLI: node scripts/compile-plan.cjs <script.json> [<plan.json>]
const fs=require('node:fs')
const {validateCustomPlan}=require('../assets/custom.js')
const KICKS={pass:{type:'pass',speed:11},cross:{type:'loft',speed:14},chip:{type:'loft',speed:9}}
function compileScript(src){
 const fail=m=>{throw Error('Script: '+m)}
 if(!src||!Array.isArray(src.players)||!Array.isArray(src.actions))fail('butuh "players" dan "actions".')
 const P=new Map()
 for(const p of src.players){
  if(!Array.isArray(p.start)||p.start.length!==2||!p.start.every(Number.isFinite))fail('nomor '+p.n+': "start" harus [x, z].')
  if(P.has(p.n))fail('nomor '+p.n+' dua kali.')
  P.set(p.n,{n:p.n,team:p.team||'home',wp:[[0,...p.start]],touches:[]})
 }
 const get=n=>P.get(n)||fail('nomor '+n+' tidak ada di players.')
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const posAt=(n,t)=>{
  const w=get(n).wp
  if(t<=w[0][0])return [w[0][1],w[0][2]]
  for(let i=1;i<w.length;i++)if(t<=w[i][0]){const u=(t-w[i-1][0])/(w[i][0]-w[i-1][0]);return [w[i-1][1]+(w[i][1]-w[i-1][1])*u,w[i-1][2]+(w[i][2]-w[i-1][2])*u]}
  return [w.at(-1)[1],w.at(-1)[2]]
 }
 // A move holds the player until t0, then adds keys at most 0.6 s apart for an even pace.
 const move=(n,t0,to,dur)=>{
  const w=get(n).wp,last=w.at(-1)
  if(t0<last[0]-1e-6)fail('nomor '+n+' sudah bergerak sampai detik '+last[0].toFixed(2)+'; aksi baru mulai detik '+t0.toFixed(2)+'. Beri "at" yang lebih besar.')
  const from=posAt(n,t0)
  if(t0>last[0]+.05)w.push([t0,...from])
  const steps=Math.max(1,Math.ceil(dur/.6))
  for(let k=1;k<=steps;k++){const u=k/steps;w.push([t0+dur*u,from[0]+(to[0]-from[0])*u,from[1]+(to[1]-from[1])*u])}
 }
 const goal=src.goal?[16,0]:null
 const touches=[],notes=[],kicks=[]
 let lastFrom=null,owner=src.ball??src.players.find(p=>(p.team||'home')==='home')?.n,now=0,ready=0,pending=null,lastCross=null,shotSide
 const touch=(t,n,type,extra={})=>{touches.push({t,n,type,...extra});now=Math.max(now,t)}
 // Ball actions wait for the owner: after a reception they leave 0.55 s for the control.
 const settle=(a,first)=>{
  if(!pending)return
  if(pending.n!==a.who)fail('bola sedang menuju nomor '+pending.n+', bukan nomor '+a.who+'.')
  if(!first)touch(pending.t,pending.n,a.header?'header':'control')
  ready=first?pending.t:pending.t+.55;pending=null
 }
 for(const [i,a] of src.actions.entries()){
  const at=a.at
  if(a.note&&a.who==null){notes.push([at??now,a.note]);continue}
  const n=a.who;get(n)
  const first=touches.length
  if(a.run){
   const t0=at??now,to=Array.isArray(a.run)?a.run:posAt(a.run,t0)
   const d=dist(posAt(n,t0),to),dur=a.in??d/(a.speed??5)
   if(!(dur>0))fail('aksi '+i+': "in" atau "speed" harus positif.')
   move(n,t0,to,dur)
  }else if(a.dribble){
   if(pending)settle(a,false)
   if(owner!==n)fail('aksi '+i+': nomor '+n+' tidak menguasai bola (bola di nomor '+owner+').')
   const t0=Math.max(at??0,ready,now),d=dist(posAt(n,t0),a.dribble),dur=a.in??d/(a.speed??3)
   move(n,t0,a.dribble,dur)
   for(let t=t0;t<=t0+dur+1e-6;t+=.6)touch(t,n,'carry',a.foot?{foot:a.foot}:{})
   if(t0+dur-touches.at(-1).t>.3)touch(t0+dur,n,'carry',a.foot?{foot:a.foot}:{})
   ready=touches.at(-1).t+.55
  }else if(a.pass!=null||a.cross!=null||a.chip!=null){
   if(pending)settle(a,!!a.first)
   if(owner!==n)fail('aksi '+i+': nomor '+n+' tidak menguasai bola (bola di nomor '+owner+').')
   const kind=a.pass!=null?'pass':a.cross!=null?'cross':'chip',to=a[kind];get(to)
   if(to===n)fail('aksi '+i+': tidak bisa mengumpan ke diri sendiri.')
   const t0=Math.max(at??0,ready),{type,speed}=KICKS[kind],from=posAt(n,t0)
   let T=.6
   for(let k=0;k<4;k++)T=Math.max(type==='loft'?.9:.35,dist(from,posAt(to,t0+T))/(a.speed??speed))
   touch(t0,n,type,{bend:a.bend??0,...(a.foot?{foot:a.foot}:{})});kicks.push({n,t:t0,aim:()=>posAt(to,t0+T)})
   pending={n:to,t:t0+T};owner=to;lastCross=kind==='cross'?to:null;lastFrom=n
  }else if(a.shoot||a.header){
   if(!goal)fail('aksi '+i+': tembakan butuh "goal": true.')
   if(a.header){
    if(!pending||lastCross!==n)fail('aksi '+i+': sundulan harus menerima crossing ("cross") ke nomor '+n+'.')
    // Half towards the cross, half towards goal: the header redirects the ball.
    const t=pending.t,from=posAt(lastFrom,t-1),me=posAt(n,t),u=[from[0]-me[0],from[1]-me[1]],g=[16-me[0],-me[1]]
    const ul=Math.hypot(...u)||1,gl=Math.hypot(...g)||1
    touch(t,n,'header');kicks.push({n,t,aim:()=>[me[0]+u[0]/ul+g[0]/gl,me[1]+u[1]/ul+g[1]/gl]});pending=null
   }else{
    if(pending)settle(a,!!a.first)
    if(owner!==n)fail('aksi '+i+': nomor '+n+' tidak menguasai bola (bola di nomor '+owner+').')
    const t0=Math.max(at??0,ready),p=posAt(n,t0)
    shotSide=a.side??(p[1]>.3?-1:1)
    touch(t0,n,'shot',{bend:a.bend??0,...(a.foot?{foot:a.foot}:{})});kicks.push({n,t:t0,aim:()=>[16,shotSide*2.9]})
   }
   owner=null
  }else fail('aksi '+i+' tidak dikenal. Pakai run, dribble, pass, cross, chip, shoot, header, atau note.')
  // A caption starts with the action: its first own touch, else its start time.
  const own=touches.slice(first).find(e=>e.n===n)
  if(a.note)notes.push([own?.t??at??now,a.note])
 }
 if(pending)touch(pending.t,pending.n,'control')
 touches.sort((a,b)=>a.t-b.t)
 const end=Math.max(...touches.map(e=>e.t),...[...P.values()].map(p=>p.wp.at(-1)[0]))
 const duration=src.duration??+(end+(goal?1.6:1.2)).toFixed(2)
 // Ball estimate for facing: the toucher's position, linear between touches.
 const spots=touches.map(e=>({t:e.t,p:posAt(e.n,e.t)}))
 const ballAt=t=>{
  if(!spots.length||t<=spots[0].t)return spots[0]?.p??[0,0]
  for(let i=1;i<spots.length;i++)if(t<=spots[i].t){const a=spots[i-1],b=spots[i],u=(t-a.t)/(b.t-a.t);return [a.p[0]+(b.p[0]-a.p[0])*u,a.p[1]+(b.p[1]-a.p[1])*u]}
  return spots.at(-1).p
 }
 const hd=(dx,dz)=>+(Math.atan2(dx,dz)*180/Math.PI).toFixed(1)
 const r2=v=>+v.toFixed(2)
 const players=[...P.values()].map(p=>{
  const times=new Set([...p.wp.map(w=>w[0]),...touches.filter(e=>e.n===p.n).map(e=>e.t),duration])
  const ts=[...times].filter(t=>t<=duration).sort((a,b)=>a-b).filter((t,i,arr)=>!i||t-arr[i-1]>=.05)
  const keys=ts.map(t=>{
   const [x,z]=posAt(p.n,t),kick=kicks.find(k=>k.n===p.n&&Math.abs(k.t-t)<.05)
   let h
   if(kick){const aim=kick.aim();h=hd(aim[0]-x,aim[1]-z)}
   else{
    const a=posAt(p.n,t-.15),b=posAt(p.n,t+.15),v=dist(a,b)/.3
    if(v>.7)h=hd(b[0]-a[0],b[1]-a[1])
    else{const ball=ballAt(t);h=dist(ball,[x,z])<.4?(goal?hd(16-x,-z):90):hd(ball[0]-x,ball[1]-z)}
   }
   return [r2(t),r2(x),r2(z),h]
  })
  return {n:p.n,team:p.team,keys}
 })
 const plan={title:src.title||'Adegan kustom',duration,goal:!!goal,players,
  touches:touches.map(e=>[r2(e.t),e.n,e.type,e.bend??0,...(e.foot?[e.foot]:[])]),notes:notes.map(([t,s])=>[r2(t),s])}
 if(goal){plan.goalSide=src.goalSide??shotSide??1;if(src.outcome)plan.outcome=src.outcome;if(src.shotHeight!=null)plan.shotHeight=src.shotHeight}
 if(src.ballEnd)plan.ballEnd=src.ballEnd
 validateCustomPlan(plan)
 return plan
}
module.exports={compileScript}
if(require.main===module){
 const [input,output]=process.argv.slice(2)
 if(!input){console.error('Usage: node scripts/compile-plan.cjs <script.json> [<plan.json>]');process.exit(1)}
 const plan=compileScript(JSON.parse(fs.readFileSync(input,'utf8')))
 const text=JSON.stringify(plan,null,1).replace(/\[\s+([^\[\]{}]+?)\s+\]/g,(m,x)=>'['+x.replace(/\s+/g,'')+']')
 if(output)fs.writeFileSync(output,text+'\n');else console.log(text)
}

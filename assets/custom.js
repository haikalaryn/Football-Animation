// Custom plays authored as data. When the library lacks a scene, the agent (or a
// user) writes a JSON plan and renders it without touching the engine.
// Coordinates are metres; attack toward +X. With goal:true the goal line is x=16,
// the penalty spot x=5, the box edge x=-0.5, and the engine adds keeper #1,
// the goal and the dive. Keys: [seconds, x, z, heading degrees clockwise from +Z].
const penaltyPlan={
 title:'Penalti',penalty:true,duration:4.2,goal:true,goalSide:-1,
 players:[
  {n:9,team:'home',keys:[[0,1.2,-2.6,50],[.55,1.9,-1.9,55],[1.1,3.2,-.9,62],[1.62,4.509,-.232,80],[2.4,5.7,.05,90],[4.2,6.6,.2,90]]},
  {n:7,team:'home',keys:[[0,-1.2,4,95],[1.62,-1,3.9,95],[3,1.6,2.8,110],[4.2,3,2.4,100]]},
  {n:4,team:'away',keys:[[0,-1.1,2.2,95],[1.62,-.9,2.1,95],[3,1.8,1,100],[4.2,3.4,.8,95]]},
  {n:5,team:'away',keys:[[0,-1.2,-4.4,85],[1.62,-1,-4.3,85],[3,1.5,-3,80],[4.2,3,-2.6,85]]}
 ],
 touches:[[1.62,9,'shot',0.19]],
 notes:[[0,'Ancang-ancang'],[1.1,'Langkah terakhir'],[1.62,'Tendangan penalti']]
}
const TOUCH_TYPES=['carry','control','settle','pass','loft','shot','header']
function validateCustomPlan(p){
 const fail=m=>{throw Error('Plan kustom: '+m)}
 if(!p||typeof p!=='object')fail('harus berupa objek JSON.')
 const D=p.duration
 if(!(D>=1&&D<=30))fail('duration harus 1-30 detik.')
 if(!Array.isArray(p.players)||!p.players.length)fail('players kosong.')
 if(p.players.length>10)fail('maksimal 10 pemain (kiper #1 ditambahkan otomatis saat goal:true).')
 const seen=new Set()
 const players=p.players.map((pl,i)=>{
  const n=pl.n
  if(!Number.isInteger(n)||n<1||n>11)fail('pemain '+i+': n harus nomor 1-11 (satu rig per nomor).')
  if(seen.has(n))fail('nomor '+n+' dipakai dua kali.')
  if(p.goal&&n===1)fail('nomor 1 adalah kiper otomatis saat goal:true. Pakai nomor lain.')
  seen.add(n)
  if(!['home','away'].includes(pl.team))fail('nomor '+n+': team harus "home" atau "away".')
  const keys=pl.keys
  if(!Array.isArray(keys)||keys.length<2)fail('nomor '+n+': butuh minimal 2 keys.')
  keys.forEach((k,j)=>{
   if(!Array.isArray(k)||k.length!==4||!k.every(Number.isFinite))fail('nomor '+n+' key '+j+': format [detik, x, z, heading].')
   if(j===0&&k[0]!==0)fail('nomor '+n+': key pertama harus di detik 0.')
   if(Math.abs(k[2])>34||k[1]<-89||k[1]>(p.goal?15.5:89))fail('nomor '+n+' key '+j+': posisi di luar lapangan.')
   if(j){
    const a=keys[j-1],dt=k[0]-a[0]
    if(dt<=0)fail('nomor '+n+': waktu keys harus naik.')
    const v=Math.hypot(k[1]-a[1],k[2]-a[2])/dt
    if(v>8.5)fail('nomor '+n+' antara detik '+a[0]+' dan '+k[0]+': '+v.toFixed(1)+' m/s, terlalu cepat (maks 8.5). Tambah waktu atau kurangi jarak.')
   }
  })
  return {n,red:pl.team==='away',keys:keys.map(k=>k.slice())}
 })
 const at=(n,t)=>{
  const k=players.find(q=>q.n===n).keys
  if(t<=k[0][0])return [k[0][1],k[0][2]]
  for(let i=1;i<k.length;i++)if(t<=k[i][0]){const u=(t-k[i-1][0])/(k[i][0]-k[i-1][0]);return [k[i-1][1]+(k[i][1]-k[i-1][1])*u,k[i-1][2]+(k[i][2]-k[i-1][2])*u]}
  return [k.at(-1)[1],k.at(-1)[2]]
 }
 if(!Array.isArray(p.touches)||!p.touches.length)fail('touches kosong: minimal satu sentuhan bola.')
 const events=p.touches.map((e,i)=>{
  const [t,n,type,bend=0,foot='right']=e
  if(!(t>=0&&t<=D))fail('touch '+i+': waktu di luar durasi.')
  if(!seen.has(n))fail('touch '+i+': nomor '+n+' tidak ada di players.')
  if(!TOUCH_TYPES.includes(type))fail('touch '+i+': type harus salah satu dari '+TOUCH_TYPES.join(', ')+'.')
  if(!Number.isFinite(bend)||Math.abs(bend)>2)fail('touch '+i+': bend harus -2..2.')
  if(!['left','right'].includes(foot))fail('touch '+i+': kaki harus "left" atau "right".')
  return foot==='left'?{t,n,type,bend,foot}:{t,n,type,bend}
 })
 events.forEach((e,i)=>{
  if(!i)return
  const a=events[i-1],dt=e.t-a.t
  if(dt<=0)fail('touches harus urut waktu.')
  if(a.n===e.n&&dt<((a.foot==='left')===(e.foot==='left')?.45:.3))fail('nomor '+e.n+': dua sentuhan berjarak '+dt.toFixed(2)+' s, minimal 0.45 s dengan kaki yang sama, 0.3 s bila berganti kaki.')
  const d=Math.hypot(...at(e.n,e.t).map((v,j)=>v-at(a.n,a.t)[j]))
  if(d/dt>32)fail('bola dari touch '+(i-1)+' ke '+i+' melaju '+(d/dt).toFixed(0)+' m/s, maks 32.')
  if(a.n!==e.n&&dt<.3)fail('umpan touch '+(i-1)+' ke '+i+' terlalu cepat (<0.3 s).')
 })
 const last=events.at(-1)
 if(p.goal&&!['shot','header'].includes(last.type))fail('goal:true butuh sentuhan terakhir bertipe shot atau header.')
 if(p.goal&&last.t>D-1)fail('beri minimal 1 detik setelah tembakan (duration) agar bola sampai ke gawang.')
 if(p.ballEnd){
  const [x,z]=p.ballEnd
  if(!Number.isFinite(x)||!Number.isFinite(z))fail('ballEnd harus [x, z].')
  events.push({t:D,x,z,y:.11,type:'free'})
 }
 const notes=(p.notes?.length?p.notes:[[0,p.title||'Adegan kustom']]).map(([t,label])=>({t,label:String(label).slice(0,60)}))
 notes.sort((a,b)=>a.t-b.t);notes[0].t=0
 if(p.goalSide!=null&&![1,-1].includes(p.goalSide))fail('goalSide harus 1 atau -1.')
 for(const pl of players){const l=pl.keys.at(-1);if(l[0]<D)pl.keys.push([D,l[1],l[2],l[3]])}
 const outcomes=['goal','miss','post','bar','parry','catch']
 if(p.outcome!=null&&(!p.goal||!outcomes.includes(p.outcome)))fail('outcome harus salah satu dari '+outcomes.join(', ')+' dan butuh goal:true.')
 if(p.shotHeight!=null&&(!p.goal||!(['low','mid','high','over'].includes(p.shotHeight)||p.shotHeight>=.15&&p.shotHeight<=2.3)))fail('shotHeight harus low, mid, high, over, atau angka 0.15-2.3 m, dan butuh goal:true.')
 return {players,events,notes,duration:D,penalty:p.penalty===true,customGoal:!!p.goal,goalSide:p.goalSide,outcome:p.outcome,shotHeight:p.shotHeight}
}
if(typeof module!=='undefined')module.exports={validateCustomPlan,penaltyPlan}

function stagePlay(plan,options){
 const {kind,wing}=options
 const side=wing||1
 const {players,events,notes}=plan
 const add=(n,red,keys)=>players.push({n,red,keys})
 const isFinish=kind==='custom'?plan.customGoal:kind==='sequence'?!!plan.sequenceFinish:['bicycle','corner','counter','duel','aerial','overlap'].includes(kind)
 const goalX=kind==='bicycle'?12:['aerial','corner'].includes(kind)?10:16
 plan.center=isFinish?goalX-52.5:options.zone==='own'?40:options.zone==='high'?-37:options.zone==='wing'?-27:0
 plan.lateral=options.zone==='wing'?-24*side:0
 if(kind==='build'||kind==='high'||kind==='invert'){
  plan.center=kind==='build'?40:kind==='high'?-40:0
  plan.lateral=0
 }
 if(kind==='corner'){
  const kicker=players.find(p=>p.n===11)
  kicker.keys=[[0,10.5,35.25,190],[.85,9.86,33.95,190],[1.74,9.27,32.7,195],[4,8.52,31,194]]
  for(const p of players)if(p.n!==11)for(const row of p.keys)row[0]+=.72
  for(const e of events)if(e.n===7)e.t+=.72
  notes[0].label='Sepak pojok'
  notes[2].t+=.72;notes[3].t+=.72
  if(side<0)for(const p of players)for(const row of p.keys){row[2]*=-1;row[3]=180-row[3]}
  add(6,true,[[0,5,-2,-14],[2.98,4,-1.5,-28],[5,5,-.39,-80]])
  add(9,false,[[0,.02,4,105],[3,4.83,2.17,123],[5,6.44,2.07,127]])
 }
 if(kind==='overlap'){
  // The winger checks inside while the fullback goes around him. The nine trails the centre back.
  players.length=events.length=notes.length=0
  const run=(n,red,rows)=>add(n,red,rows.map(([t,x,z,a])=>[t,x,z*side,90+(a-90)*side]))
  run(7,false,[[0,-4,5.2,84],[.72,-3.1,5.3,88],[1.46,-1.62,5.08,104],[2.28,-.64,4.36,86],[2.71,-.26,4.39,63],[3.7,.58,4.02,100],[5.1,3.5,3.18,97],[6.6,6.37,3.43,93],[8,8.3,3.1,113]])
  run(11,false,[[0,-5.74,5.96,60],[1.4,-3.13,6.85,76],[2.52,.52,7.32,91],[3.64,4.58,7.15,100],[4.31,6.63,6.76,105],[5.04,8.39,6.18,182],[6.3,9.29,5.79,193],[8,10.4,5.15,153]])
  run(9,false,[[0,-2,-.95,83],[2.4,.45,-.38,75],[3.78,2.58,.3,71],[4.92,5.18,.68,66],[5.85,7.13,1.28,63],[6.36,7.96,1.36,112],[7.43,9.33,1.04,105],[8,9.54,1,90]])
  run(4,true,[[0,.5,5.04,-87],[1.96,.24,4.83,-70],[2.65,.88,4.39,-34],[3.31,1.63,5.08,46],[4.91,6.02,5.45,76],[5.91,6.67,3.47,130],[8,9.08,2.49,112]])
  run(5,true,[[0,3.89,1.18,-72],[2.72,4.3,1.65,-52],[4.48,6.99,2.59,20],[5.14,8.34,3.22,-15],[5.95,9.16,2.67,-120],[6.55,9.83,2.4,144],[8,11,1.6,110]])
  if(!options.drill){
   run(6,true,[[0,2.44,-2.87,-35],[2.91,3.86,-1.44,-40],[5,6.2,-.94,52],[6.8,8.73,-.86,66],[8,9.8,-.6,90]])
   run(8,false,[[0,-6.81,2.05,84],[2.62,-2.22,2.29,78],[5.28,2.25,1.59,88],[8,5.86,-.23,93]])
  }
  for(const [t,n,type,bend=0] of [[0,7,'carry'],[.72,7,'carry'],[1.46,7,'carry'],[2.28,7,'carry'],[2.71,7,'pass',.18],[3.64,11,'control'],[4.31,11,'carry'],[5.04,11,'pass',.17],[5.85,9,'control'],[6.36,9,'shot',.31]])events.push({t,n,type,bend:bend*side})
  for(const [t,label] of [[0,'Winger menarik bek'],[1.44,'Bek sayap naik dari luar'],[2.71,'Umpan ke ruang kosong'],[4.48,'Cutback ke nomor 9'],[5.85,'Kontrol dan tembak'],[6.87,'Reaksi kiper']])notes.push({t,label})
  plan.duration=8
 }else if(kind==='counter'&&!options.drill){
  add(6,true,[[0,-8,-1,88],[3,-3.03,-.68,68],[5.8,2.32,-1.46,84],[7.2,4.64,-.86,87]])
  add(8,false,[[0,-9.83,1.63,90],[2.6,-4.31,2.05,92],[5.7,1.42,1.52,88],[7.2,3.01,1.77,95]])
 }
 if(isFinish){
  const shot=events.find(e=>['shot','header','bicycle'].includes(e.type))
  const st=options.shotStyle||shot?.style
  if(shot&&st&&!shot.style){
   shot.style=st
   if(st==='trivela'){shot.outside=true;shot.bend=(shot.foot==='left'?1:-1)*1.15}
   else if(st==='finesse'){shot.bend=(shot.foot==='left'?-1:1)*.95;shot.power=.94}
   else if(st==='rabona'){shot.rabona=true;shot.bend=(shot.foot==='left'?-1:1)*.85}
   else if(st==='knuckleball'){shot.knuckle=.24;shot.bend=0;shot.power=1.15}
   else if(st==='chip'){shot.chip=true;shot.bend=0;shot.power=.62}
   else if(st==='panenka'){shot.chip=true;shot.panenka=true;shot.bend=0;shot.power=.48}
   else if(st==='volley'){shot.volley=true;shot.power=1.14}
  }
  const sign=options.shotSide!==undefined?options.shotSide:(kind==='custom'?plan.goalSide||Math.sign(events.at(-1).z)||1:kind==='sequence'?Math.sign(events.at(-1).z)||1:kind==='bicycle'?-side:['aerial','corner'].includes(kind)?1:kind==='overlap'?-side:Math.sign(events.at(-1).z))
  const diveSign=sign===0?-1:sign
  const outcome=options.outcome||plan.outcome,height=options.shotHeight??plan.shotHeight
  const minimum=kind==='overlap'?8:kind==='bicycle'?4.72:['sequence','custom'].includes(kind)?plan.duration:0
  let delay=0
  if(events.at(-1).type==='free')events.pop()
  if(outcome||height!=null||st||options.shotSide!==undefined){
   // Outcome flights (outcome.js) start from the real contact in match.js. Here the
   // flight time is estimated from the shooter's keys to time the keeper's dive.
   const k=players.find(p=>p.n===shot.n).keys,i=Math.max(1,k.findIndex(r=>r[0]>=shot.t))
   const u=Math.min(1,Math.max(0,(shot.t-k[i-1][0])/((k[i][0]-k[i-1][0])||1)))
   const sx=k[i-1][1]+(k[i][1]-k[i-1][1])*u,sz=k[i-1][2]+(k[i][2]-k[i-1][2])*u
   // The same swing impulse drives both the boot pose and launch speed.
   const prior=k[Math.max(0,i-1)],next=k[i]
   const approach=Math.hypot(next[1]-prior[1],next[2]-prior[2])/Math.max(.12,next[0]-prior[0])
   shot.power=shot.power??clamp(.85+.045*approach,.86,1.1)
   const speed=shot.type==='header'?13:shot.type==='bicycle'?16:22*shot.power
   const T=Math.hypot(goalX-sx,sign*2.9-sz)/speed,save=['catch','parry'].includes(outcome)
   delay=Math.max(0,T-(save?.55:.6))
   if(!save)delay+=clamp((T-.36)*.18,.015,.09)
   const H=shotHeightValue(height),impact=shot.t+T
   plan.duration=Math.max(impact+(['post','bar','parry'].includes(outcome)?2.94:2.2),minimum)
   plan.finish={goalX,sign,diveSign,impact,at:shot.t,dive:shot.t+delay,outcome:outcome||'goal',height:height??null,lift:outcome==='miss'&&height==='over'?.3:H>1.4?1:H>.8?.5:0,speed,knuckle:shot.knuckle,chip:shot.chip,panenka:shot.panenka}
  }else{
   const impact=shot.t+(kind==='bicycle'?.735:['aerial','corner'].includes(kind)||shot.type==='header'?.86:.81)
   events.push({t:impact,x:goalX+1.43,z:sign*2.68,y:.11,type:'free'})
   plan.duration=Math.max(impact+.67,minimum)
   plan.finish={goalX,sign,diveSign,impact,at:shot.t}
  }
  if(plan.penalty)add(1,true,[[0,goalX,.08*diveSign,-90],[shot.t,goalX,0,-90],[shot.t+.63+delay,goalX-.62,diveSign*1.25,-90],[plan.duration,goalX-.86,diveSign*1.54,-90]])
  else add(1,true,[[0,goalX-1.3,-diveSign*.25,-90],[shot.t-.32+delay*.5,goalX-1.81,-diveSign*.6,-90],[shot.t+.15+delay,goalX-1.65,-diveSign*.31,-90],[shot.t+.7+delay,goalX-.91,diveSign*1.1,-90],[plan.duration,goalX-.62,diveSign*1.37,-90]])
 }
 if(!isFinish&&(options.outcome||options.shotHeight!=null))throw Error('Hasil dan tinggi tembakan hanya berlaku untuk adegan yang diakhiri tembakan.')
 return plan
}

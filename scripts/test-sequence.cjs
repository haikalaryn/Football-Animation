// Browser checks for modular action chains. Run after scripts/simulate.cjs.
const prompts=[
 '',
 'nomor 10 menerima bola dari nomor 8, dribel melewati 2 bek, umpan terobosan ke nomor 9, lalu nomor 9 menembak',
 'nomor 7 dribel lalu crossing ke nomor 9, nomor 9 menyundul',
 'nomor 10 satu-dua dengan nomor 7 lalu menembak',
 'nomor 11 menerima bola, umpan ke nomor 7, nomor 7 umpan ke nomor 9, nomor 9 menembak',
 'nomor 8 menerima bola, umpan ke nomor 10, nomor 10 dribel melewati bek, crossing ke nomor 9 lalu nomor 9 menyundul',
 'nomor 10 dribel lalu umpan ke nomor 7',
 'nomor 10 gocek double touch melewati 1 bek',
 'nomor 10 double touch lalu menembak',
 'nomor 7 double touch melewati 2 bek lalu umpan ke nomor 9, nomor 9 menembak',
 'nomor 10 menembak',
 'nomor 9 dribel lalu menembak kaki kiri',
 'nomor 10 kidal, dribel melewati bek lalu umpan ke nomor 9, nomor 9 menembak',
 'nomor 10 double touch melewati 1 bek, sayap kiri',
 'nomor 9 menerima bola, satu-dua dengan nomor 10, umpan terobosan ke nomor 11, nomor 11 menembak, landscape',
 // Shot outcomes and heights
 '3 lawan 2 tinggi, gol',
 '3 lawan 2 tinggi, ditepis kiper, rumput basah',
 'nomor 9 dribel lalu menembak tinggi 1.6 m, kena tiang',
 'nomor 10 terima bola lalu menembak tinggi, kena mistar',
 'nomor 10 terima bola lalu menembak, melambung',
 'nomor 9 dribel lalu menembak tinggi, gol',
 'nomor 9 dribel lalu menembak rendah, meleset',
 'nomor 9 dribel lalu menembak melambung',
 'nomor 10 double touch lalu menembak, kena tiang',
 'nomor 7 dribel lalu crossing ke nomor 9, nomor 9 menyundul kena mistar',
 'nomor 9 dribel lalu menembak tinggi, ditepis kiper',
 'nomor 9 dribel lalu menembak, ditangkap kiper',
 'nomor 9 dribel lalu menembak rendah kaki kiri, ditangkap',
 'penalti ditepis kiper',
 'penalti tinggi 1.8 m, gol',
 '3 lawan 2 ditangkap kiper',
 'overlap kena tiang',
 'bicycle kick crossing dari kanan ditepis',
 'nomor 10 trivela melewati 1 bek lalu menembak',
 'nomor 10 elastico melewati 1 bek lalu menembak knuckleball',
 'penalti panenka',
 'nomor 10 cut inside lalu menembak melengkung ke pojok kanan atas',
 'nomor 7 dribel lalu rabona ke 9, 9 volley',
 'nomor 10 dribel lalu cutback ke 9, 9 menembak first time',
 'nomor 10 dribel lalu menembak chip',
 'nomor 10 step over melewati 1 bek lalu menembak',
 'nomor 10 step over melewati 2 bek lalu menembak',
 'nomor 10 body feint melewati 1 bek lalu menembak',
 'nomor 10 trivela lewatin 1 pemain, terus shoot kanan atas tapi ditepis',
 'penalti kiri bawah'
]
// Custom JSON plans run through the same checks.
const {compileScript}=require('./compile-plan.cjs')
for(const file of ['penalty.json','free-kick.json','rondo-4v1.json','short-corner.script.json']){
 const src=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'../assets/examples',file),'utf8'))
 prompts.push(src.actions?compileScript(src):src)
}
require('./browser.cjs')(async p=>{
 if(process.env.VERBOSE)p.on('console',m=>console.log(m.text()))
 for(const [w,h] of [[390,770],[1280,720]]){
  await p.setViewport({width:w,height:h})
  const rows=await p.evaluate((list,soft)=>{window.soft=soft;
   const rows=[]
   for(const prompt of list){
    const custom=typeof prompt==='object'
    const cfg=custom?{...parsePrompt(),kind:'custom',custom:prompt}:prompt?parsePrompt(prompt):{...parsePrompt(),kind:'sequence'}
    if(!custom&&cfg.kind!=='sequence'&&!cfg.outcome&&cfg.shotHeight==null)throw Error('Not a sequence: '+prompt)
    if(innerHeight<innerWidth)cfg.landscape=true
    setup(cfg);$('cam').value='broadcast';buildCamera()
    const name=custom?'plan: '+prompt.title:prompt.slice(0,40)||'(default)'
    // The tactical cue must keep advancing even at its slowest point.
    for(let i=1;i<=clock.duration*60;i++){
     if(clock.at(i/60)<=clock.at((i-1)/60))throw Error('Stopped replay '+name)
    }
    let min=100,outside=0,footSpeed=0,fastest=''
    const prev={}
    for(let f=0;f<match.duration*60;f++){
     const t=f/60;match.sample(t)
     const cast=Object.values(match.cast)
     for(const [j,a] of cast.entries()){
      for(const b of cast.slice(j+1))min=Math.min(min,a.rig.player.position.distanceTo(b.rig.player.position))
      for(const [k,l] of a.rig.legs.entries()){
       const ankle=l.boot.getWorldPosition(v3())
       if(!Number.isFinite(ankle.y)||ankle.y<.04)throw Error('Bad ankle '+name+' #'+a.pl.n+' '+t)
       const key=j+'-'+k
       if(prev[key]){const sp=ankle.distanceTo(prev[key])*60;if(sp>footSpeed){footSpeed=sp;fastest='#'+a.pl.n+'@'+t.toFixed(2)}}
       prev[key]=ankle
      }
     }
     if(!(ball.position.y>=.109))throw Error('Ball below pitch '+name)
     const shot=cam.at(t);camera.position.set(...shot.pos);camera.lookAt(...shot.tgt);camera.fov=shot.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
     const v=ball.position.clone().project(camera)
     if(match.plan.penalty&&t<=match.plan.finish.at){
      const shooter=match.cast[match.plan.events[0].n].rig
      for(const node of [shooter.head,shooter.hips]){
       const p=node.getWorldPosition(v3()).project(camera)
       if(Math.abs(p.x)>1||Math.abs(p.y)>1)throw Error('Run-up out of frame '+name+' '+t)
      }
     }
     if(Math.max(Math.abs(v.x),Math.abs(v.y))>1)outside++
    }
    let gap=0
    for(const e of match.plan.events.filter(e=>e.n)){
     match.sample(e.t)
     const rig=match.cast[e.n].rig,node=e.type==='header'?rig.head:rig.legs[e.foot==='left'?1:0].boot
     let d=Infinity
     for(const m of node.children.filter(m=>m.isMesh)){
      m.updateWorldMatrix(true,false)
      const g=m.geometry,attr=g.attributes.position
      const vx=i=>v3().fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(m.matrixWorld)
      for(let j=0;j<(g.index?.count||attr.count);j+=3)d=Math.min(d,new T.Triangle(vx(j),vx(j+1),vx(j+2)).closestPointToPoint(ball.position,v3()).distanceTo(ball.position))
     }
     gap=Math.max(gap,Math.abs(d-.11))
    }
    let goal='-'
    const F=match.plan.finish
    if(F&&!F.outcome){
     const line=match.plan.center+52.5,{at,impact}=F
     let lo=at,hi=impact
     for(let k=0;k<28;k++){const m=(lo+hi)/2;if(match.ballAt(m)[0]<line)lo=m;else hi=m}
     const [x,y,z]=match.ballAt(hi)
     if(Math.abs(x-line)>.001||Math.abs(z)>3.55||y>2.33||!match.cast[1])throw Error('Goal alignment '+name+' '+[x,y,z])
     goal=z.toFixed(2)+'/'+y.toFixed(2)
    }else if(F){
     // Outcome flights: where the ball meets the goal line, the frame or the keeper.
     const line=F.goalX,o=F.outcome
     let cross=null
     for(let f=Math.ceil(F.at*60);f<=match.duration*60;f++){const b=match.ballAt(f/60);if(b[0]>=line){cross=b;break}}
     const fail=m=>{throw Error('Outcome '+o+' '+name+': '+m)}
     if(o==='goal'){if(!cross||Math.abs(cross[2])>3.55||cross[1]>2.33)fail('not inside the goal '+cross)
      for(let i=0;i<120;i++){
       const [x,y,z]=match.ballAt(F.contact+i/60)
       if(Math.abs(z)>3.611||y>2.331||x>line+1.89-.75*y/2.44)fail('escaped net '+[x,y,z])
      }
      if(Math.max(...Array.from({length:120},(_,i)=>match.ballAt(F.at+i/40)[0]))>line+2.05)fail('through the net')}
     else if(o==='miss'){if(!cross||Math.abs(cross[2])<3.66+.11&&cross[1]<2.44+.11)fail('went in '+cross)}
     else if(cross)fail('crossed the line '+cross)
     if(['catch','parry'].includes(o)){
      match.sample(F.contact)
      const near=match.cast[1].rig.legs[F.sign>0?1:0].elbow.localToWorld(v3(0,-.298,0))
      const d=near.distanceTo(ball.position)
      if(F.height==='low'&&ball.position.y>.45)fail('low save too high '+ball.position.y)
      if(d>.26)fail('glove gap '+d.toFixed(2))
     }
     if(o==='catch'){
      match.sample(match.duration-.02)
      const d=Math.min(...match.cast[1].rig.legs.map(l=>l.elbow.localToWorld(v3(0,-.298,0)).distanceTo(ball.position)))
      if(d>.3)fail('ball left the gloves '+d.toFixed(2))
     }
     if(o==='post'||o==='bar'){const b=match.ballAt(F.contact);if(o==='post'&&Math.abs(Math.abs(b[2])-3.58)>.02||o==='bar'&&Math.abs(b[1]-2.33)>.02)fail('frame contact '+b)}
     goal=o+(cross?' '+cross[2].toFixed(1)+'/'+cross[1].toFixed(1):'')
    }
    if(prompt==='nomor 9 dribel lalu menembak tinggi 1.6 m, kena tiang'){
     const defender=match.cast[4]
     // The defender opens toward goal, then turns back to pursue the rebound.
     const before=defender.at(F.at)[2],after=defender.at(F.at+.94)[2]
     const [x,z]=defender.at(F.at+2.5),b=match.ballAt(F.at+2.5)
     if(Math.hypot(b[0]-x,b[2]-z)>1.5)throw Error('Defender did not pursue rebound')
     if(Math.abs(angle(after-before))<1)throw Error('Defender did not turn after shot')
     if(Math.abs(match.ballAt(F.contact)[1]-1.6)>.001)throw Error('Post height changed')
    }
    // Term signatures, measured on the posed rig rather than on labels.
    if(cfg.shotSide&&F){
     const b=match.cast[F.n??match.plan.events.find(e=>e.t===F.at).n].rig
     match.sample(F.at-.6)
     const right=b.legs[0].boot.getWorldPosition(v3()).z-b.legs[1].boot.getWorldPosition(v3()).z
     if(Math.sign(match.ballAt(F.impact-.02)[2])!==cfg.shotSide*Math.sign(right))throw Error('Wrong corner '+name)
    }
    for(const e of match.plan.events.filter(e=>e.feint)){
     const a=match.cast[e.n],i=e.feintFoot==='left'?1:0,boot=a.rig.legs[i].boot
     const c=e.t+(e.feint==='stepover'?.43:.36),xs=[];let clear=9,over=0,roll=0
     for(let d=-.17;d<=.171;d+=.01){
      match.sample(c+d)
      const [x,z,h]=a.at(c+d),p=boot.getWorldPosition(v3()),q=ball.position
      const lx=((p.x-q.x)*Math.cos(h)-(p.z-q.z)*Math.sin(h))*(i?-1:1)
      xs.push(lx);if(Math.abs(lx)<.09)over=Math.max(over,p.y)
      roll=Math.max(roll,Math.abs(a.rig.body.rotation.z))
      for(const m of boot.children.filter(m=>m.isMesh)){m.updateWorldMatrix(true,false);const g=m.geometry.attributes.position;for(let j=0;j<g.count;j++)clear=Math.min(clear,v3().fromBufferAttribute(g,j).applyMatrix4(m.matrixWorld).distanceTo(q))}
     }
     const info=JSON.stringify({start:xs[0].toFixed(2),end:xs.at(-1).toFixed(2),over:over.toFixed(2),clear:clear.toFixed(3),roll:roll.toFixed(2)})
     console.log(name,info)
     if(e.feint==='stepover'&&(xs[0]<.08||xs.at(-1)>-.12||over<.27||clear<.105))throw Error('Step-over does not circle the ball '+info)
     if(e.feint==='body'&&(roll<.2||clear<.11))throw Error('Body feint '+info)
    }
    if(F&&F.outcome){
     if(['post','parry','bar'].includes(F.outcome)){
      for(const d of [.91,1.05,1.26,1.38,1.52]){
       match.sample(F.dive+d)
       const ground=new T.Box3().setFromObject(match.cast[1].rig.player,true).min.y
       if(ground<-.003||ground>.035)throw Error('Goalkeeper ground contact '+[name,d,ground])
      }
      match.sample(match.duration-.05)
      const keeper=match.cast[1].rig
      if(keeper.head.getWorldPosition(v3()).y<1.08)throw Error('Keeper did not recover '+name)
     }
     const duration=playbackDuration()
     if(duration<=clock.duration)throw Error('No replay '+name)
     for(let s=clock.duration;s<duration;s+=1/60){
      const time=Math.max(0,F.at-.37+(s-clock.duration)*.44)
      const view=replayView(time,true)
      camera.position.set(...view.pos);camera.lookAt(...view.tgt);camera.fov=view.fov
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
      const v=v3(...match.ballAt(time)).project(camera)
      if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z>1)throw Error('Replay framing '+name+' '+[time,v.x,v.y])
     }
     $('replay').checked=false
     if(playbackDuration()!==clock.duration)throw Error('Replay switch')
     $('replay').checked=true
    }
    const state=t=>{
     match.sample(t)
     return JSON.stringify([ball.position.toArray(),ball.quaternion.toArray(),...Object.values(match.cast).map(({rig})=>
      [rig.player.position.toArray(),rig.hips.position.toArray(),...[rig.player,rig.body,rig.head,...rig.arms].map(node=>node.quaternion.toArray())])])
    }
    const ref=state(match.duration*.4);state(match.duration*.9);state(.1)
    if(ref!==state(match.duration*.4))throw Error('Reverse seek '+name)
    if($('tag').textContent==='')throw Error('No note '+name)
    rows.push({name,players:Object.keys(match.cast).length,touches:match.plan.events.filter(e=>e.n).length,dur:match.duration.toFixed(2),min:min.toFixed(2),gapMM:(gap*1000).toFixed(1),outside,footSpeed:footSpeed.toFixed(1),fastest,goal})
    if((min<.53||gap>.015||outside||footSpeed>18)&&!window.soft)throw Error('Sequence regression '+JSON.stringify(rows.at(-1)))
   }
   return rows
  },prompts,!!process.env.SOFT)
  console.log('viewport',w+'x'+h);console.table(rows)
 }
})


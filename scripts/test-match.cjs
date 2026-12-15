const fs=require('fs'),path=require('path'),os=require('os')
require('./browser.cjs')(async p=>{
 const {rows,sheet}=await p.evaluate(()=>{
 const rows=[]
 const c=document.createElement('canvas');c.width=1200;c.height=Object.keys(scenarios).length*163
 const ctx=c.getContext('2d')
 for(const [i,kind] of Object.keys(scenarios).entries()){
 setup({...parsePrompt(),kind})
 let min=100,when=0,above=0,reach=0,peak=0,footSpeed=0
 const prev={},planted=[]
 for(let f=0;f<match.duration*60;f++){
 const t=f/60;match.sample(t)
 const cast=Object.values(match.cast)
 for(const [j,a] of cast.entries()){
 const r=a.rig
 for(const b of cast.slice(j+1)){
 const d=r.player.position.distanceTo(b.rig.player.position)
 if(d<min){min=d;when=t}
 }
 for(const [k,l] of r.legs.entries()){
 const ankle=l.boot.getWorldPosition(v3())
 if(!Number.isFinite(ankle.y)||ankle.y<.04)throw Error('Bad ankle '+kind+' '+t)
 const key=j+'-'+k,prior=prev[key]
 if(prior)footSpeed=Math.max(footSpeed,ankle.distanceTo(prior)*60)
 if(kind==='overlap'&&a.pl.n!==1&&prior&&ankle.y<.091&&prior.y<.091){
  planted.push(Math.hypot(ankle.x-prior.x,ankle.z-prior.z)*60)
 }
 prev[key]=ankle
 }
 const h=r.hips.position.y
 if(prev[j])peak=Math.max(peak,Math.abs(prev[j]-h)*60)
 prev[j]=h
 }
 if(ball.position.y<.109)throw Error('Ball below pitch')
 const shot=cam.at(t);camera.position.set(...shot.pos);camera.lookAt(...shot.tgt);camera.fov=shot.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const v=ball.position.clone().project(camera)
 if(Math.max(Math.abs(v.x),Math.abs(v.y))>1)above++
 }
 if(kind==='overlap'){
  const drift=planted.reduce((a,b)=>a+b,0)/planted.length
  if(!Number.isFinite(drift)||drift>.13||footSpeed>13)throw Error('Overlap foot motion regression '+drift)
 }
 if(above||min<.53||peak>2.1||footSpeed>18)throw Error('Unstable framing or motion '+[kind,above,min,peak,footSpeed])
 if(match.plan.finish){
  const goal=match.plan.center+52.5
  const {at,impact}=match.plan.finish
  let lo=at,hi=impact
  for(let k=0;k<28;k++){const m=(lo+hi)/2;if(match.ballAt(m)[0]<goal)lo=m;else hi=m}
  const [x,y,z]=match.ballAt(hi)
  if(Math.abs(x-goal)>.001||Math.abs(z)>3.55||y>2.33||!match.cast[1])throw Error('Goal alignment '+kind)
 }
 const state=t=>{
  match.sample(t)
  return JSON.stringify([ball.position.toArray(),...Object.values(match.cast).map(a=>a.rig.legs[0].boot.getWorldPosition(v3()).toArray())])
 }
 const reference=state(2.21);state(4.1);state(.1)
 if(reference!==state(2.21))throw Error('Reverse seek '+kind)
 let gap=0
 for(const e of match.plan.events.filter(e=>e.n)){
  match.sample(e.t)
  const rig=match.cast[e.n].rig
  const node=e.type==='header'?rig.head:rig.legs[e.foot==='left'?1:0].boot
  let distance=Infinity
  for(const m of node.children.filter(m=>m.isMesh)){
   m.updateWorldMatrix(true,false)
   const g=m.geometry,attr=g.attributes.position
   const vertex=i=>v3().fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(m.matrixWorld)
   for(let j=0;j<(g.index?.count||attr.count);j+=3){
    const tri=new T.Triangle(vertex(j),vertex(j+1),vertex(j+2))
    distance=Math.min(distance,tri.closestPointToPoint(ball.position,v3()).distanceTo(ball.position))
   }
  }
  gap=Math.max(gap,Math.abs(distance-.11))
 }
 if(gap>.015)throw Error('Contact error '+kind+' '+gap)
 rows.push({contacts:match.plan.events.filter(e=>e.n).length,gapMM:(gap*1000).toFixed(2),kind,min:min.toFixed(2),when,above,peak:peak.toFixed(2),footSpeed:footSpeed.toFixed(2)})
 for(let j=0;j<4;j++){
 renderAt(match.duration*[.13,.39,.57,.81][j])
 ctx.drawImage(r.domElement,j*300,i*163,300,163)
 }
 }
 return {rows,sheet:c.toDataURL('image/jpeg',.92)}
 })
 await p.setViewport({width:390,height:770})
 await p.evaluate(()=>{
  for(const phrase of ['bicycle kick crossing dari kanan','tendangan salto','tendangan gunting']){
   setup(parsePrompt(phrase))
   if(config.kind!=='bicycle')throw Error('Unexpected preset '+phrase)
  }
  const shooter=match.cast[7].rig,impact=match.plan.finish.at
  match.sample(impact)
  if(shooter.legs[0].boot.getWorldPosition(v3()).y<1.8||ball.position.y<1.75)throw Error('Low bicycle contact')
  for(let i=0;i<=60;i++){
   match.sample(impact+.44+i/60)
   const floor=new T.Box3().setFromObject(shooter.player,true).min.y
   if(Math.abs(floor)>.002)throw Error('Ground clearance '+floor)
  }
  for(const mode of Object.keys(modes)){
   $('cam').value=mode;buildCamera();renderAt(1.25)
   if(!Number.isFinite(camera.position.x))throw Error('Camera '+mode)
  }
  for(const [text,kind] of [['3 lawan 2 sayap kiri kamera atas','counter'],['perebutan bola pasif','contest'],['saling mengoper','exchange'],['dua lawan satu','escape']]){
   $('prompt').value=text;$('form').requestSubmit()
   if(config.kind!==kind)throw Error(text)
   if(kind==='counter'&&(config.camera!=='top'||match.plan.events[5].n!==9))throw Error(text)
   if(kind==='contest'&&match.plan.events[1].n!==7)throw Error(text)
   renderAt(.25)
  }
  for(const [raw,ratio,mode] of [['overlap highlight nomor 11',9/16,'close'],['3 lawan 2 landscape',16/9,'broadcast'],['overlap nomor 99',9/16,'ball'],['overlap ikuti bola',9/16,'ball']]){
   setup(parsePrompt(raw));renderAt(2)
   if(camera.aspect!==ratio||$('cam').value!==mode||mode==='close'&&$('who').value!=='11')throw Error(raw)
  }
  for(const kind of Object.keys(scenarios)){
   setup({...parsePrompt('overlap landscape'),kind})
   for(let f=0;f<match.duration*60;f++){
    const t=f/60,shot=cam.at(t)
    camera.position.set(...shot.pos);camera.lookAt(...shot.tgt);camera.fov=shot.fov
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    const v=v3(...match.ballAt(t)).project(camera)
    if(Math.max(Math.abs(v.x),Math.abs(v.y))>1)throw Error('Landscape '+kind)
   }
  }
  if(document.body.scrollWidth>innerWidth+1)throw Error('Mobile overflow')
  for(const [cover,n] of [[1.8,9],[-1.8,11]]){
   const plan=planPlay({kind:'counter',cover})
   if(plan.events[5].n!==n)throw Error('Wrong wing')
  }
 })
 console.table(rows);fs.writeFileSync(path.join(os.tmpdir(),'football-sheet.jpg'),Buffer.from(sheet.split(',')[1],'base64'))
})

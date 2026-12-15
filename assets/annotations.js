// On-pitch drawing layer. Prebuild geometry once per decision.
let board=null
function prepareMarks(match,config){
 if(board){
  scene.remove(board)
  board.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
 board=joint(scene,'tacticalBoardWrap')
 const {cast,plan}=match
 const cues=[]
 function paint(parent,shape,color,alpha){
  const m=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,side:T.DoubleSide,depthWrite:false}))
  m.userData.alpha=alpha;m.rotation.x=-pi/2;parent.add(m);return m
 }
 function path(g,a,b,color,dashed=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  if(len<.55)return
  const rot=Math.atan2(dx,dz)
  const holder=joint(g,'',a[0],.03,a[1]);holder.rotation.y=rot
  for(let x=.28;x<len-.24;x+=dashed?.38:len){
   const l=Math.min(dashed?.228:len,len-.24-x)
   const bar=paint(holder,new T.PlaneGeometry(.063,l),color,.94)
   bar.position.z=x+l/2
  }
  const tri=new T.Shape();tri.moveTo(-.16,0);tri.lineTo(.16,0);tri.lineTo(0,-.32)
  paint(holder,new T.ShapeGeometry(tri),color,1).position.z=len-.3
 }
 for(const [i,e] of plan.events.entries()){
  const b=plan.events[i+1]
  if(!b||!['pass','loft','shot'].includes(e.type))continue
  const g=joint(board,'Decision')
  const freeze=Math.max(.06,e.t-.21),target=b.n||e.n
  const halo=paint(g,new T.RingGeometry(.43,.49,48),0xffed56,1)
  if(b.n){
   const [x,z]=cast[b.n].at(freeze)
   const area=paint(g,new T.CircleGeometry(.8,40),0xfeff85,.19)
   area.position.set(b.x,.019,b.z)
   path(g,[x,z],[b.x,b.z],0xffeb45,true)
  }
  path(g,[e.x,e.z],[b.x,b.z],0xffffff)
  if(config.offside&&b.n){
   const back=Object.values(cast).filter(a=>a.pl.red).map(a=>a.at(e.t)[0]).sort((a,b)=>b-a)
   if(back.length>=2){
    const bar=paint(g,new T.PlaneGeometry(.076,40),0xff5646,.94)
    bar.position.set(Math.max(e.x,back[1]),.02,0)
   }
  }
  cues.push({g,halo,target,time:e.t})
 }
 return t=>{
  board.visible=config.tactical
  for(const {g,halo,target,time} of cues){
   const w=smooth(t,time-.96,time-.54)*(1-smooth(t,time+.04,time+.26))
   g.visible=w>0
   if(!g.visible)continue
   const [x,z]=cast[target].at(t)
   halo.position.set(x,.042,z)
   g.traverse(o=>{if(o.material)o.material.opacity=w*o.userData.alpha})
  }
 }
}
function timeline(match,config){
 if(config.kind==='bicycle'){
  const start=match.plan.finish.at-.35,end=start+.78,stretch=2.45
  return {duration:match.duration+(end-start)*(stretch-1),at:t=>t-clamp(t-start,0,(end-start)*stretch)*(1-1/stretch)}
 }
 const cue=match.plan.events.find(e=>e.type==='pass'||e.type==='loft')
 const hold=config.tactical&&cue?.t>.52?.59:0
 const at=(cue?.t||0)-.19
 // Ease through the tactical cue without stopping the run mid-stride.
 if(!hold)return {duration:match.duration,at:t=>t}
 const start=Math.max(0,at-.45),span=Math.min(.9,match.duration-start)+hold
 return {duration:match.duration+hold,at:t=>t-hold*smooth(t,start,start+span)}
}

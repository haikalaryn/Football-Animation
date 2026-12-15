// Plan off-ball adjustments against a reference play. All times are sampled
// in simulation seconds, so reverse seeking uses the same decisions.
function teamMovement(ref,config){
 const {cast,ballAt,plan,duration}=ref,F=plan.finish
 const actors=Object.values(cast),tracks={},runners=new Set()
 const loose=F&&['post','bar','parry'].includes(F.outcome)
 const end=F?.contact??F?.impact??Infinity
 if(loose){
  for(const red of [true,false]){
   const target=ballAt(end+.84)
   const candidates=actors.filter(a=>a.pl.n!==1&&a.pl.red===red&&!a.actions.some(e=>e.type==='bicycle'))
   const dist=a=>{const [x,z]=a.at(end);return Math.hypot(x-target[0],z-target[2])}
   candidates.sort((a,b)=>dist(a)-dist(b))
   if(candidates.length)runners.add(candidates[0])
  }
 }
 // Approach the rebound from opposite shoulders, selected at impact.
 const lanes=new Map()
 if(runners.size===2){
  const [a,b]=[...runners],p=a.at(end),q=b.at(end)
  const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1
  const x=(q[0]-p[0])*.62/l,z=(q[1]-p[1])*.62/l
  lanes.set(a,[-x,-z]);lanes.set(b,[x,z])
 }
 const step=.12
 for(const a of actors)tracks[a.pl.n]=[]
 for(let i=0;i<=Math.ceil(duration/step);i++){
  const t=i*step,b=ballAt(t+.12),future=ballAt(t+.46)
  const points=actors.map(a=>{
   const [x,z,h]=a.at(t),n=a.pl.n
   const free=a.actions.reduce((u,e)=>Math.min(u,smooth(Math.abs(t-e.t),.39,.96)),1)
   const live=free*(F?1-smooth(t,F.at-.32,F.at):1)
   const dist=Math.hypot(x-b[0],z-b[2])
   let dx=0,dz=0,yaw=0
   if(n!==1&&!plan.penalty&&config.kind!=='bicycle'){
    const near=1-smooth(dist,2,9)
    if(a.pl.red){
     // Cover the passing lane, then step toward the next touch.
     const lane=F?b[2]*(F.goalX-x)/Math.max(1,F.goalX-b[0]):b[2]
     dx=clamp(b[0]+1.9-x,-1,1)*.37*near
     dz=clamp(lerp(lane,future[2],.46)-z,-1,1)*.48*near
    }else{
     // Offer width on the ball side. On the weak side run into space.
     const side=Math.tanh((z-b[2])*1.4)
     dx=(.22+.39*near)*smooth(t,0,.86)
     dz=side*(.25+.35*near)
    }
    dx*=live;dz*=live
   }
   const keeper=n===1
   if(loose&&(runners.has(a)||keeper)){
    const age=t-end-(keeper?.68:.16)
    const reach=Math.max(0,age)*(keeper?3.15:4.15)*smooth(age,0,.67)
    const [ox,oz]=lanes.get(a)||[0,0]
    const tx=future[0]-x+ox,tz=future[2]-z+oz,L=Math.hypot(tx,tz)
    const gain=Math.min(reach,Math.max(0,L-(keeper?.55:.06)))/Math.max(.01,L)
    dx+=tx*gain;dz+=tz*gain
    const prev=tracks[n].at(-1)
    const desired=angle(Math.atan2(tx,tz)-h)
    yaw=prev?prev[3]+clamp(angle(desired-prev[3]),-.29,.29)*smooth(age,-.03,.47):0
   }
   return {a,n,x,z,h,dx,dz,yaw,w:keeper?0:free}
  })
  // Keep the runner and marker shoulder to shoulder instead of crossing.
  for(let k=0;k<3;k++)for(const [j,p] of points.entries())for(const q of points.slice(j+1)){
   const x=p.x+p.dx-q.x-q.dx,z=p.z+p.dz-q.z-q.dz,d=Math.hypot(x,z)
   if(d>=.97||!d)continue
   const g=(.97-d)/(d*Math.max(1,p.w+q.w))
   p.dx+=x*g*p.w;p.dz+=z*g*p.w;q.dx-=x*g*q.w;q.dz-=z*g*q.w
  }
  for(const p of points){
   const track=tracks[p.n],last=track.at(-1)
   const max=t>end?step*4.45:step*1.52
   if(last){
    const u=p.dx-last[1],v=p.dz-last[2],r=Math.min(1,max/(Math.hypot(u,v)||1))
    p.dx=last[1]+u*r;p.dz=last[2]+v*r
   }
   track.push([t,p.dx,p.dz,p.yaw])
  }
 }
 const result={}
 for(const a of actors){
  const track=tracks[a.pl.n]
  const filtered=track.map(([t],i)=>[t,...[1,2,3].map(k=>{
   let y=0
   for(let j=-3;j<=3;j++)y+=track[clamp(i+j,0,track.length-1)][k]*(4-Math.abs(j))/16
   return y
  })])
  result[a.pl.n]=(row,t)=>{
   const [dx,dz,yaw]=FootballMotion.curve(t,filtered)
   const w=a.actions.reduce((v,e)=>Math.min(v,smooth(Math.abs(t-e.t),.19,.55)),1)
   return [row[0]+dx*w,row[1]+dz*w,row[2]+yaw*w/deg]
  }
 }
 return result
}

// Resolve a loose rebound against moving shins, boots or the trunk. A planned
// pass or finish always retains its requested endpoint.
function reboundContact(flight,actors,duration,pose,turf){
 if(!['parry','post','bar'].includes(flight.outcome))return
 const at=flight.at
 for(let t=flight.contact+.11;t<duration;t+=1/120){
  const p=v3(...at(t))
  for(const a of actors){
   const [x,z]=a.at(t)
   if(a.pl.n===1||Math.hypot(x-p.x,z-p.z)>.98)continue
   pose(a,t)
   const r=a.rig,parts=[[r.body,.22,.32],[r.hips,.19,0],[r.head,.12,.06]]
   for(const l of r.legs)parts.push([l.boot,.105,0],[l.shin,.078,-.2],[l.thigh,.106,-.23])
   for(const [node,radius,y] of parts){
    const normal=p.clone().sub(node.localToWorld(v3(0,y,0)))
    if(normal.length()>radius+.11)continue
    normal.normalize()
    const velocity=p.clone().sub(v3(...at(t-.004))).multiplyScalar(250)
    if(velocity.dot(normal)>=0)continue
    velocity.reflect(normal).multiplyScalar(.48)
    velocity.x=Math.min(velocity.x,0)
    velocity.y=Math.max(.47,velocity.y)
    const bounce=ballistic(p.toArray(),velocity.toArray(),1.17,turf.restitution)
    flight.at=s=>s<t?at(s):bounce(s-t)
    return {t,n:a.pl.n}
   }
  }
 }
}

function reactionPose(a,t,F){
 const {rig,pl}=a
 const age=t-(F?.contact??F?.impact??Infinity)-.035*(pl.n%5)
 const react=smooth(age,.14,.73)*(1-smooth(age,1.55,2.64))
 const goal=F&&(!F.outcome||F.outcome==='goal')
 const joy=goal&&!pl.red?react:0
 const disappointment=(goal&&pl.red||!pl.red&&['miss','catch'].includes(F?.outcome))?react:0
 const blink=Math.pow(Math.max(0,cos(t*(2.05+.07*pl.n)+pl.n)),290)
 for(const [i,eye] of rig.eyes.entries()){
  eye.children[0].scale.y=.006*(1-.94*blink)
  eye.children[1].scale.y=.008*(1-.94*blink)
  eye.children[2].rotation.z=(i?1:-1)*(.1+.22*joy-.32*disappointment)
 }
 rig.mouth.scale.y=.0037+.009*joy+.003*disappointment
 if(!react||pl.n===1||a.actions.some(e=>e.type==='bicycle'))return
 rig.head.rotation.x+=.36*disappointment-.21*joy
 rig.body.rotation.x+=.13*disappointment-.11*joy
 for(const [i,arm] of rig.arms.entries()){
  const side=i?1:-1,raise=joy*(i===pl.n%2?1:.66+.22*sin(pl.n))
  arm.rotation.z=lerp(arm.rotation.z,side*2.49,raise)
  arm.rotation.x-=raise*.4
  rig.legs[i].elbow.rotation.x-=raise*.49
 }
}

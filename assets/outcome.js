// Shot outcomes. After contact the ball follows a flight computed from the real
// contact point: to the goal line at a chosen height, then into the net, wide or
// over, off the post or bar, or to the keeper's glove where it is parried or held.
// Goal frame: post centres at z=±3.72 (inner face 3.66), bar underside 2.44.
const SHOT_HEIGHTS={low:.3,mid:1.1,high:1.95}
const OUTCOMES=['goal','miss','post','bar','parry','catch']
function shotHeightValue(h){
 if(h==null)return .5
 if(typeof h==='number')return Math.max(.15,Math.min(2.3,h))
 if(h==='over')return 2.95
 return SHOT_HEIGHTS[h]??.5
}
// Damped flight with bounces. p=[x,y,z] centre, v=[vx,vy,vz], k horizontal drag.
function ballistic(p,v,k=.5,e=.45){
 return s=>{
  s=Math.max(0,s)
  const f=k?(1-Math.exp(-k*s))/k:s
  let h=Math.max(0,p[1]-.11),vy=v[1],r=s,y=.11
  for(let i=0;i<12;i++){
   const end=(vy+Math.sqrt(vy*vy+19.62*h))/9.81
   if(r<=end){y=.11+Math.max(0,h+vy*r-4.905*r*r);break}
   r-=end;h=0;vy=(9.81*end-vy)*e
   if(vy<.3)break
  }
  return [p[0]+v[0]*f,y,p[2]+v[2]*f]
 }
}
// Solve linear drag with fixed endpoints. A sideways force proportional to
// speed squared gives a parabola in distance travelled, not in elapsed time.
function strikeArc(S,target,T,bend=0,opt={}){
 const dx=target[0]-S[0],dy=target[1]-S[1],dz=target[2]-S[2]
 const distance=Math.hypot(dx,dz),len=distance||1
 const k=.34,loss=-Math.expm1(-k*T),g=9.81/k
 // Limit sideways acceleration on short shots. Soft deliveries carry less spin.
 const limit=Math.min(.0038*distance**2,1.25*(loss/k)**2)
 const knuckle=opt.knuckle||0,chip=opt.chip||false
 const bow=knuckle?0:(limit>0?limit*Math.tanh(bend/limit):0)
 const at=s=>{
  const q=-Math.expm1(-k*s)/loss
  const flutter=knuckle?knuckle*Math.sin(2.4*Math.PI*q)*Math.min(1,distance/11):0
  const dip=knuckle?-.18*knuckle*Math.sin(Math.PI*q):0
  const loft=chip?.42*4*q*(1-q)*Math.min(1.6,distance/9):0
  const side=4*bow*q*(1-q)+flutter
  return [S[0]+dx*q-dz/len*side,S[1]+dy*q+g*(T*q-s)+dip+loft,S[2]+dz*q+dx/len*side]
 }
 const rate=k*(1-loss)/loss
 const velocity=[(dx+4*bow*dz/len)*rate,(dy+g*T)*rate-g,(dz-4*bow*dx/len)*rate]
 return {at,velocity,bow,knuckle,chip}
}
// o: {start,t0,goalX,sign,outcome,height,speed,bend,hand?,tc?,hold?}
function shotFlight(o){
 const {start:S,t0,goalX,sign}=o,outcome=o.outcome||'goal'
 const over=outcome==='miss'&&o.height==='over'
 const H=shotHeightValue(o.height)
 let target,T
 if(outcome==='catch'||outcome==='parry'){target=o.hand;T=o.tc-t0}
 else{
  const z=outcome==='miss'?(sign||1)*(over?2.2:4.95):outcome==='post'?(sign||1)*3.58:outcome==='bar'?(sign||1)*1.5:sign*2.9
  const x=outcome==='post'?goalX-.135:goalX
  const y=outcome==='bar'?2.33:outcome==='miss'&&!over?Math.min(H,1.9):H
  target=[x,y,z]
  T=Math.hypot(x-S[0],z-S[2])/o.speed
 }
 const arc=strikeArc(S,target,T,o.bend,{knuckle:o.knuckle,chip:o.chip})
 const first=t=>arc.at(Math.min(T,Math.max(0,t-t0)))
 const v=arc.velocity,t1=t0+T
 const turf=o.turf||{drag:1,restitution:.45}
 // Only apply surface friction after the first bounce. Horizontal drag
 // during free flight is independent of the condition of the pitch.
 const rebound=(velocity,drag=.55)=>{
  const t=(velocity[1]+Math.sqrt(velocity[1]**2+19.62*Math.max(0,target[1]-.11)))/9.81
  const air=ballistic(target,velocity,drag)
  if(turf.drag===1)return ballistic(target,velocity,drag,turf.restitution)
  const hit=air(t),speed=Math.exp(-drag*t)
  hit[1]=.11
  const ground=ballistic(hit,[velocity[0]*speed,(9.81*t-velocity[1])*turf.restitution,velocity[2]*speed],drag*turf.drag,turf.restitution)
  return s=>s<t?air(s):ground(s-t)
 }
 let after,netHit
 if(outcome==='goal'){
  // First intersection with the sloping back, roof or side mesh (ball radius .11).
  const inside=ballistic(target,v,0)
  const clearance=([x,y,z])=>Math.min(3.61-Math.abs(z),2.33-y,goalX+1.885-.75*y/2.44-x)
  let lo=0,hi=2/Math.max(.01,v[0])
  for(let i=0;i<24;i++){
   const mid=(lo+hi)/2
   if(clearance(inside(mid))>0)lo=mid
   else hi=mid
  }
  const hit=inside(hi),side=Math.abs(hit[2])>3.609,roof=hit[1]>2.329
  const normal=side?[0,0,Math.sign(hit[2])]:roof?[0,1,0]:[1,0,0]
  netHit={t:t1+hi,point:hit,normal}
  const drop=ballistic(hit,[side||roof?.46:-.72,Math.min(0,v[1]-9.81*hi)*.22,-Math.sign(hit[2])*.49],2,.32)
  after=s=>{
   if(s<hi)return inside(s)
   const p=drop(s-hi)
   p[0]=Math.min(p[0],goalX+1.885-.75*p[1]/2.44)
   return p
  }
 }else if(outcome==='miss'){
  // Catch fence in front of the stand behind the goal.
  const wide=ballistic(target,v,.45)
  const time=v[0]>2.43?-Math.log(1-5.4*.45/v[0])/.45:Infinity
  const drop=Number.isFinite(time)&&ballistic(wide(time),[-1.3,-.5,v[2]*.08],1.45,turf.restitution)
  after=s=>s<time?wide(s):drop(s-time)
 }
 else if(outcome==='post')after=rebound([-.42*v[0],Math.max(-1,v[1])*.4+.6,-.5*v[2]-sign*.4],.83)
 else if(outcome==='bar')after=rebound([-.38*v[0],-Math.abs(v[1])*.35-1.2,.55*v[2]])
 else if(outcome==='parry')after=rebound([-2.65,2.58,sign*5.5])
 else{
  // Held: follow the gloves, easing out of the contact point.
  after=s=>{const p=o.hold(t1+s),w=Math.min(1,s/.08);return p.map((c,i)=>target[i]+(c-target[i])*w)}
 }
 return {t0,bow:arc.bow,netHit,contact:t1,target,outcome,at:t=>t<=t1?first(t):after(t-t1)}
}
if(typeof module!=='undefined')module.exports={strikeArc,shotFlight,shotHeightValue,ballistic,OUTCOMES,SHOT_HEIGHTS}

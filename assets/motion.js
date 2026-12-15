function idle({body,arms,profile},t){
 const p=profile.phase
 body.rotation.x=.05+.016*sin(2.6*t+p)
 body.rotation.y=.094*sin(1.8*t+p)
 arms[0].rotation.x=.09+.07*sin(2*t+p)
 arms[1].rotation.x=-.09-.07*sin(2*t+p)
}
function scan({head,profile},t){
 head.rotation.y=.38*sin(1.13*t+profile.phase)
 head.rotation.x=-.156-.079*cos(1.4*t+profile.phase)
}

// Each sampler takes local seconds. Distances are in metres, forward is +Z.
const FootballMotion=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const mix=(a,b,u)=>a+(b-a)*u
 const frac=x=>x-Math.floor(x)
 const clips={
  dribble:['Dribel',.68*5], walk:['Jalan',1.06*3], jog:['Joging',.74*4],
  sprint:['Sprint',.52*6], turn:['Putar badan',2.4], pass:['Operan',2.15],
  strike:['Tembakan',2.15], tackle:['Tekel berdiri',2.15], keeper:['Kiper',2.5], idle:['Siaga',3.6]
 }
 // Shape-preserving cubic interpolation. A reversal has zero velocity.
 function curve(t,keys){
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=clamp((t-a[0])/h)
  return a.slice(1).map((x,k)=>{
   const j=k+1,slope=n=>(keys[n+1][j]-keys[n][j])/(keys[n+1][0]-keys[n][0])
   function tangent(n){
    if(!n||n===keys.length-1)return 0
    const l=slope(n-1),r=slope(n)
    return l*r>0?2*l*r/(l+r):0
   }
   return mix(x,b[j],ease(u))+h*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1))
  })
 }
 function bind(o){
  const node=name=>o.player.getObjectByName(name)
  const legs=['R','L'].map(side=>({thigh:node('Thigh'+side),shin:node('Shin'+side),boot:node('Boot'+side),elbow:node('Elbow'+side)}))
  return {...o,hips:node('Hips'),legs}
 }
 // Ankle target [lateral, height, forward, toe pitch, toe yaw] in root space.
 function legsIK(rig,p){
  const {hips,legs}=rig
  let h=p.h
  for(const [i,f] of p.feet.entries()){
   f[1]=Math.max(f[1],.079*cos(f[3])+Math.max(.215*sin(f[3]),-.079*sin(f[3])))
   const dx=f[0]-p.x-legs[i].thigh.position.x
   h=Math.min(h,f[1]+Math.sqrt(Math.max(0,.852**2-dx*dx-f[2]**2)))
  }
  hips.position.set(p.x,h,0)
  legs.forEach(({thigh,shin,boot},i)=>{
   const [x,y,z,pitch,yaw]=p.feet[i],dx=x-p.x-thigh.position.x,dy=h-y
   const beta=Math.acos(clamp(Math.hypot(dx,dy,z)/.854))
   thigh.rotation.set(-Math.atan2(z,Math.hypot(dy,dx))-beta,0,Math.atan2(dx,dy),'ZXY')
   shin.rotation.x=2*beta
   boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
    .multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')))
  })
 }
 // cycle duration, speed, ground-contact fraction, heel lift, arm amplitude
 const gaits={walk:[1.06,1.31,.565,.105,.31],jog:[.74,2.86,.338,.31,.56],
  sprint:[.52,5.95,.212,.49,.91],dribble:[.68,3.14,.326,.32,.54]}
 function gait(p,id,t){
  const [period,v,stance,lift,amp]=gaits[id],phase=frac(t/period),walk=id==='walk'
  const stride=v*period,front=stride*stance*.46,back=front-stride*stance
  const wave=2*pi*(phase-stance*.5),sprint=id==='sprint'
  p.z=v*(t-clips[id][1]/2)
  p.h=walk?.876+.024*cos(2*wave):.846-.043*cos(2*wave)
  p.x=-(walk?.037:.018)*cos(wave)
  p.lean=walk?.056:sprint?.31:.166
  p.twist=amp*.28*sin(wave)
  p.roll=.036*cos(wave)
  p.look=id==='dribble'?.15+.105*cos(wave):-.05
  p.gaze=.125*sin(t*2.4)
  for(let i=0;i<2;i++){
   const q=frac(phase+i*.5),side=i?1:-1
   const u=clamp((q-stance)/(1-stance)),push=ease((q-stance*.65)/(stance*.35))
   let z=front-stride*q,y=.079,pitch=push*(walk?.23:.38)
   if(q>stance){
    const rear=walk?back-.026:sprint?-.688:-.55
    const reach=walk?front+.022:sprint?.50:.445
    ;[z,y,pitch]=curve(u,[[0,back,.079,walk?.23:.38],[.2,rear,.079+lift*.83,walk?.43:1.13],
     [.36,rear*.73,.079+lift,walk?.24:1.17],[.61,.011,.079+lift*.63,walk?.05:.57],
     [.84,reach,.079+lift*.29,walk?-.16:-.065],[1,front,.079,0]])
    // Match horizontal velocity to the pitch at both ends of the swing.
    z-=stride*(1-stance)*(u*(1-clamp(u/.2))**2-(1-u)*(1-clamp((1-u)/.16))**2)
   }
   const x=side*(walk?.094:.077)-(id==='dribble'&&!i?.067:0)
   p.feet[i]=[x,y,z,pitch,side*.045]
   p.arms[i]=[side*amp*sin(wave+.19)+(walk?.06:.29),side*(.19+.07*Math.abs(cos(wave))),walk?-.35:-1.29+side*.17*sin(wave)]
  }
  if(id==='dribble'){
   // Time the touch at peak forward reach. Ground friction slows each roll.
   const touch=stance+.84*(1-stance),u=frac(phase-touch)
   p.ball=[-.151,.11,p.z+.77+.79*u*(1-u)]
  }
 }
 function kick(p,id,t){
  const shot=id==='strike',poke=id==='tackle'
  // root travel, hip height, lateral transfer, lean, shoulder yaw
  const [z,h,x,lean,twist]=curve(t,[[0,-.71,.89,0,.075,.08],[.32,-.53,.85,-.04,.18,.21],
   [.66,-.205,.803,.066,.22,-.36],[.85,-.094,poke?.73:.81,.078,shot?.26:.16,.02],
   [1.08,.035,.848,.038,.09,.39],[1.44,.247,.818,-.053,.2,.22],[1.88,.37,.89,0,.078,.04],[2.15,.37,.89,0,.078,.04]])
  Object.assign(p,{z,h,x,lean,twist,roll:-.12*sin(pi*clamp((t-.3)/.97)),look:.35-.43*ease((t-.81)/.37)})
  const prep=ease((t-.21)/.46),recover=ease((t-1.17)/.59)
  p.feet[1]=[.145,.079+.12*sin(pi*prep)+.122*sin(pi*recover),-.88+.91*prep+.45*recover-z,0,.07]
  const [fz,fy,angle]=curve(t,[[0,-.57,.079,0],[.34,-.57,.079,0],
   [.64,shot?-.883:-.59,shot?.56:.24,shot?1.19:.51],[.743,shot?-.55:-.35,shot?.31:.16,.52],
   [.85,poke?.327:shot?.195:.25,shot?.16:.108,shot?.28:0],
   [1.025,shot?.763:poke?.49:.577,shot?.56:poke?.11:.245,shot?.22:-.12],
   [1.43,.353,.079,0],[2.15,.353,.079,0]])
  const open=sin(pi*clamp((t-.53)/.68))
  p.feet[0]=[-.13-.047*open,fy,fz-z,angle,shot?-.09:poke?0:-.83*open]
  const spread=sin(pi*clamp((t-.22)/1.31))
  p.arms=[[.24-twist*1.6,-.27-.49*spread,-.62],[.18+twist*1.8,.26+.99*spread,-.41]]
  const u=t-.85,elapsed=Math.max(0,u),speed=shot?14:poke?5:7
  p.ball=[poke?-.17:shot?-.19:-.228,.11+(shot?Math.max(0,3.25*elapsed-4.905*elapsed**2):0),
   (poke?.641:shot?.487:.49)+(poke&&u<0?-2.5*u:elapsed*(speed-.65*elapsed))]
 }
 function turn(p,t){
  const a=ease((t-.31)/.54),b=ease((t-.78)/.5),c=ease((t-1.29)/.55),d=ease((t-1.73)/.52)
  p.yaw=.79*(a+b-c-d)
  p.x=-.072*(sin(pi*a)-sin(pi*b)+sin(pi*c)-sin(pi*d))
  p.h=.86+.03*cos(2*p.yaw)
  p.gaze=.61*(sin(pi*a)-sin(pi*c))
  p.twist=.29*(sin(pi*a)-sin(pi*c))
  for(let i=0;i<2;i++){
   const angle=pi/2*(i?a-c:b-d),s=i?1:-1
   p.feet[i]=[s*.155*cos(angle-p.yaw),.079+.13*sin(2*angle),-s*.155*sin(angle-p.yaw),0,angle-p.yaw]
  }
 }
 function keeper(p,t){
  const k=ease((t-.29)/.58),g=ease((t-.79)/.28),rise=ease((t-1.12)/.88)
  p.x=0;p.h=.78-.177*k+.25*rise;p.lean=.32+.45*k-.56*rise;p.look=.1-.28*rise
  for(const [i,s] of [[0,-1],[1,1]]){
   p.feet[i]=[s*.32,.079,s*.09,0,s*.21]
   p.arms[i]=[-.41+.4*k+.22*rise,s*(.58-.85*k),-.4-.36*k-.92*g]
  }
  // Close the palms around the ball, then flex both elbows to absorb it.
  const catchWeight=ease((t-.52)/.28)
  const recoil=sin(pi*clamp((t-.83)/.46))
  p.lean-=.085*recoil
  for(const [i,s] of [[0,-1],[1,1]]){
   const arm=p.arms[i]
   arm[0]+=.14*recoil
   const reach=.278*cos(arm[0])+.298*cos(arm[0]+arm[2])
   arm[1]=mix(arm[1],-s*Math.asin((.202-.133)/reach),catchWeight)
  }
 }
 function sample(rig,id,t){
  const p={x:0,h:.89,z:0,yaw:0,lean:.08,twist:0,roll:0,look:0,gaze:0,
   feet:[[-.16,.079,.08,0,-.1],[.16,.079,-.08,0,.1]],arms:[[.12,-.26,-.42],[0,.26,-.4]]}
  if(gaits[id])gait(p,id,t)
  else if(id==='turn')turn(p,t)
  else if(id==='keeper')keeper(p,t)
  else if(id!=='idle')kick(p,id,t)
  const {player,body,head,arms,legs,profile}=rig
  player.rotation.y=p.yaw;player.position.z=p.z
  legsIK(rig,p)
  body.rotation.set(p.lean,p.twist,p.roll)
  head.rotation.set(p.look-p.lean*.71,p.gaze-p.twist*.62,0)
  arms.forEach((a,i)=>{const [x,z,e]=p.arms[i];a.rotation.set(x,0,z,'ZXY');legs[i].elbow.rotation.x=e})
  if(id==='idle'){idle(rig,t);scan(rig,t)}
  if(id==='keeper'){
   const hands=legs.map(l=>l.elbow.localToWorld(new T.Vector3(0,-.298,0)))
   const mid=hands[0].lerp(hands[1],.5)
   const incoming=Math.max(0,.83-t)
   const flight=.423*profile.height+.36*incoming-1.28*incoming**2
   p.ball=[mid.x,incoming?Math.max(.11,flight):mid.y,incoming?.139+4*incoming:mid.z+.044]
  }
  return p
 }
 return {bind,sample,clips,legsIK,curve}
})()


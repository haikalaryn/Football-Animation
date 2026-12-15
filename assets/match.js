// Sampled team motion. No state from the previous playback frame is used.
const HZ=60,deg=pi/180,clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),lerp=(a,b,u)=>a+(b-a)*u
const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const v3=(...args)=>new T.Vector3(...args)
const blend=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u))
const angle=x=>Math.atan2(sin(x),cos(x))
const move=(x,z,h,right,fwd)=>[x+cos(h)*right+sin(h)*fwd,z-sin(h)*right+cos(h)*fwd]
function createMatch(config){
 const ref=buildMatch(config)
 return buildMatch(config,teamMovement(ref,config))
}
function buildMatch(config,adjust){
 const turf=config.grass==='wet'?{drag:.76,restitution:.33}:config.grass==='dry'?{drag:1.24,restitution:.52}:{drag:1,restitution:.43}
 const plan=stagePlay(planPlay(config),config),{duration,events,players}=plan,N=Math.ceil(duration*HZ)
 for(const e of events)if(config.outsideTouches?.includes(e.t))e.outside=true
 const cast={}
 for(const pl of players){
  const o=squad.find(a=>a.profile.number===pl.n),rig=FootballMotion.bind(o)
  const {height,build}=o.profile
  const keys=pl.keys.map(row=>row.slice())
  for(let i=1;i<keys.length;i++)keys[i][3]=keys[i-1][3]+angle((keys[i][3]-keys[i-1][3])*deg)/deg
  // Turn to follow the shot in short steps. Resolve the turn once so the
  // preferred shoulder cannot flip as a shot passes behind the defender.
  const finish=plan.finish
  let pivot=null
  if(finish&&pl.n!==1&&!events.some(e=>e.n===pl.n&&e.t>=finish.at)){
   const start=finish.at+.10+.035*(pl.n%5)
   const [x,z,h]=FootballMotion.curve(start,keys)
   const facing=Math.atan2(finish.goalX-x,finish.sign*2.45-z)
   const delta=angle(facing-h*deg)
   pivot={start,end:start+.38+Math.abs(delta)*.26,target:h+delta/deg}
  }
  const pos=t=>{
   const row=FootballMotion.curve(t,keys)
   if(pivot&&t>pivot.start)row[2]=lerp(row[2],pivot.target,smooth(t,pivot.start,pivot.end))
   return adjust?adjust[pl.n](row,t):row
  }
  const at=t=>{const [x,z,a]=pos(t);return [x,z,a*deg]}
  const speed=t=>{const a=at(t-.055),b=at(t+.055);return Math.hypot(a[0]-b[0],a[1]-b[1])/.11}
  // Bake a monotone stride clock. Each right-foot touch falls just after
  // left support, so a kick and a normal step never compete for a leg.
  const style=sin(pl.n*2.43),cadence=(1+.049*style)/Math.sqrt(height)
  const phases=[.17*(pl.n%5)],actions=events.filter(e=>e.n===pl.n&&e.type!=='header')
  for(let f=1;f<=N;f++){
   const t=(f-.5)/HZ,v=speed(t),turn=Math.abs(at(t+.095)[2]-at(t-.095)[2])/.19
   const rate=(.82+Math.min(v*.235,1.05))*clamp(v*1.85+turn*.52)*cadence*(1+.023*cos(t*3.3+pl.n)+.054*clamp(turn/3))
   phases.push(phases[f-1]+rate/HZ)
  }
  function raw(t){
   const n=clamp(t*HZ,0,N),i=Math.floor(n)
   return lerp(phases[i],phases[Math.min(N,i+1)],n-i)
  }
  const anchors=[]
  for(const e of actions){
   const u=raw(e.t),last=anchors.at(-1),phase=e.foot==='left'?.075:.575
   // Same foot again needs a full stride, a switch of foot only half of one.
   let step
   if(!last)step=Math.floor(u)+(phase<.5?1:0)
   else{
    const want=last.target+(u-last.u),gap=(e.foot==='left')===last.left?1:.5
    step=Math.round(want-phase)
    while(step+phase<last.target+gap-1e-9)step++
   }
   anchors.push({u,step,left:e.foot==='left',target:step+phase,offset:step+phase-u})
  }
  function stride(t){
   const u=raw(t)
   if(!anchors.length)return u
   let a=anchors[0]
   for(const b of anchors.slice(1)){
    if(u<=b.u)return u+lerp(a.offset,b.offset,clamp((u-a.u)/Math.max(.0001,b.u-a.u)))
    a=b
   }
   return u+a.offset
  }
  // A footprint is a fixed world point, including for side steps and retreats.
  const prints=new Map()
  for(let n=Math.floor(stride(0)*2)-2;n<=Math.ceil(stride(duration)*2)+2;n++){
   let lo=0,hi=duration
   for(let j=0;j<19;j++){const mid=(lo+hi)/2;if(stride(mid)<n/2)lo=mid;else hi=mid}
   const t=(lo+hi)/2,side=n%2?1:-1,v=speed(t),[x,z,h]=at(t)
   const width=.102+.009*style+.062*(1-clamp(v/2))+(pl.red?.048:0)
   const pt=move(x,z,h,side*width*build,side*.044*(1-clamp(v)))
   const stop=clamp((v-speed(t+.22))/2)
   prints.set(n,{pt,h,hold:clamp(.298-.055*v+.024*stop,.104,.291),v})
  }
  cast[pl.n]={style,rig,pl,at,speed,stride,prints,height,build,d:{pos},actions:events.filter(e=>e.n===pl.n)}
 }
 // Place every touch relative to the striking foot. Scale the leg, never the ball.
 for(const e of events){
  if(!e.n)continue
  const a=cast[e.n],[x,z,h]=a.at(e.t)
  const head=e.type==='header'
  const [bx,bz]=move(x,z,h,head?0:(e.foot==='left'?.143:-.143)*a.build,head?.279:.524)
  Object.assign(e,{x:bx,z:bz,y:head?1.6*a.height+.397:e.volley?.48:.11})
 }
 // Ground deceleration, lateral bend and ballistic flight with damped rebounds.
 let flight=null
 function ballAt(t){
  if(flight&&t>=flight.t0)return flight.at(t)
  let j=0
  if(t<=events[0].t){const e=events[0];return [e.x,e.y,e.z]}
  while(j+1<events.length&&events[j+1].t<=t)j++
  const a=events[j],b=events[j+1]
  if(!b){
   if(plan.finish){
    const u=smooth(t,a.t,a.t+.61)
    return [a.x-.71*u,.11+.11*sin(pi*u),a.z-.2*plan.finish.sign*u]
   }
   return [a.x,a.y,a.z]
  }
  if(a.arc){
   const point=a.arc.at(t-a.t)
   if(a.type==='loft')return point
   // Legacy shots retain their scripted bounce timing.
   const s=t-a.t
   point[1]=a.rebound(s)[1]
   return point
  }
  const dt=b.t-a.t,u=clamp((t-a.t)/dt),dist=Math.hypot(b.x-a.x,b.z-a.z)||1
  const air=['header','bicycle'].includes(a.type)
  const carry=a.type==='carry',touch=sin(5.7*a.t+a.n)
  const friction=air?.045:Math.min(.94,(a.type==='control'?.84:(.72+(carry?.29*touch:0))*turf.drag*dt*dt/dist))
  const q=u+friction*u*(1-u),bend=((a.bend||0)+(carry?.056*touch:0))*4*u*(1-u)
  let y=.11+(carry?.024*clamp(dist/1.8)*sin(pi*clamp(u/.42))**2:0)
  if(a.outside&&carry&&a.bend)y+=.32*4*u*(1-u)
  if(air){
   let s=t-a.t,h=a.y-.11,vy=a.type==='bicycle'?.17:-1.16
   for(let k=0;k<8;k++){
    const end=(vy+Math.sqrt(vy*vy+19.62*h))/9.81
    if(s<=end){y+=Math.max(0,h+vy*s-4.905*s*s);break}
    s-=end;h=0;vy=(9.81*end-vy)*.49
   }
  }
  return [lerp(a.x,b.x,q)-(b.z-a.z)/dist*bend,y,lerp(a.z,b.z,q)+(b.x-a.x)/dist*bend]
 }
 // Use the forehead surface of the jumping pose for the header endpoint.
 for(const e of events.filter(e=>e.type==='header')){
  const a=cast[e.n]
  pose(a,e.t)
  const strike=a.rig.head.localToWorld(v3(0,.075,.217))
  e.x=strike.x;e.y=strike.y;e.z=strike.z
 }
 for(const e of events.filter(e=>e.type==='bicycle')){
  const a=cast[e.n]
  pose(a,e.t)
  const hit=bicycleContact(a.rig)
  e.x=hit.x;e.y=hit.y;e.z=hit.z
 }
 // Reuse the flight model for crosses and finishes without an explicit outcome.
 for(let i=0;i<events.length-1;i++){
  const a=events[i],b=events[i+1]
  if(a.type!=='shot'&&a.type!=='loft')continue
  const start=[a.x,a.y,a.z]
  a.arc=strikeArc(start,[b.x,b.y,b.z],b.t-a.t,a.bend,{knuckle:a.knuckle,chip:a.chip})
  if(a.type==='shot')a.rebound=ballistic(start,[0,3.5,0],0,.49)
 }
 // Outcome flight from the real contact. Saves aim at the keeper's near glove at
 // the moment his reach is fullest; a catch then rides the gloves to the ground.
 if(plan.finish?.outcome){
  const f=plan.finish,shot=events.find(e=>e.t===f.at&&e.n)
  const keeper=cast[1],near=((f.diveSign??f.sign)>0?1:0)^(config.topHand?1:0)
  const palm=(t,i)=>{pose(keeper,t);keeper.rig.player.updateMatrixWorld(true);return keeper.rig.legs[i].elbow.localToWorld(v3(0,-.298,0))}
  const o={turf,start:[shot.x,shot.y,shot.z],t0:f.at,goalX:f.goalX,sign:f.sign,outcome:f.outcome,height:f.height,speed:f.speed,bend:shot.bend||0,knuckle:f.knuckle,chip:f.chip}
  if(['catch','parry'].includes(f.outcome)){
   o.tc=f.dive+.55
   const p=palm(o.tc,near),toward=v3(shot.x,p.y,shot.z).sub(p).setLength(.13)
   o.hand=p.clone().add(toward).toArray()
   if(f.outcome==='catch'){
    const held=[]
    for(let k=Math.floor(o.tc*HZ);k<=N+1;k++){
     const t=k/HZ,a=palm(t,near),b=palm(t,1-near),gap=a.distanceTo(b)
     const c=a.clone().lerp(b,Math.min(.5,.14/Math.max(.001,gap))).add(v3(-.065,.018,0))
     c.y=Math.max(.11,c.y);held.push(c.toArray())
    }
    const base=Math.floor(o.tc*HZ)
    o.hold=t=>{const x=clamp(t*HZ-base,0,held.length-1),i=Math.floor(x),j=Math.min(held.length-1,i+1);return held[i].map((v,q)=>lerp(v,held[j][q],x-i))}
   }
  }
  flight=shotFlight(o)
  f.contact=flight.contact
  if(adjust)f.deflection=reboundContact(flight,Object.values(cast),duration,pose,turf)
 }
 const spin=[new T.Quaternion()]
 for(let f=1;f<=N;f++){
  const a=ballAt((f-1)/HZ),b=ballAt(f/HZ),axis=v3(b[2]-a[2],0,a[0]-b[0])
  const carried=flight?.outcome==="catch"?smooth(f/HZ,flight.contact,flight.contact+.09):0
  const rad=axis.length()*(1-carried)/lerp(.11,.34,smooth(b[1],.11,.24))*(flight&&f/HZ>flight.t0&&f/HZ<=flight.contact&&flight.knuckle?.08:1)
  const rotation=new T.Quaternion().setFromAxisAngle(axis.normalize(),rad*(flight&&f/HZ>flight.t0&&f/HZ<=flight.contact&&flight.chip?-.8:1))
  if(flight&&f/HZ>flight.t0&&f/HZ<=flight.contact&&!flight.knuckle){
   const sideSpin=clamp(18*flight.bow,-9,9)
   rotation.premultiply(new T.Quaternion().setFromAxisAngle(v3(0,1,0),sideSpin/HZ))
  }
  spin.push(rotation.multiply(spin[f-1]))
 }
 function pose(a,t,standing=false){
  const {rig,at,speed,stride,build,height,pl}=a
  const {body,head,player,arms,legs}=rig
  player.rotation.z=0;rig.hips.rotation.set(0,0,0)
  if(pl.n===1&&plan.finish&&!standing){
   const [x,z,h]=at(t),sign=plan.finish.diveSign??plan.finish.sign,shot=plan.finish.dive??plan.finish.at,d=t-shot,hi=plan.finish.lift||0
   // A keeper follows the ball on short steps, loads the outside leg,
   // pushes off, reaches with the near hand and absorbs the landing.
   const catching=plan.finish.outcome==='catch'
   const stand=catching?0:smooth(d,.83,1.84)
   if(stand===1){pose(a,t,true);return}
   const load=smooth(d,-.31,.115)*(1-smooth(d,.115,.34))
   const push=smooth(d,.09,.41),land=smooth(d,.26+.29*hi,.62+.24*hi),recover=smooth(d,.9,1.54)
   const reach=smooth(d,.115,catching?.47:.525),air=sin(pi*clamp((d-.13)/.63))
   const roll=-sign*(1.52*smooth(d,.115,.57+.22*hi)-.12*recover)
   const watch=ballAt(t+.03),track=clamp((watch[2]-z)*.12,-.42,.42)
   const step=5.6*t,shifting=1-smooth(d,-.45,-.12)
   // Shade the angle before the kick, tapering into the authored dive.
   const shade=clamp((watch[2]-z)/Math.max(3,x-watch[0]),-.5,.5)*shifting
   player.rotation.set(0,h,roll,'YXZ')
   const y=.787-.116*load-.56*land+(.066+.55*hi)*air+.012*shifting*cos(2*step)+(config.topHand?.18:0)*air
   rig.hips.position.set(0,.80,0)
   const extension=(config.saveReach||0)*sign*smooth(d,.12,.57)
   player.position.set(x,y-.8*cos(roll),z+extension+.8*sin(roll)+.049*sin(step)*shifting+shade*(plan.penalty?.17:1.12))
   body.rotation.set(.29*(1-push)+.093*load+.16*recover,track*(1-push),-sign*(.14*air-.17*recover))
   head.rotation.set(-.14+.12*land,track*(1-land),-roll*(.31+.17*recover))
   legs.forEach(({thigh,shin,boot,elbow},i)=>{
    const side=i?1:-1,near=side===sign
    const shuffle=shifting*Math.max(0,side*sin(step))
    const fold=near?.72:.16
    thigh.rotation.set(-.61-.24*load+.46*push-fold*land-.117*shuffle,0,side*(.29+.075*shuffle-.22*push+.12*air*(near?-1:1)-.075*land),'ZXY')
    shin.rotation.x=1.05+.38*load-.79*push+fold*land+.21*shuffle
    boot.rotation.set(-.37+.71*push,side*.16,0)
    const stretch=near?reach:smooth(d,.18,catching?.53:.62)
    arms[i].rotation.set(-.46-.19*load-stretch*(near?2.53:2.06)+(.83+.24*side*sign)*recover,
     side*(.17+.17*air),side*(.37-.19*load+.18*air)-sign*(near?.16:.36)*stretch,'ZXY')
    elbow.rotation.set(-.65+.51*stretch-.58*recover,0,-side*.08)
    if(config.topHand&&!near){
     // The upper glove reaches across the body for the high fingertip save.
     const arm=arms[i],w=smooth(d,.22,.52)*(1-smooth(d,.61,.91))
     const aim=v3(-.24,.42,sign*.88).normalize()
     const relative=body.getWorldQuaternion(new T.Quaternion()).invert()
     const target=relative.multiply(new T.Quaternion().setFromUnitVectors(v3(0,-1,0),aim))
     arm.quaternion.slerp(target,w)
     elbow.quaternion.slerp(new T.Quaternion(),w)
    }
   })
   if(stand>0){
    // Fold the knees, push up from the side and transfer to the running rig.
    const joints=[player,rig.hips,body,head,...arms,...legs.flatMap(l=>[l.thigh,l.shin,l.boot,l.elbow])]
    const prone=joints.map(j=>j.quaternion.clone()),hip=rig.hips.getWorldPosition(v3())
    pose(a,t,true)
    const target=hip.lerp(rig.hips.getWorldPosition(v3()),stand)
    const running=joints.map(j=>j.quaternion.clone())
    // Lead with the near knee and foot of the opposite leg. Push the torso up
    // from a low crouch before transferring weight into the first running step.
    player.rotation.set(0,h,-.105*sign,'YXZ')
    rig.hips.rotation.set(0,-.16*sign,0)
    body.rotation.set(.82,.17*sign,-.23*sign)
    head.rotation.set(-.54,.18*sign,.23*sign)
    for(const [i,l] of legs.entries()){
     const side=i?1:-1,down=side===sign
     l.thigh.rotation.set(down?-.17:-1.79,0,side*.34,'ZXY')
     l.shin.rotation.set(down?2.49:1.78,0,0)
     l.boot.rotation.set(down?-.92:.01,side*.16,0)
     arms[i].rotation.set(down?-.71:.14,side*.17,side*(down?.23:.65),'ZXY')
     l.elbow.rotation.set(down?-.41:-1.1,0,0)
    }
    const tuck=smooth(d,.83,1.33),rise=smooth(d,1.24,1.84)
    joints.forEach((j,i)=>j.quaternion.slerp(prone[i],1-tuck).slerp(running[i],rise))
    rig.hips.position.lerp(v3(0,.8,0),1-stand)
    player.position.add(target.sub(rig.hips.getWorldPosition(v3())))
   }
   // Rotation changes which part of the sole, glove or shoulder is lowest.
   // Use the posed surface during landing, releasing it as the next stride starts.
   const airEnd=.58+.22*hi
   const grounded=smooth(d,airEnd,airEnd+.17)*(1-smooth(d,1.59,1.84))
   const low=Math.min(...legs.map(l=>l.boot.getWorldPosition(v3()).y))
   if(d>.32&&d<1.84){
    const floor=new T.Box3().setFromObject(player,true).min.y
    const shift=.002-floor
    player.position.y+=Math.max(.055-low,shift<0?shift*grounded:shift)
   }else player.position.y+=Math.max(0,.089-low)
   return
  }
  player.rotation.set(0,0,0,'XYZ')
  const overhead=a.actions.find(e=>e.type==='bicycle')
  if(overhead&&t>=overhead.t-.51){
   bicyclePose(a,t,t-overhead.t)
   return
  }
  const [x,z,h]=at(t),v=speed(t),run=clamp(v/3.6),active=clamp(v*1.85+Math.abs(at(t+.1)[2]-at(t-.1)[2])*2)
  const cycle=stride(t),wave=cycle*2*pi
  const turn=angle(at(t+.145)[2]-at(t-.145)[2])/.29,acc=(speed(t+.2)-speed(t-.2))/.4
  const breath=sin(3.56*t+pl.n),b=ballAt(t+.066)
  const range=Math.hypot(b[0]-x,b[2]-z)
  const defend=pl.red*(1-smooth(range,1.32,5.5))
  // Keep the authored contact pose intact. Between touches each player can
  // shift onto one leg, check a shoulder and open up to receive the pass.
  const off=a.actions.reduce((w,e)=>Math.min(w,smooth(Math.abs(t-e.t),.34,.78)),1)
  const phase=pl.n*2.39996,rest=off*(1-smooth(v,.25,1.85))
  const shift=rest*(.72*sin(t*(2.14+.08*(pl.n%4))+phase)+.28*sin(3.8*t-phase))
  const receive=a.actions.find(e=>e.t>t&&e.t<t+1.7&&['control','header'].includes(e.type))
  const ready=receive?smooth(t,receive.t-1.7,receive.t-1.06)*(1-smooth(t,receive.t-.84,receive.t-.34)):0
  const shotAge=plan.finish?t-plan.finish.at:-Infinity
  const brace=pl.red*off*smooth(shotAge,-.24,.04)*(1-smooth(shotAge,.08,.49))*(1-smooth(range,2,7))
  const glance=off*smooth(range,2,5)*(1-ready)*(1-smooth(shotAge,-.55,-.1))*
   smooth(cos(t*(2.05+.1*(pl.n%3))+phase),.44,.97)
  const shoulder=(pl.n%2?1:-1)*glance
  const local=pt=>[((pt[0]-x)*cos(h)-(pt[1]-z)*sin(h))/build,(pt[0]-x)*sin(h)+(pt[1]-z)*cos(h)]
  const vel=local(at(t+.09)).map((k,i)=>(k-local(at(t-.09))[i])/.18)
  const forward=clamp(vel[1]/Math.max(.65,v),-1,1),lateral=clamp(vel[0]/3,-1,1)
  const p={feet:[],x:-.04*cos(wave)*active+.012*breath+.03*lateral,
   h:.883-.041*run-.079*defend+.007*breath+(.018-.05*run)*cos(2*wave)*active-.022*Math.abs(lateral)}
  const brake=clamp(-acc/7)*run,cut=clamp(Math.abs(turn)*v/12)
  p.x+=.052*shift-.023*cut*Math.sign(turn)
  p.h-=.041*brake+.023*cut
  p.h-=.024*rest+.018*shift*shift+.044*brace+.022*ready
  for(let i=0;i<2;i++){
   const side=i?1:-1,n=Math.floor(cycle-i*.5)*2+i
   const a0=a.prints.get(n),a1=a.prints.get(n+2)
   const u=clamp((cycle-n*.5-a0.hold)/(1-a0.hold-a1.hold))
   const lift=sin(pi*u)**2,roll=sin(2*pi*u)
   const from=local(a0.pt),to=local(a1.pt)
   const strideLength=Math.hypot(from[0]-to[0],from[1]-to[1])
   const energy=clamp(strideLength/.56+.48*Math.abs(angle(a1.h-a0.h))*off)
   const toe=energy*lift*(.35+.49*run)*(.92+.65*roll)
   const step=smooth(u,.012,.975)
   const ankle=blend(from,to,step)
   const fx=clamp(ankle[0]+side*.035*lift,-.38,.38)
   const travel=ankle[1]-.255*lift*roll*run*forward
   const reach=.33+.035*brake
   const fz=Math.sign(travel)*(Math.min(reach,Math.abs(travel))+.115*Math.tanh(Math.max(0,Math.abs(travel)-reach)/.115))
   const fy=.079/height+energy*lift*(.068+(.238+.018*a.style)*run*Math.abs(forward))*(1+.55*roll)
   p.feet.push([fx,fy,fz,toe,side*(.066+.16*defend)+clamp(lerp(a0.h,a1.h,step)-h,-.68,.68)])
  }
  const retreat=off*Math.max(0,-forward)*run
  // Lean away from a nearby opponent and brace with the adjacent forearm.
  let contact=0
  for(const other of Object.values(cast)){
   if(pl.red===other.pl.red||other.pl.n===1)continue
   const [ox,oz]=local(other.at(t)),distance=Math.hypot(ox,oz)
   contact+=Math.tanh(4*ox)*(1-smooth(distance,.63,1.24))
  }
  contact=clamp(contact,-1,1)*off
  const swing=sin(wave-.13)*active*forward
  let lean=.079+.17*run*forward+.026*clamp(acc,-2.6,3)+.158*defend+.16*retreat+.028*a.style*run-.044*brake*forward
  let twist=.19*swing+.07*turn,spread=.2*defend,load=0,drive=0,loadS=0,driveS=0
  let jump=0,nodPitch=0,fakeRoll=0
  // Feints happen between two touches, so the ball keeps rolling freely.
  for(const e of a.actions){
   if(!e.feint)continue
   const mid=e.t+(e.feint==='stepover'?.43:.36),d=t-mid
   const w=smooth(d,-.27,-.16)*(1-smooth(d,.16,.26))
   if(!w)continue
   const fs=e.feintFoot==='left'?-1:1,k=fs>0?0:1
   const [ox,oz]=local(move(...at(mid),.12*fs*build,.02))
   p.feet[1-k]=blend(p.feet[1-k],[ox,.079/height,oz,0,0],w)
   if(e.feint==='stepover'){
    // Lift the foot over the ball from its inner to its outer side.
    const now=ballAt(t),[gx,gz]=local([now[0],now[2]]),u=smooth(d,-.17,.17),up=sin(pi*u)
    p.feet[k]=blend(p.feet[k],[gx+fs*.25*cos(pi*u),(.10+.3*Math.sqrt(up))/height,gz-.17+.1*up,.1*up,-.2*fs*up],w)
   }else p.feet[k]=blend(p.feet[k],[-.33*fs,.079/height,.12,0,-.25*fs],w)
   p.x-=(e.feint==='body'?.12:.05)*fs*w
   p.h-=(e.feint==='body'?.06:.02)*w
   fakeRoll+=(e.feint==='body'?.34:.13)*fs*w
   twist-=(e.feint==='body'?.3:.15)*fs*w
   spread+=.35*w
  }
  for(const e of a.actions){
   if(e.type==='header')continue
   const d=t-e.t,pass=['shot','pass','loft'].includes(e.type),control=['control','settle'].includes(e.type)
   const strike=e.type==="shot",wind=strike?.375/(e.power||1):pass?.375:.233,after=strike?.49:pass?.395:.252
   if(d<=-wind||d>=after)continue
   const w=smooth(d,-wind,-.028)*(1-smooth(d,.029,after))
   const [dz,up,pitch]=FootballMotion.curve(d,[[-wind,-.15,.12,.16],[-wind*.47,control?.28:pass?-.43:-.11,strike?.41*(e.power||1):pass?.32:.14,strike?1.04:pass?.84:.14],
    [0,.205,.138,0],[after*.31,control?.105:strike?.56*(e.power||1):pass?.49:.32,strike?.38:pass?.29:.137,pass?.16:0],[after,.09,.08,0]])
   // fs mirrors every left/right asymmetry of the kick; k is the striking leg.
   const fs=e.foot==='left'?-1:1,k=fs>0?0:1
   p.feet[k]=blend(p.feet[k],[-.143*fs,up/height,dz,pitch,0],w)
   if(e.outside){
    // Turn the toe inward and sweep the outer edge across the ball.
    const edge=smooth(d,-.21,-.035)*(1-smooth(d,.046,.26))
    const follow=smooth(d,-.035,.16)
    p.feet[k][0]+=fs*edge*(.076-.225*follow)
    p.feet[k][2]+=.095*edge
    p.feet[k][4]+=.51*fs*edge
    twist-=.22*fs*edge
    spread+=.22*edge
   }
   if(e.rabona){
    // Wrap the kicking leg behind the standing leg on the windup, then whip into the ball at d=0.
    const wrap=smooth(d,-.28,-.14)*(1-smooth(d,-.14,-.01))
    const follow=smooth(d,0,.18)*(1-smooth(d,.18,.32))
    p.feet[k][0]+=fs*(wrap*.26+follow*.16)
    p.feet[k][2]-=.10*wrap
    p.feet[k][4]-=.35*(wrap+follow)*fs
    twist+=.42*(wrap+follow)*fs
    spread+=.3*(wrap+follow)
   }
   if(e.volley){
    // Airborne strike: lift the striking foot to meet the ball and lean torso forward.
    const air=smooth(d,-.24,0)*(1-smooth(d,.04,.28))
    p.feet[k][1]+=.37*air
    lean+=.22*air
   }
   if(e.chip){
    // Scoop underneath the ball with upright/backward torso lean.
    const scoop=smooth(d,-.22,0)*(1-smooth(d,.04,.25))
    lean-=.24*scoop
    p.feet[k][3]-=.22*scoop
   }
   const anchor=move(...at(e.t),.132*build*fs,.025)
   const [ax,az]=local(anchor)
   const weight=w*(1-smooth(Math.abs(az),.19,.40))*(1-smooth(Math.abs(ax),.23,.37))
   p.feet[1-k]=blend(p.feet[1-k],[ax,.079/height,az,0,0],weight)
   const transfer=smooth(d,-wind,-.085)*(1-smooth(d,.028,after))
   p.x+=.064*transfer*fs;p.h-=.035*transfer
   load+=transfer*(pass?1:.31);loadS+=fs*transfer*(pass?1:.31)
   const push=(pass?1:.34)*transfer*sin(clamp(d*8.6+.55,-pi/2,pi/2))
   drive+=push;driveS+=fs*push
   lean+=transfer*(pass?.105:.04)
   twist-=fs*w*(pass?.46:.16)*sin(pi*d/(d<0?wind:after))
   spread+=transfer*(pass?.69:.17)
  }
  const nod=['sequence','custom'].includes(config.kind)&&a.actions.find(e=>e.type==='header')
  if(nod||['aerial','corner'].includes(config.kind)&&[4,7].includes(pl.n)){
   const d=t-(nod?nod.t:plan.finish.at)+(pl.red?.06:0)
   jump=Math.max(0,(pl.red?.251:.397)-4.905*d*d)
   p.h-=.125*Math.exp(-(((Math.abs(d)-.36)/.09)**2))
   // Arms open before takeoff, then fold as the knees absorb the landing.
   const rise=smooth(d,-.46,-.14)*(1-smooth(d,.01,.34))
   spread+=rise*.8
   nodPitch=-.19*rise+.42*smooth(d,-.09,.065)*(1-smooth(d,.08,.34))
   for(const [i,foot] of p.feet.entries()){
    const tuck=jump*(i?.42:.23)
    foot[1]+=tuck;foot[2]-=tuck;foot[3]+=1.5*tuck
   }
   lean+=.29*sin(clamp(d*7,-pi,pi))*jump*2.5
  }
  if(config.kind==='shield'&&!pl.red)spread+=.55*smooth(t,.5,1.4)*(1-smooth(t,2.7,3.4))
  player.position.set(x,jump,z);player.rotation.y=h
  // Let the pelvis lead the chest without moving the planted ankle.
  const pelvis=.104*swing+.073*driveS+.065*shift+.042*off*clamp(turn,-2,2)
  for(let i=0;i<2;i++){
   const pivot=legs[i].thigh.position.x
   p.feet[i][0]+=pivot*(1-cos(pelvis))
   p.feet[i][2]+=pivot*sin(pelvis)
  }
  FootballMotion.legsIK(rig,p)
  rig.hips.rotation.y=pelvis
  for(const {thigh} of legs)thigh.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(v3(0,1,0),-pelvis))
  const roll=clamp(-turn*v*.038,-.22,.22)+.045*cos(wave-.4)*active-.092*loadS-.086*lateral-.082*shift+.125*contact+fakeRoll
  const near=1-smooth(Math.hypot(b[0]-x,b[2]-z),.86,1.72)
  const next=a.actions.find(e=>e.t>=t&&e.t<t+.66&&e.type==='pass')
  const look=next?ballAt(next.t+.76):b
  const anticipate=next?smooth(t,next.t-.66,next.t-.32)*(1-smooth(t,next.t-.18,next.t)):0
  // The eyes lead a change of direction. Limit the turn when the ball crosses behind.
  const gaze=pt=>{
   const [dx,dz]=local([pt[0],pt[2]])
   return Math.atan2(dx,Math.max(.27,dz))*smooth(dz,-2.7,-.1)
  }
  const check=pl.n===7&&config.kind==='escape'?1-smooth(t,.62,1.01):0
  // Track a moving ball over a wider interval off the ball. Averaging
  // angles in local space keeps glances smooth even on a close fly-by.
  let eyeLine=0,up=0
  for(let j=-5;j<=5;j++){
   const point=ballAt(t+.066-.08*off+j*(.024+.034*off))
   const weight=(6-Math.abs(j))/36
   eyeLine+=weight*gaze(point)
   up+=weight*Math.atan2(point[1]-1.55,Math.max(1.4,Math.hypot(point[0]-x,point[2]-z)))
  }
  const scan=lerp(eyeLine,gaze(look),anticipate)
  const chest=off*(.28*eyeLine+.17*shoulder+.064*sin(2.7*t+phase))
  twist+=chest
  lean+=.065*ready+.12*brace+.022*rest*cos(2.2*t+phase)
  body.rotation.set(lean+.014*breath,twist-pelvis,roll,'YXZ')
  const pitch=lerp(-.19*b[1],clamp(-.7*up,-.52,.28),off)
  head.rotation.set(nodPitch+.27*near*(1-anticipate)*(1-off)-.045-lean*.68+pitch,
    lerp(clamp(scan*.77-twist*.77+.17*turn+.57*shoulder,-.96,.96),.62*sin(5.9*t),check),-.66*roll)
  arms.forEach((arm,i)=>{
   const s=i?1:-1,beat=sin(wave-.21)*forward*active
   const signal=ready*(s===(pl.n%2?1:-1)?1:0)
   const balance=off*(.24*Math.abs(lateral)+.11*Math.abs(shift)+.16*defend)+.12*retreat
   const elbow=-.53-.34*Math.max(0,s*contact)-.82*run+.155*s*sin(wave-.48)*active-.19*defend+.18*load+.18*rest-.32*signal-.24*brace
   const pump=.25-.27*Math.max(0,s*contact)+.17*run+s*((.33+(.5+.057*a.style)*run)*beat+.58*driveS+.11*lateral)+rest*(.11*s*shift+.065*sin(2.5*t+phase+s))-.37*signal-.33*brace+.19*off*s*lateral*cos(wave)
   arm.rotation.set(pump,-s*(.18+.17*run)+.17*driveS,
    s*(.18+balance+.63*signal+spread*(loadS===0?1:s*loadS>0?1:.58)+.08*run+.056*Math.abs(turn)+.043*sin(wave+.53)*active)+.29*roll,'ZXY')
   legs[i].elbow.rotation.set(elbow,s*.066,-s*(.084+.048*run))
  })
  if(overhead&&t>overhead.t-.73){
   const w=smooth(t,overhead.t-.73,overhead.t-.51)
   const nodes=[player,rig.hips,body,head,...arms,...legs.flatMap(l=>[l.thigh,l.shin,l.boot,l.elbow])]
   const before=nodes.map(n=>[n.position.clone(),n.quaternion.clone()])
   bicyclePose(a,t,t-overhead.t)
   nodes.forEach((n,i)=>{
    n.position.lerp(before[i][0],1-w)
    n.quaternion.slerp(before[i][1],1-w)
   })
  }
 }
 function sample(t){
  t=clamp(t,0,duration)
  for(const a of Object.values(cast)){pose(a,t);reactionPose(a,t,plan.finish)}
  if(typeof FootballAvatar!=='undefined')FootballAvatar.sample(cast,t,ballAt)
  field.userData.netAt(t,flight?.netHit)
  ball.position.set(...ballAt(t))
  const frame=t*HZ,i=Math.floor(frame)
  ball.quaternion.copy(spin[i]).slerp(spin[Math.min(N,i+1)],frame-i)
 }
 return {plan,duration,cast,ballAt,sample}
}

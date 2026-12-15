// Modular action chains. Each action reads the shared state (clock, ball owner,
// actor positions) and appends keys, touches and notes, so actions compose in
// any valid order. Attack runs toward +X. Keys: [seconds, x, z, heading deg from +Z].
// Defenders are placed afterwards by a steering pass that chases or covers the
// ball, caps speed and keeps clear of every other actor.
function planSequence(options){
 const steps=validateSequence(options.steps||defaultSequence)
 const side=options.wing||1
 const actors=new Map(),events=[],notes=[]
 const hd=(dx,dz)=>Math.atan2(dx,dz)*180/Math.PI
 const sgn=z=>z>.3?1:z<-.3?-1:-side
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const actor=(n,red=false)=>{if(!actors.has(n))actors.set(n,{n,red,keys:[]});return actors.get(n)}
 const key=(n,t,x,z,h)=>{
  const k=actor(n).keys,l=k.at(-1)
  if(l&&t<l[0]-1e-6)throw Error('Urutan waktu aksi tidak valid untuk nomor '+n)
  if(l&&t-l[0]<.05)k[k.length-1]=[l[0],x,z,h];else k.push([t,x,z,h])
 }
 const where=(n,t)=>{
  const k=actors.get(n).keys
  if(t<=k[0][0])return [k[0][1],k[0][2]]
  for(let i=1;i<k.length;i++)if(t<=k[i][0]){
   const u=(t-k[i-1][0])/(k[i][0]-k[i-1][0])
   return [k[i-1][1]+(k[i][1]-k[i-1][1])*u,k[i-1][2]+(k[i][2]-k[i-1][2])*u]
  }
  return [k.at(-1)[1],k.at(-1)[2]]
 }
 // A newcomer was already jogging toward the spot where the story needs him.
 const arrive=(n,t,p,h)=>{
  if(!actors.has(n)){
   const run=Math.min(2.1*t,8.5),back=(h-90)*Math.PI/180
   key(n,0,p[0]-run*Math.cos(back),p[1]+run*Math.sin(back)*.3,h)
  }
  key(n,t,p[0],p[1],h)
 }
 // Foot: the step's explicit choice, else the player's preferred foot ("kidal"), else right.
 let cur
 const lefties=options.lefties||[]
 const touch=(t,n,type,bend=0,foot,extra)=>{
  foot??=lefties.includes(n)?'left':undefined
  const ev=foot==='left'?{t,n,type,bend,foot}:{t,n,type,bend}
  if(extra){const {bend:_b,...rest}=extra;Object.assign(ev,rest)}
  events.push(ev)
 }
 const styleProps=(s,foot)=>{
  const f=foot??(lefties.includes(s.n)?'left':'right')
  const st=s.style
  if(st==='trivela')return {bend:(f==='left'?1:-1)*1.15,outside:true,power:1.04,style:st}
  if(st==='finesse')return {bend:(f==='left'?-1:1)*.95,power:.94,style:st}
  if(st==='rabona')return {bend:(f==='left'?-1:1)*.85,rabona:true,power:.96,style:st}
  if(st==='knuckleball')return {bend:0,knuckle:.24,power:1.15,style:st}
  if(st==='chip')return {bend:0,chip:true,power:.62,style:st}
  if(st==='panenka')return {bend:0,chip:true,panenka:true,power:.48,style:st}
  if(st==='volley')return {bend:0,volley:true,power:1.14,style:st}
  return {bend:0,...(s.outside?{outside:true}:{}) ,...(st?{style:st}:{})}
 }
 const label=n=>'Nomor '+n
 let t=0,owner=steps[0].n,bp=[0,0],lastType=null,finish=null
 const beats=[]
 const forward=p=>[1,-p[1]*.04]
 // Ball leaves the owner's foot after a short set-up, arrives at the receiver.
 function deliver(from,to,target,type,speed,recvType,bend=0,start,extra){
  const tp=lastType==='first'?t:Math.max(t+.62,start??0)
  const dir=[target[0]-bp[0],target[1]-bp[1]],len=Math.hypot(...dir)||1
  const kick=lastType==='first'?bp.slice():[bp[0]+.85*dir[0]/len,bp[1]+.85*dir[1]/len]
  key(from,tp,kick[0],kick[1],hd(...dir))
  touch(tp,from,type,bend,cur,extra)
  return {tp,kick,T:Math.max(type==='loft'?1.15:.6,len/speed)}
 }
 function afterPass(n,tp,T,kick){
  // The passer keeps moving into support instead of freezing on the spot.
  const p=[kick[0]+2.6,kick[1]+(kick[1]>0?.8:-.8)]
  key(n,tp+T+.9,p[0],p[1],90)
 }
 // Any chain that does not open with a reception starts with the owner on the ball.
 if(steps[0].do!=='receive'){key(owner,0,0,0,90);touch(0,owner,'carry');notes.push({t:0,label:label(owner)+' membawa bola'})}
 for(const [i,s] of steps.entries()){
  const next=steps[i+1]
  cur=s.foot
  if(s.do==='receive'){
   const from=s.from,z=sgn(0)
   const P=[-8,-3.2*z],R=[0,0]
   arrive(from,.1,[P[0]-1.1,P[1]],90+15*z)
   key(from,.62,P[0],P[1],hd(R[0]-P[0],R[1]-P[1]))
   touch(.62,from,'pass')
   const T=Math.max(.6,dist(P,R)/10.5)
   key(s.n,0,R[0]+.9,R[1]+.55*z,hd(P[0]-R[0],P[1]-R[1]))
   key(s.n,.62+T,R[0],R[1],90+25*z)
   if(!next?.first)touch(.62+T,s.n,'control')
   key(from,.62+T+1.2,P[0]+2.8,P[1]*.8,90)
   notes.push({t:0,label:label(from)+' mengumpan'},{t:.62+T-.2,label:label(s.n)+(next?.first?' langsung':' menerima bola')})
   t=.62+T;bp=R;owner=s.n;lastType=next?.first?'first':'control'
  }else if(s.do==='dribble'){
   let tt=events.length>1?t+.62:t+.68
   if(!s.beat){
    notes.push({t:tt-.3,label:label(owner)+' dribel'})
    for(let k=0;k<4;k++){
     const f=forward(bp);bp=[bp[0]+2*f[0],bp[1]+2*f[1]]
     key(owner,tt,bp[0],bp[1],hd(...f));touch(tt,owner,'carry',0,cur)
     t=tt;tt+=.66
    }
   }
   for(let b=0;b<(s.beat||0);b++){
    // Approach, cut away from the challenge, then burst past the defender.
    const z=b%2?-sgn(bp[1]):sgn(bp[1]),P=bp.slice(),D=DEFENDER_POOL[beats.length]
    const row=(dt,dx,dz,h,foot=cur,extra)=>{tt+=dt;key(owner,tt,P[0]+dx,P[1]+dz,h);touch(tt,owner,'carry',extra?.bend||0,foot,extra);t=tt;bp=[P[0]+dx,P[1]+dz]}
    const t0=tt
    if(s.move==='doubletouch'){
     // Double touch: the defender commits to the ball, the first touch rolls it
     // sideways out of his reach, the second pushes it forward past his planted
     // leg while the attacker side-steps and bursts. The body keeps facing goal.
     notes.push({t:t0-.3,label:label(owner)+' menghadapi bek'},{t:t0+1.1,label:'Bek menjulurkan kaki'},{t:t0+1.62,label:'Double touch'},{t:t0+2.3,label:'Lewati bek'})
     row(0,0,0,90);row(.68,1.8,0,90);row(.6,3,0,90);// +z is the attacker's left: the inside of the right foot rolls the ball left, the left foot takes it on.
     const first=z>0?'right':'left',second=z>0?'left':'right'
     row(.48,3.45,1.05*z,90-12*z,first);row(.47,4.9,1.3*z,90,second);row(.6,6.9,1.4*z,90)
     beats.push({n:D,keys:[[0,P[0]+6.6,P[1]-.6*z,-90],[t0,P[0]+6.2,P[1]-.3*z,-90],[t0+.68,P[0]+4.9,P[1],-90],
      [t0+1.28,P[0]+4.35,P[1]-.05*z,-90],[t0+1.76,P[0]+4.2,P[1]-.2*z,-90+15*z],[t0+2.23,P[0]+4.15,P[1]+.05*z,z>0?20:160],[t0+2.83,P[0]+4.9,P[1]+.6*z,90-20*z]],end:t0+2.83})
     tt+=.66;continue
    }
    if(s.move==='elastico'){
     // Elastico: outside-foot push outward to freeze/shift defender, then rapid inside-foot snap inward.
     // The outside of one foot pushes away from the exit, its inside pulls back.
     const foot=z>0?'left':'right'
     notes.push({t:t0-.3,label:label(owner)+' menghadapi bek'},{t:t0+1.35,label:'Elastico (kaki luar → dalam)'},{t:t0+2.2,label:'Lewati bek'})
     row(0,0,0,90);row(.68,1.8,0,90);row(.6,3.0,-.2*z,90+18*z,foot,{outside:true})
     row(.46,3.6,-.85*z,90+24*z,foot);row(.45,4.8,.85*z,90-18*z,foot);row(.6,6.7,1.3*z,90)
     beats.push({n:D,keys:[[0,P[0]+6.6,P[1]-.4*z,-90],[t0,P[0]+6.2,P[1]-.2*z,-90],[t0+.68,P[0]+4.9,P[1],-90],
      [t0+1.74,P[0]+4.3,P[1]-.75*z,-90+32*z],[t0+2.19,P[0]+4.2,P[1]-.45*z,z>0?15:165],[t0+2.79,P[0]+4.9,P[1]+.55*z,90-20*z]],end:t0+2.79})
     tt+=.66;continue
    }
    if(s.move==='stepover'){
     // Step-over: one leg circles the ball away from the exit, then the outside
     // of the other foot takes it past the defender. match.js poses the circle.
     const exitFoot=z>0?'right':'left'
     notes.push({t:t0-.3,label:label(owner)+' menghadapi bek'},{t:t0+1.25,label:'Step-over'},{t:t0+2.1,label:'Lewati bek'})
     row(0,0,0,90);row(.68,1.5,0,90,cur,{feint:'stepover',feintFoot:z>0?'left':'right'});row(.84,2.9,-.12*z,90,exitFoot,{outside:true})
     row(.55,4.5,.95*z,90-22*z,exitFoot);row(.6,6.6,1.5*z,90)
     beats.push({n:D,keys:[[0,P[0]+6.6,P[1]-.4*z,-90],[t0,P[0]+6.2,P[1]-.2*z,-90],[t0+.68,P[0]+4.8,P[1],-90],
      [t0+1.4,P[0]+4.3,P[1]-.65*z,-90+35*z],[t0+2.07,P[0]+4.2,P[1]-.35*z,z>0?10:170],[t0+2.67,P[0]+4.9,P[1]+.7*z,90-20*z]],end:t0+2.67})
     tt+=.66;continue
    }
    if(s.move==='cut_inside'){
     // Cut inside: wide approach then diagonal cut inward toward central shooting lane.
     const wingZ=Math.abs(P[1])<2.5?-side*4.8:P[1]
     if(Math.abs(P[1])<2.5){P[1]=wingZ;if(actor(owner).keys.length===1)actor(owner).keys[0][2]=wingZ;key(owner,tt,P[0],P[1],90)}
     const inDir=-Math.sign(wingZ)
     notes.push({t:t0-.3,label:label(owner)+' dribel di sayap'},{t:t0+1.2,label:'Cut inside ke tengah'})
     row(0,0,0,90);row(.68,2.1,.2*inDir,90);row(.64,4.0,1.4*inDir,90-35*inDir);row(.62,5.8,3.1*inDir,90-25*inDir);row(.6,7.4,3.8*inDir,90)
     beats.push({n:D,keys:[[0,P[0]+6.6,wingZ+.3*inDir,-90],[t0,P[0]+6.1,wingZ+.3*inDir,-90],[t0+.68,P[0]+4.6,wingZ+.2*inDir,-90],
      [t0+1.32,P[0]+4.3,wingZ+.5*inDir,-90-25*inDir],[t0+1.94,P[0]+4.4,wingZ+1.6*inDir,inDir>0?180:0],[t0+2.54,P[0]+5.2,wingZ+2.6*inDir,90]],end:t0+2.54})
     tt+=.66;continue
    }
    if(s.move==='trivela'){
     // Trivela beat: outside-foot touch whips ball around one side while attacker bursts around the other.
     const foot=cur??(z>0?'right':'left')
     notes.push({t:t0-.3,label:label(owner)+' menghadapi bek'},{t:t0+1.2,label:'Trivela kaki luar'},{t:t0+2.0,label:'Lewati bek'})
     row(0,0,0,90);row(.68,1.9,0,90);row(.56,3.4,.75*z,90-20*z,foot,{outside:true,bend:(foot==='left'?1:-1)*.85})
     row(.6,5.2,1.5*z,90-10*z,foot);row(.6,7.0,1.6*z,90)
     beats.push({n:D,keys:[[0,P[0]+6.6,P[1]-.5*z,-90],[t0,P[0]+6.2,P[1]-.2*z,-90],[t0+.68,P[0]+4.7,P[1],-90],
      [t0+1.24,P[0]+4.3,P[1]-.3*z,-90-30*z],[t0+1.84,P[0]+4.2,P[1]+.2*z,z>0?0:180],[t0+2.44,P[0]+5.0,P[1]+.9*z,90-20*z]],end:t0+2.44})
     tt+=.66;continue
    }
    const feint=s.move==='feint'?{feint:'body',feintFoot:z>0?'left':'right'}:undefined
    notes.push({t:t0-.3,label:label(owner)+' menghadapi bek'},{t:t0+1.1,label:feint?'Body feint':'Ubah arah'},{t:t0+1.8,label:'Lewati bek'})
    row(0,0,0,90);row(.68,1.8,0,90,cur,feint);row(.68,3.2,.5*z,90-40*z);row(.64,4.7,1.6*z,90-25*z);row(.6,6.7,1.9*z,90)
    beats.push({n:D,keys:[[0,P[0]+6.6,P[1]-.6*z,-90],[t0,P[0]+6.2,P[1]-.3*z,-90],[t0+.68,P[0]+4.6,P[1],-90],
     [t0+1.36,P[0]+4.3,P[1]-.25*z,-90-35*z],[t0+2,P[0]+4.2,P[1]+.2*z,z>0?0:180],[t0+2.6,P[0]+5,P[1]+.9*z,90-20*z]],end:t0+2.6})
    tt+=.66
   }
   lastType='carry'
  }else if(['pass','through','cross','onetwo'].includes(s.do)){
   const to=s.to,z=sgn(bp[1]),known=actors.has(to)
   if(s.do==='pass'){
    const sp=styleProps(s,cur),air=next?.style==='volley'
    const T0=known?where(to,t+1):s.style==='cutback'?[bp[0]-1.8,bp[1]-z*Math.max(4.5,Math.abs(bp[1])+.5)]:[bp[0]+7,bp[1]-z*(air?3.5:5.5)]
    const target=known?[T0[0]+1.2,T0[1]]:T0
    const {tp,kick,T}=deliver(owner,to,target,air?'loft':'pass',11*(sp.power||1),'control',sp.bend,undefined,sp)
    arrive(to,tp,known?T0:[target[0]+.6,target[1]-.6*z],hd(bp[0]-target[0],bp[1]-target[1]))
    key(to,tp+T,target[0],target[1],hd(target[0]-bp[0]+4,target[1]-bp[1]))
    if(!next?.first)touch(tp+T,to,'control');afterPass(owner,tp,T,kick)
    notes.push({t:tp-.35,label:label(owner)+(s.style==='cutback'?' cutback ke ':' umpan ke ')+to},{t:tp+T-.15,label:label(to)+(next?.first?' langsung':' kontrol')})
    t=tp+T;bp=target;owner=to;lastType=next?.first?'first':'control'
   }else if(s.do==='through'){
    // The runner starts level and attacks the space behind the line.
    const sp=styleProps(s,cur)
    const S=known?where(to,t+.62):[bp[0]+.8,bp[1]-z*6],target=[S[0]+9,S[1]*.62]
    const {tp,kick,T:Tb}=deliver(owner,to,target,'pass',13,'control',sp.bend,undefined,sp)
    const T=Math.max(Tb,dist(S,target)/5.4),hr=hd(target[0]-S[0],target[1]-S[1])
    arrive(to,tp,S,hr)
    // Mid-run keys keep the sprint at an even pace instead of an eased spike.
    for(const u of [.33,.66])key(to,tp+T*u,S[0]+(target[0]-S[0])*u,S[1]+(target[1]-S[1])*u,hr)
    key(to,tp+T,target[0],target[1],hd(target[0]-S[0],target[1]-S[1]))
    if(!next?.first)touch(tp+T,to,'control');afterPass(owner,tp,T,kick)
    notes.push({t:tp-.4,label:'Umpan terobosan ke '+to},{t:tp+T-.15,label:label(to)+' lolos'})
    t=tp+T;bp=target;owner=to;lastType=next?.first?'first':'control'
   }else if(s.do==='cross'){
    const sp=styleProps(s,cur)
    const target=[bp[0]+9,bp[1]-z*Math.max(5.5,Math.abs(bp[1])+1)]
    const header=next?.do==='header',first=!!next?.first
    const {tp,kick,T}=deliver(owner,to,target,'loft',14,header?'header':'control',sp.bend||.3*z,undefined,sp)
    const S=known?where(to,tp):[target[0]-3.2,target[1]+1.4*z]
    arrive(to,tp,S,hd(target[0]-S[0],target[1]-S[1]))
    key(to,tp+T,target[0],target[1],header?hd(bp[0]-target[0],bp[1]-target[1])*.4+90*.6:90)
    if(!first)touch(tp+T,to,header?'header':'control')
    afterPass(owner,tp,T,kick)
    notes.push({t:tp-.4,label:'Crossing ke '+to})
    t=tp+T;bp=target;owner=to;lastType=header?'header':first?'first':'control'
   }else{
    // One-two: the partner returns the ball first time into the passer's run.
    const me=owner,W=known?where(to,t+.6):[bp[0]+4.6,bp[1]-z*3]
    const {tp,kick,T:T1}=deliver(me,to,W,'pass',11,'pass')
    arrive(to,tp,[W[0]+.4,W[1]-.3*z],hd(bp[0]-W[0],bp[1]-W[1]))
    key(to,tp+T1,W[0],W[1],hd(1,z*.8))
    touch(tp+T1,to,'pass')
    const R=[bp[0]+7.5,bp[1]+.4*z]
    const M=[kick[0]+Math.min(2.4,T1*4.2),kick[1]],T2=Math.max(.6,dist(W,R)/11,dist(M,R)/5.2)
    key(me,tp+T1,M[0],M[1],90)
    key(me,tp+T1+T2*.5,(M[0]+R[0])/2,(M[1]+R[1])/2,90)
    key(me,tp+T1+T2,R[0],R[1],90)
    touch(tp+T1+T2,me,'control')
    key(to,tp+T1+T2+1,W[0]+2.4,W[1]-z*.6,90)
    notes.push({t:tp-.35,label:'Satu-dua dengan '+to},{t:tp+T1+T2-.15,label:label(me)+' menerima kembali'})
    t=tp+T1+T2;bp=R;lastType='control'
   }
  }else if(s.do==='shot'){
   // Carry the incoming run speed into the set-up touch, then decelerate into the strike.
   const sp=styleProps(s,cur)
   const k=actors.get(owner).keys,a=k.at(-2),b=k.at(-1)
   const v=a?Math.min(6.5,dist([a[1],a[2]],[b[1],b[2]])/Math.max(.1,b[0]-a[0])):2.5
   const isFirst=lastType==='first'||s.first
   let tt=isFirst?t:t+.62
   if(lastType==='control'&&!isFirst){
    const step=Math.max(1.7,Math.min(3.4,v*.62*.75))
    bp=[bp[0]+step,bp[1]-bp[1]*.08];key(owner,tt,bp[0],bp[1],90);touch(tt,owner,'carry',0,cur);tt+=.66
   }
   const z=sgn(bp[1])
   if(!isFirst){
    bp=[bp[0]+Math.max(1.6,Math.min(2.4,v*.4)),bp[1]];key(owner,tt,bp[0],bp[1],90-8*z)
   }
   const shotBend=s.style?sp.bend:-.45*z
   touch(tt,owner,'shot',shotBend,cur,sp);events.push({t:tt+.9,x:bp[0]+9,z:-z*2.2,y:.11,type:'free'})
   key(owner,tt+1.6,bp[0]+3,bp[1]-.4*z,90)
   notes.push({t:tt-.5,label:label(owner)+(s.style?' ('+s.style+')':'')+' menembak'})
   finish={n:owner,t:tt,x:bp[0],style:s.style};t=tt
  }else if(s.do==='header'){
   const e=events.at(-1),z=sgn(bp[1])
   events.push({t:e.t+.9,x:bp[0]+9,z:-z*1.6,y:.11,type:'free'})
   key(s.n,e.t+1.5,bp[0]+1.4,bp[1],90)
   notes.push({t:e.t-.3,label:label(s.n)+' menyundul'})
   finish={n:s.n,t:e.t,x:bp[0],header:true}
  }
 }
 // Finishes happen inside the box: translate the whole chain to shooting range.
 const shift=finish?(finish.header?10.2:8.6)-finish.x:0
 const duration=(finish?finish.t+1.6:t+1.4)
 for(const a of actors.values()){for(const k of a.keys)k[1]+=shift;const l=a.keys.at(-1);if(l[0]<duration)a.keys.push([duration,l[1]+.6,l[2],l[3]])}
 for(const e of events)if(e.type==='free')e.x+=shift
 for(const b of beats)for(const k of b.keys)k[1]+=shift
 // Defenders: scripted while beaten, then a steering pass. Ball position is
 // approximated by the owner at each touch, linearly in between.
 const touches=events.filter(e=>e.n).map(e=>({t:e.t,p:where(e.n,e.t)}))
 const ballAt=tt=>{
  if(tt<=touches[0].t)return touches[0].p
  for(let i=1;i<touches.length;i++)if(tt<=touches[i].t){
   const a=touches[i-1],b=touches[i],u=(tt-a.t)/(b.t-a.t)
   return [a.p[0]+(b.p[0]-a.p[0])*u,a.p[1]+(b.p[1]-a.p[1])*u]
  }
  return touches.at(-1).p
 }
 const goal=[finish?16:ballAt(duration)[0]+18,0]
 const placed=[]
 const others=(n,tt)=>[...[...actors.values()].filter(a=>!a.red).map(a=>where(a.n,tt)),...placed.filter(p=>p.n!==n).map(p=>p.at(tt))]
 function steer(n,from,start,mode,p0){
  const keys=[],dt=.1
  let p=p0.slice(),h=-90,v=[0,0]
  for(let tt=start;tt<=duration+1e-6;tt+=dt){
   const b=ballAt(tt+.3),g=[goal[0]-b[0],goal[1]-b[1]],gl=Math.hypot(...g)||1
   const gap=mode==='chase'?2.4:4.2
   let target=mode==='chase'?[b[0]-1.2,b[1]+(p[1]>b[1]?1.6:-1.6)]:[b[0]+g[0]/gl*gap,b[1]+g[1]/gl*gap*.6]
   for(const o of others(n,tt)){const d=dist(target,o);if(d<1.6){const k=(1.6-d)/(d||1);target=[target[0]+(target[0]-o[0])*k,target[1]+(target[1]-o[1])*k+.01]}}
   const want=[target[0]-p[0],target[1]-p[1]],wl=Math.hypot(...want),max=mode==='chase'?6.2:5.4
   const sp=Math.min(max,wl*1.6)
   const nv=wl>1e-3?[want[0]/wl*sp,want[1]/wl*sp]:[0,0]
   v=[v[0]+(nv[0]-v[0])*.35,v[1]+(nv[1]-v[1])*.35]
   p=[p[0]+v[0]*dt,p[1]+v[1]*dt]
   for(const o of others(n,tt)){const d=dist(p,o);if(d<1.1){const k=(1.1-d)/(d||1);p=[p[0]+(p[0]-o[0])*k,p[1]+(p[1]-o[1])*k]}}
   const speed=Math.hypot(...v),look=hd(b[0]-p[0],b[1]-p[1])
   h=speed>2.2&&mode==='chase'?hd(...v):look
   if(Math.round((tt-start)/dt)%4===0||tt+dt>duration)keys.push([tt,p[0],p[1],h])
  }
  return keys
 }
 const lin=keys=>tt=>{
  if(tt<=keys[0][0])return [keys[0][1],keys[0][2]]
  for(let i=1;i<keys.length;i++)if(tt<=keys[i][0]){const a=keys[i-1],b=keys[i],u=(tt-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}
  return [keys.at(-1)[1],keys.at(-1)[2]]
 }
 for(const b of beats){
  const tail=steer(b.n,null,b.end+.4,'chase',[b.keys.at(-1)[1],b.keys.at(-1)[2]])
  const keys=[...b.keys,...tail.filter(k=>k[0]>b.end+.35)]
  placed.push({n:b.n,keys,at:lin(keys)})
 }
 const cover=DEFENDER_POOL[beats.length]
 if(cover){
  const b=ballAt(.3),g=[goal[0]-b[0],goal[1]-b[1]],gl=Math.hypot(...g)||1,p0=[b[0]+g[0]/gl*4.2,b[1]+g[1]/gl*2.5]
  const keys=steer(cover,null,0,'cover',p0)
  placed.push({n:cover,keys,at:lin(keys)})
 }
 const players=[...actors.values()].map(a=>({n:a.n,red:false,keys:a.keys}))
 for(const d of placed)players.push({n:d.n,red:true,keys:d.keys})
 notes.sort((a,b)=>a.t-b.t)
 notes[0].t=0
 return {players,events,notes,duration,sequenceFinish:finish}
}

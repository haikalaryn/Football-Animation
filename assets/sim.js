const $=id=>document.getElementById(id)
let clock,marks,match,config,cam,playing=true,t=0,last=0,orbit=0,start=null,zoom=1
$('stage').append(r.domElement)
for(const [id,list] of [['kind',scenarios],['cam',modes]])for(const [key,label] of Object.entries(list))$(id).add(new Option(label,key))
function applyColors(kits={}){
 paintBall(kits)
 for(const a of Object.values(match.cast)){
  const {profile,dress}=a.rig
  const role=profile.number===1?'keeper':a.pl.red?'away':'home'
  dress(kits[role]??(role==='away'?0xff7345:profile.kit),kits,role)
 }
 FootballAvatar.show(match.cast)
}
function setup(input){
 config=input;match=createMatch(config)
 field.position.set(match.plan.center,0,match.plan.lateral)
 clock=timeline(match,config);marks=prepareMarks(match,config)
 $('format').selectedIndex=config.landscape?1:0
 $('graphics').setAttribute('aria-pressed',config.tactical)

 FootballAvatar.show(match.cast);characterButtons()
 applyColors(input.kits)
 $('kind').value=config.kind;$('cam').value=config.camera;$('who').replaceChildren()
 for(const pl of match.plan.players)$('who').add(new Option('#'+pl.n,pl.n))
 if(config.camera==='close'&&!match.cast[config.who]){
  $('error').textContent='Nomor '+config.who+' tidak ada di adegan ini. Kamera mengikuti bola.'
  $('cam').value='ball'
 }
 $('who').value=match.cast[config.who]?String(config.who):'7';$('speed').value=config.rate;$('error').textContent=''
 t=0;orbit=0;zoom=1;resize()
}
// Imported characters belong to a shirt number and survive scene changes.
const chosen=()=>$('scope').value?FootballAvatar.shirts($('scope').value,match.cast):[Number($('who').value)]
function characterButtons(){$('template').hidden=!chosen().some(n=>FootballAvatar.active.has(n))}
async function importCharacter(file){
 const scope=$('scope').value,numbers=chosen()
 $('error').textContent='Memuat '+file.name+' untuk '+(scope||'nomor '+numbers[0])+'…'
 try{
  const notes=await FootballAvatar.load([{scope,numbers,name:file.name,buffer:await file.arrayBuffer()}],match.cast)
  FootballAvatar.show(match.cast);$('error').textContent=notes.join(' ')
 }catch(err){$('error').textContent=err.message}
 characterButtons()
}
$('character').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)importCharacter(file)}
$('import').onclick=()=>$('character').click()
$('scope').onchange=characterButtons
$('template').onclick=()=>{for(const n of chosen())FootballAvatar.remove(n);FootballAvatar.show(match.cast);characterButtons()}
// Characters packed into the page by simulate.cjs --player.
window.charactersReady=(async()=>{
 const nodes=[...document.querySelectorAll('script[data-players]')]
 if(!nodes.length)return
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
 const notes=await FootballAvatar.load(nodes.map(o=>({scope:o.dataset.scope,numbers:o.dataset.players.split(',').filter(Boolean).map(Number),name:o.dataset.name,buffer:bytes(o.textContent)})),match.cast)
 FootballAvatar.show(match.cast);characterButtons()
 const absent=nodes.flatMap(o=>o.dataset.players.split(',').filter(Boolean)).filter(n=>!match.cast[n])
 if(absent.length)notes.push('Nomor '+absent.join(', ')+' tidak tampil di skenario ini.')
 $('error').textContent=notes.join(' ')
})().catch(err=>{$('error').textContent=err.message;return err.message})
function buildCamera(){
 const mode=$('cam').value,who=$('who').value,portrait=!config.landscape
 const {plan,cast}=match,finish=plan.finish,top=mode==='top',lock=mode==='close'||mode==='orbit'
 const follow=lock?who:'ball'
 const lateral=['corner','bicycle'].includes(config.kind)?[]:match.plan.events.filter(e=>e.type==='pass'||e.type==='loft')
 function frame({t,u,focus}){
  if(config.kind==='bicycle'&&mode==='broadcast'){
   const side=config.wing||1
   const cross=smooth(t,1.25,2.54),finish=smooth(t,2.89,3.88)
   const [x,z]=cast[7].at(t)
   const weight=.73*smooth(t,2.02,2.61)*(1-smooth(t,2.79,3.06))
   const aim=[lerp(focus[0],x,weight),lerp(.81+Math.max(0,focus[1]-.5)*.82,1.18,weight),lerp(focus[2],z,weight)]
   const az=side*(-.54-.69*cross+.91*finish)
   const d=(portrait?6.2:7.1)+2.35*sin(pi*cross)-.63*weight+2.88*smooth(t,2.77,3.17)
   const pitch=.46-.052*cross+.028*finish
   return {aim,pos:[aim[0]-cos(az)*d*cos(pitch),aim[1]+d*sin(pitch),aim[2]-sin(az)*d*cos(pitch)]}
  }
  if(config.kind==='bicycle'&&mode==='close'&&who==='7'){
   const h=1.11-.54*smooth(t,3.03,3.64)
   const aim=[focus[0],h,focus[2]]
   return {aim,pos:[focus[0]-1.48,h+2.27,focus[2]+4.92]}
  }
  const shot=finish?smooth(t,finish.at-.42,finish.at+.55):0
  const ballNow=match.ballAt(t)
  let [x,y,z]=focus
  let spread=0
  const opening=plan.events[0]
  if(mode==="broadcast"&&opening?.n&&opening.t>0&&t<opening.t){
   const [px,pz]=cast[opening.n].at(t),w=.74*(1-smooth(t,opening.t-.65,opening.t))
   x=lerp(x,px,w);z=lerp(z,pz,w)
   spread+=Math.hypot(px-ballNow[0],pz-ballNow[2])*.79
  }
  if(mode==='broadcast'){
   for(const e of lateral){
    const k=smooth(t,e.t-1.3,e.t-.5)*(1-smooth(t,e.t-.08,e.t+.55))
    const target=plan.events[plan.events.indexOf(e)+1]
    const runner=cast[target.n].at(t)
    const dx=runner[0]-x,dz=runner[1]-z
    const width=Math.abs(portrait?dz+.2*dx:dx)
    const weight=k*.47
    x+=weight*dx;z+=weight*dz
    spread+=k*Math.min(5.1,width*1.16)
   }
  }
  // Keep the goal in view through the dive. Let a rebound take over gradually.
  if(mode==="broadcast"&&finish?.outcome){
   const dt=t-finish.at,hit=finish.contact-finish.at
   const settle=smooth(dt,-.26,hit+.08)
   const release=smooth(dt,hit+.1,hit+.92)
   const loose=['post','bar','miss','parry'].includes(finish.outcome)
   const hold=settle*(1-(loose?.92:.18)*release)
   x=lerp(x,finish.goalX-1.35,.8*hold)
   z=lerp(z,finish.sign*1.03,.83*hold)
   y=lerp(y,.62,.78*hold)
   if(loose&&finish.outcome!=='miss'){
    const p=cast[1].at(t),w=release*.32
    x+=clamp(p[0]-x,-3,3)*w;z+=clamp(p[1]-z,-3,3)*w
    spread+=release*2.35
   }
   spread+=smooth(dt,-.63,hit)*(portrait?4.65:2.8)*(1-.55*release)
  }
  let d=top?18:(portrait?5.85:6.9)+(mode==='broadcast'?spread:0)+(lock?-.65:0)+shot*2.38
  const overlap=config.kind==='overlap'&&mode==='broadcast'
  const bearing=config.kind==='corner'?-1.28*(config.wing||1)*(1-smooth(t,2,3.6)):overlap?(-.11+.29*smooth(t,.66,2.18)-.69*smooth(t,2.81,4.67)+.46*smooth(t,5.28,6.57))*(config.wing||1):-.21+.16*shot
  const az=mode==='orbit'?u*2*pi:portrait?bearing:-1.48
  const tilt=top?1.41:portrait?.46-.13*shot:.39
  const advance=config.kind==='corner'?0:lock?.24:top?1:portrait?.79:.28
  const aim=[x+advance,lock?.9:.73+Math.max(0,y-.38)*.77,z]
  if(!lock){
   aim[0]=clamp(aim[0],ballNow[0]-(mode==="broadcast"&&finish?.outcome?3.6:1.1),ballNow[0]+1.62)
   aim[2]=clamp(aim[2],ballNow[2]-2.91,ballNow[2]+2.91)
  }
  // On a miss keep the camera on the pitch instead of flying through the net.
  if(mode==='broadcast'&&finish?.outcome==='miss'&&t>finish.contact){
   const past=Math.max(0,ballNow[0]-finish.goalX)
   const pan=1-Math.exp(-past/6)
   aim[0]=lerp(aim[0],finish.goalX+3*pan,pan)
   aim[2]=lerp(aim[2],ballNow[2]*.55,pan)
   aim[1]+=pan*1.15
   d+=pan*2.5
  }
  // Fit the ball and both ends of the passing lane inside the portrait safe area.
  if(!lock){
   const fit=(px,py,pz,pad)=>{
    const dx=px-aim[0],dz=pz-aim[2],dy=py-aim[1]
    const forward=cos(az)*dx+sin(az)*dz
    const depth=forward*cos(tilt)-dy*sin(tilt)
    const w=Math.abs(-sin(az)*dx+cos(az)*dz)+pad
    const height=Math.abs(forward*sin(tilt)+dy*cos(tilt))+pad
    return Math.max(w/camera.aspect,height)/Math.tan((portrait?43:34)*pi/360)/.91-depth
   }
   d=Math.max(d,fit(...ballNow,.42))
   if(mode==='broadcast')for(const e of lateral){
    const k=smooth(t,e.t-1.18,e.t-.35)*(1-smooth(t,e.t-.06,e.t+.57))
    for(const n of [e.n,plan.events[plan.events.indexOf(e)+1].n]){
     const [px,pz]=cast[n].at(t)
     d=lerp(d,Math.max(d,Math.min(14,Math.max(fit(px,1.72,pz,.27),fit(px,.14,pz,.27)))),k)
    }
   }
  }
  return {aim,pos:[aim[0]-cos(az)*d*cos(tilt),aim[1]+d*sin(tilt),aim[2]-sin(az)*d*cos(tilt)]}
 }
 cam=broadcastCamera([{name:mode,at:0,follow,filter:lock?.16:.22,lead:.034,
 pos:s=>frame(s).pos,aim:s=>frame(s).aim,fov:portrait?43:34}],match.duration,match)
 // Smooth lens travel separately from pan so the pass never snaps the zoom.
 const raw=cam,frames=[],total=Math.ceil(match.duration*HZ),radius=19
 for(let i=0;i<total;i++){
  const shot=raw.at(i/HZ),target=v3(...shot.tgt),delta=v3(...shot.pos).sub(target)
  let length=0
  for(let j=-radius;j<=radius;j++){
   const s=raw.at((i+j)/HZ)
   length+=v3(...s.pos).distanceTo(v3(...s.tgt))*(radius+1-Math.abs(j))/(radius+1)**2
  }
  frames.push({...shot,pos:target.add(delta.setLength(length)).toArray()})
 }
 cam={at:time=>frames[clamp(Math.round(time*HZ),0,total-1)]}

}
function resize(){
 const aspect=config?.landscape?16/9:9/16
 const h=Math.min($('stage').clientHeight,$('stage').clientWidth/aspect)
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(Math.round(h*aspect),Math.round(h));camera.aspect=aspect
 if(match)buildCamera()
}
function renderAt(time,replay=false){
 match.sample(time);marks(time)
 if(replay)board.visible=false
 const shot=replayView(time,replay)||cam.at(time),target=v3(...shot.tgt)
 const shift=v3(...shot.pos).sub(target).applyAxisAngle(v3(0,1,0),orbit).multiplyScalar(zoom)
 camera.position.copy(target).add(shift);camera.fov=shot.fov;camera.updateProjectionMatrix();camera.lookAt(target)
 const anchor=[ball.position.x,ball.position.z]
 sun.position.set(4+anchor[0],6,3+anchor[1]);sun.target.position.set(anchor[0],0,anchor[1]);sun.target.updateMatrixWorld()
 updateStadium();r.render(scene,camera)
 $('tag').textContent=replay?'Tayang ulang  ·  0,44×':match.plan.notes.filter(n=>n.t<=time).at(-1).label
}
function setPlay(flag){playing=flag;$('play').textContent=flag?'Jeda':'Putar'}
function loop(ms){
 if(playing)t=(t+clamp((ms-last)/1000,0,.1)*Number($('speed').value))%playbackDuration()
 last=ms;renderPlayback(t);$('seek').value=t/playbackDuration()*10000
 $('time').textContent=t.toFixed(2)+' / '+playbackDuration().toFixed(2)
 if(!window.manual)requestAnimationFrame(loop)
}
$('kind').onchange=e=>{setup({...config,who:Number($('who').value),kind:e.target.value,camera:$('cam').value});$('prompt').value='';setPlay(true)}
$('format').onchange=()=>{config.landscape=$('format').selectedIndex===1;resize()}
$('graphics').onclick=()=>{
 const now=clock.at(Math.min(t,clock.duration))
 config.tactical=!config.tactical;clock=timeline(match,config)
 t=now;while(clock.at(t)<now-.001)t+=.001
 $('graphics').setAttribute('aria-pressed',config.tactical)
}
$('replay').onchange=()=>{if(t>=playbackDuration())t=0}
$('cam').onchange=()=>{orbit=0;zoom=1;buildCamera();$('replay').onchange()}
$('who').onchange=()=>{$('cam').value='close';buildCamera();characterButtons()}
$('play').onclick=()=>setPlay(!playing)
$('restart').onclick=()=>{t=0;setPlay(true)}
$('seek').oninput=e=>{setPlay(false);t=playbackDuration()*e.target.value/10000}
$('form').onsubmit=e=>{e.preventDefault();try{const input=canonicalPrompt($('prompt').value.replace(/^\s*\/football-animation\b/i,'')),colors=readKits(input)
 const stripped=input.replace(/^\s*\/football-animation\b/i,'').trim()
 if(/^(reset warna|reset colou?rs|reset jersey|reset kit)$/i.test(stripped)){
  config.kits={};applyColors();$('error').textContent='';return
 }
 let next
 if(Object.keys(colors).length&&!unsupported(stripped.toLowerCase())&&!/overlap|press|drib|terima|nembak|tembak|sundul|crossing|terobosan|satu.dua|lewati|nomor \d|lawan [12]|[123]v|counter|balik|build|umpan|pojok|inverted|saling|rebut|duel|shield|highlight|ikuti|kamera|landscape|portrait|16:9|9:16/i.test(stripped)){
  if('plain' in colors)for(const role of ['home','away','keeper'])delete config.kits[role+'.plain']
  Object.assign(config.kits,colors);applyColors(config.kits);$('error').textContent='';return
 }else next=parsePrompt($('prompt').value)
 next.kits={...config.kits,...next.kits};setup(next);setPlay(true)}catch(err){$('error').textContent=err.message}}
r.domElement.onpointerdown=e=>{start=e.clientX;r.domElement.setPointerCapture(e.pointerId)}
r.domElement.onpointermove=e=>{if(start!==null){orbit-=(e.clientX-start)*.009;start=e.clientX}}
r.domElement.onlostpointercapture=()=>start=null
r.domElement.onwheel=e=>zoom=clamp(zoom*Math.exp(e.deltaY*.001),.53,2)
onkeydown=e=>{
 if(e.target.tagName==='INPUT'&&e.target.type==='text')return
 if(e.code==='Space'){e.preventDefault();setPlay(!playing)}
 if(e.key==='.'||e.key===','){setPlay(false);t=clamp(t+(e.key==='.'?1:-1)/60,0,playbackDuration())}
}
onresize=resize;resize();setup(initialConfig);$('prompt').value=initialConfig.prompt
new ResizeObserver(()=>{if(!window.exporting)resize()}).observe($('stage'))
requestAnimationFrame(loop)

// A second camera is sampled from the same match, including the exact rebound.
function replayView(time,replay){
 const F=match.plan.finish
 if(!F||$('cam').value!=='broadcast')return null
 const shot=match.plan.events.find(e=>e.t===F.at&&e.n)
 const hit=F.contact??F.impact,side=F.sign
 const [x,z,h]=match.cast[shot.n].at(time)
 const portrait=!config.landscape
 if(!replay){
  if(time<hit+.86||!['goal','miss'].includes(F.outcome))return null
  const span=portrait?4.9:5.3
  return {tgt:[x,1.08,z],pos:[x+span*.82,1.38,z-side*span*.6],fov:portrait?39:33}
 }
 // Start at the striking foot, then cut to a low angle on the goalkeeper.
 const b=match.ballAt(time),u=smooth(time,F.at-.035,F.at+.12)
 if(time<F.at+.105){
  const aim=[lerp(x,b[0],.28+.37*u),shot.type==='header'?1.35:.86,lerp(z,b[2],.3+.38*u)]
  const aerial=shot.type==='header'||shot.type==='bicycle'
  const az=match.cast[shot.n].at(F.at)[2]+(aerial?-1:side)*1.22
  const approach=aerial?1-smooth(time,F.at-.37,F.at):0
  const d=(portrait?5.85:6.2)+approach*5.3
  if(aerial){
   aim[0]=lerp(aim[0],b[0],approach*.73)
   aim[2]=lerp(aim[2],b[2],approach*.73)
   aim[1]=lerp(aim[1],b[1],approach*.52)
  }
  return {tgt:aim,pos:[aim[0]-sin(az)*d,2.15,aim[2]-cos(az)*d],fov:portrait?43:34}
 }
 const centre=match.ballAt(hit)
 const pull=lerp(.27,.62,smooth(time,hit-.24,hit))*(1-.67*smooth(time,hit+.08,hit+.47))
 const tx=lerp(b[0],centre[0]-.42,pull),tz=lerp(b[2],centre[2]*.76,pull)
 const y=lerp(1,clamp(b[1],.55,3.8),.69)
 const d=(portrait?8.25:8.9)+Math.max(0,centre[0]-b[0])*.66
 return {tgt:[tx,y,tz],pos:[tx-d*.94,1.58+Math.max(0,hit-time)*2.4,tz+side*d*.25],fov:portrait?43:35}
}
function replayLength(){
 const f=match.plan.finish
 return f&&$('replay').checked&&$('cam').value==='broadcast'?((f.contact??f.impact)-f.at+.85)/.44:0
}
function playbackDuration(){return clock.duration+replayLength()}
function renderPlayback(s){
 const replay=s>=clock.duration&&replayLength()>0
 const time=replay?Math.max(0,match.plan.finish.at-.37+(s-clock.duration)*.44):clock.at(Math.min(clock.duration,s))
 renderAt(time,replay)
 return time
}

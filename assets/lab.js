const $=id=>document.getElementById(id),lab=FootballMotion
const actors=squad.map(lab.bind),names=Object.keys(lab.clips)
let action='dribble',t=0,playing=true,auto=true,last=0,yaw=-1.16,held=null
$('stage').append(r.domElement)
actors.forEach((a,i)=>$('cast').add(new Option('№ '+a.profile.number,i)))
function selectClip(id){
 action=id;t=0
 $('tag').textContent=lab.clips[id][0]
 for(const b of $('actions').children)b.classList.toggle('active',b.dataset.id===id)
 $('auto').classList.toggle('active',auto)
}
function play(flag){playing=flag;$('play').textContent=flag?'Jeda':'Putar'}
for(const id of names){
 const btn=document.createElement('button')
 btn.textContent=lab.clips[id][0];btn.dataset.id=id
 btn.onclick=()=>{auto=false;selectClip(id);play(true)}
 $('actions').append(btn)
}
function resize(){
 const w=innerWidth,h=Math.max(100,innerHeight-document.querySelector('header').offsetHeight-document.querySelector('footer').offsetHeight)
 r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()
}
function renderPose(id,time,angle=yaw,feet=false,index=+$('cast').value){
 const a=actors[index]
 for(const x of actors)x.player.visible=x===a
 for(const glove of a.gloves)glove.visible=id==='keeper'||a.profile.number===1
 const p=lab.sample(a,id,time)
 ball.visible=!!p.ball
 if(p.ball){ball.position.set(...p.ball);ball.rotation.x=p.ball[2]/.11}
 const z=p.z+(feet?.17:.215),h=feet?.42:.97*a.profile.height
 const d=feet?2.48:Math.max(4.42,3.44/camera.aspect)
 camera.position.set(d*.94*sin(angle),h+.341*d,z+d*.94*cos(angle))
 camera.lookAt(0,h,z)
 sun.position.z=3+p.z;sun.target.position.z=p.z;sun.target.updateMatrixWorld()
 r.render(scene,camera)
 return p
}
function loop(ms){
 const dt=Math.min(.12,(ms-last)/1000);last=ms
 if(playing)t+=dt*Number($('rate').value)
 if(t>=lab.clips[action][1]&&playing){
 const extra=t-lab.clips[action][1]
 if(auto)selectClip(names[(names.indexOf(action)+1)%names.length])
 t=extra
 }
 const length=lab.clips[action][1]
 $('seek').value=t/length*1000;$('clock').textContent=t.toFixed(2)+' / '+length.toFixed(2)
 renderPose(action,t,yaw,$('angle').selectedIndex===4)
 if(!window.manual)requestAnimationFrame(loop)
}
$('play').onclick=()=>play(!playing)
$('auto').onclick=()=>{auto=!auto;$('auto').classList.toggle('active',auto);play(true)}
$('repeat').onclick=()=>{t=0;play(true)}
$('seek').oninput=e=>{play(false);t=e.target.value*lab.clips[action][1]/1000}
$('angle').onchange=e=>yaw=Number(e.target.value)
r.domElement.onpointerdown=e=>{held=e.clientX;r.domElement.setPointerCapture(e.pointerId)}
r.domElement.onpointermove=e=>{if(held!==null){yaw+=(e.clientX-held)*.009;held=e.clientX}}
r.domElement.onlostpointercapture=()=>held=null
onkeydown=e=>{
 if(e.code==='Space'){e.preventDefault();play(!playing)}
 if(e.key==='.'||e.key===','){play(false);t=Math.max(0,Math.min(lab.clips[action][1],t+(e.key==='.'?1:-1)/60))}
}
onresize=resize;resize();selectClip(action);requestAnimationFrame(loop)

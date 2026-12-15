let selected=0,mode=0,yaw=0,paused=false,time=0,prev=0,drag
const count=squad.length
function resize(){
 camera.aspect=innerWidth/innerHeight;r.setPixelRatio(Math.min(1.6,devicePixelRatio));r.setSize(innerWidth,innerHeight)
 camera.updateProjectionMatrix()
}
resize();onresize=resize
function draw(t){
 const a=camera.aspect,team=mode===3,group=mode===0
 const h=[1.28,.86,1.59,1][mode]*(team?1:roster[selected].height)
 const d=team?Math.max(5.6,(count*.8+.38)/(.51*a)):group?Math.max(2.88,Math.min(4.5,4.52/a)):mode===1?Math.max(4.8,1.65/a):Math.max(1.78,.72/a)
 squad.forEach((o,i)=>{
 const delta=(i-selected+count+Math.floor(count/2))%count-Math.floor(count/2)
 const offset=team?i-(count-1)/2:delta
 o.player.visible=team||delta===0||(group&&Math.abs(delta)<=Math.max(0,Math.floor((d*a*.26-.34)/.8)))
 o.player.position.set(offset*.8,0,group?-.13*Math.abs(delta):0)
 o.player.rotation.y=(team?-.045*offset:group?-.087*delta:0)+yaw
 idle(o,t);scan(o,t)
 })
 ball.visible=mode===1||team
 camera.position.set(0,h+d*.335,d*.942)
 camera.lookAt(0,h,0);r.render(scene,camera)
}
function frame(ms){if(!paused)time+=Math.min(.05,(ms-prev)/1000);prev=ms;draw(time);requestAnimationFrame(frame)}
function choose(step){selected=(selected+step+count)%count;if(mode===3)mode=0}
onpointerdown=e=>drag=e.clientX
onpointerup=onpointercancel=()=>drag=undefined
onpointermove=e=>{if(drag!==undefined){yaw+=(e.clientX-drag)*.009;drag=e.clientX}}
onwheel=e=>mode=e.deltaY<0?2:1
ondblclick=()=>mode=mode===2?0:2
onkeydown=e=>{
 if(e.code==='Space')paused=!paused
 if(e.key==='ArrowRight')choose(1)
 if(e.key==='ArrowLeft')choose(-1)
 if(/^[1-4]$/.test(e.key)){mode=Number(e.key)-1;yaw=0}
}
document.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
 if(i===0||i===5)choose(i===0?-1:1)
 else {mode=i-1;yaw=0}
 btn.blur()
})
draw(0);requestAnimationFrame(frame)

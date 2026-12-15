const fs=require('fs'),puppeteer=require('puppeteer-core'),path=require('path')
;(async()=>{
const browser=await puppeteer.launch({executablePath:require('./browser.cjs').chrome,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage();p.on('pageerror',console.error)
 await p.evaluateOnNewDocument(()=>window.manual=true)
 await p.goto(require('url').pathToFileURL(path.resolve('motion.html')).href)
 await p.waitForFunction('typeof actors!=="undefined"')
 const result=await p.evaluate(()=>{
 const issues=[],metrics={}
 for(const a of actors)for(const id of names){
 let peak=0,err=0,min=10,lastZ=null,plant=null
 for(let f=0;f<lab.clips[id][1]*60;f++){
 const time=f/60,b=lab.sample(a,id,time)
 a.player.updateMatrixWorld()
 for(const [i,l] of a.legs.entries()){
 const v=l.boot.getWorldPosition(new T.Vector3())
 if(!Number.isFinite(v.y)||v.y<.04)issues.push([id,time,v.y])
 if(a!==actors[0])continue
 const target=new T.Vector3(...b.feet[i].slice(0,3)).applyMatrix4(a.player.matrixWorld)
 err=Math.max(err,target.distanceTo(v))
 if(i===0){
 if(['walk','jog','sprint','dribble'].includes(id)){
 const onGround=Math.abs(b.feet[i][1]-.079)<1e-6
 if(onGround&&plant&&v.distanceTo(plant)>.00001)issues.push([id,time,'sliding'])
 plant=onGround?v.clone():null
 }
 if(lastZ!=null)peak=Math.max(peak,Math.abs(v.z-lastZ)*60)
 lastZ=v.z
 if(b.ball){
 const pt=l.boot.worldToLocal(new T.Vector3(...b.ball))
 const gap=pt.distanceTo(new T.Vector3(Math.max(-.055,Math.min(.055,pt.x)),Math.max(-.065,Math.min(-.015,pt.y)),Math.max(-.07,Math.min(.21,pt.z))))-.11
 min=Math.min(min,gap)
 }
 }
 }
 }
 if(a===actors[0]&&err>.001)issues.push([id,'ankle reach',err])
 if(a===actors[0]&&['pass','strike','dribble','tackle'].includes(id)&&Math.abs(min)>.03)issues.push([id,'boot gap',min])
 if(a===actors[0])metrics[id]=[peak,err,min].map(x=>+x.toFixed(4))
 }
 return {issues:issues.slice(0,5),metrics}
 })
 console.log(result)
 if(result.issues.length)throw Error('Invalid pose')
 await p.setViewport({width:390,height:760})
 await p.click('[data-id="strike"]')
 await p.click('#play')
 await p.keyboard.press('.')
 const ok=await p.evaluate(()=>!playing&&t>0&&action==='strike'&&document.body.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight+1)
 if(!ok)throw Error('Mobile layout or playback controls')
 if(process.argv.includes('--sheet')){
 const data=await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1120;c.height=9*158
 const ctx=c.getContext('2d');r.shadowMap.enabled=false;r.setSize(160,158);camera.aspect=160/158;camera.updateProjectionMatrix()
 names.slice(0,9).forEach((id,i)=>{
 for(let j=0;j<7;j++){
 const time=i<4?[.68,1.06,.74,.52][i]*j/7:i===4?j*.34:i===8?j*.31:[.25,.51,.65,.76,.85,.99,1.38][j]
 renderPose(id,time,i===8?-.63:-1.48)
 ctx.drawImage(r.domElement,j*160,i*158)
 }
 })
 return c.toDataURL('image/jpeg',.92)
 })
 fs.writeFileSync(path.join(require('os').tmpdir(),'lab.jpg'),Buffer.from(data.split(',')[1],'base64'))
 }
}finally{await browser.close()}
})()

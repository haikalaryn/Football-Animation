const fs=require('fs'),path=require('path'),puppeteer=require('puppeteer-core'),{spawn}=require('child_process')
;(async()=>{
const chrome=await puppeteer.launch({executablePath:require('./browser.cjs').chrome,args:['--enable-unsafe-swiftshader']})
try{
const p=await chrome.newPage();await p.evaluateOnNewDocument(()=>window.manual=true)
await p.goto(require('url').pathToFileURL(path.resolve('motion.html')).href)
await p.evaluate(()=>{r.setSize(864,540);camera.aspect=1.6;camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null})
const ff=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-f','image2pipe','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','football-animation.mp4'],{stdio:['pipe','inherit','inherit']})
const exit=new Promise(ok=>ff.on('exit',ok))
for(const [id,len,angle,actor,rate=1,start=0] of [
 ['dribble',2.72,-1.12,0],['walk',2.12,-1.45,1],['jog',2.22,-1.38,2],['sprint',2.08,-1.5,4],
 ['pass',1.8,-1.2,0],['strike',2.65,-1.47,0,.55,.12],['tackle',1.85,-.94,1],['turn',2.4,-.42,2],['keeper',2.35,-.68,3]
]){
 for(let f=0;f<Math.round(len*30);f++){
 const data=await p.evaluate((id,t,angle,actor)=>{
 renderPose(id,t,angle,false,actor)
 return r.domElement.toDataURL('image/jpeg',.96).split(',')[1]
 },id,start+f/30*rate,angle,actor)
 if(!ff.stdin.write(Buffer.from(data,'base64')))await new Promise(ok=>ff.stdin.once('drain',ok))
 }
 console.log(id)
}
ff.stdin.end();if(await exit)throw Error('Encoder failed')
}finally{await chrome.close()}
})()

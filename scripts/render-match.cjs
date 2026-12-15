const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {readConfig,readCharacters}=require('./config.cjs')
const out=process.argv[2]||'portrait.mp4'
const {list:characters,rest}=readCharacters(process.argv.slice(3))
const list=[readConfig(rest)]
require('./browser.cjs')(async p=>{
 const fps=60
 await p.evaluate(()=>{window.exporting=true;
 
 sun.shadow.mapSize.set(1536,1536);sun.shadow.map?.dispose();sun.shadow.map=null
 })
 for(const c of characters){
  const notes=await p.evaluate(async c=>FootballAvatar.load([{...c,buffer:Uint8Array.from(atob(c.data),x=>x.charCodeAt(0)).buffer}]),c)
  for(const note of notes)console.warn(note)
 }
 const absent=await p.evaluate(item=>{setup(item);return [...FootballAvatar.active.keys()].filter(n=>!match.cast[n])},list[0])
 if(absent.length)throw Error('Nomor '+absent.join(', ')+' tidak tampil di skenario ini. Pilih nomor lain untuk --player.')
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']})
 const exit=once(ff,'exit')
 try{
 for(const item of list){
 const duration=await p.evaluate(item=>{setup(item);r.setPixelRatio(1);r.setSize(item.landscape?1920:1080,item.landscape?1080:1920,false);return playbackDuration()},item)
 for(let f=0;f<Math.round(duration*fps/item.rate);f++){
 const jpeg=await p.evaluate(s=>{
  const time=renderPlayback(s),F=match.plan.finish,canvas=r.domElement
  // Integrate two closely spaced shutter samples only during rapid movement.
  if(F&&s<clock.duration&&time>F.at-.15&&time<(F.contact??F.impact)+.12){
   const film=window.film??=document.createElement('canvas')
   if(film.width!==canvas.width||film.height!==canvas.height){film.width=canvas.width;film.height=canvas.height}
   const ctx=film.getContext('2d')
   ctx.globalAlpha=1;ctx.drawImage(canvas,0,0)
   renderPlayback(s+.004);ctx.globalAlpha=.42;ctx.drawImage(canvas,0,0)
   return film.toDataURL('image/jpeg',.96).split(',')[1]
  }
  return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 },f*item.rate/fps)
 if(!ff.stdin.write(Buffer.from(jpeg,'base64')))await once(ff.stdin,'drain')
 }
 console.log(item.kind,duration)
 }
 }finally{ff.stdin.end()}
 if((await exit)[0])throw Error('FFmpeg error')
})

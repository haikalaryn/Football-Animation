const path=require('path'),fs=require('fs'),puppeteer=require('puppeteer-core')
const chrome=process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)
async function run(callback){
 if(!chrome)throw Error('Chrome tidak ditemukan. Isi CHROME_PATH dengan lokasi Chrome, Chromium atau Edge.')
 if(!fs.existsSync('simulation.html'))throw Error('simulation.html tidak ada di folder ini. Jalankan dulu: node scripts/simulate.cjs')
 const b=await puppeteer.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage(),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 await p.evaluateOnNewDocument(()=>window.manual=true)
 await p.setViewport({width:1024,height:750})
 await p.goto(require('url').pathToFileURL(path.resolve('simulation.html')).href)
 if(errors.length)throw Error(errors.join())
 await callback(p)
 if(errors.length)throw Error(errors.join())
 }finally{await b.close()}
}
module.exports=run
module.exports.chrome=chrome


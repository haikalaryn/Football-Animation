const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8')
const input=process.argv[3]
const profiles=input?JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'')):[]
if(input){
 if(!Array.isArray(profiles)||profiles.length<1||profiles.length>22)throw Error('Use 1 to 22 players')
 const ids=new Set()
 for(const o of profiles){
 if(!Number.isInteger(o.number)||o.number<1||o.number>99||ids.has(o.number))throw Error('Use unique numbers 1-99')
 ids.add(o.number)
 for(const key of Object.keys(o)){
 const value=o[key]
 if(key==='number')continue
 if(key==='style'&&['curls','afro','sweep','shaved','bun','crop'].includes(value))continue
 if(key==='beard'&&typeof value==='boolean')continue
 if(['height','build','face'].includes(key)&&Number.isFinite(value)&&value>=.9&&value<=1.12)continue
 if(['kit','hair','skin'].includes(key)&&typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)){o[key]=parseInt(value.slice(1),16);continue}
 throw Error('Invalid player property: '+key)
 }
 }
}
const source=['three.min.js','roster.js','players.js','motion.js','view.js'].map(f=>'<script>'+read(f)+(f==='roster.js'&&input?'\nconfigure('+JSON.stringify(profiles)+');':'')+'</script>').join('\n')
fs.writeFileSync(process.argv[2]||'index.html',`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Football Animation · Skuad</title>
<style>body{margin:0;overflow:hidden;touch-action:none}canvas{cursor:grab}nav{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);display:flex;background:#102337eb;border-radius:24px;padding:4px}button{font:600 clamp(11px,2.6vw,14px) system-ui;color:white;background:none;border:0;cursor:pointer;white-space:nowrap;padding:7px clamp(6px,1.6vw,15px);border-radius:20px}button:hover,button:focus{background:#226656}</style><body>
<nav><button aria-label="Sebelumnya">‹</button><button>Grup</button><button>Badan</button><button>Wajah</button><button>Tim</button><button aria-label="Berikutnya">›</button></nav>
<!--${read('THREE-LICENSE.txt')}-->${source}</body></html>`)

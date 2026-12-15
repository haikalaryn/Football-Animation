const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../assets',f),'utf8')
const {readConfig}=require('./config.cjs')
const initial=JSON.stringify(readConfig(process.argv.slice(3))).replace(/</g,'\\u003c')
const files=['three.min.js','roster.js','players.js','stadium.js','motion.js','terms.js','plans.js','sequence.js','custom.js','outcome.js','stage.js','bicycle.js','behaviour.js','match.js','annotations.js','camera.js','prompt.js','sim.js']
fs.writeFileSync(process.argv[2]||'simulation.html',read('sim.html')+'<!--'+read('THREE-LICENSE.txt')+'--><script>const initialConfig='+initial+'</script>'+files.map(f=>'<script>'+read(f)+'</script>').join('\n')+'</body></html>')

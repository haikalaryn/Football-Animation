const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../assets',f),'utf8')
const {readConfig,readCharacters}=require('./config.cjs')
const {list,rest}=readCharacters(process.argv.slice(3))
const initial=JSON.stringify(readConfig(rest)).replace(/</g,'\\u003c')
const files=['three.min.js','roster.js','players.js','stadium.js','motion.js','terms.js','plans.js','sequence.js','custom.js','outcome.js','stage.js','bicycle.js','behaviour.js','match.js','loaders.js','avatar.js','annotations.js','camera.js','language.js','prompt.js','sim.js']
fs.writeFileSync(process.argv[2]||'simulation.html',read('sim.html')+'<!--'+read('THREE-LICENSE.txt')+'\n'+read('FFLATE-LICENSE.txt')+'-->'+list.map(c=>'<script type="text/plain" data-scope="'+c.scope+'" data-players="'+c.numbers+'" data-name="'+c.name.replace(/[&"<]/g,'_')+'">'+c.data+'</script>').join('')+'<script>const initialConfig='+initial+'</script>'+files.map(f=>'<script>'+read(f)+'</script>').join('\n')+'</body></html>')

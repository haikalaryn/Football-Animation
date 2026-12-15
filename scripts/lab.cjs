const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'../assets',f),'utf8')
const scripts=['three.min.js','roster.js','players.js','motion.js','lab.js']
fs.writeFileSync(process.argv[2]||'motion.html',read('lab.html')+'<!--'+read('THREE-LICENSE.txt')+'-->'+scripts.map(f=>'<script>'+read(f)+'</script>').join('\n')+'</body></html>')

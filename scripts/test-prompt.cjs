// Node-only checks for the prompt parser: no browser needed.
const assert=require('node:assert')
const {parsePrompt}=require('../assets/prompt.js')
const ok=[
 ['3 lawan 2 sayap kiri kamera atas','counter'],['perebutan bola pasif','contest'],['saling mengoper','exchange'],['dua lawan satu','escape'],
 ['1 lawan 1','duel'],['overlap highlight nomor 11','overlap'],['bicycle kick crossing dari kanan','bicycle'],['tendangan salto','bicycle'],
 ['sepak pojok disundul keluar','corner'],['tim biru, lawan merah, kiper kuning, 3 lawan 2','counter'],['lindungi bola','shield'],['duel udara','aerial'],
 ['high pressing','high'],['build-up','build'],['',"overlap"],['tim biru','overlap']
]
for(const [p,k] of ok)assert.equal(parsePrompt(p).kind,k,p)
const rejected=['11 lawan 11','3 lawan 2 lalu tendangan salto','serangan balik diakhiri crossing',
 'tendangan bebas melengkung','roulette','5 lawan 5','overlap lalu selebrasi','lemparan ke dalam']
for(const p of rejected)assert.throws(()=>parsePrompt(p),/didukung/,p)
assert.equal(parsePrompt('overlap offside').offside,true)
assert.equal(parsePrompt('overlap tanpa offside').offside,false)
// Action chains
const seq=p=>{const c=parsePrompt(p);assert.equal(c.kind,'sequence',p);return c.steps.map(s=>s.do+':'+s.n+(s.to?'>'+s.to:'')+(s.beat?'x'+s.beat:'')).join(' ')}
assert.equal(seq('nomor 10 menerima bola dari nomor 8, dribel melewati 2 bek, umpan terobosan ke nomor 9, lalu nomor 9 menembak'),'receive:10 dribble:10x2 through:10>9 shot:9')
assert.equal(seq('nomor 7 dribel lalu crossing ke nomor 9, nomor 9 menyundul'),'dribble:7 cross:7>9 header:9')
assert.equal(seq('nomor 10 satu-dua dengan nomor 7 lalu menembak'),'onetwo:10>7 shot:10')
assert.equal(seq('nomor 11 menerima bola, umpan ke nomor 7, nomor 7 umpan ke nomor 9, nomor 9 menembak, tim biru'),'receive:11 pass:11>7 pass:7>9 shot:9')
assert.equal(parsePrompt('nomor 10 dribel lalu umpan ke 9, highlight nomor 9').who,9)
assert.deepEqual(parsePrompt('nomor 10 gocek double touch melewati 1 bek').steps,[{do:'dribble',n:10,beat:1,move:'doubletouch'}])
assert.equal(parsePrompt('dribel').kind,'duel')
assert.deepEqual(parsePrompt('nomor 9 dribel lalu menembak kaki kiri').steps.map(s=>s.foot),[undefined,'left'])
assert.deepEqual(parsePrompt('nomor 9 umpan kaki kanan ke 7 lalu 7 menembak').steps[0].foot,'right')
assert.deepEqual(parsePrompt('nomor 10 kidal, dribel lalu menembak').lefties,[10])
assert.equal(parsePrompt('nomor 9 dribel dari sayap kiri lalu menembak').steps[1].foot,undefined)
assert.equal(parsePrompt('nomor 10 dribel lalu umpan ke 9, tim biru').kits.home,'#184cb9')
for(const [p,msg] of [['nomor 9 menembak lalu dribel',/terakhir/],['nomor 9 dribel lalu nomor 7 menembak',/belum menguasai/],
 ['nomor 10 umpan ke 4 lalu 4 menembak',/tidak bisa dipakai/],['nomor 10 dribel lalu nomor 9 menyundul',/crossing/],
 ['nomor 10 dribel lalu menari, umpan ke 9',/belum dipahami/],['nomor 10 dribel melewati 3 bek lalu menembak',/2 bek/],['nomor 10 umpan lalu menembak',/penerima/]])
 assert.throws(()=>parsePrompt(p),msg,p)
// Custom plans
const {validateCustomPlan,penaltyPlan}=require('../assets/custom.js')
const ex=f=>JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'../assets/examples',f),'utf8'))
assert.deepEqual(ex('penalty.json'),penaltyPlan)
for(const f of ['penalty.json','free-kick.json'])validateCustomPlan(ex(f))
assert.equal(parsePrompt('penalti tim biru').kind,'custom')
const bad=(mut,re)=>{const p=structuredClone(penaltyPlan);mut(p);assert.throws(()=>validateCustomPlan(p),re)}
bad(p=>p.players[0].keys[1][1]=20,/terlalu cepat|luar lapangan/)
bad(p=>p.players[1].n=9,/dua kali/)
bad(p=>p.players[0].n=1,/kiper otomatis/)
bad(p=>p.touches=[[1.62,8,'shot']],/tidak ada/)
bad(p=>p.touches=[[1.62,9,'rabona']],/type/)
bad(p=>p.touches=[[1,9,'carry'],[1.2,9,'shot']],/0.45/)
bad(p=>p.touches=[[1.62,9,'pass']],/shot atau header/)
bad(p=>p.players[0].keys[2][0]=.3,/naik/)
bad(p=>p.touches=[[1.62,9,'shot',0,'tengah']],/kaki/)
bad(p=>p.touches=[[1.3,9,'carry',0,'left'],[1.55,9,'shot',0]],/berganti kaki/)
validateCustomPlan({...structuredClone(penaltyPlan),touches:[[1.62,9,'shot',0,'left']]})
// --plan accepts modifier-only prompts
{const {readConfig}=require('./config.cjs'),file=require('path').join(__dirname,'../assets/examples/rondo-4v1.json')
 const c=readConfig([ '--plan',file,'kamera atas, tim biru']);assert.equal(c.kind,'custom');assert.equal(c.camera,'top');assert.equal(c.kits.home,'#184cb9')}
// Shot outcomes and heights
const shot=p=>{const c=parsePrompt(p);return [c.kind,c.outcome,c.shotHeight].join(' ')}
assert.equal(shot('penalti ditepis kiper'),'custom parry ')
assert.equal(shot('penalti ditangkap kiper, tim biru'),'custom catch ')
assert.equal(shot('3 lawan 2 kena tiang'),'counter post ')
assert.equal(shot('3 lawan 2 melambung'),'counter miss over')
assert.equal(shot('overlap tembakan tinggi'),'overlap  high')
assert.equal(shot('bicycle kick crossing dari kanan kena mistar'),'bicycle bar ')
assert.equal(shot('nomor 9 dribel lalu menembak tinggi 1.6 m, ditepis kiper'),'sequence parry 1.6')
assert.equal(shot('nomor 9 dribel lalu menembak rendah, meleset'),'sequence miss low')
assert.equal(shot('inverted fullback bek masuk tengah'),'invert  ')
assert.equal(shot('high pressing'),'high  ')
assert.throws(()=>parsePrompt('saling oper ditepis'),/diakhiri tembakan/)
assert.throws(()=>parsePrompt('nomor 10 dribel lalu umpan ke 9 ditangkap'),/diakhiri tembakan/)
// Scene scripts compile to valid plans; mistakes get specific messages
{const {compileScript}=require('./compile-plan.cjs')
 const base=()=>({goal:true,ball:10,players:[{n:10,team:'home',start:[0,0]},{n:9,team:'home',start:[6,4]},{n:4,team:'away',start:[4,-3]}],actions:[]})
 const ok=a=>{const s=base();s.actions=a;return compileScript(s)}
 const plan=ok([{who:10,dribble:[3,0],in:1.8},{who:10,pass:9},{at:.5,who:9,run:[9,2],in:2},{who:9,shoot:true}])
 assert.equal(plan.touches.at(-1)[2],'shot');assert.ok(plan.touches.some(t=>t[1]===9&&t[2]==='control'))
 const p9=plan.players.find(p=>p.n===9).keys;assert.ok(p9.length>=4,'mid-run keys')
 assert.equal(ok([{who:10,pass:9},{who:9,shoot:true,first:true}]).touches.filter(t=>t[1]===9).length,1)
 const bad=(a,re,mut)=>{const s=base();s.actions=a;mut?.(s);assert.throws(()=>compileScript(s),re)}
 bad([{who:9,shoot:true}],/tidak menguasai bola/)
 bad([{who:10,pass:9},{who:10,shoot:true}],/menuju nomor 9/)
 bad([{who:10,pass:9},{who:9,header:true}],/crossing/)
 bad([{who:10,shoot:true}],/goal/,s=>s.goal=false)
 bad([{who:9,run:[12,-15],in:1}],/terlalu cepat/)
 bad([{who:9,run:[8,4],in:2},{at:1,who:9,run:[9,4],in:1}],/sudah bergerak/)
 bad([{who:10,fly:true}],/tidak dikenal/)}
// Football terms dictionary, unknown term warnings, and characteristic signature tests.
{
 const {FOOTBALL_TERMS}=require('../assets/terms.js')
 const {strikeArc,shotFlight}=require('../assets/outcome.js')
 // Load sequence.js in Node to verify generated keyframes and touches.
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
 const ctx={Math,Number,Array,Object,Map,Set,Error,console}
 for(const f of ['terms.js','language.js','prompt.js','sequence.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets',f),'utf8'),ctx)
 // 1. Dictionary completeness
 for(const [k,t] of Object.entries(FOOTBALL_TERMS)){
  assert.equal(t.id,k)
  assert.ok(Array.isArray(t.synonyms)&&t.synonyms.length>0,k+' synonyms')
  assert.ok(t.motion&&typeof t.motion.signature==='string'&&t.motion.signature.length>10,k+' signature')
 }
 // 2. Unknown terms must be warned/rejected, never silently ignored
 for(const p of ['penalti zig-zag','3 lawan 2 tornado','nomor 10 dribel lalu menembak zig-zag']){
  assert.throws(()=>parsePrompt(p),/belum dikenal|belum dipahami/,p)
 }
 // 3. All 10+ terms parse cleanly with synonyms and context
 assert.equal(parsePrompt('nomor 10 trivela melewati 1 bek lalu menembak').steps[0].move,'trivela')
 assert.equal(parsePrompt('nomor 7 dribel lalu umpan trivela ke 9, 9 menembak').steps[1].style,'trivela')
 assert.equal(parsePrompt('nomor 10 dribel lalu menembak outside foot').steps[1].style,'trivela')
 assert.equal(parsePrompt('nomor 10 elastico melewati 1 bek').steps[0].move,'elastico')
 assert.equal(parsePrompt('nomor 10 step over melewati 1 bek lalu menembak').steps[0].move,'stepover')
 assert.equal(parsePrompt('nomor 10 cut inside lalu menembak').steps[0].move,'cut_inside')
 assert.equal(parsePrompt('nomor 10 dribel lalu menembak knuckleball').steps[1].style,'knuckleball')
 assert.equal(parsePrompt('nomor 10 dribel lalu menembak melengkung ke pojok kanan atas').shotSide,1)
 assert.equal(parsePrompt('penalti kiri bawah').shotSide,-1)
 assert.equal(parsePrompt('nomor 10 dribel lalu menembak melengkung ke pojok kanan atas').shotHeight,'high')
 assert.equal(parsePrompt('penalti panenka').shotStyle,'panenka')
 assert.equal(parsePrompt('penalti panenka').shotSide,0)
 assert.equal(parsePrompt('nomor 7 dribel lalu rabona ke 9, 9 menembak').steps[1].style,'rabona')
 assert.equal(parsePrompt('nomor 10 dribel lalu menembak chip').steps[1].style,'chip')
 assert.equal(parsePrompt('nomor 7 dribel lalu crossing ke 9, 9 volley').steps[2].style,'volley')
 assert.equal(parsePrompt('nomor 10 dribel lalu cutback ke 9, 9 menembak').steps[1].style,'cutback')
 assert.equal(parsePrompt('nomor 10 umpan ke 9, 9 menembak first time').steps[1].first,true)
 // Everyday wording, shorthand and technique terms on presets
 for(const [p,k] of [['tendangan gunting','bicycle'],['tolong buatkan penalti ditepis kiper','custom'],['3v2 counter attack','counter'],['1v1 dribble','duel'],['3 lawan 2 trivela','counter']])assert.equal(parsePrompt(p).kind,k,p)
 {const c=parsePrompt('nomor 10 trivela lewatin 1 pemain, terus shoot kanan atas tapi ditepis')
  assert.deepEqual([c.steps[0].move,c.steps[1].style,c.shotStyle,c.shotSide,c.shotHeight,c.outcome],['trivela',undefined,undefined,1,'high','parry'])}
 assert.equal(parsePrompt('sepak pojok kanan').shotSide,undefined)
 assert.equal(parsePrompt('nomor 10 potong ke tengah lalu menembak').shotSide,undefined)
 for(const p of ['overlap volley','sepak pojok first time','nomor 10 umpan ke 9, 9 menyundul melengkung'])assert.throws(()=>parsePrompt(p),/belum bisa dipakai/,p)
 // 4. Characteristic signature checks
 const seqPlan=p=>ctx.planSequence(parsePrompt(p))
 // Trivela vs Finesse curve polarity
 const trivR=seqPlan('nomor 10 dribel lalu menembak trivela').events.find(e=>e.type==='shot')
 const trivL=seqPlan('nomor 10 dribel lalu menembak trivela kaki kiri').events.find(e=>e.type==='shot')
 const finR=seqPlan('nomor 10 dribel lalu tembakan placing').events.find(e=>e.type==='shot')
 assert.ok(trivR.outside&&trivR.bend<0,'trivela right foot bows left (-Z) and bends back to the right')
 assert.ok(trivL.outside&&trivL.bend>0,'trivela left foot bows right (+Z) and bends back to the left')
 assert.ok(!finR.outside&&finR.bend>0,'finesse right foot bows right (+Z) and bends back to the left')
 // Knuckleball: zero bow, mid-air flutter
 const knuck=strikeArc([0,.11,0],[12,1.5,0],.5,0,{knuckle:.24})
 assert.equal(knuck.bow,0)
 assert.ok(Math.abs(knuck.at(.5*.21)[2])>.05,'knuckleball lateral flutter')
 // Chip: higher apex than normal arc
 const norm=strikeArc([0,.11,0],[12,1.5,0],.7,0)
 const chipArc=strikeArc([0,.11,0],[12,1.5,0],.7,0,{chip:true})
 assert.ok(chipArc.at(.35)[1]>norm.at(.35)[1]+.25,'chip higher parabolic arc')
 // Elastico: outside push then opposite inside snap
 const el=seqPlan('nomor 10 elastico melewati 1 bek').events.filter(e=>e.n===10)
 const push=el.find(e=>e.outside),snap=el[el.indexOf(push)+1]
 assert.ok(push&&snap&&!snap.outside&&snap.foot===push.foot,'elastico: outside push, inside snap, same foot')
 // Cut inside: moves laterally toward center
 const ci=seqPlan('nomor 10 cut inside lalu menembak').players.find(p=>p.n===10).keys
 assert.ok(Math.abs(ci.at(-1)[2])<Math.abs(ci[0][2])-2,'cut inside moves toward center')
 // Rabona: rabona flag on touch
 assert.ok(seqPlan('nomor 7 dribel lalu rabona ke 9, 9 menembak').events.some(e=>e.rabona),'rabona touch flag')
 // First-time / Volley: no control touch before strike
 const ft=seqPlan('nomor 10 umpan ke 9, 9 menembak first time').events.filter(e=>e.n===9)
 assert.equal(ft.length,1,'first time skips control touch')
 const vol=seqPlan('nomor 7 dribel lalu crossing ke 9, 9 volley').events.filter(e=>e.n===9)
 assert.equal(vol.length,1,'volley skips control touch')
 assert.ok(vol[0].volley,'volley flag set')
 // Cutback: pass goes backward/level toward center
 const cb=seqPlan('nomor 10 dribel lalu cutback ke 9, 9 menembak').events
 const cbPass=cb.find(e=>e.n===10&&e.type==='pass'),cbRecv=cb.find(e=>e.n===9&&e.type==='control')
 assert.ok(cbPass&&cbRecv,'cutback pass and receive')
 console.log('terms ok:',Object.keys(FOOTBALL_TERMS).length,'terms verified')
}
// Fixed endpoints, mirrored spin, drag and the velocity passed to rebounds.
{
 const {strikeArc}=require('../assets/outcome.js')
 const start=[0,.11,0],end=[10,1.6,0],T=.46
 const arc=strikeArc(start,end,T,.7),other=strikeArc(start,end,T,-.7)
 const mid=arc.at(T/2),eps=1e-6
 assert.ok(mid[0]>5&&mid[0]<5.4)
 assert.ok(mid[1]>(start[1]+end[1])/2)
 assert.ok(mid[2]>.1&&mid[2]<.3)
 assert.ok(Math.abs(mid[2]+other.at(T/2)[2])<eps)
 assert.ok(strikeArc(start,[5,1,0],T/2,.7).bow<arc.bow*.4)
 assert.equal(strikeArc(start,end,T,0).bow,0)
 for(let i=0;i<3;i++){
  assert.ok(Math.abs(arc.at(T)[i]-end[i])<eps)
  assert.ok(Math.abs((end[i]-arc.at(T-eps)[i])/eps-arc.velocity[i])<.001)
 }
}

// Everyday English maps to the same scenes; unknown wording is still refused.
{
 const {canonicalPrompt}=require('../assets/language.js')
 const english=[
  ["Number 10 dribbles past a defender, then shoots into the top right corner", "dribble:10x1 shot:10"],
  ["Player 10 beats two defenders and passes to number 9, who shoots and scores", "dribble:10x2 pass:10>9 shot:9"],
  ["#10 receives the ball from #8, plays a through ball to 9, then 9 shoots low", "receive:10 through:10>9 shot:9"],
  ["number 7 dribbles down the left wing and crosses to 9, who heads it in", "dribble:7 cross:7>9 header:9"],
  ["10 plays a one-two with 7 and then shoots with his left foot", "onetwo:10>7 shot:10L"],
  ["number 10 does a step-over past one defender and curls it into the top left corner", "dribble:10x1:stepover shot:10:finesse"],
  ["number 10 nutmegs a defender", null],
  ["a panenka penalty", "custom"],
  ["penalty saved by the keeper", "custom"],
  ["penalty, the goalkeeper catches it", "custom"],
  ["3v2 counter attack, the shot hits the post", "counter"],
  ["three on two counter, blue team, red opponents, yellow keeper", "counter"],
  ["overlap down the right wing, top-down camera, slow motion", "overlap"],
  ["corner kick from the left", "corner"],
  ["1 v 1 duel", "duel"],
  ["bicycle kick from a cross from the right", "bicycle"],
  ["high press", "high"],
  ["build-up from the back", "build"],
  ["rondo", null],
  ["number 10 cuts inside and hits a knuckleball off the crossbar", "dribble:10x1:cut_inside shot:10:knuckleball"],
  ["number 7 hits a rabona cross to number 9, 9 volleys it over the bar", "cross:7>9:rabona shot:9:volley"],
  ["number 10 takes on a defender with an elastico, then chips the keeper", "dribble:10x1:elastico shot:10:chip"],
  ["create a video of number 10 using a trivela to beat one defender, then shooting at the top right corner but the keeper saves it", "dribble:10x1:trivela shot:10"],
  ["number 9 dribbles then shoots 1.6 m high and hits the post, wet pitch", "dribble:9 shot:9"],
  ["number 10 passes the ball to 9, 9 shoots first time", "pass:10>9 shot:9:first_time"],
  ["number 10 dribbles and then dances", null],
  ["high press, follow number 9, landscape", "high"],
  ["the home team in white, opponents in black, 2 v 1", "escape"],
  ["number 11 shoots wide", "shot:11"],
  ["number 10 cuts the ball back to 9 and 9 finishes", "pass:10>9:cutback shot:9"],
  ["Number 9 takes a penalty and puts it in the bottom left corner", "custom"],
  ["The number 11 gets the ball on the right flank, skips past two players and whips a cross in for number 9 to head home", "receive:11 dribble:11x2 cross:11>9 header:9"],
  ["A striker wearing number 9 shoots from outside the box", null],
  ["8 passes to 10, 10 flicks it to 9", null],
  ["10 plays it through to 9, 9 slots it home", "through:10>9 shot:9"],
  ["Number 7 runs at the defender, does a double touch, then finishes low into the left corner", "dribble:7 dribble:7x1:doubletouch shot:7"],
  ["number 10 gets past one man and shoots, keeper makes the save", "dribble:10x1 shot:10"],
  ["number 10 dribbles, then hits a trivela into the top right corner", "dribble:10 shot:10:trivela"],
  ["give me a 2v1 with the blue team attacking", "escape"],
  ["3v2, number 9 scores", null],
  ["Show an aerial duel", "aerial"],
  ["number 10 receives a pass from number 8 and volleys it into the net", "receive:10 shot:10:volley"],
  ["penalty, high shot, over the bar", "custom"],
  ["Number 10 does a body feint to beat a defender and shoots; the ball hits the crossbar", "dribble:10x1:feint shot:10"],
  ["number 10 bends it around the keeper into the far corner", null],
  ["number 9 heads the ball", null],
  ["overlap, blue team in white shorts, yellow ball", "overlap"],
  ["number 10 shot", "shot:10"],
  ["number 7 plays a give-and-go with 10, then crosses for 9 who heads it over", "onetwo:7>10 cross:7>9 header:9"],
  ["el número 10 dispara", null],
  ["Nummer 10 schießt", null],
  ["number 10 slides in for a tackle", null],
  ["number 10 dribbles past 2 defenders with his left foot then passes to 9 with his right foot, 9 scores", "dribble:10x2L pass:10>9R shot:9"]
 ]
 const show=c=>c.steps?c.steps.map(s=>s.do+':'+s.n+(s.to?'>'+s.to:'')+(s.beat?'x'+s.beat:'')+(s.foot?s.foot[0].toUpperCase():'')+(s.move||s.style?':'+(s.move||s.style):'')).join(' '):c.kind
 for(const [p,want] of english){
  if(want===null)assert.throws(()=>parsePrompt(p),p)
  else assert.equal(show(parsePrompt(p)),want,p)
 }
 const c=parsePrompt('Number 10 uses a trivela to beat a defender, then shoots at the top right corner but the keeper saves it')
 assert.deepEqual([c.shotSide,c.shotHeight,c.outcome],[1,'high','parry'])
 assert.equal(parsePrompt('penalty, shot into the bottom left corner').shotSide,-1)
 const kit=parsePrompt('3v2, team in blue, red opponents, the keeper wears yellow').kits
 assert.deepEqual([kit.home,kit.away,kit.keeper],['#184cb9','#d02a38','#ffcf21'])
 assert.throws(()=>parsePrompt('number 10 dribbles and then shoots a tornado'),/Unknown words: "tornado"/)
 assert.throws(()=>parsePrompt('nomor 10 dribel lalu menembak tornado'),/Istilah belum dikenal/)
 for(const p of ['nomor 10 dribel melewati 2 bek, umpan terobosan ke nomor 9, lalu nomor 9 menembak','3 lawan 2 tinggi, ditepis kiper, rumput basah'])assert.equal(canonicalPrompt(p),p)
 console.log('english ok:',english.length,'prompts')
}

// Surface changes should affect the bounce, not the flight to the ground.
{
 const {shotFlight}=require('../assets/outcome.js')
 for(const outcome of ['post','bar','parry']){
  const make=turf=>shotFlight({start:[5,.11,0],t0:0,goalX:16,sign:1,speed:22,outcome,hand:[15,.4,2],tc:.55,turf})
  const wet=make({drag:.76,restitution:.33}),dry=make({drag:1.24,restitution:.52})
  const t=wet.contact
  assert.deepStrictEqual(wet.at(t+.08),dry.at(t+.08))
  assert.ok(wet.at(t+1.5)[0]<dry.at(t+1.5)[0])
 }
}

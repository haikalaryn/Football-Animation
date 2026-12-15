const _language=typeof module!=='undefined'?require('./language.js'):{canonicalPrompt,englishError}
const _terms=typeof module!=='undefined'?require('./terms.js'):{FOOTBALL_TERMS,matchTerms,readCornerTarget,findUnknownTerms}
const scenarios={bicycle:'Bicycle kick',corner:'Sepak pojok',build:'Build-up',high:'High pressing',invert:'Inverted fullback',exchange:'Saling oper',contest:'Perebutan bola',escape:'2 v 1 · Lolos pressing',counter:'3 v 2 · Serangan balik',duel:'1 v 1 · Lewati bek',overlap:'Overlap & cutback',shield:'1 v 1 · Lindungi bola',aerial:'Duel udara',sequence:'Rangkaian aksi',custom:'Adegan kustom'}
const modes={broadcast:'Siaran',close:'Ikuti pemain',ball:'Ikuti bola',top:'Taktik',orbit:'Orbit'}
function readKits(text){
 const palette={merah:'#d02a38',biru:'#184cb9',kuning:'#ffcf21',putih:'#fffaf3',hitam:'#151826',hijau:'#1a984d',ungu:'#7640be',oranye:'#ff7329',pink:'#f6669b',navy:'#152746',marun:'#851639'}
 const kits={}
 const input=text.toLowerCase().replace(/\b(bolanya|jerseynya|bajunya|sepatunya)\b/g,x=>x.slice(0,-3))
 const roles='tim lawan|tim bertahan|tim b|lawan|bek|kiper|keeper|tim a|tim utama|tim menyerang|penyerang|tim'
 const names='panel bola|panel|bola|ball|celana|sepatu|kaus kaki|kaos kaki|sarung tangan|gloves?|strip|garis jersey|jersey|baju'
 const target='(?:'+names+'|'+roles+')'
 const color='(?:#[0-9a-f]{6}|'+Object.keys(palette).join('|')+')'
 const regex=new RegExp('\\b('+target+'(?:\\s+'+target+')?)\\s+(?:(?:pakai|jadi|menjadi|warna|berwarna|polos|ganti|ke)\\s+)*('+color+')\\b','gi')
 for(const [,key,token] of input.matchAll(regex)){
  const value=token.startsWith('#')?token:palette[token]
  const role=/kiper|keeper/.test(key)?'keeper':/lawan|bertahan|tim b|bek/.test(key)?'away':'home'
  const item=/panel/.test(key)?'panel':/bola|ball/.test(key)?'ball':/celana/.test(key)?'shorts':/sepatu/.test(key)?'boots':/kaki/.test(key)?'socks':/glove|sarung/.test(key)?'gloves':/strip|garis/.test(key)?'stripe':null
  if(!item)kits[role]=value
  else {
   const prefix=new RegExp('\\b('+roles+')\\b').test(key)?role+'.':''
   kits[prefix+item]=value
   if(item==='stripe')kits[prefix+'plain']=false
  }
 }
 if(/(?:jersey|baju)\s+polos\b/.test(input))kits.plain=true
 if(/(?:jersey|baju)\s+(?:bergaris|strip)\b/.test(input))kits.plain=false
 return kits
}
const unsupportedActions=[
 [/tendangan bebas|free ?kick/,'tendangan bebas'],
 [/lemparan (ke dalam)?|throw.?in/,'lemparan ke dalam'],
 [/roulette|marseille turn|nutmeg|panna|backheel|tumit|scorpion|sombrero|rainbow/,'gerakan teknik khusus'],
 [/sliding|tekel luncur/,'sliding tackle'],
 [/selebrasi|celebrat/,'selebrasi'],
 [/(?<!\d)(?:[4-9]|1[01]) *(?:vs?\.?|lawan|melawan|x|v) *\d+|\d+ *(?:vs?\.?|lawan|melawan|x|v) *(?:[4-9]|1[01])(?!\d)/,'pertandingan dengan jumlah pemain ini'],
]
// Shot outcome and height. "Masuk" alone is not a goal ("bek masuk tengah").
function readOutcome(text){
 const outcome=/ditangkap|tangkap|catch|diamankan kiper/.test(text)?'catch':/ditepis|menepis|tepis|parry|ditinju|meninju|punch/.test(text)?'parry':
  /di ?atas mistar|atas mistar|over the bar|melambung|meleset|melenceng|tidak masuk|gagal|\bmiss|\bwide\b/.test(text)?'miss':
  /mistar|crossbar/.test(text)?'bar':/tiang|\bpost\b/.test(text)?'post':/\bgol\b|jadi gol|bola masuk|\bgoal\b/.test(text)?'goal':undefined
 const num=text.match(/(?:tinggi|ketinggian|setinggi)\s*(\d+(?:[.,]\d+)?)\s*(?:m|meter)\b/)
 const shotHeight=num?Math.max(.15,Math.min(2.3,Number(num[1].replace(',','.')))):
  outcome==='miss'&&/di ?atas mistar|atas mistar|over the bar|melambung/.test(text)?'over':
  /menyusur tanah|rendah|\blow\b|ground shot/.test(text)?'low':/setengah tinggi|sedang|\bmid\b/.test(text)?'mid':
  /pojok atas|(?<!pressing )tinggi|\bhigh\b(?! press)|top corner/.test(text)?'high':undefined
 return {outcome,shotHeight}
}
const outcomeWords=/ditangkap|tangkap|catch|diamankan|tepis|parry|ditinju|meninju|punch|mistar|crossbar|melambung|meleset|melenceng|tidak masuk|gagal|\bmiss|\bwide\b|tiang|\bpost\b|\bgol\b|bola masuk|\bgoal\b|rendah|pojok atas|tinggi|\bhigh\b|top corner|menyusur|kiper/
function unsupported(text){for(const [re,name] of unsupportedActions)if(re.test(text))return name;return null}
const kindPatterns=[['bicycle',/bicycle[ -]?kick|overhead kick|salto|tendangan gunting|chilena/],['corner',/corner|sepak pojok|tendangan sudut/],['counter',/(?<!\d)3 *(?:vs?\.?|lawan|melawan|x) *2(?!\d)|counter|serangan balik/],['escape',/(?<!\d)2 *(?:vs?\.?|lawan|melawan|x) *1(?!\d)|wall pass/],['duel',/(?<!\d)1 *(?:vs?\.?|lawan|melawan|x|on) *1(?!\d)|dribel|dribble/],['aerial',/sundul|udara|crossing|header|aerial/],['shield',/lindung|shield|tahan bola/],['contest',/perebut|rebut|bola lepas|loose ball/],['exchange',/saling oper|saling mengoper/],['overlap',/overlap|cutback/]]
function chained(text){
 const parts=text.split(/\s*(?:,|\b(?:lalu|kemudian|setelah itu|dilanjutkan|diakhiri|diikuti|then|followed by|ending with)\b)\s*/)
 if(parts.length<2)return null
 const kinds=parts.map(p=>kindPatterns.find(([,re])=>re.test(p))?.[0]).filter(Boolean)
 const uniq=[...new Set(kinds)]
 // crossing is the built-in service for bicycle and corner, not a second scenario
 const real=uniq.filter(k=>!(k==='aerial'&&(uniq.includes('bicycle')||uniq.includes('corner'))))
 return real.length>1?real:null
}
// Action chains. A step is {do, n, to?, from?, beat?}. Numbers 4-6 and 1 belong
// to the defending side, so attackers use the remaining shirts.
const ATTACKER_POOL=[10,9,7,11,8,2,3],DEFENDER_POOL=[4,5,6]
const defaultSequence=[{do:'receive',n:10,from:8},{do:'dribble',n:10,beat:1},{do:'through',n:10,to:9},{do:'shot',n:9}]
function validateSequence(input){
 const steps=input.map(s=>({...s}))
 if(!steps.length)throw Error('Rangkaian aksi kosong.')
 if(steps.length>8)throw Error('Maksimal 8 aksi dalam satu rangkaian.')
 const check=n=>{
  if(!ATTACKER_POOL.includes(n))throw Error('Nomor '+n+' tidak bisa dipakai penyerang. Pilih '+ATTACKER_POOL.join(', ')+' (1 dan 4-6 dipakai kiper dan bek).')
 }
 let owner=steps[0].n??(steps[0].do==='receive'?10:10)
 const used=new Set()
 steps.forEach((s,i)=>{
  if(i&&steps[i-1].do==='shot'||i&&steps[i-1].do==='header')throw Error('Tembakan atau sundulan harus menjadi aksi terakhir.')
  if(s.do==='receive'){
   if(i===0){s.n??=owner;owner=s.n}
   else{
    if(s.n!=null&&s.n!==owner)throw Error('Nomor '+s.n+' tidak menerima umpan pada langkah sebelumnya.')
    steps.splice(i,1,{...s,do:'noop',n:owner});return
   }
  }else if(s.do==='header'){
   const prev=steps[i-1]
   if(prev?.do!=='cross')throw Error('Sundulan harus didahului crossing.')
   s.n??=prev.to
   if(s.n!==prev.to)throw Error('Sundulan harus oleh penerima crossing (nomor '+prev.to+').')
  }else{
   s.n??=owner
   if(s.n!==owner)throw Error('Nomor '+s.n+' belum menguasai bola. Bola ada di nomor '+owner+'.')
  }
  check(s.n);used.add(s.n)
  if(['pass','through','cross','onetwo'].includes(s.do)){
   if(s.to==null)throw Error('Sebutkan penerima, misalnya "umpan ke nomor 9".')
   check(s.to);if(s.to===s.n)throw Error('Pemain tidak bisa mengumpan ke dirinya sendiri.')
   used.add(s.to)
   if(s.do!=='onetwo')owner=s.to
  }
  if(s.do==='dribble'){s.beat=s.beat||0;if(s.beat>2)throw Error('Maksimal melewati 2 bek dalam satu rangkaian (diminta '+s.beat+').')}
 })
 const out=steps.filter(s=>s.do!=='noop')
 if(out[0].do==='receive'){
  const from=out[0].from??ATTACKER_POOL.find(n=>!used.has(n))
  check(from);if(from===out[0].n)throw Error('Pengumpan dan penerima harus berbeda.')
  out[0].from=from
 }
 if(out.reduce((a,s)=>a+(s.beat||0),0)>2)throw Error('Maksimal melewati 2 bek dalam satu rangkaian.')
 return out
}
function parseSequence(text){
 const split=/\s*(?:;|[,.](?!\d)|\b(?:lalu|kemudian|setelah itu|dilanjutkan|diakhiri|diikuti|and then|then|dan|terus|sambil)\b)\s*/
 const segs=text.split(split).map(x=>x.trim()).filter(Boolean)
 const id='(?:nomor|pemain|no\\.?|#)?\\s*(\\d{1,2})\\b'
 const toRe=new RegExp('\\b(?:ke|kepada|untuk|dengan|buat|to|for|with)\\s+'+id),fromRe=new RegExp('\\b(?:dari|from)\\s+'+id)
 const modifier=/^(?:tim|lawan|kiper|keeper|bola|panel|jersey|baju|celana|sepatu|kaus|kaos|sarung|strip|kamera|ikuti|highlight|landscape|portrait|16|9|lambat|slow|tanpa|offside|agresif|pasif|santai|orbit|dari atas|vertikal|horizontal|mendatar|sayap|clean|reset|\/football)/
 const steps=[],unknown=[],unused=[]
 for(const seg of segs){
  const to=seg.match(toRe)?.[1],from=seg.match(fromRe)?.[1]
  const rest=seg.replace(/(?<!\d)\d+ *(?:vs?\.?|lawan|melawan|x) *\d+(?!\d)/g,' ').replace(toRe,' ').replace(fromRe,' ').trim()
  const subj=rest.match(/(?:nomor|pemain|no\.?|#)\s*(\d{1,2})\b|^(\d{1,2})\s/)
  const n=subj?Number(subj[1]??subj[2]):undefined
  const T=to==null?undefined:Number(to)
  const found=[]
  const terms=_terms.matchTerms(rest)
  const foot=/kaki kiri|left foot|left-footed|kaki kidal/.test(rest)?'left':/kaki kanan|right foot/.test(rest)?'right':undefined
  if(/menerima|terima|receive|mendapat bola|dapat bola/.test(rest))found.push({do:'receive',n,from:from==null?undefined:Number(from)})
  const beat=rest.match(/(\d)\s*(?:bek|pemain|lawan|defender)(?!\s*\d)/)
  const dribbleTerm=terms.find(t=>t.contexts.includes('dribble')&&t.motion.move)
  const isFirst=terms.some(t=>t.motion.first)
  const shotOrPassTerm=terms.find(t=>t.contexts.includes('shot')||t.contexts.includes('pass')||t.contexts.includes('cross'))
  const explicitPass=/satu.?dua|1-2|1 2|one.?two|wall pass|give.?and.?go|terobosan|through|crossing|umpan silang|(?<!me)lambung|\bcross|umpan|oper|pass|memberi(?:kan)? bola/.test(rest)||terms.some(t=>t.id==='cutback')
  const explicitShot=/sundul|nyundul|header|tembak|nembak|shoot|\bshot|sepakan|tendang|nendang|finish|mencetak gol|cetak gol/.test(rest)
  const explicitDribble=/dribel|dribble|menggiring|giring|membawa bola|bawa bola|melewati|lewati|beat|carry|gocek|kocek|nggocek/.test(rest)
  if(dribbleTerm&&(!explicitPass&&!explicitShot||explicitDribble||dribbleTerm.id!=='trivela')){
   const step={do:'dribble',n,beat:beat?Number(beat[1]):1,move:dribbleTerm.motion.move}
   if(dribbleTerm.motion.outside)step.outside=true
   found.push(step)
  }else if(explicitDribble)found.push({do:'dribble',n,beat:beat?Number(beat[1]):/melewati|lewati|beat|gocek|kocek/.test(rest)?1:0})
  if(/satu.?dua|1-2|1 2|one.?two|wall pass|give.?and.?go/.test(seg))found.push({do:'onetwo',n,to:T})
  else if(/terobosan|through/.test(rest))found.push({do:'through',n,to:T})
  else if(/crossing|umpan silang|(?<!me)lambung|\bcross/.test(rest))found.push({do:'cross',n,to:T})
  else if(/umpan|oper|pass|memberi(?:kan)? bola/.test(rest)||terms.some(t=>t.id==='cutback'))found.push({do:'pass',n,to:T,...(terms.some(t=>t.id==='cutback')?{style:'cutback'}:{})})
  else if(T!=null&&shotOrPassTerm&&shotOrPassTerm.contexts.includes('pass'))found.push({do:'pass',n,to:T,style:shotOrPassTerm.id})
  if(/sundul|nyundul|header/.test(rest))found.push({do:'header',n})
  else if(explicitShot)found.push({do:'shot',n})
  else if(T==null&&!explicitDribble&&!explicitPass&&shotOrPassTerm&&shotOrPassTerm.contexts.includes('shot')&&!found.length)found.push({do:'shot',n})
  if(shotOrPassTerm){
   for(const f of found)if(['pass','through','cross','shot'].includes(f.do)){
    if(!f.style)f.style=shotOrPassTerm.id
    if(shotOrPassTerm.motion.outside)f.outside=true
   }
  }
  if(isFirst)for(const f of found)if(['pass','through','cross','shot'].includes(f.do))f.first=true
  // A known term must change the action it belongs to. Never drop it quietly.
  if(found.length)for(const x of terms)if(!found.some(f=>f.style===x.id||x.motion.move&&f.move===x.motion.move||x.motion.first&&f.first))
   unused.push(x.label)
  if(foot)for(const f of found)if(f.do!=='header'&&f.move!=='doubletouch')f.foot=foot
  if(found.length)steps.push(...found)
  else if(!modifier.test(seg)&&!/kidal|left.?footed/.test(seg)&&!outcomeWords.test(seg)&&!Object.keys(_terms.readCornerTarget(seg)).length)unknown.push(seg)
 }
 // One action is a chain when it names its player ("nomor 10 gocek ...").
 if(!steps.length||steps.length===1&&steps[0].n==null)return null
 // "3 lawan 2 ..." without named players asks for the preset.
 if(steps.every(s=>s.n==null)&&/(?<!\d)[1-3] *(?:vs?\.?|lawan|melawan|x) *[1-3](?!\d)/.test(text))return null
 if(unknown.length)throw Error('Bagian ini belum dipahami: "'+unknown.join('", "')+'". Aksi tersedia: terima, dribel/lewati bek, umpan, umpan terobosan, satu-dua, crossing, tembak, sundul.')
 if(unused.length)throw Error('Istilah ini belum bisa dipakai pada aksi tersebut: '+unused.join(', ')+'. Pisahkan aksinya dengan "lalu", atau bangun adegannya lewat --plan.')
 // A subject named once carries over to the following verbs.
 let last
 for(const s of steps){if(s.n==null)s.n=last;else last=s.n;if(s.to!=null&&s.do!=='onetwo')last=s.to}
 for(const s of steps)if(s.n===undefined)delete s.n
 return validateSequence(steps)
}
function parsePrompt(raw=''){
 try{return readPrompt(raw)}catch(err){
  if(/\b(?:the|an?|then|and|who|number|player|shoots?|passes|with|team)\b/i.test(raw))err.message=_language.englishError(err.message)
  throw err
 }
}
function readPrompt(raw=''){
 const original=raw.replace(/^\s*\/football-animation\b/i,'').trim()
 raw=_language.canonicalPrompt(original)
 const kits=readKits(raw)
 const grass=/rumput basah/i.test(raw)?'wet':/rumput kering/i.test(raw)?'dry':'normal'
 const text=raw.toLowerCase().replace(/rumput (basah|kering)/g,'').replace(/tiga/g,'3').replace(/dua/g,'2').replace(/satu/g,'1')
 const vs=(a,b)=>new RegExp('(?<!\\d)'+a+' *(vs?\\.?|lawan|melawan|x|on|against) *'+b+'(?!\\d)').test(text)
 const missing=unsupported(text)
 if(missing)throw Error('Belum didukung: '+missing+'. Skenario tersedia: '+Object.values(scenarios).join(', ')+'.')
 const corner=_terms.readCornerTarget(text)
 const matchedTerms=_terms.matchTerms(text)
 const shotTerm=matchedTerms.find(t=>t.contexts.includes('shot')||t.contexts.includes('penalty'))
 const steps=parseSequence(text)
 const chain=!steps&&chained(text)
 if(chain)throw Error('Rangkaian beberapa skenario belum didukung ('+chain.join(' → ')+'). Pilih satu skenario.')
 const unknownWords=_terms.findUnknownTerms(text)
 if(unknownWords.length)throw Error('Istilah belum dikenal: "'+unknownWords.join('", "')+'". Istilah tersedia: '+Object.keys(_terms.FOOTBALL_TERMS).join(', ')+'.')
 const kind=steps?'sequence':/penalt[iy]|tendangan 12 pas|titik putih/.test(text)?'custom':/bicycle[ -]?kick|overhead kick|salto|tendangan gunting|chilena/.test(text)?'bicycle':/corner|sepak pojok|tendangan sudut/.test(text)?'corner':/inverted|bek masuk tengah/.test(text)?'invert':/high press|pressing tinggi/.test(text)?'high':/build.?up/.test(text)?'build':!text||/overlap|cutback|low block/.test(text)?'overlap':/perebut|rebut|bola lepas|loose ball|intercept/.test(text)?'contest':/saling oper|saling mengoper|passing drill|operan bergantian/.test(text)?'exchange':/sundul|udara|crossing|header|(?<!me)lambung|aerial/.test(text)?'aerial':
  /lindung|shield|tahan bola/.test(text)?'shield':/overlap/.test(text)?'overlap':
  vs(3,2)||/counter|serangan balik/.test(text)?'counter':vs(1,1)||/dribel|dribble/.test(text)?'duel':
  !text||vs(2,1)||/build.?up|press|umpan balik|wall pass|satu.dua|1[- ]2|tiga pemain|3 pemain|escape/.test(text)?'escape':Object.keys(kits).length?'overlap':null
 if(!kind)throw Error('Prompt belum dikenali. Coba skenario (saling oper, perebutan bola, 2 lawan 1, 3 lawan 2, 1v1, overlap, lindungi bola, duel udara, penalti) atau rangkaian aksi, misalnya "nomor 10 dribel melewati bek lalu menembak".')
 // Presets only restyle a final shot along the ground. Other terms need an action chain.
 if(!steps){
  const styles=['counter','duel','overlap','custom'].includes(kind)?['trivela','finesse','rabona','knuckleball','chip','panenka']:[]
  const ignored=matchedTerms.filter(x=>!styles.includes(x.id)&&!(x.id==='cutback'&&kind==='overlap'))
  if(ignored.length)throw Error('Istilah '+ignored.map(x=>x.label).join(', ')+' belum bisa dipakai di skenario '+scenarios[kind]+'. Pakai rangkaian aksi dengan nomor pemain, misalnya "nomor 10 step over melewati 1 bek lalu menembak".')
 }
 const camera=/kamera atas|dari atas|kamera taktik|top view|^atas$/.test(text)?'top':/orbit/.test(text)?'orbit':/ikuti bola|ball cam/.test(text)?'ball':/dekat|close|ikuti pemain/.test(text)?'close':'broadcast'
 const focus=raw.replace(/#[0-9a-f]{6}\b/ig,'').toLowerCase().match(steps?/(?:highlight|ikuti(?: pemain)?)\s*(?:nomor|pemain|#)?\s*(\d{1,2})/i:/(?:nomor|#|pemain|highlight)\s*(\d{1,2})/i)
 const zone=/build.?up|belakang sendiri/.test(text)?'own':/high press|pressing tinggi/.test(text)?'high':/sayap/.test(text)?'wing':'middle'
 const shot=readOutcome(text)
 if(corner.shotHeight&&shot.shotHeight==null)shot.shotHeight=corner.shotHeight
 const shotStep=steps?.findLast(s=>s.do==='shot')
 const shotStyle=steps?shotStep?.style:shotTerm?.id
 // "Sepak pojok kanan" names the flag, not the aim of the header.
 if(kind==='corner'&&!corner.shotHeight)delete corner.shotSide
 const shotSide=corner.shotSide!==undefined?corner.shotSide:(shotStyle==='panenka'?0:undefined)
 if(shotStyle==='panenka'&&shot.shotHeight==null)shot.shotHeight='high'
 if((shot.outcome||shot.shotHeight!=null)&&(['build','high','invert','exchange','contest','escape','shield'].includes(kind)||steps&&!['shot','header'].includes(steps.at(-1).do)))
  throw Error('Hasil dan tinggi tembakan hanya berlaku untuk adegan yang diakhiri tembakan atau sundulan.')
 return {kind,grass,...shot,shotStyle,shotSide,terms:matchedTerms.map(t=>t.id),steps:steps||undefined,lefties:[...text.matchAll(/(?:nomor|pemain|#)\s*(\d{1,2})\s+(?:yang\s+)?(?:kidal|left.?footed)/g)].map(m=>Number(m[1])),kits,camera:focus||/highlight (?:bek sayap|fullback|striker|penyerang|kiper)/.test(text)?'close':camera,who:focus?Number(focus[1]):/highlight (?:bek sayap|fullback)/.test(text)?11:/highlight (?:striker|penyerang)/.test(text)?9:/highlight kiper/.test(text)?1:steps?steps.at(-1).n:7,zone,
 landscape:/landscape|16\s*:\s*9|horizontal|mendatar/.test(text),drill:/latihan murni|tanpa pendukung/.test(text),
 tactical:!/tanpa (grafis|overlay|panah)|clean/.test(text),offside:/offside/.test(text)&&!/(tanpa|no|without|matikan) (garis )?offside/.test(text),pressure:/agresif|aggressive/.test(text)?1.17:/pasif|santai|passive/.test(text)?.56:1,
 wing:/sayap kanan|bek kanan|pojok kanan|right wing/.test(text)?1:/dari (?:sisi )?kiri|sayap kiri|bek kiri|pojok kiri|left wing/.test(text)?-1:0,
 cover:/bek (?:menutup |jaga |di )?kanan/.test(text)?1.8:-1.8,rate:/slow|lambat/.test(text)?.5:1,prompt:original}
}
if(typeof module!=='undefined')module.exports={parsePrompt,scenarios,modes,unsupported,parseSequence,validateSequence,defaultSequence}

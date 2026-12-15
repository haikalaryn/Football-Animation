// Everyday English becomes the canonical wording that prompt.js parses.
// Indonesian prompts pass through untouched. Nothing is guessed: a word this
// list does not know is left in place, so the parser still reports it.
const COLOURS={red:'merah',blue:'biru',yellow:'kuning',white:'putih',black:'hitam',green:'hijau',purple:'ungu',orange:'oranye',maroon:'marun',navy:'navy',pink:'pink'}
const KIT_PARTS={team:'tim',side:'tim',attackers:'tim',attack:'tim',home:'tim',hosts:'tim',opponents:'lawan',opponent:'lawan',opposition:'lawan',defenders:'lawan',away:'lawan',visitors:'lawan',
 goalkeeper:'kiper',keeper:'kiper',goalie:'kiper',ball:'bola',shorts:'celana',socks:'kaus kaki',boots:'sepatu',gloves:'sarung tangan',kit:'jersey',jersey:'jersey',shirts:'jersey',shirt:'jersey'}
const NUMBER_WORDS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11}
const ENGLISH=(()=>{
 const any=o=>Object.keys(o).join('|'),col=any(COLOURS),part=any(KIT_PARTS),num=any(NUMBER_WORDS)
 const foe='(?:defenders?|opponents?|players?|men|man|markers?)',N='nomor \\d{1,2}'
 const shoot='shoots?|shooting|strikes?|striking|fires?|firing|finish(?:es|ing)?|blasts?|smash(?:es)?|drills?|(?:slots?|puts?|places?|tucks?|taps?|buries|sweeps?) (?:it|the ball)(?: home| in(?= *(?:,|$)))?'
 const rules=[
  // Numbers and players
  [`\\b(${num})(?=[ -](?:v|vs|versus|on|against)[ -](?:${num}|\\d)\\b)`,(_,n)=>NUMBER_WORDS[n]],[`(\\d)[ -](?:v|vs|versus|on|against)[ -](${num})\\b`,(_,a,n)=>a+' lawan '+NUMBER_WORDS[n]],
  ['\\b([1-3])[ -](?:on|versus|against)[ -]([1-3])\\b','$1 lawan $2'],
  [`\\b(?:players?|jersey|shirt|no\\.?|number)(?: number)? (${num})\\b`,(_,n)=>'nomor '+NUMBER_WORDS[n]],
  ['(?:\\b(?:number|player number|player|jersey|shirt|no\\.)|#) ?#?(\\d{1,2})\\b','nomor $1'],
  // Frequent phrases around a request
  ['\\b(?:(?:can|could) you |i want(?: to see)? |i would like |i\'d like |give me )',''],['(\\bteam) (?:is )?attacking\\b','$1'],[`(${N}) to (?=head|finish|shoot|score|volley|tap|slot)`,'$1, who '],['\\btakes? (?:an?|the) (?=(?:\\w+ )?penalty)',''],['\\b(?:create|make|generate|render|animate|simulate|show)(?: me)?\\b',''],['\\b(?:an? |the )?(?:short )?(?:video|animation|clip|scene|simulation) (?:of|where|with|showing)\\b',''],
  // Colours: "red opponents", "opponents in red", "blue team"
  ['\\b(?:home|attacking) (?:team|side)\\b','team'],['\\b(?:away|defending|opposing|other) (?:team|side)\\b','opponents'],
  [`\\b(${part}) (?:(?:is|are|wears?|wearing|dressed) )?(?:in )?(?:all )?(${col})\\b(?! (?:${part})\\b)`,(_,p,c)=>KIT_PARTS[p]+' '+COLOURS[c]],
  [`\\b(${col}) (${part})\\b`,(_,c,p)=>KIT_PARTS[p]+' '+COLOURS[c]],
  // Camera, pitch and playback
  ['\\b(?:top[- ]?down|overhead|bird\'?s[- ]eye|tactical|top)(?: (?:camera|view|angle|cam))+\\b','kamera atas'],['\\b(?:camera )?(?:follow|following|track|tracking)(?:s)? (?:the )?ball\\b','ikuti bola'],
  ['\\b(?:camera )?(?:follow|following|track|tracking|focus on)(?:s)? (nomor \\d+)','highlight $1'],['\\bclose[- ]?up\\b','close'],['\\b(?:in )?slow[- ]?mo(?:tion)?\\b','lambat'],
  ['\\b(?:wet|rainy|soaked) (?:pitch|grass|field|turf)\\b','rumput basah'],['\\bdry (?:pitch|grass|field|turf)\\b','rumput kering'],['\\b(?:without|no) (?:overlays?|arrows|graphics)\\b','tanpa overlay'],
  ['\\b(?:vertical|portrait)(?: (?:video|format))?\\b','portrait'],['\\b(?:horizontal|landscape|widescreen)(?: (?:video|format))?\\b','landscape'],
  // Scenes
  ['\\b(?:down |on |along |up )?(?:the )?(left|right) (?:wing|flank|side|touchline)\\b',(_,s)=>'sayap '+(s==='left'?'kiri':'kanan')],
  ['\\bcounter[- ]?attack(?:s|ing)?\\b','serangan balik'],['\\bhigh press(?:ing)?\\b','high pressing'],['\\bbuild(?:ing)?[- ]?up(?: play)?(?: from (?:the )?back)?\\b','build-up'],
  ['\\b(?:a )?corner(?: kick)?(?= |,|$)(?<!(?:left|right|top|bottom) corner)','sepak pojok'],['\\b(?:from|on) the (left|right)\\b',(_,s)=>'dari '+(s==='left'?'kiri':'kanan')],
  ['\\b(?:aerial|heading) duel\\b','duel udara'],['\\b(?:shields?|shielding|protects?) the ball\\b','lindungi bola'],['\\bpassing drill\\b','saling oper'],['\\b(?:penalty|spot) kick\\b','penalti'],['\\bpenalties\\b','penalti'],
  ['\\b(?:bicycle|overhead|scissor) kicks?\\b(?: from)?','bicycle kick'],
  ['\\b(?:and |but )?(?:the )?(?:goalkeeper|keeper|goalie) (?:makes|pulls off) (?:an?|the) (?:\\w+ )?save\\b','ditepis kiper'],
  // The save or the frame, before the verbs they contain
  ['\\b(?:but |and )?(?:it is |it\'s |is |gets? |was )?(?:(?:caught|held|gathered|collected)(?: by (?:the )?(?:goal)?(?:keeper|kiper|goalie))?|(?:the )?(?:goalkeeper|keeper|goalie) (?:catches|holds|gathers|collects|catching)(?: (?:it|the (?:ball|shot)))?)','ditangkap kiper'],
  ['\\b(?:but |and )?(?:it is |it\'s |is |gets? |was )?(?:(?:saved|parried|tipped away|punched away|blocked|denied)(?: by (?:the )?(?:goal)?(?:keeper|goalie))?|(?:the )?(?:goalkeeper|keeper|goalie) (?:saves|parries|punches|tips|blocks|denies)(?: (?:it|the (?:ball|shot)))?(?: (?:away|over|wide))?)','ditepis kiper'],
  ['\\b(?:but |and )?(?:(?:it|the (?:ball|shot)) )?(?:hits?|hitting|off|against|strikes?|onto|rattles?|comes? off)(?: (?:off|against))? the (?:cross)?bar\\b','kena mistar'],
  ['\\b(?:but |and )?(?:(?:it|the (?:ball|shot)) )?(?:hits?|hitting|off|against|strikes?|onto|rattles?|comes? off)(?: (?:off|against))? the (?:left |right |near |far )?(?:post|woodwork)\\b','kena tiang'],
  ['\\b(?:but |and )?(?:(?:it|the (?:ball|shot)) )?(?:goes |flies |sails |fl(?:y|ies) |go )?(?:just )?over(?: the (?:cross)?(?:bar|goal))?(?= *(?:,|$|and|but|then))','melambung'],['\\bover the (?:cross)?bar\\b','melambung'],
  ['\\b(?:but |and )?(?:(?:it|the (?:ball|shot)) )?(?:misses(?: the (?:goal|target))?|goes wide|just wide|wide(?: of (?:the )?(?:goal|post))?|off target)\\b','meleset'],
  [`\\b(?:${shoot}) and scor(?:es?|ing)\\b`,'menembak gol'],['\\b(?:and |to )?scor(?:es?|ing)(?: (?:a |the )?goal)?\\b(?!.*\\bmenembak gol)','menembak gol'],
  // Aim and height
  ['(?:\\b(?:in)?to|\\bin|\\bat|\\btowards?|\\bfor) (?:the )?(top|upper|bottom|lower) (left|right)(?: (?:corner|sepak pojok|pojok))?\\b|\\b(top|upper|bottom|lower) (left|right)(?: corner)?\\b',(_,a,b,c,d)=>'pojok '+((b||d)==='left'?'kiri':'kanan')+' '+(/top|upper/.test(a||c)?'atas':'bawah')],
  ['\\b(?:(?:in)?to|in|at|for|towards?)? ?(?:the )?(left|right) corner\\b',(_,s)=>'pojok '+(s==='left'?'kiri':'kanan')],['\\b(?:(?:in)?to|in|at) (?:the )?(?:top|upper) corner\\b','pojok atas'],
  ['\\b(\\d+(?:\\.\\d+)?) ?(?:m|met(?:er|re)s?) (?:high|up|off the ground)\\b','tinggi $1 m'],['\\bat (\\d+(?:\\.\\d+)?) ?(?:m|met(?:er|re)s?)\\b','tinggi $1 m'],['\\balong the ground\\b','rendah'],
  // Technique terms in their spoken forms
  ['\\b(?:with |using |hits? |plays? )?(?:the )?outside of (?:his |her |their |the )?(?:(left|right) )?(?:foot|boot)\\b',(_,s)=>'trivela'+(s?' kaki '+(s==='left'?'kiri':'kanan'):'')],
  ['\\bcut(?:s|ting)?[- ]inside\\b','cut inside'],['\\bcut(?:s|ting)? (?:it|the ball) back(?= to)','cutback'],['\\bcuts back(?= to)','cutback'],['\\bstep(?:s|ping)?[- ]?over(?:s)?(?: the ball)?\\b','step over'],
  ['\\b(?:curls?|curling|curled|bends?|bending)(?: (?:it|the ball|a shot|an? effort|shot))?\\b','menembak melengkung'],['\\bchips?(?:ping)?(?: (?:it|the ball))?(?= to nomor| to \\d)','umpan chip'],['\\bchip(?:s|ped|ping)?(?: (?:it|the ball|the (?:keeper|goalkeeper|goalie|kiper)))?\\b(?! ke)','menembak chip'],
  ['\\bvolley(?:s|ed|ing)?(?: (?:it|the ball))?\\b','volley'],['\\bnutmeg(?:s|ged|ging)?\\b','nutmeg'],['\\bback[- ]?heel(?:s|ed|ing)?\\b','backheel'],['\\bfirst[- ]time\\b','first time'],['\\bleft[- ]footed (?:shot|strike)\\b','menembak kaki kiri'],
  ['\\b(?:hits?|takes?|unleash(?:es)?|plays?|whips?)(?: in)? an? (knuckleball|trivela|rabona|panenka|volley|finesse shot)\\b(?! (?:cross|pass))','menembak $1'],['\\b(?:hits?|plays?|whips?|delivers?)(?: in)? an? (trivela|rabona|knuckleball) (cross|pass)(?:es)?\\b',(_,a,b)=>(b==='cross'?'crossing ':'umpan ')+a],
  // Actions
  ['\\b(?:with|using) (?:his |her |their |the )?(left|right)(?: foot)?\\b',(_,s)=>'kaki '+(s==='left'?'kiri':'kanan')],
  ['\\b(?:plays? |does |makes |exchanges )?an? (?:one[- ]two|give[- ]and[- ]go|wall pass)(?= with)','satu-dua'],['\\bone[- ]two(?= with)','satu-dua'],
  ['\\b(?:plays? |threads? |slides? |sends? )?(?:an? )?through[- ]?(?:ball|pass)(?:es)?(?= (?:to|for))','umpan terobosan'],['\\b(?:plays?|passes|slides?|threads?) (?:it|the ball) through(?= (?:to|for))','umpan terobosan'],
  [`\\b(?:(?:dribbl(?:es?|ing)|runs?|goes|going|skips?|drives?|bursts?|gets?|weaves?|glides?) )?(?:past|around|by) (?:(an?|the|his|her|their|${num}|\\d) )?${foe}\\b`,(_,n)=>'dribel melewati '+(NUMBER_WORDS[n]||Number(n)||1)+' bek'],
  [`\\b(?:beat(?:s|ing)?|takes? on|taking on|eludes?|outplays?) (?:(an?|the|his|her|their|${num}|\\d) )?${foe}\\b`,(_,n)=>'dribel melewati '+(NUMBER_WORDS[n]||Number(n)||1)+' bek'],
  ['\\bruns? at (?:an? |the |his |her |their )?(?:defenders?|opponents?|full[- ]?back|keeper)\\b','dribel'],
  ['\\b(?:dribbl(?:es?|ing)|carr(?:y|ies|ying) the ball|runs? with the ball)(?: (?:forwards?|down the pitch|upfield))?(?! melewati)\\b','dribel'],
  ['\\b(?:receiv(?:es?|ing)|gets?|collects?|takes?|controls?)(?: (?:the ball|a pass|the pass|possession))(?= from|,| |$)','menerima bola'],['\\breceiv(?:es?|ing)\\b','menerima'],
  ['\\b(?:cross(?:es|ing)?|whips?|delivers?)(?: (?:it|the ball|a cross))?(?: in)?(?= (?:to|for) )','crossing'],
  ['\\b(?:pass(?:es|ing)?|plays?|gives?|lays?|squares?|sends?|feeds?)(?: (?:it|the ball|a pass))?(?: (?:off|across|on))?(?= (?:to|for)? ?(?:nomor )?\\d)','umpan'],
  ['\\bhead(?:s|ing|ed)(?: (?:it|the ball))?(?: (?:in|home|goalwards))?\\b','menyundul'],['\\bhead (?:it |the ball )?(?:in|home)\\b','menyundul'],
  [`\\b(?:${shoot}|takes? a shot|has a shot|taking a shot)(?: (?:it|the ball))?(?: (?:at|on|towards?) (?:the )?goal)?\\b`,'menembak'],
  ['\\bfrom (?=nomor \\d|\\d{1,2}\\b)','dari '],['\\b(?:to|for) (?=nomor \\d|\\d{1,2}\\b)','ke '],['\\bwith (?=nomor \\d|\\d{1,2}\\b)','dengan '],
  // "to number 9, who heads it": the receiver performs the next action
  [`(nomor \\d{1,2}|\\bke \\d{1,2}),? who\\b`,(_,a)=>a+' lalu '+a.replace('ke ','nomor ')],
  // Connectors and leftovers with no football meaning of their own
  ['\\b(?:and then|then|before|after that|afterwards|followed by|finally|next)\\b','lalu'],['\\b(?:and|but|while)\\b','dan'],
  ['\\b(?:gol) (?:in|on) goal\\b','gol'],['\\b(?:in(?:to)?|on|at|towards?) (?:the )?(?:goal|net)\\b',''],
  ['\\b(?:a|an|the|his|her|their|its|it|him|them|he|she|they|does|is|are|uses?|using|performs?|with|into|of|to|for|from|tries|trying|goes|this|that|some)\\b','']
 ].map(([re,to])=>[new RegExp(re,'g'),to])
 const marker=/\b(?:the|an?|then|and|who|with|into|past|from|number|player|shoots?|shooting|scores?|pass(?:es)?|receives?|beats?|takes|hits?|saves?|saved|caught|catches|press|team|opponents?|keeper|wing|corner|camera|follow|slow|wet|dry|left|right|over|wide|misses|counter|cuts?|crosses|heads|curls?|plays?|on|one|two|three|white|red|blue|yellow|black|green)\b/
 return {rules,marker}
})()
function canonicalPrompt(raw){
 const text=raw.toLowerCase().replace(/[’‘]/g,"'")
 if(!ENGLISH.marker.test(text))return raw
 let s=' '+text.replace(/[!?]+|\.(?=\s|$)/g,',')+' '
 for(const [re,to] of ENGLISH.rules)s=s.replace(re,to).replace(/ {2,}/g,' ')
 return s.replace(/ +,/g,',').replace(/(?:, *){2,}/g,', ').replace(/(?:, *)?\b(lalu|dan)\b *,? *(?:(?:lalu|dan)\b *)*/g,', $1 ').replace(/ +,/g,',').replace(/ {2,}/g,' ').replace(/^[ ,]+|[ ,]+$/g,'').trim()
}
// Parser messages for people who wrote in English.
const ACTIONS='receive, dribble, beat a defender, pass, through ball, one-two, cross, shoot, header'
const ENGLISH_ERRORS=[
 [/^Istilah belum dikenal: (.*?)\. Istilah tersedia: (.*)$/s,'Unknown words: $1. Technique terms: $2'],
 [/^Bagian ini belum dipahami: (.*?)\. Aksi.*$/s,'Could not understand: $1. Actions: '+ACTIONS+'.'],
 [/^Belum didukung: .*$/s,'This action is not supported yet. Try a 3 v 2, 1 v 1, overlap, corner, penalty or bicycle kick, or a chain of actions: '+ACTIONS+'.'],
 [/^Prompt belum dikenali.*$/s,'Prompt not recognised. Name a scene (3 v 2, overlap, penalty) or chain actions, for example "number 10 beats a defender, then shoots".'],
 [/^Sundulan harus didahului.*$/s,'A header needs a cross first.'],[/^Sebutkan penerima.*$/s,'Name the receiver, for example "passes to number 9".'],
 [/^Maksimal melewati 2.*$/s,'A move can beat at most 2 defenders.'],[/^Tembakan atau sundulan harus.*$/s,'A shot or header must be the last action.'],
 [/^Nomor (\d+) belum menguasai bola\. Bola ada di nomor (\d+)\.$/,'Number $1 does not have the ball. Number $2 does.'],
 [/^Nomor (\d+) tidak bisa dipakai penyerang.*$/s,'Number $1 cannot attack. Use 2, 3 or 7-11 (1 and 4-6 defend).']
]
function englishError(message){
 for(const [re,to] of ENGLISH_ERRORS)if(re.test(message))return message.replace(re,to).replace(/\bnomor (?=\d)/g,'number ')
 return message
}
if(typeof module!=='undefined')module.exports={canonicalPrompt,englishError}

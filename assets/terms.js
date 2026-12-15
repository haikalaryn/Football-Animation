// Kamus istilah bola: sinonim, data gerakan/fisika, dan metadata ciri khas.
// Dipakai oleh prompt.js, sequence.js, outcome.js, match.js, dan test suite.
const FOOTBALL_TERMS={
 trivela:{
  id:'trivela',
  label:'Trivela (kaki luar)',
  contexts:['dribble','pass','cross','shot'],
  synonyms:[/\btrivela\b/,/\boutside[- ]?foot\b/,/\bkaki (?:bagian )?luar\b/,/\bsisi luar kaki\b/,/\bpunggung kaki luar\b/],
  motion:{
   surface:'outside',outside:true,move:'trivela',bendMag:1.15,power:1.04,spinAxis:'side',
   body:{hipTwist:.32,lean:.14,windup:1.08},
   signature:'Sentuhan sisi luar sepatu; kaki kanan membelok ke kanan (+Z), kaki kiri membelok ke kiri (-Z).'
  }
 },
 knuckleball:{
  id:'knuckleball',
  label:'Knuckleball',
  contexts:['shot'],
  synonyms:[/\bknuckle ?ball\b/,/\bknuckle\b/,/\btanpa putaran\b/,/\bbola goyang\b/,/\bfloating shot\b/],
  motion:{
   surface:'laces',bendMag:0,knuckle:.24,power:1.15,spin:0,
   body:{lean:.08,windup:1.15,punch:true},
   signature:'Putaran nyaris nol (bow=0) dengan goyangan lateral/vertikal acak di udara dan kecepatan tinggi.'
  }
 },
 panenka:{
  id:'panenka',
  label:'Panenka',
  contexts:['penalty','shot'],
  synonyms:[/\bpanenka\b/,/\bcungkil tengah\b/,/\bpenalti cungkil\b/],
  motion:{
   surface:'toe',loft:true,chip:true,power:.48,shotSide:0,shotHeight:'high',backspin:true,
   body:{lean:-.18,windup:1.05,decel:true},
   signature:'Ancang-ancang normal lalu cungkilan pelan ke tengah gawang (|z|<0.7) melambung di atas kiper yang terjun.'
  }
 },
 elastico:{
  id:'elastico',
  label:'Elastico (flip-flap)',
  contexts:['dribble'],
  synonyms:[/\belastico\b/,/\bflip[- ]?flap\b/,/\bakka\b/],
  motion:{
   surface:'outside-inside',move:'elastico',beat:1,
   body:{ankleWhip:true,lean:.16},
   signature:'Dorongan cepat kaki luar lalu tarikan mendadak kaki dalam ke arah berlawanan untuk mengecoh bek.'
  }
 },
 stepover:{
  id:'stepover',
  label:'Step-over (gunting)',
  contexts:['dribble'],
  synonyms:[/\bstep[- ]?overs?\b/,/\bscissors\b/,/\bgocek gunting\b/,/\btipuan kaki\b/],
  motion:{
   surface:'feint',move:'stepover',beat:1,
   body:{shoulderDrop:.24,circleLeg:true},
   signature:'Kaki melingkari bola sambil menjatuhkan bahu sebelum akselerasi keluar ke sisi berlawanan.'
  }
 },
 rabona:{
  id:'rabona',
  label:'Rabona',
  contexts:['pass','cross','shot'],
  synonyms:[/\brabona\b/,/\btendangan silang kaki\b/,/\bumpan silang kaki\b/],
  motion:{
   surface:'instep',rabona:true,bendMag:.85,power:.96,
   body:{legWrap:true,trunkTwist:.45},
   signature:'Kaki penendang menyilang di belakang kaki tumpu saat kontak bola.'
  }
 },
 chip:{
  id:'chip',
  label:'Chip / lob',
  contexts:['pass','shot'],
  synonyms:[/\bchip\b/,/\bcungkil\b/,/\blob\b/,/\bscoop\b/],
  motion:{
   surface:'toe',loft:true,chip:true,power:.62,backspin:true,shotHeight:'high',
   body:{lean:-.2,windup:.78},
   signature:'Bola dicungkil dari bawah dengan busur parabola tinggi dan kecepatan datar lebih pelan.'
  }
 },
 volley:{
  id:'volley',
  label:'Volley',
  contexts:['shot'],
  synonyms:[/\bvolleys?\b/,/\bvoli\b/,/\bhalf[- ]?volley\b/,/\bsetengah voli\b/],
  motion:{
   surface:'instep',volley:true,first:true,power:1.14,
   body:{lean:.24,windup:1.18,airStrike:true},
   signature:'Bola disambar langsung di udara (y>0.35 m) tanpa kontrol tanah dengan badan condong ke depan.'
  }
 },
 cut_inside:{
  id:'cut_inside',
  label:'Cut inside',
  contexts:['dribble'],
  synonyms:[/\bcut[- ]?inside\b/,/\bpotong ke tengah\b/,/\bmenusuk ke tengah\b/,/\bmasuk ke tengah\b/],
  motion:{
   surface:'inside',move:'cut_inside',beat:1,
   body:{lean:.26,lowCog:true},
   signature:'Dribel dari sisi sayap lalu memotong diagonal ke koridor tengah menuju gawang.'
  }
 },
 finesse:{
  id:'finesse',
  label:'Finesse / melengkung',
  contexts:['pass','shot'],
  synonyms:[/\bfinesse\b/,/\bplacing\b/,/\bplecing\b/,/\bcurler\b/,/\bmelengkung\b/,/\blengkung\b/,/\bbanana\b/,/\binside[- ]?foot\b/,/\bkaki (?:bagian )?dalam\b/],
  motion:{
   surface:'inside',bendMag:.95,power:.94,spinAxis:'side',
   body:{lean:.12,sweep:true},
   signature:'Tendangan kaki dalam melengkung berlawanan arah dengan trivela (kaki kanan membelok ke kiri, -Z).'
  }
 },
 doubletouch:{
  id:'doubletouch',
  label:'Double touch (La Croqueta)',
  contexts:['dribble'],
  synonyms:[/\bdouble[- ]?touch\b/,/\bdobel[- ]?(?:touch|tac|tach)\b/,/\b(?:la\s+)?croqueta\b/,/\bkroketa\b/],
  motion:{
   surface:'inside',move:'doubletouch',beat:1,
   body:{sideStep:true},
   signature:'Sentuhan kaki dalam menggeser bola menyamping lalu kaki satunya mendorong maju melewati tekel bek.'
  }
 },
 body_feint:{
  id:'body_feint',
  label:'Body feint',
  contexts:['dribble'],
  synonyms:[/\bbody[- ]?feint\b/,/\bfeint\b/,/\btipuan badan\b/,/\bgerak tipu\b/],
  motion:{
   surface:'inside',move:'feint',beat:1,
   body:{shoulderDrop:.22},
   signature:'Gerakan tipuan bahu dan badan untuk memancing bek sebelum akselerasi.'
  }
 },
 cutback:{
  id:'cutback',
  label:'Cutback',
  contexts:['pass'],
  synonyms:[/\bcut[- ]?back\b/,/\bumpan tarik\b/,/\btarik ke belakang\b/],
  motion:{
   surface:'inside',cutback:true,power:.95,
   body:{lean:.1},
   signature:'Umpan datar menyilang ke arah belakang/sejajar menuju kotak penalti.'
  }
 },
 first_time:{
  id:'first_time',
  label:'First time',
  contexts:['pass','cross','shot'],
  synonyms:[/\bfirst[- ]?time\b/,/\btanpa kontrol\b/,/\bone[- ]?touch\b/,/\bsatu sentuhan\b/],
  motion:{
   first:true,
   signature:'Bola langsung diumpan atau ditembak pada sentuhan pertama tanpa kontrol terlebih dahulu.'
  }
 }
}

// Sides are seen by the shooter. Attacks run toward +X, so his right is +Z.
const CORNER_TARGETS=[
 {re:/\b(?:(?:pojok|sudut)\s+)?kanan\s+atas\b|\b(?:pojok|sudut)\s+atas\s+kanan\b|\btop\s+right\b/,side:1,height:'high'},
 {re:/\b(?:(?:pojok|sudut)\s+)?kiri\s+atas\b|\b(?:pojok|sudut)\s+atas\s+kiri\b|\btop\s+left\b/,side:-1,height:'high'},
 {re:/\b(?:(?:pojok|sudut)\s+)?kanan\s+bawah\b|\bbottom\s+right\b/,side:1,height:'low'},
 {re:/\b(?:(?:pojok|sudut)\s+)?kiri\s+bawah\b|\bbottom\s+left\b/,side:-1,height:'low'},
 {re:/\b(?:pojok|sudut)\s+kanan\b|\btiang\s+kanan\b/,side:1},
 {re:/\b(?:pojok|sudut)\s+kiri\b|\btiang\s+kiri\b/,side:-1},
 {re:/\btengah\s+gawang\b|\bke\s+tengah\b/,side:0}
]

function matchTerms(text){
 const found=[]
 for(const term of Object.values(FOOTBALL_TERMS)){
  for(const re of term.synonyms){
   if(re.test(text)){found.push(term);break}
  }
 }
 return found
}

function readCornerTarget(text){
 // "Potong ke tengah" moves the dribbler, not the aim of the shot.
 for(const re of FOOTBALL_TERMS.cut_inside.synonyms)text=text.replace(re,' ')
 for(const c of CORNER_TARGETS){
  if(c.re.test(text))return {shotSide:c.side,shotHeight:c.height}
 }
 return {}
}

// Strip all known football terms, presets, modifiers, numbers, and common connectors
// to detect unknown football terms instead of silently ignoring them.
const KNOWN_FILLER=/\b(?:tolong|please|coba|mau|pengen|pengin|ingin|minta|dong|deh|ya|yuk|kan|aja|buat|buatkan|buatin|bikin|bikinkan|bikinin|make|create|show|tampilkan|animasi|animasikan|video|adegan|skenario|simulasi|simulasikan|demo|tapi|tetapi|namun|but|lewatin|ngelewatin|dribbles|shoots|passes|crosses|beats|past|defenders?|players?|attack|seorang|sebuah|yang|dan|atau|dengan|untuk|kepada|pada|dari|ke|di|saat|ketika|lalu|kemudian|setelah|itu|dilanjutkan|diakhiri|diikuti|terus|sambil|menuju|arah|kecepatan|jarak|secara|lebih|sangat|sekali|agak|sedikit|nya|and|then|followed|by|ending|with|from|to|at|in|on|the|a|an|nomor|pemain|no|bola|ball|bek|lawan|defender|penyerang|striker|bek sayap|fullback|kiper|keeper|gawang|goal|kotak|area|pertahanan|penalti|penalty|titik putih|12 pas|kaki|kanan|kiri|foot|left|right|footed|kidal|menerima|terima|receive|mendapat|dapat|dribel|dribble|menggiring|giring|membawa|bawa|melewati|lewati|beat|carry|gocek|kocek|nggocek|umpan|oper|pass|memberi|memberikan|terobosan|through|crossing|silang|lambung|cross|satu|dua|one|two|wall|give|go|tembak|nembak|menembak|tembakan|shoot|shot|sepakan|tendang|nendang|menendang|tendangan|finish|mencetak|cetak|gol|sundul|disundul|nyundul|menyundul|sundulan|header|langsung|sayap|sisi|pojok|sudut|atas|bawah|tengah|tinggi|ketinggian|setinggi|rendah|setengah|sedang|mid|high|low|over|meter|m|cm|rumput|basah|kering|tim|utama|bertahan|menyerang|baju|jersey|celana|sepatu|kaus|kaos|sarung|tangan|gloves?|panel|strip|garis|polos|bergaris|ganti|pakai|menggunakan|memakai|jadi|menjadi|warna|berwarna|merah|biru|kuning|putih|hitam|hijau|ungu|oranye|pink|navy|marun|kamera|camera|top|view|orbit|ikuti|close|dekat|taktik|landscape|portrait|horizontal|mendatar|vertikal|highlight|tanpa|grafis|overlay|panah|clean|offside|no|without|matikan|agresif|aggressive|pasif|santai|passive|lambat|slow|reset|latihan|murni|pendukung|vs|melawan|x|ditangkap|tangkap|catch|diamankan|ditepis|menepis|tepis|parry|ditinju|meninju|punch|mistar|crossbar|melambung|meleset|melenceng|tidak|tak|masuk|keluar|gagal|kena|mengenai|miss|wide|tiang|post|menyusur|tanah|ground|bicycle|overhead|salto|gunting|chilena|kick|corner|sepak|inverted|pressing|build|up|overlap|low|block|lindungi|shield|tahan|perebutan|perebut|rebut|lepas|loose|intercept|saling|operan|mengoper|bergantian|udara|aerial|duel|sudut|belakang|sendiri|escape|exchange|contest|custom|counter|serangan|balik|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|football|animation|kencang|pelan|keras|tajam|cepat|mendekati|menghadapi|menguasai|berlari|lari|berputar|putar|menunggu|tunggu|mengejar|menutup|membuka|ruang|bagian|kecil|pendek|panjang|jauh|dekat|pertama|terakhir|saja|lagi|pun|akan|bisa|sudah|belum|membuat|lakukan|melakukan|coba|posisi|berhasil|melompat|lompat|terbang)\b/gi

function findUnknownTerms(text){
 let s=text.toLowerCase().replace(/#[0-9a-f]{6}\b/g,' ')
 for(const term of Object.values(FOOTBALL_TERMS)){
  for(const re of term.synonyms)s=s.replace(new RegExp(re.source,'gi'),' ')
 }
 for(const c of CORNER_TARGETS)s=s.replace(new RegExp(c.re.source,'gi'),' ')
 s=s.replace(/\b\d+ *(?:vs?|x) *\d+\b/g,' ').replace(KNOWN_FILLER,' ').replace(/\b\d+(?:[.,]\d+)?\b/g,' ').replace(/[^\p{L}\p{N}-]+/gu,' ').trim()
 if(!s)return []
 return s.split(/\s+/).filter(w=>w.length>1)
}

if(typeof module!=='undefined')module.exports={FOOTBALL_TERMS,CORNER_TARGETS,matchTerms,readCornerTarget,findUnknownTerms}

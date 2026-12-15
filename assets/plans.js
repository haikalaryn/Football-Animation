// Scene plans: [seconds, x, z, heading in degrees clockwise from +Z].
// A touch belongs to an actor. A free endpoint belongs to the ball.
function planPlay(options){
 const {kind,pressure=1,wing=0}=options
 if(kind==='sequence')return planSequence(options)
 if(kind==='custom')return validateCustomPlan(options.custom||penaltyPlan)
 const players=[],events=[],notes=[]
 const add=(n,red,keys)=>players.push({n,red,keys})
 const tap=(t,n,type='carry',bend=0)=>events.push({t,n,type,bend})
 const free=(t,x,z,y=.11)=>events.push({t,x,z,y,type:'free'})
 const note=(t,label)=>notes.push({t,label})
 let duration=8
 if(kind==='bicycle'){
  duration=4.85
  const s=wing||1
  add(11,false,[[0,-4.9,7.5*s,s>0?115:65],[.65,-3.41,7.06*s,s>0?117:63],[1.32,-1.68,6.25*s,s>0?153:27],[2.3,-.67,5.33*s,141],[duration,.78,4.5*s,114]])
  add(7,false,[[0,.42,-1.26,52],[1.09,1.86,-.86,25],[1.92,2.81,-.28,-58],[2.28,3.02,-.18,-86],[2.78,3.47,-.1,-90],[3.25,3.96,-.1,-90],[3.64,4.07,-.1,-90],[duration,4.07,-.1,-90]])
  add(4,true,[[0,2.21,-3.23,-24],[1.7,3.68,-2.44,-39],[2.77,6.66,-2.07,-52],[3.7,7.4,-1.78,79],[duration,6.58,-1.77,87]])
  add(5,true,[[0,-1.44,5.1*s,-42],[1.32,-.14,4.7*s,-55],[2.74,1.32,2.37*s,91],[duration,3.76,1.92*s,104]])
  tap(0,11);tap(.65,11);tap(1.32,11,'loft',.36*s);tap(2.78,7,'bicycle',.25*s)
  note(0,'Buka jalur crossing');note(1.32,'Umpan lambung');note(2.23,'Tolakan dan ayunan');note(2.78,'Bicycle kick');note(3.42,'Penyelesaian')
 }else if(kind==='build'||kind==='high'||kind==='invert'){
  const invert=kind==='invert',high=kind==='high',sign=high?-1:1
  duration=6.1
  const run=(n,def,rows)=>add(n,def,rows.map(([t,x,z,h])=>[t,x*sign,z*sign,h+(high?180:0)]))
  run(invert?8:1,high,[[0,-8,.5,50],[.84,-7.52,.81,52],[2,-7.24,1,72],[6.1,-6.79,1.5,85]])
  run(7,high,[[0,-3,4.1,184],[1.78,-2.22,4.32,205],[2.49,-1.97,4.27,151],[4,.19,4.14,100],[6.1,3.86,4.28,105]])
  run(11,high,invert?[[0,-2.8,7.31,130],[1.75,-.28,5.78,127],[3.44,2.23,1.36,15],[4.27,3.24,1.01,110],[6.1,6.44,.33,98]]:[[0,1.51,-2.71,4],[2.59,1.78,-.27,-16],[3.44,2.24,.78,-21],[4.27,3.24,1,78],[6.1,6.44,.33,98]])
  run(4,!high,[[0,1.65,3.27,-81],[1.6,-.55,3.64,-60],[2.4,-1+(1-pressure)*1.6,3.69,-54],[3.6,.26,2.48,102],[6.1,4.12,1.17,98]])
  run(5,!high,[[0,-2.1,-1.03,-58],[1,-4.75,.16,-77],[2.45,-3.31,1.84,29],[4,-.78,.32,95],[6.1,2.1,-.25,79]])
  tap(.84,invert?8:1,'pass');tap(1.78,7,'control');tap(2.49,7,'pass');tap(3.44,11,'control');tap(4.27,11);tap(5.1,11);tap(6.1,11,'settle')
  note(0,invert?'Bek sayap mulai lebar':high?'Tekan kiper':'Bangun dari kiper');note(1.8,invert?'Masuk ke poros':'Tekan penerima');note(2.49,'Umpan ke tengah');note(3.44,'Lolos dari tekanan')
 }else if(kind==='exchange'){
  duration=5.4
  add(7,false,[[0,-3.52,.28,92],[.64,-3.34,.23,92],[1.54,-2.98,.13,89],[2.88,-2.65,.34,96],[4.36,-2.56,.41,96],[5.4,-2.2,.3,98]])
  add(11,false,[[0,3.45,-.53,-77],[1.54,3.06,-.2,-81],[2.27,2.94,-.12,-88],[3.35,2.8,-.01,-86],[4.36,2.65,-.12,-86],[5.4,2.6,-.24,-70]])
  tap(.64,7,'pass');tap(1.54,11,'control');tap(2.27,11,'pass');tap(3.24,7,'control');tap(3.75,7,'pass');tap(4.62,11,'control');tap(5.4,11,'settle')
  note(0,'Saling oper');note(1.54,'Kontrol dan kembalikan');note(3.24,'Dua sentuhan')
 }else if(kind==='contest'){
  duration=5.7
  const win=pressure>=1
  const path=[[0,-3.74,.34,92],[1.24,-1.72,.12,92],[1.93,-.54,.12,92],[2.4,-.19,.57,57],[3.24,.43,1.29,82],[4.17,2.51,1.37,98],[5.7,4.95,.88,110]]
  const rival=[[0,3.25,-.36,-89],[1.24,1.61,-.19,-85],[1.93,.52,-.14,-89],[2.4,.29,-.73,-117],[3.24,-.73,-1.16,-94],[4.17,-2.99,-1.12,-86],[5.7,-5.38,-.8,-83]]
  const loser=win?path:rival
  const sign=win?1:-1
  loser.splice(4,3,[3.24,.05*sign,.58*sign,-60*sign],[4.17,-1.54*sign,.12*sign,-104*sign],[5.7,-3.91*sign,.02*sign,-108*sign])
  add(7,false,path);add(4,true,rival)
  const winner=win?4:7
  free(0,0,-2.45);tap(1.93,winner,'control');tap(2.4,winner);tap(3.24,winner);tap(4.17,winner);tap(5.05,winner);tap(5.7,winner,'settle')
  note(0,'Bola lepas');note(1.93,win?'Bek merebut bola':'Penyerang lolos');note(2.4,'Transisi')
 }else if(kind==='escape'){
  duration=8.6
  add(7,false,[[0,-1.55,-.9,30],[1.05,-1,-.28,-25],[1.95,-.86,.02,-48],[2.46,-.65,.36,3],[3.04,-.5,1.28,23],[3.68,.42,2.14,70],[4.38,2.44,2.38,90],[5.06,4.73,2.18,102],[5.85,6.46,1.74,136],[6.55,7.11,1.39,129],[7.71,7.96,.98,115],[8.6,8.14,.9,130]])
  add(11,false,[[0,-6,1,100],[.92,-5.76,.93,105],[1.6,-5.16,.45,136],[2.7,-3.62,-1.81,130],[3.9,.06,-2.6,87],[5.4,5.22,-2.48,84],[6.2,7.59,-2.14,64],[6.93,9.02,-1.57,-30],[7.62,9.15,-1.24,17],[8.6,9.38,-1.03,38]])
  add(4,true,[[0,2.66,-1.95,-61],[1.03,2.13,-1.73,-56],[2.01,.95,-.6,-57],[2.76,.38+(1-pressure)*1.3,.56,-48],[3.42,.28,1.27,7],[4.07,.68,1.34,59],[5.51,4.3,.81,112],[6.72,6.15,-.48,112],[8.6,7.79,-.82,98]])
  tap(.92,11,'pass');tap(1.95,7,'control');tap(2.46,7);tap(3.04,7);tap(3.68,7);tap(4.38,7);tap(5.06,7);tap(5.85,7,'pass',.18);tap(6.93,11,'control');tap(7.62,11,'control');tap(8.6,11,'settle')
  note(0,'Cek bahu');note(.92,'Umpan masuk');note(1.95,'Sentuhan pertama');note(2.6,'Lepas dari tekanan');note(3.68,'Akselerasi');note(5.85,'Umpan balik');note(6.93,'Kontrol')
 }else if(kind==='counter'||kind==='overlap'||kind==='duel'){
  const duel=kind==='duel',overlap=kind==='overlap'
  duration=6.8
  // The near defender closes down. Score both passing lanes against the cover.
  const cover=[1.4,options.cover??-1.8]
  const score=s=>Math.hypot(cover[0]-1.5,cover[1]-3.3*s)
  const side=wing||(score(1)>score(-1)?1:-1)
  const flank=side===1?11:9
  const z=side
  add(7,false,[[0,-6,0,90],[.7,-5.33,0,90],[1.43,-3.62,.04*z,84],[2.12,-1.88,.32*z,80],
    [2.81,-.62,.74*z,duel?90-62*z:90-32*z],[3.52,.54,duel?2.12*z:1*z,duel?90-21*z:93],
    [4.2,2.36,duel?2.46*z:.44*z,90],[5.01,4.86,duel?2.21*z:.2*z,90-18*z],[5.67,6.39,.74*z,90+19*z],[6.8,7.42,.59*z,90]])
  if(!duel){
   add(flank,false,[[0,overlap?-7.45:-5.5,overlap?1.02*z:3.66*z,90-12*z],[1.51,-3.93,3.86*z,89],[2.9,.24,3.99*z,93+6*z],[3.66,2.23,3.41*z,90+50*z],[4.29,3.48,2.91*z,90+36*z],[5.41,5.48,2.9*z,90+12*z],[6.8,6.81,2.56*z,90+23*z]])
   if(!overlap)add(side===1?9:11,false,[[0,-5.03,-3.49*z,90],[1.71,-1.84,-3.9*z,90],[3.61,2.29,-3.87*z,90],[5.07,5.5,-2.92*z,90-17*z],[6.8,7.09,-2.06*z,90-30*z]])
  }
  add(4,true,[[0,-.18,.02,-90],[1.54,-.51,.02,-90],[2.4,-.56+(1-pressure)*1.28,.08*z,-90+30*z],[2.98,-.02,.02*z,-90+75*z],[3.76,.94,-.27*z,90-35*z],[5.27,4,.02*z,90],[6.8,6.13,-.04*z,90]])
  if(!duel&&!overlap)add(5,true,[[0,1.72,cover[1],-90],[2.81,cover[0],cover[1],-90],[3.7,2.45,-1.04*z,0],[4.87,4.67,-1*z,68],[6.8,6.67,-.89*z,90]])
  for(const t of [0,.7,1.43,2.12])tap(t,7)
  if(duel){for(const t of [2.81,3.52,4.2,5.01])tap(t,7)}
  else {tap(2.81,7,'pass',.19*z);tap(3.66,flank,'control');tap(4.29,flank,'pass',-.17*z);tap(5.01,7,'control')}
  tap(5.67,7,'shot',.69*z);free(6.8,18,-2.1*z,0.11)
  note(0,duel?'Hadapi bek':overlap?'Overlap':'Serangan balik');note(1.7,'Bek menutup ruang')
  note(2.81,duel?'Ubah arah':side===1?'Buka sisi dekat':'Buka sisi jauh')
  if(!duel)note(4.29,'Umpan silang datar')
  note(5.67,'Tembakan melengkung')
 }else if(kind==='aerial'||kind==='corner'){
  duration=5.2
  add(11,false,[[0,-6.1,2.33,110],[.85,-5,2,110],[1.78,-4.08,1.77,115],[5.2,-3.25,1.53,115]])
  add(7,false,[[0,-1.41,-1.18,69],[1.19,.03,-.88,62],[1.98,1.58,-.48,26],[2.35,2,-.25,-13],[3.3,2.73,.06,85],[5.2,3.73,.07,90]])
  add(4,true,[[0,.16,-2.42,41],[1.55,1.89,-1.87,40],[2.35,2.3,-.98,-22],[3.4,3.02,-.84,60],[5.2,4.12,-.81,90]])
  tap(.85,11,'loft',.44);tap(2.35,7,'header',-.33);free(5.2,12,.75)
  note(0,'Persiapan crossing');note(.85,'Umpan lambung');note(2.1,'Duel udara');note(2.35,'Sundulan dan pantulan')
 }else if(kind==='shield'){
  duration=5
  add(7,false,[[0,-1.5,0,80],[1,-.32,.28,64],[2,.09,.47,36],[2.75,.44,.64,66],[3.4,1.35,1,85],[4.1,3.14,1.07,91],[5,4.22,.99,95]])
  add(4,true,[[0,-2.1,-1.44,35],[1,-.59,-.59,15],[2,-.08,-.17,14],[2.78,.36,-.05,31],[3.52,1.03,.12,59],[5,3.4,.35,60]])
  for(const t of [0,1,2,2.75,3.4,4.1])tap(t,7)
  tap(5,7,'settle');note(0,'Kejar bola');note(1,'Lindungi bola');note(2.75,'Putar dan lepas')
 }else throw Error('Unknown scenario '+kind)
 return {players,events,notes,duration}
}


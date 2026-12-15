// Optional user characters. A rigged GLB or FBX replaces the low-poly template
// of one shirt number. The template rig still performs every move, invisibly;
// this module copies its pose onto the imported skeleton each frame. Nothing
// is remembered between frames, so seeking backwards stays exact.
const FootballAvatar=(()=>{
 const Q=()=>new T.Quaternion(),DOWN=v3(0,-1,0),SIDES=['R','L']
 // Template bodies are scaled unevenly, so their world rotations need normalising.
 const world=o=>o.getWorldQuaternion(Q()).normalize(),pos=o=>o.getWorldPosition(v3())
 const PARTS={
  upleg:['upleg','upperleg','thigh'],leg:['leg','lowerleg','calf','shin'],foot:['foot','ankle'],toe:['toebase','toe','toes','ball'],
  arm:['arm','upperarm'],forearm:['forearm','lowerarm'],hand:['hand','wrist']
 }
 const PART=Object.fromEntries(Object.entries(PARTS).flatMap(([k,list])=>list.map(x=>[x,k])))
 const LABEL={hips:'pinggul',spine:'punggung',head:'kepala',upleg:'paha',leg:'betis',foot:'kaki',arm:'lengan atas',forearm:'lengan bawah'}
 // Understands Mixamo, Ready Player Me, VRM/VRoid, Unreal and Blender names.
 function readBone(raw){
  let s=raw.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  s=s.replace(/^(?:mixamorig ?\d*|j bip|def|bip ?\d+|armature|cc base) /,'').replace(/^mixamorig\d*/,'').trim()
  let side=''
  const take=(re,v)=>{if(!side&&re.test(s)){side=v;s=s.replace(re,' ').trim()}}
  take(/^left ?|(?:^| )left$/,'L');take(/^right ?|(?:^| )right$/,'R');take(/(?:^| )l(?: |$)/,'L');take(/(?:^| )r(?: |$)/,'R')
  s=s.replace(/^c /,'').replace(/ /g,'')
  if(side)return PART[s]?{part:PART[s],side}:null
  if(/^(hips?|pelvis)$/.test(s))return {part:'hips',side}
  if(/^(spine\d*|chest|upperchest|torso|abdomen)$/.test(s))return {part:'spine',side}
  if(/^neck\d*$/.test(s))return {part:'neck',side}
  return s==='head'?{part:'head',side}:null
 }
 function mapBones(model){
  const map={spine:[]}
  let count=0
  model.traverse(o=>{
   if(!o.isBone)return
   count++
   const hit=readBone(o.name)
   if(!hit)return
   if(hit.part==='spine')map.spine.push(o)
   else map[hit.part+hit.side]??=o
  })
  if(!count)throw Error('Karakter ini belum punya rig (tulang). Pasang rig dulu, misalnya lewat Mixamo, lalu ekspor lagi.')
  const missing=[]
  for(const k of ['hips','head'])if(!map[k])missing.push(LABEL[k])
  if(!map.spine.length)missing.push(LABEL.spine)
  for(const k of ['upleg','leg','foot','arm','forearm'])for(const s of SIDES)if(!map[k+s])missing.push(LABEL[k]+(s==='R'?' kanan':' kiri'))
  if(missing.length)throw Error('Rig tidak dikenali. Tulang yang tidak ditemukan: '+missing.join(', ')+'. Pakai rig manusia dengan nama tulang Mixamo, VRM, Unreal atau Blender.')
  return map
 }
 // A texture that never arrived would render black. Fall back to plain colour.
 const loaded=x=>x?.image&&(x.image.width||x.image.data)?x:null
 function material(old){
  const list=Array.isArray(old)?old:[old]
  const out=list.map(m=>new T.MeshStandardMaterial({
   name:m.name,map:loaded(m.map),normalMap:loaded(m.normalMap),color:m.color?.clone()||new T.Color(0xffffff),vertexColors:m.vertexColors,
   side:m.side,roughness:.86,metalness:0,alphaTest:m.transparent||m.alphaTest?.36:0
  }))
  return Array.isArray(old)?out:out[0]
 }
 // One model can dress a whole team. Garments are found by mesh or material
 // name, reduced to neutral fabric detail, then coloured like the template kit.
 const GARMENT=[['hair',/hair|beard|brow|moustache|mustache/i],['eyes',/eye|lash|teeth|tongue|glass/i],['boots',/shoe|boot|sneaker|footwear|cleat/i],
  ['shorts',/bottom|pant|short(?!s?leeve)|trouser|jean|skirt/i],['shirt',/top|shirt|jersey|torso|jacket|hoodie|sweater|cloth/i],['skin',/body|skin|head|face|arm|hand|leg/i]]
 const garment=(...names)=>{for(const n of names)for(const [k,re] of GARMENT)if(re.test(n||''))return k;return null}
 const neutral=new WeakMap()
 function detail(map){
  if(neutral.has(map))return neutral.get(map)
  const size=Math.min(1024,map.image.width),c=document.createElement('canvas');c.width=c.height=size
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(map.image,0,0,size,size)
  const d=g.getImageData(0,0,size,size),p=d.data
  let sum=0,count=0
  const lum=i=>.3*p[i]+.59*p[i+1]+.11*p[i+2]
  for(let i=0;i<p.length;i+=4)if(p[i+3]>40){const v=lum(i);if(v>4){sum+=v;count++}}
  const mean=sum/Math.max(1,count)||1
  for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=Math.min(255,232*Math.pow(Math.max(.08,lum(i)/mean),.55))
  g.putImageData(d,0,0)
  const out=new T.CanvasTexture(c)
  for(const k of ['wrapS','wrapT','flipY','colorSpace','channel','anisotropy'])out[k]=map[k]
  out.repeat.copy(map.repeat);out.offset.copy(map.offset);out.needsUpdate=true
  neutral.set(map,out);return out
 }
 function variant(meshes,profile){
  const parts=[]
  for(const mesh of meshes)for(const m of [mesh.material].flat()){
   const kind=garment(mesh.name,m.name)
   if(!kind||kind==='eyes')continue
   if(kind==='skin'){
    // Only darken: the source skin is the lightest tone its texture can show.
    const tone=new T.Color(profile.skin),light=new T.Color(0xe3a074)
    m.color.multiply(new T.Color(Math.min(1,tone.r/light.r),Math.min(1,tone.g/light.g),Math.min(1,tone.b/light.b)))
   }else{
    if(m.map)m.map=detail(m.map)
    m.color.set(kind==='hair'?profile.hair:0xffffff)
    if(kind!=='hair')parts.push([kind,m])
   }
   m.needsUpdate=true
  }
  const dressed=parts.some(p=>p[0]==='shirt')
  return {dressed,paint:wear=>{for(const [kind,m] of parts)if(wear[kind])m.color.copy(wear[kind].color)}}
 }
 function bind(model,rig,team=false){
  const bones=mapBones(model),holder=new T.Group()
  holder.name='Avatar';holder.add(model)
  const meshes=[],extra=[]
  model.traverse(o=>{
   if(o.isLight||o.isCamera)extra.push(o)
   // Exporters leave stray props, such as bone display shapes, beside the body.
   let carried=o.isSkinnedMesh
   for(let b=o.parent;b&&!carried;b=b.parent)carried=b.isBone
   if(o.isMesh&&!carried)extra.push(o)
   else if(o.isMesh){meshes.push(o);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.material=material(o.material)}
  })
  extra.forEach(o=>o.removeFromParent())
  const look=team?variant(meshes,rig.profile):null
  if(!meshes.some(m=>m.isSkinnedMesh))throw Error('Tidak ada bentuk tubuh yang menempel ke rig. Ekspor ulang karakter beserta mesh-nya.')
  for(const m of meshes)if(m.isSkinnedMesh)m.skeleton.pose()
  holder.updateMatrixWorld(true)
  // Stand the character upright facing +Z from its own hips, whatever its axes.
  const left=pos(bones.uplegL).sub(pos(bones.uplegR)).normalize()
  const up=pos(bones.head).sub(pos(bones.hips));up.addScaledVector(left,-up.dot(left)).normalize()
  const basis=new T.Matrix4().makeBasis(left,up,left.clone().cross(up))
  holder.quaternion.setFromRotationMatrix(basis).invert()
  holder.updateMatrixWorld(true)
  const length=(a,b)=>pos(a).distanceTo(pos(b))
  const reach=SIDES.reduce((s,k)=>s+length(bones['upleg'+k],bones['leg'+k])+length(bones['leg'+k],bones['foot'+k]),0)/2
  if(!(reach>0))throw Error('Panjang kaki karakter tidak terbaca.')
  holder.scale.setScalar(.854*rig.profile.height/reach)
  holder.updateMatrixWorld(true)
  const rest=new Map(),all=[bones.hips,...bones.spine,bones.neck,bones.head]
  for(const s of SIDES)for(const k of ['upleg','leg','foot','arm','forearm'])all.push(bones[k+s])
  for(const b of all)if(b)rest.set(b,world(b))
  const rotate=(b,delta)=>b.quaternion.copy(world(b.parent).invert()).multiply(delta).multiply(rest.get(b))
  const vec=(a,b)=>pos(b).sub(pos(a))
  const limbs=SIDES.map(s=>{
   const upper=vec(bones['arm'+s],bones['forearm'+s])
   const lower=bones['hand'+s]?vec(bones['forearm'+s],bones['hand'+s]):upper.clone()
   return {
    u:vec(bones['upleg'+s],bones['leg'+s]),l:vec(bones['leg'+s],bones['foot'+s]),upper,lower,
    hangU:Q().setFromUnitVectors(upper.clone().normalize(),DOWN),hangL:Q().setFromUnitVectors(lower.clone().normalize(),DOWN)
   }
  })
  // The vertices that follow each foot are the real shoe, used for ground and
  // ball contact. Others are sampled to keep a lying body out of the grass.
  const shoes=[[],[]],samples=[],point=v3()
  const ankles=SIDES.map(s=>pos(bones['foot'+s]))
  for(const m of meshes){
   const n=m.geometry.attributes.position.count,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight
   for(let i=0;i<n;i+=Math.max(1,Math.floor(n/60)))samples.push([m,i])
   if(!m.isSkinnedMesh)continue
   const owner=m.skeleton.bones.map(b=>{
    for(let o=b;o;o=o.parent){if(o===bones.footR)return 0;if(o===bones.footL)return 1}
    return -1
   })
   for(let i=0;i<n;i++){
    const w=[0,0]
    for(let k=0;k<4;k++){const side=owner[si.getComponent(i,k)];if(side>=0)w[side]+=sw.getComponent(i,k)}
    const side=w[0]>.5?0:w[1]>.5?1:-1
    if(side>=0)shoes[side].push(m.localToWorld(m.getVertexPosition(i,point)).clone().sub(ankles[side]))
   }
  }
  const soles=shoes.map(list=>{
   if(list.length<4)return [v3(0,-.079,-.06),v3(0,-.079,.18)]
   const step=Math.ceil(list.length/700)
   return list.filter((_,i)=>i%step===0)
  })
  const floor=(i,rot)=>{
   const up=v3(0,1,0).applyQuaternion(rot.clone().invert())
   let low=0
   for(const v of soles[i])low=Math.min(low,up.dot(v))
   return .003-low
  }
  const ankle=SIDES.map((_,i)=>floor(i,Q())-.082)
  for(const s of SIDES)model.traverse(o=>{
   // Relax open T-pose fingers when the rig has them.
   const f=o.isBone&&/(index|middle|ring|pinky|little)\D*([123])\D*$/i.exec(o.name)
   if(!f||!bones['hand'+s]?.getObjectById(o.id))return
   const limb=limbs[s==='R'?0:1],axis=v3(0,0,s==='R'?1:-1)
   if(Math.abs(limb.lower.clone().normalize().x)<.6)return
   o.rotateOnAxis(axis.applyQuaternion(world(o).invert()),f[2]==='1'?.28:.41)
  })
  // Two-bone reach. The base rotations carry the twist of the template limb.
  function reachTo(a,b,u,l,baseU,baseL,target,pole){
   const origin=pos(a),axis=target.clone().sub(origin),A=u.length(),B=l.length()
   const d=clamp(axis.length(),Math.abs(A-B)+.02,A+B-.001);axis.normalize()
   pole=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize()
   const p=(d*d+A*A-B*B)/(2*d)
   const first=axis.clone().multiplyScalar(p).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-p*p)))
   const second=axis.multiplyScalar(d).sub(first)
   for(const [bone,restDir,dir,base] of [[a,u,first,baseU],[b,l,second,baseL]]){
    const aim=restDir.clone().normalize().applyQuaternion(base)
    rotate(bone,Q().setFromUnitVectors(aim,dir.normalize()).multiply(base))
   }
  }
  function apply(rig,actions,t,ballAt){
   rig.player.updateMatrixWorld(true)
   const pelvis=world(rig.hips),chest=world(rig.body),skull=world(rig.head)
   rotate(bones.hips,pelvis)
   bones.spine.forEach((b,i)=>rotate(b,pelvis.clone().slerp(chest,(i+1)/bones.spine.length)))
   if(bones.neck)rotate(bones.neck,chest.clone().slerp(skull,.42))
   rotate(bones.head,skull)
   // Meet at the hip joints, not at the hips bone, whose height varies by rig.
   const hip=pos(bones.uplegR).add(pos(bones.uplegL)).multiplyScalar(.5)
   holder.position.add(pos(rig.hips).sub(hip));holder.updateMatrixWorld(true)
   const b=ballAt(t),contact=v3(...b)
   SIDES.forEach((s,i)=>{
    const leg=rig.legs[i],{u,l,upper,lower,hangU,hangL}=limbs[i]
    const thigh=world(leg.thigh),shin=world(leg.shin),boot=world(leg.boot)
    const target=pos(leg.boot).addScaledVector(v3(0,1,0).applyQuaternion(boot),ankle[i])
    target.y=Math.max(target.y,floor(i,boot))
    // Put this character's own shoe, longer or wider, exactly on the ball.
    let edge=0
    for(const e of actions)if(e.type!=='header'&&e.type!=='bicycle'&&(e.foot==='left'?1:0)===i)edge=Math.max(edge,1-smooth(Math.abs(t-e.t),.016,.115))
    if(edge)for(let k=0;k<4;k++){
     let gap=Infinity
     const near=v3()
     for(const v of soles[i]){
      const p=v.clone().applyQuaternion(boot).add(target),d=p.distanceTo(contact)
      if(d<gap){gap=d;near.copy(p)}
     }
     const shift=clamp(gap-.11,-.09,.09)
     if(Math.abs(shift)<.001)break
     const dir=contact.clone().sub(near);dir.y*=.2;dir.normalize()
     target.addScaledVector(dir,shift*edge)
     target.y=Math.max(target.y,floor(i,boot))
    }
    reachTo(bones['upleg'+s],bones['leg'+s],u,l,thigh,shin,target,v3(0,0,1).applyQuaternion(thigh))
    rotate(bones['foot'+s],boot)
    const armU=world(rig.arms[i]),armL=world(leg.elbow)
    if(rig.profile.number===1){
     // A keeper's hands must arrive where the template gloves meet the ball.
     const palm=leg.elbow.localToWorld(v3(0,-.27,0))
     reachTo(bones['arm'+s],bones['forearm'+s],upper,lower,armU.clone().multiply(hangU),armL.clone().multiply(hangL),palm,v3(0,0,-1).applyQuaternion(armU))
    }else{
     rotate(bones['arm'+s],armU.multiply(hangU));rotate(bones['forearm'+s],armL.multiply(hangL))
    }
   })
   holder.updateMatrixWorld(true)
   // Dives and falls: lift the whole body if this character is bulkier.
   if(v3(0,1,0).applyQuaternion(chest).y<.72){
    let low=0
    for(const [m,i] of samples)low=Math.min(low,m.localToWorld(m.getVertexPosition(i,point)).y)
    if(low<0){holder.position.y-=low;holder.updateMatrixWorld(true)}
   }
  }
  return {holder,bones,apply,meshes,soles,look}
 }
 async function parse(buffer,name){
  if(buffer.byteLength>150e6)throw Error(name+' terlalu besar (maksimal 150 MB). Kecilkan teksturnya dulu.')
  const head=new TextDecoder('latin1').decode(new Uint8Array(buffer,0,Math.min(400,buffer.byteLength)))
  try{
   if(head.startsWith('glTF'))return (await new CharacterLoaders.GLTFLoader().parseAsync(buffer,'')).scene
   if(head.startsWith('Kaydara FBX')||/FBX/.test(head)){
    // Embedded images load through the manager, so wait for them too.
    const manager=new T.LoadingManager()
    let busy=false,done
    const ready=new Promise(ok=>done=ok)
    manager.onStart=()=>busy=true;manager.onLoad=done;manager.onError=()=>{}
    const model=new CharacterLoaders.FBXLoader(manager).parse(buffer,'')
    if(busy)await Promise.race([ready,new Promise(ok=>setTimeout(ok,15000))])
    return model
   }
  }catch(err){
   if(/draco|meshopt|ktx|basis/i.test(err.message))throw Error(name+' memakai kompresi yang belum didukung. Ekspor ulang GLB tanpa kompresi Draco, Meshopt atau KTX2.')
   if(/FBX version/i.test(err.message))throw Error(name+' memakai FBX versi lama. Unduh ulang sebagai "FBX Binary" atau GLB, atau minta agent memakai --player supaya dikonversi lewat Blender.')
   throw Error(name+' tidak bisa dibaca: '+err.message)
  }
  throw Error(name+' bukan file GLB atau FBX. Untuk .gltf, ekspor ulang sebagai satu file .glb.')
 }
 const active=new Map()
 function remove(number){
  const a=active.get(number);if(!a)return
  scene.remove(a.holder);active.delete(number)
  a.holder.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose()}})
 }
 // Bind before removing the old one, so a bad file never loses a good character.
 function use(number,model,team=false){
  const source=squad.find(o=>o.profile.number===number)
  if(!source)throw Error('Nomor '+number+' tidak ada. Pakai nomor 1 sampai 11.')
  const avatar=bind(CharacterLoaders.clone(model),source,team)
  remove(number);active.set(number,avatar);scene.add(avatar.holder)
  return avatar
 }
 // "lawan" covers the defending side with its keeper, "tim" the attackers.
 function shirts(scope,cast={}){
  const red=n=>cast[n]?!!cast[n].pl.red:[1,4,5,6].includes(n)
  return squad.map(o=>o.profile.number).filter(n=>scope==='semua'||red(n)===(scope==='lawan')).sort((a,b)=>a-b)
 }
 // A single shirt keeps the model's own clothes. A group wears the team kit,
 // and a shirt named on its own always wins over a group.
 async function load(list,cast){
  const notes=[],single=new Set(list.filter(c=>!c.scope&&c.numbers.length===1).map(c=>c.numbers[0]))
  for(const {scope,numbers:given,name,buffer} of [...list].sort((a,b)=>!!b.scope-!!a.scope)){
   const team=!!scope||given.length>1,numbers=(scope?shirts(scope,cast):given).filter(n=>!team||!single.has(n))
   const model=await parse(buffer,name)
   let lost=false
   model.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())if(m.map&&!loaded(m.map))lost=true})
   if(lost)notes.push(name+': sebagian tekstur tidak ikut di dalam file, jadi memakai warna polos. Ekspor ulang dengan tekstur tertanam (embed media).')
   for(const n of numbers)use(n,model,team)
   if(team&&numbers.some(n=>!active.get(n).look.dressed))notes.push(name+': bajunya menyatu dengan badan, jadi warna jersey tidak bisa dibedakan. Pisahkan mesh atau material bajunya dengan nama seperti "Shirt" dan "Shorts".')
  }
  return notes
 }
 // Show each shirt as either its template or its character.
 function show(cast){
  for(const o of squad){
   const n=o.profile.number,a=active.get(n)
   o.player.visible=!!cast[n]&&!a
   if(a){a.holder.visible=!!cast[n];if(a.look)a.look.paint(o.wear)}
  }
 }
 function sample(cast,t,ballAt){for(const [n,a] of active)if(cast[n])a.apply(cast[n].rig,cast[n].actions,t,ballAt)}
 return {load,shirts,use,remove,show,sample,active,parse,readBone}
})()

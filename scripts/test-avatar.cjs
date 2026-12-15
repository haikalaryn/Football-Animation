// Imported characters: synthetic rigs with different names, axes, units and
// arm poses are exported to GLB, loaded back and measured in real scenes.
// Optional: node scripts/test-avatar.cjs my-character.glb checks a real file.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert')
const {readCharacters}=require('./config.cjs')
for(const [args,re] of [[['--player','12=a.glb'],/1 sampai 11/],[['--player','10=a.obj'],/\.glb atau \.fbx/],[['--player','10=tidak-ada.glb'],/tidak ditemukan/],[['--player'],/butuh nomor/],[['--player','musuh=a.glb'],/butuh nomor/]])assert.throws(()=>readCharacters(args),re)
{const f=path.join(__dirname,'../package.json').replace(/package\.json$/,'missing.glb');assert.throws(()=>readCharacters(['--player','opponents='+f]),/tidak ditemukan/)}
assert.deepEqual(readCharacters(['overlap','landscape']),{list:[],rest:['overlap','landscape']})
const exporter=fs.readFileSync(path.join(__dirname,'../node_modules/three/examples/jsm/exporters/GLTFExporter.js'),'utf8')
 .replace(/import\s*\{([^}]*)\}\s*from 'three';/,'const {$1} = THREE;').replace(/import .*TextureUtils.*;/,'').replace(/export \{ GLTFExporter \};/,'window.GLTFExporter=GLTFExporter;')
const file=process.argv[2]
const real=file?readCharacters(['--player','10='+file]).list[0].data:null
require('./browser.cjs')(async p=>{
 await p.addScriptTag({content:'{'+exporter+'}'})
 const rows=await p.evaluate(async real=>{
  const names={
   mixamo:(k,s)=>'mixamorig:'+(s==='R'?'Right':s==='L'?'Left':'')+{hips:'Hips',spine:'Spine',chest:'Spine1',neck:'Neck',head:'Head',upleg:'UpLeg',leg:'Leg',foot:'Foot',toe:'ToeBase',arm:'Arm',forearm:'ForeArm',hand:'Hand'}[k],
   unreal:(k,s)=>({hips:'pelvis',spine:'spine_01',chest:'spine_02',neck:'neck_01',head:'head',upleg:'thigh',leg:'calf',foot:'foot',toe:'ball',arm:'upperarm',forearm:'lowerarm',hand:'hand'}[k])+(s?'_'+s.toLowerCase():''),
   vrm:(k,s)=>'J_Bip_'+(s||'C')+'_'+{hips:'Hips',spine:'Spine',chest:'Chest',neck:'Neck',head:'Head',upleg:'UpperLeg',leg:'LowerLeg',foot:'Foot',toe:'ToeBase',arm:'UpperArm',forearm:'LowerArm',hand:'Hand'}[k],
   blender:(k,s)=>({hips:'hips',spine:'spine',chest:'chest',neck:'neck',head:'head',upleg:'thigh',leg:'shin',foot:'foot',toe:'toe',arm:'upper_arm',forearm:'forearm',hand:'hand'}[k])+(s?'.'+s:'')
  }
  const names3={hips:'Shorts',upleg:'Shorts',chest:'Shirt',arm:'Shirt',foot:'Shoes',toe:'Shoes',head:'Head'}
  // A stylised body: short legs, big shoes, boxes skinned to one bone each.
  function rig(name,{unit=1,drop=0,turn=null}={}){
   const root=new T.Group(),list=[],box=[]
   const bone=(parent,k,s,x,y,z)=>{const b=new T.Bone();b.name=name(k,s);b.userData.k=k;b.position.set(x*unit,y*unit,z*unit);parent.add(b);list.push(b);return b}
   const solid=(b,w,h,d,x,y,z)=>box.push([b,w,h,d,x,y,z])
   const hips=bone(root,'hips','',0,.95,0);solid(hips,.3,.2,.2,0,0,0)
   const spine=bone(hips,'spine','',0,.14,0),chest=bone(spine,'chest','',0,.2,0);solid(chest,.36,.34,.2,0,.08,0)
   const neck=bone(chest,'neck','',0,.28,0),head=bone(neck,'head','',0,.08,0);solid(head,.26,.3,.26,0,.14,0)
   for(const s of ['R','L']){
    const e=s==='R'?-1:1,up=bone(hips,'upleg',s,e*.11,-.05,0),leg=bone(up,'leg',s,0,-.39,0),foot=bone(leg,'foot',s,0,-.41,0),toe=bone(foot,'toe',s,0,-.06,.15)
    solid(up,.14,.36,.14,0,-.19,0);solid(leg,.11,.38,.11,0,-.2,0);solid(foot,.13,.1,.24,0,-.05,.04);solid(toe,.13,.07,.1,0,-.005,.05)
    const a=drop*deg,c=cos(a),n=sin(a)
    const arm=bone(chest,'arm',s,e*.22,.2,0),fore=bone(arm,'forearm',s,e*.27*c,-.27*n,0),hand=bone(fore,'hand',s,e*.25*c,-.25*n,0)
    for(const [b,l] of [[arm,.27],[fore,.25],[hand,.14]])solid(b,.08,.08,.08,e*l/2*c,-l/2*n,0)
   }
   root.updateMatrixWorld(true)
   const pieces=box.map(([b,w,h,d,x,y,z])=>{
    const g=new T.BoxGeometry(w*unit,h*unit,d*unit,3,3,3),o=b.getWorldPosition(v3());g.translate(o.x+x*unit,o.y+y*unit,o.z+z*unit)
    const n=g.attributes.position.count,i=list.indexOf(b)
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:i),4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:n*4},(_,k)=>k%4?0:1),4))
    return g
   })
   const skeleton=new T.Skeleton(list)
   for(const g of pieces){const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({color:0x4477cc}));m.name=names3[list[g.attributes.skinIndex.getX(0)].userData.k]||'Body';root.add(m);m.bind(skeleton,new T.Matrix4())}
   if(turn)root.rotation.set(...turn)
   const prop=new T.Mesh(new T.SphereGeometry(unit),new T.MeshStandardMaterial());prop.name='Stray'
   const outer=new T.Group();outer.add(root,prop);outer.updateMatrixWorld(true);return outer
  }
  const glb=async o=>await new GLTFExporter().parseAsync(o,{binary:true})
  const cases=real?[['file',Uint8Array.from(atob(real),c=>c.charCodeAt(0)).buffer]]:[
   ['mixamo',await glb(rig(names.mixamo,{unit:100}))],['unreal',await glb(rig(names.unreal,{drop:45,turn:[-pi/2,0,0]}))],
   ['vrm',await glb(rig(names.vrm,{drop:20,turn:[0,pi,0]}))],['blender',await glb(rig(names.blender,{unit:.5,turn:[0,pi/2,0]}))]
  ]
  const prompts=['nomor 10 step over melewati 1 bek lalu menembak tinggi, ditepis kiper','nomor 7 dribel lalu rabona ke 10, 10 volley','nomor 10 elastico melewati 1 bek lalu menembak rendah kaki kiri, ditangkap','nomor 7 dribel lalu crossing ke 10, 10 menyundul','bicycle kick crossing dari kanan']
  const rows=[]
  for(const [name,buffer] of cases){
   await FootballAvatar.load([{numbers:[1,7,10],name:name+'.glb',buffer}])
   if(scene.getObjectByName('Stray'))throw Error('Stray prop kept')
   for(const q of prompts){
    setup(parsePrompt(q))
    let low=9,high=0,gap=0,touches=0,palm=0,jump=0,head=0
    const fail=m=>{throw Error(name+' · '+q+': '+m)}
    for(const [n,a] of FootballAvatar.active){
     const c=match.cast[n]
     if(a.holder.visible!==!!c||squad.find(o=>o.profile.number===n).player.visible)fail('template still visible #'+n)
     if(!c)continue
     let prev
     for(let f=0;f<match.duration*30;f++){
      const t=f/30;match.sample(t)
      const feet=['footR','footL'].map(k=>a.bones[k].getWorldPosition(v3()))
      if(!feet.every(v=>Number.isFinite(v.x+v.y+v.z)))fail('invalid pose')
      if(prev)for(const i of [0,1])jump=Math.max(jump,feet[i].distanceTo(prev[i])*30)
      prev=feet
      if(f%5===0){
       let y=9
       for(const i of [0,1])for(const v of a.soles[i])y=Math.min(y,v.clone().applyQuaternion(c.rig.legs[i].boot.getWorldQuaternion(new T.Quaternion())).add(feet[i]).y)
       low=Math.min(low,y)
       if(v3(0,1,0).applyQuaternion(c.rig.body.getWorldQuaternion(new T.Quaternion())).y>.8&&c.rig.player.position.y<.01)high=Math.max(high,y)
      }
     }
     for(const e of c.actions){
      match.sample(e.t)
      if(e.type==='bicycle')continue
      const want=e.type==='header'?['head']:e.foot==='left'?['footL']:['footR']
      let d=9
      const vertex=v3()
      for(const m of a.meshes){
       if(!m.isSkinnedMesh)continue
       const root=a.bones[want[0]],own=m.skeleton.bones.map(b=>{for(let o=b;o;o=o.parent)if(o===root)return true;return false})
       const g=m.geometry,si=g.attributes.skinIndex,ix=g.index,count=ix?.count||g.attributes.position.count
       for(let j=0;j<count;j+=3){
        const id=[0,1,2].map(k=>ix?ix.getX(j+k):j+k)
        if(!own[si.getX(id[0])])continue
        const tri=new T.Triangle(...id.map(i=>m.localToWorld(m.getVertexPosition(i,v3()))))
        d=Math.min(d,tri.closestPointToPoint(ball.position,vertex).distanceTo(ball.position))
       }
      }
      if(e.type==='header')head=Math.max(head,Math.abs(d-.11));else{gap=Math.max(gap,Math.abs(d-.11));touches++}
     }
    }
    const F=match.plan.finish
    if(['parry','catch'].includes(F.outcome)){
     match.sample(F.contact)
     const a=FootballAvatar.active.get(1)
     palm=Math.min(...['handR','handL'].map(k=>a.bones[k].getWorldPosition(v3()).distanceTo(ball.position)))
    }
    const a=FootballAvatar.active.get(10),state=t=>{match.sample(t);return JSON.stringify(a.holder.position.toArray().concat(a.bones.footR.getWorldPosition(v3()).toArray()).map(x=>x.toFixed(7)))}
    const before=state(1.7);state(match.duration);state(.2);if(before!==state(1.7))fail('reverse seek')
    const row={rig:name,scene:q.slice(0,34),touches,gapMM:(gap*1000).toFixed(1),headMM:(head*1000).toFixed(0),soleLow:low.toFixed(3),soleHigh:high.toFixed(3),palm:palm.toFixed(2),footSpeed:jump.toFixed(1)}
    rows.push(row)
    if(gap>.02||head>.09||low<-.006||palm>.3||jump>22)fail('regression '+JSON.stringify(row))
   }
  }
  // One model for both teams: kits, natural variety, and a star who keeps his look.
  if(!real){
   for(const n of [1,7,10])FootballAvatar.remove(n)
   setup(parsePrompt('3 lawan 2, tim biru, lawan merah, kiper kuning'))
   const buffer=cases[0][1],A=FootballAvatar.active,tint=(n,name)=>'#'+A.get(n).meshes.find(m=>m.name===name).material.color.getHexString()
   await FootballAvatar.load([{numbers:[7],name:'star',buffer},{scope:'semua',numbers:[],name:'team',buffer}],match.cast);FootballAvatar.show(match.cast)
   if(A.size!==11||Object.keys(match.cast).some(n=>!A.get(+n).holder.visible))throw Error('Group is incomplete')
   const got=[tint(9,'Shirt'),tint(4,'Shirt'),tint(1,'Shirt'),tint(7,'Shirt')].join()
   if(got!=='#184cb9,#d02a38,#ffcf21,#4477cc')throw Error('Team kits '+got)
   if(new Set([4,5,6,1].map(n=>tint(n,'Head'))).size<3)throw Error('Opponents look identical')
   $('prompt').value='jersey tim hijau';$('form').requestSubmit()
   if(tint(9,'Shirt')!=='#1a984d'||tint(7,'Shirt')!=='#4477cc')throw Error('Kit change did not reach characters')
   for(const n of [...A.keys()])FootballAvatar.remove(n)
   await FootballAvatar.load([{scope:'lawan',numbers:[],name:'team',buffer}],match.cast);FootballAvatar.show(match.cast)
   for(const a of Object.values(match.cast))if(A.has(a.pl.n)!==!!a.pl.red||a.rig.player.visible===!!a.pl.red)throw Error('Opponent group #'+a.pl.n)
   for(const n of [...A.keys()])FootballAvatar.remove(n)
   await FootballAvatar.load([{numbers:[10],name:'mixamo',buffer}])
  }
  // Going back to the template, and bad files that must not lose a character.
  const bad=async(buffer,re)=>{let msg='';try{await FootballAvatar.load([{numbers:[10],name:'x',buffer}])}catch(e){msg=e.message}if(!re.test(msg))throw Error('Expected '+re+' got '+msg);if(!FootballAvatar.active.has(10))throw Error('Character lost after a bad file')}
  const cube=new T.Group();cube.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
  await bad(await glb(cube),/belum punya rig/)
  await bad(await glb(rig((k,s)=>k==='forearm'?'x'+s:names.mixamo(k,s))),/lengan bawah kanan, lengan bawah kiri/)
  await bad(new TextEncoder().encode('bukan model').buffer,/bukan file GLB atau FBX/)
  for(const n of [1,7,10])FootballAvatar.remove(n)
  setup(parsePrompt('nomor 10 menembak'))
  if(!match.cast[10].rig.player.visible||scene.getObjectByName('Avatar'))throw Error('Template not restored')
  return rows
 },real)
 console.table(rows);console.log('avatar ok:',rows.length,'scenes')
})

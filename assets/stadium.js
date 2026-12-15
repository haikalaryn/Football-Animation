// Single-sided tiers disappear behind the touchline camera. All seating and
// spectators are instanced and use a local, repeatable colour distribution.
function buildStadium(){
 scene.background=new T.Color(0x94bfd3)
 scene.fog=new T.FogExp2(0x8098a4,.012)
 let seed=205
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 const seats=[0x164564,0x275773,0x283747,0x11334a,0x446879]
 const shirts=[0x9ea9aa,0x43678a,0x102237,0xba6449,0xabb1ab,0x1b3851,0x284b62,0x224869]
 const skins=[0xa27657,0x835941,0x724330,0x503321,0xb08a73]
 const panel=document.createElement('canvas');panel.width=1536;panel.height=128
 const c=panel.getContext('2d')
 c.fillStyle='#0b2431';c.fillRect(0,0,1536,128)
 c.fillStyle='#77b896';c.fillRect(768,0,768,128)
 c.font='italic 900 71px Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillText('MATCHDAY',384,67);c.fillStyle='#0b2431';c.fillText('FOOTBALL   /   90',1152,67)
 const texture=new T.CanvasTexture(panel);texture.colorSpace=T.SRGBColorSpace
 texture.wrapS=T.RepeatWrapping;texture.anisotropy=4
 const stands=[]
 for(const [x,z,yaw,length] of [[59,0,-pi/2,108],[-59,0,pi/2,108],[0,40,pi,145],[0,-40,0,145]]){
  const holder=joint(field,'Tribune',x,0,z);holder.rotation.y=yaw
  stands.push(holder)
  const map=texture.clone();map.repeat.x=Math.round(length/12);map.needsUpdate=true
  put(holder,new T.Mesh(new T.PlaneGeometry(length,1),new T.MeshBasicMaterial({map})),0,.52,0)
  const blocks=[],heads=[]
  const cube=(x,y,z,w,h,d,color)=>blocks.push([x,y,z,w,h,d,color])
  cube(0,.48,-.22,length,.96,.38,0x0d1f28)
  for(let j=0;j<13;j++){
   const y=1.01+j*.51,z=-2.6-j*.81
   cube(0,y*.5,z,length,y,.84,0x1b3343)
   for(let k=0;k<length/.73;k++){
    const x=k*.73-length/2+.33
    if(k%20<2)continue
    cube(x,y+.31,z,.58,.63,.46,seats[k%5])
    if(rng()<.12)continue
    const h=.47+.25*rng(),xx=x+.1*rng()
    cube(xx,y+.25+h/2,z+.17,.42,h,.34,shirts[Math.floor(rng()*shirts.length)])
    heads.push([xx,y+.36+h,z+.19,.135,.165,.14,skins[Math.floor(rng()*skins.length)]])
   }
  }
  cube(0,8.3,-12.8,length,1.2,.5,0x112739)
  cube(0,9.15,-8,length,.36,11,0x244257)
  cube(0,8.93,-2.6,length,.095,.16,0xf6f5cf)
  for(let j=-length/2;j<length/2;j+=14)cube(j,4.7,-12.1,.24,9,.24,0xb7c6cc)
  for(const [parts,g] of [[blocks,new T.BoxGeometry()],[heads,new T.IcosahedronGeometry(1,0)]]){
   const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial(),parts.length),m=new T.Matrix4()
   parts.forEach(([x,y,z,w,h,d,col],i)=>{
    mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(col))
   })
   holder.add(mesh)
  }
 }
 return ()=>{
  for(const side of stands){
   const dx=camera.position.x-field.position.x-side.position.x
   const dz=camera.position.z-field.position.z-side.position.z
   side.visible=dx*sin(side.rotation.y)+dz*cos(side.rotation.y)>1.1
  }
 }
}
const updateStadium=buildStadium()

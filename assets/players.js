const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.18,145)
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(r.domElement)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
const pi=Math.PI, sin=Math.sin,cos=Math.cos
function put(p,o,x,y,z,name=''){p.add(o);o.position.set(x,y,z);o.name=name;return o}
function joint(p,name,x=0,y=0,z=0){return put(p,new T.Group(),x,y,z,name)}
const mats={}
function part(p,g,c,x=0,y=0,z=0){
 const m=mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true})
 const o=put(p,new T.Mesh(g,m),x,y,z);o.castShadow=o.receiveShadow=true;return o
}
function oval(p,c,x,y,z,a,b,d,n=1){const o=part(p,new T.IcosahedronGeometry(1,n),c,x,y,z);o.scale.set(a,b,d);return o}
function box(p,c,x,y,z,a,b,d){return part(p,new T.BoxGeometry(a,b,d),c,x,y,z)}
// Cross-sections from bottom to top. Fourth and fifth fields shift the centre.
function shape(p,c,rows,n=10){
 const v=[],idx=[]
 rows.forEach(([y,w,d,z=0,x=0],i)=>{
 for(let j=0;j<n;j++){let a=2*pi*(j+.5)/n,k=i*n+j,h=i*n+(j+1)%n
 v.push(x+w*sin(a),y,z+d*cos(a))
 if(i)idx.push(k-n,h-n,k,h-n,h,k)
 }})
 const b=v.length/3-n
 for(let j=1;j<n-1;j++)idx.push(0,j+1,j,b,b+j,b+j+1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
 return part(p,g,c)
}
const white=0xfff5dc,ink=0x102337
let seed=358
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
function makePlayer(profile){
 const {number,style,hair,skin,build,height,beard,phase,kit}=profile
 const white=kit,teal=profile.trim??0x007d72,orange=0xff5223,lip=new T.Color(skin).multiplyScalar(.38).getHex()
 seed=number*37
const wear={}
function fabric(key,mesh){
 mesh.material=wear[key]??=mesh.material.clone()
 return mesh
}
const player=joint(scene,'P'+number),hips=joint(player,'Hips',0,.916,0),body=joint(hips,'Spine',0,.04,0)
fabric('shorts',shape(hips,ink,[[-.11,.175,.12],[.01,.164,.108],[.07,.142,.092]]))
fabric('shirt',shape(body,white,[[-.045,.183,.126],[.008,.18,.123],[.09,.15,.102],[.23,.173,.116],[.338,.207,.132],[.42,.213,.112],[.462,.119,.082],[.465,.084,.077]],12))
fabric('stripe',shape(body,teal,[[.264,.19,.126],[.341,.211,.135]],12))
fabric('edge',shape(body,orange,[[.244,.184,.124],[.259,.188,.126]],12))
shape(body,ink,[[.452,.109,.084],[.476,.08,.07]])
shape(body,skin,[[.47,.07,.062],[.58,.068,.064,.016]])
function printNumber(p,x,y,z,size,back=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d');c.fillStyle='#ffffff';c.font='900 174px Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillText(number,128,139,235)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=put(p,new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})),x,y,z,'Number')
 if(back)label.rotation.y=pi
}
printNumber(body,0,.145,-.123,.244,true)
printNumber(body,-.092,.31,.126,.078)
oval(body,ink,.1,.307,.12,.027,.03,.006)
oval(body,orange,.1,.308,.127,.015,.017,.004,0)
const head=joint(body,'Head',0,.575,.024)
shape(head,skin,[[-.069,.048,.057,.048],[-.045,.083,.088,.025],[.018,.103,.107,.012],[.09,.107,.112],[.151,.097,.104],[.19,.06,.075]],12)
head.scale.set(profile.face,1.01+(number%4-2)*.03,1)
if(style!=='shaved'){
 shape(head,hair,[[.058,.106,.086,-.029],[.118,.115,.122,-.008],[.174,.108,.119],[.205,.074,.08],[.213,.034,.045]])
 oval(head,hair,0,.082,-.064,.099,.085,.06)
}
if(style==='curls'||style==='afro'){
 const k=style==='afro'?1.36:1
 for(let i=0;i<46;i++){
 const a=2.4*i,h=Math.sqrt(i/46),size=(.028+.019*random())*k
 oval(head,hair,.092*h*sin(a)*k,.21*k-.068*h*h*k+.01*random(),.102*h*cos(a)*k,size,size*.95,size,0)
 }
}
if(style==='bun'){
 oval(head,hair,0,.188,-.115,.076,.07,.073)
 oval(head,hair,0,.151,-.073,.099,.064,.087)
}
if(style==='sweep'){
 for(let j=-2;j<=2;j++)oval(head,hair,.034*j,.18-.009*j,.04,.053,.059,.098).rotation.z=-.62
}
if(beard)shape(head,hair,[[-.083,.049,.06,.043],[-.052,.084,.09,.025],[-.034,.09,.095,.021]])
for(const s of [-1,1]){
 oval(head,skin,s*.102,.019,-.01,.019,.032,.022)
 oval(head,lip,s*.112,.02,-.005,.009,.018,.013,0)
 const eye=joint(head,'Eye',s*.042,.037,.109);eye.rotation.y=s*.44
 oval(eye,0xffdfbf,0,0,0,.019,.006,.005)
 oval(eye,ink,-s*.002,.001,.004,.0075,.008,.004)
 box(eye,hair,0,.015,0,.045,.009,.009).rotation.z=s*.09
 if(style!=="shaved")box(head,hair,s*.096,.078,.037,.015,.05,.032)
}
shape(head,skin,[[.001,.017,.013,.12],[.014,.016,.018,.122],[.056,.009,.006,.109]],6)
const mouth=oval(head,lip,0,-.025,.114,.028,.0037,.004)
const arms=[],gloves=[]
for(const s of [-1,1]){
 const side=s<0?'R':'L',a=joint(body,'Shoulder'+side,s*.202,.37,0)
 arms.push(a);a.rotation.z=s*.26
 shape(a,skin,[[-.294,.048,.048],[-.195,.061,.062],[-.08,.068,.073]])
 fabric('shirt',shape(a,white,[[-.188,.077,.079],[-.076,.081,.09],[.011,.073,.084],[.052,.044,.063],[.061,.015,.032]]))
 shape(a,ink,[[-.19,.078,.081],[-.164,.08,.083]])
 const e=joint(a,'Elbow'+side,0,-.278);e.rotation.x=-.37
 shape(e,skin,[[-.27,.031,.031],[-.18,.04,.039],[-.071,.054,.054],[0,.048,.048],[.028,.04,.043]])
 if(s<0)shape(e,white,[[-.253,.036,.035],[-.212,.039,.038]])
 oval(e,skin,0,-.297,0,.032,.052,.043)
 for(let f=0;f<4;f++)oval(e,skin,-s*.007,-.34,.028-f*.018,.017,.037-.004*Math.abs(f-1),.011)
 oval(e,skin,-s*.019,-.296,.039,.017,.039,.018)
 // Padded glove shells follow the forearm and keep the palm contact point.
 const glove=joint(e,'Glove'+side)
 gloves.push(glove)
 const foam=0xf7fffd,lime=0xc1fb3d
 shape(glove,ink,[[-.285,.047,.055],[-.229,.045,.046]])
 shape(glove,lime,[[-.259,.048,.052],[-.244,.049,.051]])
 fabric('gloves',oval(glove,foam,0,-.311,0,.047,.068,.062))
 oval(glove,ink,s*.034,-.309,0,.016,.045,.045)
 for(let f=0;f<4;f++){
  const z=.043-f*.028,len=.054-.005*Math.abs(f-1)
  fabric('gloves',oval(glove,foam,-s*.008,-.352,z,.028,len,.017))
  oval(glove,lime,s*.012,-.355,z,.012,.022,.014)
 }
 fabric('gloves',oval(glove,foam,-s*.033,-.31,.047,.024,.052,.024)).rotation.x=-.47
 glove.visible=number===1
 const leg=joint(hips,'Thigh'+side,s*.104,0,0)
 const z=s*.058,y=.08,L=.427
 const bend=Math.acos(Math.hypot(.916-y,z)/(2*L))
 leg.rotation.x=-Math.atan2(z,.916-y)-bend;leg.rotation.z=s*.07
 shape(leg,skin,[[-.449,.057,.061],[-.387,.066,.072],[-.24,.086,.093],[-.185,.079,.086]])
 fabric('shorts',shape(leg,ink,[[-.267,.104,.117],[-.144,.104,.118],[-.065,.098,.101],[-.009,.076,.079]]))
 shape(leg,teal,[[-.257,.105,.119],[-.238,.106,.119]])
 if(s>0)printNumber(leg,0,-.176,.118,.105)
 const knee=joint(leg,'Shin'+side,0,-L);knee.rotation.x=2*bend
 oval(knee,skin,0,0,.006,.06,.065,.063)
 shape(knee,skin,[[-.125,.056,.06],[0,.06,.056]])
 fabric('socks',shape(knee,white,[[-L,.038,.043],[-.31,.042,.046],[-.176,.061,.069,-.014],[-.087,.059,.063]]))
 shape(knee,teal,[[-.132,.064,.07,-.008],[-.089,.061,.066]])
 shape(knee,ink,[[-.155,.064,.071,-.012],[-.143,.064,.071,-.011]])
 const foot=joint(knee,'Boot'+side,0,-L)
 foot.quaternion.copy(knee.getWorldQuaternion(new T.Quaternion())).invert()
 foot.rotation.y=s*.14
 fabric('boots',shape(foot,orange,[[-.071,.058,.149,.068],[-.041,.063,.151,.068],[-.018,.059,.126,.047],[.019,.046,.073,.004]]))
 shape(foot,ink,[[-.079,.055,.147,.068],[-.068,.061,.151,.068]])
 for(let j=0;j<4;j++)box(foot,white,0,.006-j*.006,.062+j*.016,.066,.006,.007)
}
player.scale.set(build,height,1)
const shirt=wear.shirt
const base=Object.fromEntries(Object.entries(wear).map(([k,m])=>[k,m.color.getHex()]))
function dress(color,items={},role='home'){
 const get=k=>items[role+'.'+k]??items[k]??base[k]
 for(const [key,material] of Object.entries(wear))material.color.set(get(key))
 shirt.color.set(color)
 if(get('plain')===true)for(const m of [wear.stripe,wear.edge])m.color.copy(shirt.color)
 function contrast(m){
  const {r,g,b}=m.color
  return .2126*r+.7152*g+.0722*b<.32?0xffffff:ink
 }
 const labels=body.children.filter(o=>o.name==='Number')
 labels[0].material.color.set(contrast(shirt))
 labels[1].material.color.set(contrast(wear.stripe))
 player.traverse(o=>{if(o.name==='Number'&&o.parent!==body)o.material.color.set(contrast(wear.shorts))})
}
dress(kit)
return {player,body,arms,head,mouth,eyes:head.children.filter(o=>o.name==="Eye"),profile,gloves,dress,shirt,wear}
}
const squad=roster.map(makePlayer)
const ball=joint(scene,'Ball',-.23,.11,.36)
oval(ball,white,0,0,0,.11,.11,.11,4)
const points=new T.IcosahedronGeometry(1,0).attributes.position,seen=new Set()
for(let i=0;i<points.count;i++){
 const v=new T.Vector3().fromBufferAttribute(points,i),key=v.toArray().join()
 if(seen.has(key))continue;seen.add(key)
 const patch=part(ball,new T.CylinderGeometry(.034,.04,.008,5),ink,...v.clone().multiplyScalar(.105).toArray())
 patch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
}
const shell=ball.children[0].material.clone(),panels=ball.children[1].material.clone()
ball.children.forEach((part,i)=>part.material=i?panels:shell)
function paintBall(items={}){
 shell.color.set(items.ball??white)
 panels.color.set(items.panel??ink)
}
// One opaque turf surface. Mowing stripes share the pitch depth and normals.
// A soft, mipmapped grain keeps subpixel grass from sparkling during pans.
const cv=document.createElement('canvas');cv.width=cv.height=512
const ctx=cv.getContext('2d')
ctx.fillStyle='#40865b';ctx.fillRect(0,0,512,512)
for(let i=0;i<16000;i++){
 ctx.fillStyle=random()<.5?'#2a634119':'#85ae6319'
 ctx.fillRect(random()*512,random()*512,3,6)
}
const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(42,32)
tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
tex.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy())
const field=joint(scene,'Pitch')
const grass=new T.PlaneGeometry(240,180,48,1).toNonIndexed()
const colors=[]
for(let strip=0;strip<48;strip++){
 const c=strip%2?[1,1,1]:[1.16,1.078,.99]
 for(let i=0;i<6;i++)colors.push(...c)
}
grass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
const turf=put(field,new T.Mesh(grass,new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:1})),0,0,0)
turf.rotation.x=-pi/2;turf.receiveShadow=true
const chalk=0xe7f3db
function mark(x,z,w,d){const m=box(field,chalk,x,.004,z,w,.004,d);m.castShadow=false}
function arc(x,z,r,a=0,b=2*pi){
 const m=part(field,new T.RingGeometry(Math.max(0,r-.055),r+.055,Math.max(24,Math.ceil((b-a)*42)),1,a,b-a),chalk,x,.009,z)
 m.rotation.x=-pi/2;m.castShadow=false
}
mark(0,0,.11,68);arc(0,0,9.15);arc(0,0,.115)
for(const s of [-1,1]){
 mark(0,s*34,105,.11);mark(s*52.5,0,.11,68)
 for(const [depth,w] of [[16.5,40.32],[5.5,18.32]]){
  mark(s*(52.5-depth),0,.11,w)
  for(const k of [-1,1])mark(s*(52.5-depth/2),k*w/2,depth,.11)
 }
 arc(s*41.5,0,.11)
 const u=Math.acos(5.5/9.15),base=s>0?pi:0
 arc(s*41.5,0,9.15,base-u,base+u)
 for(const k of [-1,1]){
  const a=Math.atan2(k,-s)
  arc(52.5*s,k*34,1,a-pi/4,a+pi/4)
  box(field,0xf5efc2,s*52.5,.77,k*34,.04,1.54,.04)
  box(field,0xff7133,s*52.5,1.39,k*34+.19,.027,.27,.36)
 }
 const goal=joint(field,'Goal',s*52.5,0,0);goal.rotation.y=s>0?0:pi
 const post=0xfafbf2
 for(const k of [-1,1]){
  box(goal,post,0,1.22,k*3.72,.12,2.44,.12)
  box(goal,post,.98,.036,k*3.72,2,.072,.072)
 }
 box(goal,post,0,2.5,0,.12,.12,7.56)
 const lines=[]
 // Subdivide long strands so an impact deforms both directions of the mesh.
 const wire=(x,y,z,X,Y,Z)=>{
  const n=Math.ceil(Math.hypot(X-x,Y-y,Z-z)/.125)
  for(let i=0;i<n;i++)for(const u of [i/n,(i+1)/n])
   lines.push(x+(X-x)*u,y+(Y-y)*u,z+(Z-z)*u)
 }
 for(let j=0;j<=62;j++){
  const z=j*.12-3.72
  wire(0,2.44,z,1.25,2.44,z,1.25,2.44,z,2,0,z)
 }
 for(let j=0;j<=20;j++){
  const y=j*.122,x=2-y*.75/2.44
  wire(x,y,-3.72,x,y,3.72)
  for(const k of [-3.72,3.72])wire(0,y,k,x,y,k)
 }
 for(let j=0;j<=16;j++){
  const x=j*.125,y=Math.min(2.44,2.44*(2-x)/.75)
  if(x<=1.25)wire(x,y,-3.72,x,y,3.72)
  for(const k of [-3.72,3.72])wire(x,0,k,x,y,k)
 }
 const net=new T.BufferGeometry()
 net.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 if(s>0){
  const points=net.attributes.position,rest=points.array.slice()
  let moving=false
  field.userData.netAt=(time,hit)=>{
   const dt=time-(hit?.t??Infinity)
   if(dt<0||dt>1.1){
    if(moving){points.array.set(rest);points.needsUpdate=true;moving=false}
    return
   }
   const [x,y,z]=hit.point,axis=hit.normal.findIndex(x=>x!==0)
   const amplitude=.52*Math.exp(-4.8*dt)*sin(22*dt)*hit.normal[axis]
   points.array.set(rest)
   for(let i=0;i<rest.length;i+=3){
    const dx=rest[i],dy=rest[i+1],dz=rest[i+2]
    const r2=(dx+field.position.x+52.5-x)**2+(dy-y)**2+(dz-z)**2
    const edge=Math.min(1,dx*3,dy*4)
    points.array[i+axis]+=amplitude*edge*Math.exp(-r2/(.44+dt))
   }
   moving=true;points.needsUpdate=true
  }
 }
 goal.add(new T.LineSegments(net,new T.LineBasicMaterial({color:0xfafffc,transparent:true,opacity:.59})))
}
scene.background=new T.Color(0x438960)
scene.add(new T.HemisphereLight(0xfffaff,0xffecd8,1.67))
const sun=put(scene,new T.DirectionalLight(0xffefd8,2.21),4,6,3)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-7,right:7,top:5,bottom:-5,near:.1,far:14});sun.shadow.normalBias=.002
put(scene,new T.DirectionalLight(0xfff1d0,1.3),-2,3,-4)


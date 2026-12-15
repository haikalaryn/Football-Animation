// The hip is the rotation pivot. Leg angles below are absolute sagittal
// angles, so extension of one knee can be timed independently of the trunk.
function bicyclePose(a,t,d){
 const {rig,at,height}=a
 const {player,hips,body,head,legs,arms}=rig
 const [x,z,h]=at(t)
 const [level,tilt,neck,armOpen,elbow]=FootballMotion.curve(d,[
  [-.73,.876,.11,-.34,.28,-.47],[-.52,.744,.09,-.42,.6,-.84],
  [-.32,.905,-.41,-.25,1.04,-.62],[-.15,1.16,-.94,.38,1.23,-.46],
  [0,1.21,-1.43,.59,1.4,-.33],[.17,.994,-1.77,.62,1.32,-.44],
  [.35,.39,-1.83,.58,1.28,-.43],[.435,.188,-1.57,.43,1.27,-.54],
  [.58,.225,-1.37,.54,1.14,-.77],[.89,.169,-1.17,.49,.85,-.71],
  [1.48,.154,-.58,.18,.52,-.44],[2,.154,-.54,.09,.45,-.41]])
 const [thighR,kneeR,footR,thighL,kneeL,footL]=FootballMotion.curve(d,[
  [-.73,-.34,.65,0,-.43,.65,0],[-.52,-.56,1.17,0,-1.02,1.21,0],
  [-.32,-.19,.52,.21,-1.94,1.02,-.13],[-.208,-.86,1.16,.58,-2.61,.57,-.95],
  [-.112,-2.01,.94,-.46,-2.27,.52,-.98],
  [0,-3.31,.23,-2.12,-1.41,.61,-.21],
  [.11,-3.73,.4,-2.47,-1.07,.54,.27],
  [.24,-3.15,.83,-1.72,-1.32,.6,.13],
  [.43,-2.43,.75,-.67,-1.84,.63,-.03],
  [.67,-2.02,.86,-.34,-1.73,.56,-.16],
  [1.03,-1.89,.41,-.71,-2.36,1.28,-.09],
  [1.6,-1.65,.29,-.91,-2.39,1.21,-.16]])
 player.position.set(x,level-.8*height,z)
 player.rotation.set(0,h,0)
 hips.position.set(0,.8,0);hips.rotation.set(tilt,0,0)
 body.rotation.set(.04,0,.05*sin(d*5))
 head.rotation.set(neck,.21*(1-smooth(d,-.34,0)),0)
 legs.forEach(({thigh,shin,boot,elbow:joint},i)=>{
  const side=i?1:-1
  const upper=i?thighL:thighR,bend=i?kneeL:kneeR,shoe=i?footL:footR
  thigh.rotation.set(upper-tilt,0,side*(.071+.092*smooth(d,.1,.44)),'XYZ')
  shin.rotation.set(bend,0,0)
  boot.rotation.set(shoe-upper-bend,side*.053,0)
  arms[i].rotation.set(.21+.35*side*sin(5*d)-.49*smooth(d,.35,1),0,side*armOpen,'ZXY')
  joint.rotation.set(elbow,0,-side*.093)
 })
 // Correct only residual ground penetration. Test the toes as well as heels.
 let low=Infinity
 for(const l of legs){
  for(const dz of [-.074,.209])low=Math.min(low,l.boot.localToWorld(v3(0,-.079,dz)).y)
  low=Math.min(low,l.elbow.localToWorld(v3(0,-.36,0)).y-.024,l.shin.getWorldPosition(v3()).y-.067)
 }
 low=Math.min(low,head.getWorldPosition(v3()).y-.135,body.localToWorld(v3(0,.34,0)).y-.132)
 player.position.y+=Math.max(0,-low)
 // A tucked landing transfers support from the upper back to the hips.
 if(d>.33){
  const floor=new T.Box3().setFromObject(player,true).min.y
  player.position.y-=floor*smooth(d,.33,.435)
 }
}
function bicycleContact(rig){
 // Seat the ball one radius above the raised instep at the strike.
 const boot=rig.legs[0].boot
 boot.updateWorldMatrix(true,true)
 const origin=boot.localToWorld(v3(0,.34,.091))
 const normal=boot.localToWorld(v3(0,0,.091)).sub(origin).normalize()
 const hit=new T.Raycaster(origin,normal).intersectObjects(boot.children,false)[0]
 if(!hit)throw Error('Missing boot contact')
 return hit.point.addScaledVector(normal,-.11)
}

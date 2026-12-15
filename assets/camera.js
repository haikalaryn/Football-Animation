// V6. Precompute focus with a symmetric shutter window, never from the previous seek.
// A shot can use world coordinates or track a moving rig. Cuts are frame-aligned.
function broadcastCamera(plan,duration,play){
  const n=Math.round(duration*HZ), poses=[],log=[];
  if(!Array.isArray(plan)||!plan.length||plan[0].at!==0)throw Error('Mulai shot pertama di 0');
  const triplet=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
  const mix=(a,b,u)=>a.map((v,j)=>lerp(v,b[j],u));
  const evaluate=(x,state)=>typeof x==='function'?x(state):x;
  const point=(who,t)=>{
    if(who==='ball')return play.ballAt(clamp(t,0,duration));
    const d=play.cast[who]?.d;
    if(!d)throw Error('Target kamera tidak dikenal: '+who);
    const p=d.pos(clamp(t,0,duration));
    return [p[0],.88,p[1]];
  };
  for(const [k,shot] of plan.entries()){
    const i0=Math.round(shot.at*HZ),i1=k+1<plan.length?Math.round(plan[k+1].at*HZ):n;
    const {name,follow,lead=0,filter=.18,shake=0}=shot;
    if(!name||!Number.isFinite(shot.at)||!Number.isFinite(i1)||i1<=i0||i1>n||
       ![lead,filter,shake].every(Number.isFinite)||filter<0||filter>1||shake<0)
       throw Error('Periksa shot '+k);
    if(i1-i0<2)throw Error('Shot terlalu pendek: '+name);
    const rad=Math.round(filter*HZ);
    const target=t=>{
      if(Array.isArray(follow))return follow;
      const items=typeof follow==='string'?{[follow]:1}:follow;
      let sum=0,v=[0,0,0];
      for(const [id,w] of Object.entries(items||{})){
        const weight=typeof w==='function'?w(t):w;
        if(!(weight>=0&&Number.isFinite(weight)))throw Error('Bobot subjek '+name);
        const p=point(id,t);
        sum+=weight;v=v.map((x,j)=>x+p[j]*weight);
      }
      if(!sum)throw Error('Subjek kosong '+name);
      return v.map(x=>x/sum);
    };
    const samples=Array.from({length:i1-i0+rad*2},(_,j)=>target((i0+j-rad)/HZ+lead));
    const row={name,first:i0,last:i1-1,minFov:180,maxFov:0,maxPan:0};
    for(let i=i0;i<i1;i++){
      const t=i/HZ,u=shot.range?smooth(i,shot.range[0],shot.range[1]):smooth(i,i0,i1-1),focus=[0,0,0];
      for(let j=-rad;j<=rad;j++){
        const x=samples[i-i0+j+rad],w=(rad+1-Math.abs(j))/((rad+1)**2);
        for(let d=0;d<3;d++)focus[d]+=x[d]*w;
      }
      const state={t,u,focus,subject:(id,offset=0)=>point(id,t+offset),mix};
      const track=evaluate(shot.offset,state),mounted=evaluate(shot.pos,state);
      const pos=mounted??(track&&focus.map((v,j)=>v+track[j]));
      const tgt=evaluate(shot.aim,state)??focus;
      const lens=evaluate(shot.fov,state),fov=Array.isArray(lens)?lerp(lens[0],lens[1],u):lens;
      if(!triplet(pos)||!triplet(tgt)||pos[1]<.08||!(fov>=12&&fov<=100)||!Number.isFinite(fov))
        throw Error('Lensa/posisi tidak valid: '+name+' frame '+i);
      const dir=v3(...tgt).sub(v3(...pos));
      if(dir.length()<.25)throw Error('Target terlalu dekat di '+name);
      if(i>i0)row.maxPan=Math.max(row.maxPan,dir.angleTo(poses[i-1].dir)*HZ/deg);
      row.minFov=Math.min(row.minFov,fov);row.maxFov=Math.max(row.maxFov,fov);
      poses.push({pos,tgt,fov,shake,dir});
    }
    log.push(row);
  }
  return {log,at:t=>poses[clamp(Math.round(t*HZ),0,n-1)]};
}

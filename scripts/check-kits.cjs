const fs=require('node:fs')
require('./browser.cjs')(async p=>{
 const out=await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=1080;c.height=760
 const g=c.getContext('2d')
 const prompt='/football-animation overlap, tim biru, lawan merah, kiper kuning'
 $('prompt').value=prompt;$('form').requestSubmit()
 if(config.kits.home!=='#184cb9'||config.kits.away!=='#d02a38'||config.kits.keeper!=='#ffcf21')throw Error('Prompt')
 r.setPixelRatio(1);r.setSize(540,760,false);camera.aspect=540/760;camera.updateProjectionMatrix()
 for(const [i,s] of [0,6.25].entries()){
 match.sample(s);marks(s)
 const center=i?14:-3
 sun.position.set(center+4,6,i?3:8);sun.target.position.set(center,0,i?0:5);sun.target.updateMatrixWorld()
 if(i===0){camera.position.set(-7.99,2.48,5.96);camera.lookAt(-3.12,1,5.16)}
 else {camera.position.set(10.51,1.34,1.25);camera.lookAt(14.31,.91,.59)}
 r.render(scene,camera);g.drawImage(r.domElement,i*540,0)
 }
 $('prompt').value='ganti baju #3441ee, lawan putih, kiper hijau';$('form').requestSubmit()
 if(config.kind!=='overlap'||match.cast[7].rig.shirt.color.getHex()!==0x3441ee||match.cast[1].rig.shirt.color.getHex()!==0x1a984d)throw Error('Kit edit')
 const apply=text=>{$('prompt').value=text;$('form').requestSubmit();if($('error').textContent)throw Error($('error').textContent)}
 t=2.4;setPlay(false)
 apply('bola kuning, panel bola ungu, celana tim putih, sepatu lawan hitam, kaos kaki oranye, gloves kiper hijau, jersey polos')
 const expect=(material,color)=>{if(material.color.getHex()!==color)throw Error('Wrong color '+material.color.getHexString())}
 const home=match.cast[7].rig.wear,away=match.cast[4].rig.wear
 expect(shell,0xffcf21);expect(panels,0x7640be);expect(home.shorts,0xfffaf3);expect(away.boots,0x151826);expect(home.boots,0xff5223)
 expect(home.socks,0xff7329);expect(match.cast[1].rig.wear.gloves,0x1a984d);expect(home.stripe,0x3441ee)
 apply('bola #fd3120, strip tim kuning')
 expect(shell,0xfd3120);expect(panels,0x7640be);expect(home.stripe,0xffcf21)
 if(t!==2.4||playing||config.kind!=='overlap')throw Error('Appearance change reset playback')
 apply('reset warna');expect(shell,0xfff5dc);expect(panels,0x102337);expect(home.shirt,0xfff5dc)
 return c.toDataURL()
 })
 fs.writeFileSync('gloves.png',Buffer.from(out.split(',')[1],'base64'))
})

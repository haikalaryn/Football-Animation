// The browser loader reads FBX 7.0 or newer. Older files, such as Mixamo's
// "FBX 6.1", are converted to GLB with a local Blender when one is installed.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
function fbxVersion(buffer){
 if(buffer.subarray(0,18).toString('latin1')==='Kaydara FBX Binary')return buffer.readUInt32LE(23)
 const m=/FBXVersion:\s*(\d+)/.exec(buffer.subarray(0,4000).toString('latin1'))
 return m?Number(m[1]):0
}
function findBlender(){
 if(process.env.BLENDER_PATH)return process.env.BLENDER_PATH
 const list=['/Applications/Blender.app/Contents/MacOS/Blender','/usr/bin/blender','/usr/local/bin/blender','/snap/bin/blender']
 const base='C:/Program Files/Blender Foundation'
 if(fs.existsSync(base))list.unshift(...fs.readdirSync(base).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(d=>path.join(base,d,'blender.exe')))
 return list.find(f=>fs.existsSync(f))
}
function readCharacter(file){
 const data=fs.readFileSync(file)
 const version=/\.fbx$/i.test(file)?fbxVersion(data):0
 if(!version||version>=7000)return data
 const blender=findBlender(),name=path.basename(file)
 if(!blender)throw Error(name+' memakai FBX versi lama ('+version/1000+'). Unduh ulang sebagai "FBX Binary" atau GLB, atau pasang Blender (BLENDER_PATH) supaya dikonversi otomatis.')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'football-character-'))
 try{
  const out=path.join(dir,'character.glb'),script=path.join(dir,'convert.py')
  fs.writeFileSync(script,[
   'import bpy,sys','source,target=sys.argv[sys.argv.index("--")+1:]','bpy.ops.wm.read_factory_settings(use_empty=True)',
   'if hasattr(bpy.ops.wm,"fbx_import"): bpy.ops.wm.fbx_import(filepath=source)','else: bpy.ops.import_scene.fbx(filepath=source)',
   'bpy.ops.export_scene.gltf(filepath=target,export_format="GLB",export_animations=False)'].join('\n'))
  const run=spawnSync(blender,['--background','--factory-startup','--python-exit-code','1','--python',script,'--',path.resolve(file),out],{encoding:'utf8',timeout:240000})
  if(run.status||!fs.existsSync(out))throw Error('Blender gagal mengonversi '+name+'. '+(run.error?.message||String(run.stderr||run.stdout).trim().split('\n').slice(-2).join(' ')))
  console.log(name+' (FBX '+version/1000+') dikonversi lewat Blender.')
  return fs.readFileSync(out)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={readCharacter,fbxVersion}

import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const LIGHT_PRESETS={
  worlds:{key:0xffebc2,rim:0x88c6ff,fill:0xffd58a,under:0xe9b658,halo:'#ffd782',haloAlpha:.42,spot:28},
  lck:{key:0xfff5e4,rim:0x7cb8ff,fill:0xdce8ff,under:0x9fc2ff,halo:'#b7d4ff',haloAlpha:.36,spot:26},
  msi:{key:0xfff0d6,rim:0x4b98ff,fill:0x8dbdff,under:0x2b72ff,halo:'#5ca4ff',haloAlpha:.42,spot:27},
  ewc:{key:0xffe4a3,rim:0xffa44c,fill:0xffd88a,under:0xffb342,halo:'#ffc35c',haloAlpha:.44,spot:29},
  kespa:{key:0xfff1eb,rim:0xff667a,fill:0xb3d4ff,under:0xe63c54,halo:'#ff7385',haloAlpha:.38,spot:27},
  iem:{key:0xedf8ff,rim:0x40beff,fill:0xb2e6ff,under:0x1e9eff,halo:'#68d0ff',haloAlpha:.4,spot:27},
  allstar:{key:0xffe4bd,rim:0xff925f,fill:0xffca8f,under:0xff7e42,halo:'#ffae6b',haloAlpha:.42,spot:28}
};

function presetFor(model){
  if(model==='world25'||model==='classic')return LIGHT_PRESETS.worlds;
  if(model==='lck-old')return LIGHT_PRESETS.lck;
  return LIGHT_PRESETS[model]||LIGHT_PRESETS.worlds;
}

// Floating-point studio panorama. Narrow softboxes draw contours in polished metal.
function studio(renderer){
  const w=512,h=256,pixels=new Float32Array(w*h*4);
  const panels=[
    [.035,.55,.013,.29,6,.85,.72],[.16,.47,.045,.32,3,.84,.74],
    [.30,.57,.014,.29,10,.91,.85],[.40,.68,.041,.135,3,.95,.98],
    [.53,.42,.027,.26,5,1,1.2],[.68,.58,.012,.31,12,1,1.18],
    [.79,.53,.063,.26,1.4,.97,1.16],[.90,.54,.023,.32,7,.91,.79]
  ];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,base=.004+.022*v+1.9*Math.max(0,(v-.75)/.25);
    let r=base,g=base,b=base*1.18;
    for(const [cx,cy,sx,sy,p,tint,blue] of panels){
      const dx=Math.abs(u-cx)/sx,dy=Math.abs(v-cy)/sy;
      if(dx>.73||dy>1)continue;
      const a=p*(1-(dx/.73)**4)*(1-dy**4);
      r+=a;g+=a*tint;b+=a*blue;
    }
    pixels.set([r,g,b,1],4*(y*w+x));
  }
  const texture=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
  texture.mapping=T.EquirectangularReflectionMapping;texture.needsUpdate=true;
  const generator=new T.PMREMGenerator(renderer);
  const map=generator.fromEquirectangular(texture);
  generator.dispose();texture.dispose();
  return map;
}

function makeHaloTexture(colorHex){
  const size=256;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const col=new T.Color(colorHex);
  const r=Math.round(col.r*255),g=Math.round(col.g*255),b=Math.round(col.b*255);
  const grad=ctx.createRadialGradient(size/2,size/2,4,size/2,size/2,size/2);
  grad.addColorStop(0,`rgba(255,250,235,0.85)`);
  grad.addColorStop(.28,`rgba(${r},${g},${b},0.55)`);
  grad.addColorStop(.62,`rgba(${r},${g},${b},0.16)`);
  grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,size,size);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

export function createViewer(host){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,60);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.9;
  const environment=studio(renderer);
  scene.environment=environment.texture;
  scene.environmentIntensity=.74;
  scene.environmentRotation.y=.32;
  host.append(renderer.domElement);

  const loader=new GLTFLoader(),cache=new Map();
  const pivot=new T.Group();
  scene.add(pivot);

  // Studio & museum exhibition lights
  const overheadSpot=new T.SpotLight(0xffebc2,28,18,Math.PI/5.2,.75,1.2);
  overheadSpot.position.set(0,6.4,2.2);
  overheadSpot.target.position.set(0,-.25,0);
  scene.add(overheadSpot,overheadSpot.target);

  const keyLight=new T.DirectionalLight(0xffebc2,1.65);
  keyLight.position.set(-4.4,4.6,3.2);
  const rimLight=new T.DirectionalLight(0x88c6ff,3.6);
  rimLight.position.set(4.5,2.6,-2.8);
  const backLight=new T.DirectionalLight(0xffd58a,1.8);
  backLight.position.set(0,3.8,-4.6);
  const fillLight=new T.DirectionalLight(0xffffff,.85);
  fillLight.position.set(1.6,2.2,5.2);
  const underLight=new T.PointLight(0xe9b658,6.5,7,1.6);
  underLight.position.set(0,-1.7,1.1);
  scene.add(keyLight,rimLight,backLight,fillLight,underLight);

  // Soft backlit halo sprite behind the trophy
  let haloTexture=makeHaloTexture(LIGHT_PRESETS.worlds.halo);
  const haloMaterial=new T.SpriteMaterial({
    map:haloTexture,
    transparent:true,
    opacity:.42,
    depthWrite:false,
    blending:T.AdditiveBlending
  });
  const halo=new T.Sprite(haloMaterial);
  halo.position.set(0,.12,-2.2);
  halo.scale.set(6.2,6.2,1);
  scene.add(halo);

  let appliedPresetKey='';
  function applyLighting(model){
    const key=(model==='world25'||model==='classic')?'worlds':(model==='lck-old'?'lck':model);
    if(appliedPresetKey===key)return;
    appliedPresetKey=key;
    const p=presetFor(model);
    overheadSpot.color.setHex(p.key);
    overheadSpot.intensity=p.spot;
    keyLight.color.setHex(p.key);
    rimLight.color.setHex(p.rim);
    backLight.color.setHex(p.fill);
    underLight.color.setHex(p.under);
    const nextTex=makeHaloTexture(p.halo);
    haloMaterial.map=nextTex;
    haloMaterial.opacity=p.haloAlpha;
    haloMaterial.needsUpdate=true;
    haloTexture.dispose();
    haloTexture=nextTex;
  }

  let drag,closed=false,current='',distance=9.15;
  const render=()=>{if(!closed)renderer.render(scene,camera);};
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h||closed)return;
    camera.aspect=w/h;
    camera.position.set(0,.56,distance/Math.min(1,camera.aspect*1.12));
    camera.lookAt(0,.04,0);camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);render();
  }
  const observer=new ResizeObserver(resize);observer.observe(host);
  function rotate(delta){pivot.rotation.y+=delta;render();}
  host.onpointerdown=e=>{
    drag=[e.clientX,e.clientY];host.setPointerCapture(e.pointerId);
  };
  host.onpointermove=e=>{
    if(!drag)return;
    pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+(e.clientY-drag[1])*.006,-.36,.55);
    rotate((e.clientX-drag[0])*.012);drag=[e.clientX,e.clientY];
  };
  host.onlostpointercapture=()=>{drag=null;};
  function release(obj){
    obj.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose();});
  }
  function load(model){
    if(!cache.has(model)){
      const request=loader.loadAsync('assets/t1/cups/'+model+'.glb').then(({scene:obj})=>{
        if(closed){release(obj);return;}
        const bounds=new T.Box3().setFromObject(obj);
        const height=bounds.max.y-bounds.min.y;
        const scale=3.2/height;
        obj.scale.setScalar(scale);
        obj.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
        obj.traverse(child=>{
          if(!child.isMesh)return;
          const material=child.material;
          material.side=T.DoubleSide;
          if(material.name==='Sapphire'){
            material.color.setHex(0x031d93);
          }
          if(['Sapphire','Ice','Flame'].includes(material.name)){
            material.emissive.copy(material.color);material.emissiveIntensity=.32;
          }
        });
        return obj;
      });
      cache.set(model,request);
    }
    return cache.get(model);
  }
  return {
    rotate,
    zoom(delta){
      distance=T.MathUtils.clamp(distance+delta,5.6,10.4);resize();
    },
    async show(model){
      applyLighting(model);
      if(current===model){render();return;}
      current=model;
      host.dataset.state='loading';
      host.querySelector('.cup-error')?.remove();
      try{
        const obj=await load(model);
        if(closed||current!==model)return;
        pivot.clear();pivot.add(obj);
        pivot.rotation.set(0,.045,0);
        distance=9.15;
        host.dataset.cup=model;
        resize();
        host.dataset.state='ready';
      }catch(error){
        cache.delete(model);
        if(closed||current!==model)return;
        current='';pivot.clear();render();
        host.dataset.state='error';
        const retry=document.createElement('button');
        retry.className='cup-error';retry.textContent='Tải lại cúp';
        retry.onclick=()=>this.show(model);host.append(retry);
        console.error(error);
      }
    },
    dispose(){
      closed=true;observer.disconnect();
      host.onpointerdown=host.onpointermove=host.onlostpointercapture=null;
      cache.forEach(request=>request.then(obj=>{if(obj)release(obj);},()=>{}));
      cache.clear();
      haloTexture.dispose();
      haloMaterial.dispose();
      environment.dispose();renderer.dispose();renderer.forceContextLoss();
    }
  };
}

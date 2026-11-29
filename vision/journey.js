import * as T from './three.module.min.js';

const TAU = Math.PI * 2;
const clamp = n => Math.max(0, Math.min(1, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x*x*(3-2*x); };
const drift = (a, t) => a * Math.sin(t);
const v = (x,y,z) => new T.Vector3(x,y,z);

const palette = {
  graphite: 0x7a6c57, slate: 0x476454, dark: 0x304a3e, stone: 0xe9d9bd,
  ivory: 0xf3e8d1, satin: 0x9b8061, champagne: 0xb5a180, cool: 0x809e9b,
  sage: 0x55776b, warm: 0xcc694b, glass: 0x1f3837, light: 0xf4bc75,
  red: 0xc84b38, strap: 0x446a88, lilac: 0x8d79a6
};
const physical = (color, extra = {}) => new T.MeshPhysicalMaterial({ color,roughness:.45,metalness:.05,...extra });
function microSurface(material,frequency,strength,weave=false){
  material.onBeforeCompile = shader => {
    shader.vertexShader='varying vec3 studioPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n studioPosition = position;');
    const pitch=frequency.toFixed(2), depth=strength.toFixed(3);
    shader.fragmentShader='varying vec3 studioPosition;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
        vec3 grain = sin(studioPosition * ${pitch});
        float detail = ${weave ? 'grain.z * (0.45 * grain.y + 0.55 * grain.x)' : 'grain.x * grain.z'};
        diffuseColor.rgb *= 1.0 + ${depth} * detail;
      `);
  };
  material.customProgramCacheKey = () => [frequency,strength,weave].join('/');
}
const MAT = {
  stone: physical(palette.stone,{roughness:.69}),
  ivory: physical(palette.ivory,{roughness:.35,clearcoat:.18,clearcoatRoughness:.35}),
  sage: physical(palette.sage,{roughness:.36,clearcoat:.24,clearcoatRoughness:.33}),
  cool: physical(palette.cool,{roughness:.46}),
  dark: physical(palette.dark,{roughness:.47,metalness:.22}),
  slate: physical(palette.slate,{roughness:.47,metalness:.18}),
  steel: physical(palette.champagne,{roughness:.31,metalness:.82}),
  trim: physical(palette.satin,{roughness:.38,metalness:.72}),
  glass: physical(palette.glass,{roughness:.23,metalness:.28,clearcoat:.65,clearcoatRoughness:.20}),
  warm: physical(palette.warm,{roughness:.36,clearcoat:.20}),
  light: physical(palette.light,{roughness:.34,emissive:0xe78437,emissiveIntensity:.58}),
  white: physical(0xfce6be,{roughness:.52,emissive:0xe8a95d,emissiveIntensity:.19}),
  label: new T.LineBasicMaterial({color:0x232c28,transparent:true,opacity:.49})
};

function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const object = new T.Mesh(geometry,material);
  object.position.set(x,y,z);
  object.castShadow = true; object.receiveShadow = true;
  parent.add(object);
  return object;
}
const boxes = new Map();
function shape(w,h,r) {
  const x=-w/2,y=-h/2;
  r=Math.min(r,w*.35,h*.35);
  const s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return s;
}
function boxGeom(w,h,d,r) {
  const key=[w,h,d,r].join('/');
  if (boxes.has(key)) return boxes.get(key);
  let g;
  if (r>0) {
    const bevel = Math.min(r*.35,h*.16,w*.16,d*.16);
    g=new T.ExtrudeGeometry(shape(w-2*bevel,h-2*bevel,r),{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:7});
    g.translate(0,0,-(d-2*bevel)/2);
    g.computeVertexNormals();
  } else g=new T.BoxGeometry(w,h,d);
  boxes.set(key,g);
  return g;
}
function box(g,w,h,d,x,y,z,m=MAT.stone,r=.06) {
  return mesh(g,boxGeom(w,h,d,r),m,x,y,z);
}
function cyl(g,r,h,x,y,z,m=MAT.steel,n=72, bottom=r) {
  return mesh(g,new T.CylinderGeometry(r,bottom,h,n),m,x,y,z);
}
function torus(g,r,t,x,y,z,m=MAT.trim,relative=0) {
  const o=mesh(g,new T.TorusGeometry(r,t,9,96),m,x,y,z);
  o.rotation.x=relative;
  return o;
}
function bead(g,r,x,y,z,m=MAT.light) {
  return mesh(g,new T.SphereGeometry(r,20,14),m,x,y,z);
}
function tube(g,points,r,m=MAT.trim,segments=48) {
  return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),segments,r,8,false),m);
}
function rim(g,object,alpha=.45) {
  const mat=MAT.label.clone();mat.opacity=alpha;
  const line=new T.LineSegments(new T.EdgesGeometry(object.geometry,28),mat);
  line.castShadow=false;object.add(line);return line;
}
function screw(g,x,y,z,angle=0) {
  cyl(g,.055,.025,x,y,z,MAT.trim,20);
  const slit=box(g,.075,.012,.011,x,y+.017,z,MAT.dark,0);
  slit.rotation.y=angle;
}
function wallScrew(g,x,y,z) {
  const top=cyl(g,.052,.025,x,y,z,MAT.steel,20);
  top.rotation.x=Math.PI/2;
  box(g,.06,.009,.010,x,y,z+.017,MAT.dark,0);
}
function turn(parent) { const group=new T.Group();parent.add(group);return group; }

function canvasLabel(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function printPlane(parent,w,h,x,y,z,draw,angle=0) {
  const tex=canvasLabel(640,Math.round(640*h/w),draw);
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
  const object=mesh(parent,new T.PlaneGeometry(w,h),m,x,y,z);
  object.rotation.x=angle;object.castShadow=false;
  return object;
}
function label(ctx,text,x,y,size,color='#f0e6d0',weight=700) {
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px Onest, system-ui, sans-serif';
  ctx.textBaseline='middle';ctx.fillText(text,x,y);
}

const bandMaterials = {
  sil_coral: physical(palette.red,{roughness:.41,clearcoat:.32,clearcoatRoughness:.36}),
  sil_charcoal: physical(0x2d3434,{roughness:.39,clearcoat:.14}),
  pc_ivory: MAT.ivory, tpu_sand: physical(0xc7ac81,{roughness:.62}), pc_dark: MAT.slate,
  web_blue: physical(palette.strap,{roughness:.8,sheen:.65,sheenColor:new T.Color(0x6285a2)}),
  web_blue_loop: null, thread: physical(0x95a8b4,{roughness:.82,sheen:.45}),
  hook: MAT.dark, gold: MAT.trim, lilac: physical(palette.lilac,{roughness:.35}),
  ppg_glass: MAT.glass, steel: MAT.steel, tpu_frost: MAT.ivory, pom: MAT.slate,
  pad_dark: MAT.dark, insulator: MAT.dark
};
bandMaterials.web_blue_loop=bandMaterials.web_blue;
microSurface(bandMaterials.web_blue,241,.22,true);

function decode(base, Type) {
  const s=atob(base), bytes=Uint8Array.from(s,c=>c.charCodeAt(0));
  return new Type(bytes.buffer);
}
const sourceBand=JSON.parse(document.getElementById('band-model').textContent);
const geometryBand=sourceBand.map(part=>{
  const g=new T.BufferGeometry();
  const xyz=Float32Array.from(decode(part.points,Int16Array),x=>x*.00085);
  const normal=Float32Array.from(decode(part.normals,Int8Array),x=>x/127);
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3));
  g.setIndex(new T.BufferAttribute(decode(part.triangles,Uint32Array),1));
  g.computeBoundingBox();g.computeBoundingSphere();
  return {...part,g};
});
function strapGeometry(parent) {
  const assembly=turn(parent);
  const grouped=Object.fromEntries(['base','strap','capsule','friend'].map(role=>[role,turn(assembly)]));
  for (const p of geometryBand) mesh(grouped[p.role],p.g,bandMaterials[p.mat]||MAT.steel);
  const aabb=new T.Box3().setFromObject(assembly);
  assembly.position.y=-aabb.min.y+.20;
  return {assembly,grouped,width:aabb.max.x-aabb.min.x};
}

function pilot(g) {
  const watch=turn(g), phone=turn(g);
  watch.position.set(-1.56,.39,.12);phone.position.set(1.25,.44,-.18);
  const strap=torus(watch,.88,.204,0,.96,-.04,bandMaterials.web_blue);
  strap.scale.set(.93,1.04,1.36);
  const watchFace=cyl(watch,.88,.238,0,1.48,.19,MAT.steel,88);
  watchFace.rotation.x=Math.PI*.52;
  cyl(watch,.91,.06,0,1.476,.315,MAT.trim,88).rotation.x=Math.PI*.5;
  cyl(watch,.76,.084,0,1.476,.372,MAT.glass,88).rotation.x=Math.PI*.5;
  torus(watch,.77,.025,0,1.476,.421,MAT.dark);
  for(let i=0;i<24;i++){
    const a=i*TAU/24;
    const tick=box(watch,.012,.082,.018,.635*Math.sin(a),1.476+.635*Math.cos(a),.429,MAT.cool,.002);
    tick.rotation.z=-a;
  }
  const sw=tube(watch,[[-.55,1.46,.441],[-.35,1.46,.441],[-.19,1.49,.441],[-.085,1.68,.449],[.04,1.20,.448],[.20,1.50,.446],[.42,1.48,.441]],.03,MAT.light);
  const body=box(phone,1.49,2.52,.21,0,1.22,.04,MAT.steel,.18);
  box(phone,1.35,2.38,.078,0,1.22,.166,MAT.dark,.15);
  box(phone,1.17,2.10,.024,0,1.19,.213,MAT.slate,.125);
  rim(phone,body,.31);
  printPlane(phone,1.06,1.81,0,1.17,.227,(ctx,w,h)=>{
    ctx.fillStyle='#273e38';ctx.fillRect(0,0,w,h);
    label(ctx,'EMOZU',40,105,65,'#f0e4c9',820);
    ctx.strokeStyle='#5d766b';ctx.lineWidth=3;
    for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(40,210+i*116);ctx.lineTo(w-40,210+i*116);ctx.stroke();}
    label(ctx,'Home pilot',40,h-95,53,'#e8d6b8',680);
  });
  const alert=turn(phone);
  box(alert,1.13,.54,.042,0,1.33,.251,MAT.ivory,.11);
  printPlane(alert,1.03,.44,0,1.33,.274,(ctx)=>{
    label(ctx,'EMOZU',28,54,51,'#5d594b',770);
    label(ctx,'Log what happened',28,161,53,'#233b32',800);
  });
  const signal=bead(g,.094,0,1,0,MAT.light);
  const rails=tube(g,[[-1.34,1.96,.65],[-.75,2.43,.57],[-.18,2.31,.55],[.62,1.64,.55],[1.18,1.42,.55]],.013,MAT.trim);
  return (age,t,reduced)=>{
    const q=reduced?1:((age+.24)%5.5)/5.5;
    const move=smooth(.06,.52,q);
    phone.rotation.y=-.22+(!reduced?drift(.065,age*1.05):0);watch.rotation.y=.25;
    sw.scale.y=mix(.9,1.08,smooth(.05,.42,q));
    signal.position.set(mix(-1.5,1.25,move),1.7+Math.sin(Math.PI*move)*.72,.67);
    signal.scale.setScalar(reduced?0:Math.sin(Math.PI*move));
    rails.visible=move>.035&&move<.99;
    const arrive=reduced?1:smooth(.40,.66,q)*(1-smooth(.92,.995,q));
    alert.visible=arrive>.01;alert.position.y=mix(-.23,0,arrive);alert.scale.setScalar(.82+.18*arrive);
  };
}

function parts(g) {
  const item=strapGeometry(g);
  return (age,t,reduced)=>{
    const open=reduced?.90:smooth(.15,2.40,age);
    item.assembly.rotation.y=-.72 + (!reduced?drift(.16,age*.74):0);
    item.assembly.position.z=.1;
    item.grouped.friend.position.y=1.78*open;
    item.grouped.capsule.position.y=1.06*open;
    item.grouped.base.position.y=.51*open;
    item.grouped.friend.rotation.x=.12*open;
  };
}
function home(g) {
  const house=turn(g);
  house.position.set(-1.13,.03,-.40);
  const wall=box(house,2.94,2.14,.25,0,1.12,.64,MAT.ivory,.08);
  rim(house,wall,.37);
  box(house,2.94,2.14,1.48,0,1.12,-.21,MAT.stone,.14);
  for(const side of [-1,1]) {
    box(house,1.88,.146,2.11,side*.80,2.32,.03,MAT.slate,.065).rotation.z=-side*.52;
    for(let i=0;i<9;i++) {
      box(house,1.79,.03,.016,side*.80,2.39,-.95+i*.239,MAT.trim,.006).rotation.z=-side*.52;
    }
  }
  box(house,3.10,.12,1.96,0,.107,.02,MAT.trim,.08);
  for(let i=0;i<11;i++) box(house,1.07,.015,.023,-.77,.31+i*.156,.782,MAT.trim,.003);
  const inside=MAT.light.clone();
  box(house,.95,.77,.06,-.78,1.46,.795,MAT.dark,.087);
  box(house,.82,.635,.042,-.78,1.46,.829,inside,.066);
  box(house,.026,.64,.045,-.78,1.46,.856,MAT.trim,.005);
  box(house,.84,.026,.045,-.78,1.46,.856,MAT.trim,.005);
  box(house,.84,1.39,.041,.66,.955,.801,MAT.dark,.11);
  box(house,.71,1.27,.044,.66,.952,.831,MAT.sage,.09);
  wallScrew(house,.865,.88,.857);
  for(let i=0;i<3;i++) box(house,1.08+i*.12,.11,.37,.66,.10+i*.045,1.03-i*.12,MAT.slate,.035);
  for(let i=0;i<4;i++) box(house,.016,.008,.22,.30+i*.24,.02,1.61,MAT.trim,.001);
  const plot=turn(g);plot.position.set(1.74,.034,.68);
  box(plot,2.34,.115,1.32,0,.05,.02,MAT.dark,.09);
  const bars=[.28,.39,.56,.64,1.19,1.52].map((height,i)=>{
    const x=(i-2.5)*.334;
    const post=turn(plot);post.position.set(x,.1,-.13);
    box(post,.237,height,.44,0,height/2,0,i<4?MAT.sage:i===4?MAT.steel:MAT.light,.041);
    box(post,.244,.035,.45,0,height,0,MAT.trim,.012);
    return post;
  });
  printPlane(plot,1.98,.25,0,.12,.411,ctx=>label(ctx,'AM                         PM',24,44,44,'#eedbbb'),-Math.PI/2);
  const lamp=new T.PointLight(0xffbf82,2.1,2.5,2);
  lamp.position.set(-1.91,1.43,.46);g.add(lamp);
  return (age,t,reduced)=>{
    for(let i=0;i<bars.length;i++) bars[i].scale.y=reduced?1:mix(.11,1,smooth(.12+i*.21,1.28+i*.22,age));
    inside.emissiveIntensity=reduced?.67:mix(.20,.86,smooth(.3,2.3,age));
    lamp.intensity=1.8*inside.emissiveIntensity;
  };
}

function words(g) {
  const rack=turn(g);rack.position.set(.45,.1,-.12);rack.rotation.y=-.15;
  box(rack,4.89,.20,2.15,0,.15,0,MAT.slate,.14);
  box(rack,4.63,.035,1.86,0,.270,0,MAT.trim,.14);
  const options=['Too loud','I need a break','I’m ready'];
  const cards=options.map((text,i)=>{
    const card=turn(rack);
    card.position.set((i-1)*1.46,.48,0);
    const face=box(card,1.34,1.88,.127,0,1.02,0,i===1?MAT.ivory:MAT.sage,.15);
    rim(card,face,.45);
    box(card,1.12,.036,.022,0,1.61,.071,i===1?MAT.trim:MAT.cool,.012);
    printPlane(card,1.19,.68,0,1.08,.082,(ctx)=>{
      const ink=i===1?'#292d27':'#f5e9d4';
      if(i===1){label(ctx,'I need',34,103,111,ink,820);label(ctx,'a break',34,231,106,ink,820);}
      else label(ctx,text,33,168,101,ink,790);
    });
    if(i===1) {
      cyl(card,.111,.018,-.42,.35,.074,MAT.steel,38).rotation.x=Math.PI/2;
      box(card,.10,.026,.012,-.431,.352,.09,MAT.dark,.007).rotation.z=.82;
    }
    return card;
  });
  const cable=tube(g,[[-3.04,.19,.82],[-2.25,.19,.77],[-1.63,.19,1.46],[-1.15,.19,1.11],[-.66,.19,1.55],[.22,.19,1.42],[.44,.30,.67]],.03,MAT.light);
  return (age,t,reduced)=>{
    const q=reduced?1:smooth(.50,2.00,age);
    for(let i=0;i<3;i++){
      const item=cards[i];item.rotation.x=mix(-.16,i===1?-.025:-.28,q);
      item.position.z=i===1?mix(-.12,.35,q):-.14;
      item.position.y=i===1?mix(.31,.73,q):.31;
    }
    cable.geometry.setDrawRange(0,Math.ceil(cable.geometry.index.count*(reduced?1:clamp(.40+age*.7))/48)*48);
  };
}

function person(g,x,z,h,m) {
  const p=turn(g);p.position.set(x,.72,z);
  const body=cyl(p,h*.15,h*.47,0,h*.47,0,m,28,h*.21);
  bead(p,h*.137,0,h*.85,0,m);
  const arms=[-1,1].map(i=>cyl(p,h*.055,h*.31,i*h*.19,h*.50,0,m,15));
  for(const [i,arm] of arms.entries())arm.rotation.z=(i?-1:1)*.2;
  const legs=[-1,1].map(i=>cyl(p,h*.064,h*.35,i*h*.09,h*.18,0,m,14));
  return {p,legs};
}

const coral = new T.MeshStandardMaterial({color:0xca5842,roughness:.47,metalness:.03});
const ceramic = new T.MeshStandardMaterial({color:0xe5d5b9,roughness:.72});
const thinPaper = new T.MeshStandardMaterial({color:0xf9f2e2,roughness:.81,side:T.DoubleSide});
const softStone = new T.MeshStandardMaterial({color:0xcbb998,roughness:.84});
const labelInk = '#234131';

function picture(parent, element, width, height, x=0, y=2.3, z=0) {
  if (!element) return null;
  const canvas=document.createElement('canvas');
  canvas.width=8;canvas.height=8;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ead5b4';ctx.fillRect(0,0,8,8);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=6;
  function upload(){
    if(!element.naturalWidth)return;
    const ratio=Math.min(1,1600/element.naturalWidth);
    canvas.width=Math.round(element.naturalWidth*ratio);
    canvas.height=Math.round(element.naturalHeight*ratio);
    ctx.drawImage(element,0,0,canvas.width,canvas.height);
    texture.needsUpdate=true;
  }
  if(element.complete&&element.naturalWidth)upload();
  else element.addEventListener('load',upload,{once:true});
  const m = new T.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false});
  const o = mesh(parent,new T.PlaneGeometry(width,height),m,x,y,z);
  o.castShadow=false; o.receiveShadow=false;
  return o;
}

function informationPlate(parent,width,height,x,y,z,lines,fill=MAT.ivory) {
  const slab=box(parent,width,height,.13,x,y,z,fill,.11);
  const stamp=printPlane(parent,width*.93,height*.88,x,y,z+.073,ctx=>{
    const h=ctx.canvas.height;
    lines.forEach(([word,col,weight],i)=>{
      const y=(i+.92)*h/(lines.length+.85);
      label(ctx,word,35,y,lines.length>2?46:55,col||labelInk,weight||700);
    });
  });
  return {slab,stamp};
}

function waveRibbon(parent,style='early') {
  const rising=style==='wall';
  const back=turn(parent);
  const size=rising?[8.7,7.15,.18]:[7.05,3.55,.115];
  const lift=rising?3.94:2.14;
  const mat=thinPaper.clone();
  box(back,...size,0,lift,0,mat,.16);
  const points=[];
  const scale=rising?5.8:2.7;
  for(let i=0;i<=64;i++){
    const t=i/64;
    const wave=.06*Math.sin(t*31)+.026*Math.sin(t*121)+(.12+.57/(1+Math.exp(-14*(t-.67))))*t;
    points.push([-size[0]*.44+t*size[0]*.88,lift-size[1]*.37+scale*wave,.19]);
  }
  for(let i=0;i<12;i++){
    box(back,size[0]*.91,.009,.012,0,lift-size[1]*.39+i*size[1]*.071,.111,MAT.trim,0);
    box(back,.008,size[1]*.84,.012,(i-5.5)*size[0]*.079,lift,.111,MAT.trim,0);
  }
  const line=tube(back,points,.042,coral,84);
  const marker=bead(back,.094,0,0,.26,MAT.light);
  const mark=printPlane(back,size[0]*.62,.37,-size[0]*.115,lift+size[1]*.337,.132,ctx=>{
    label(ctx,rising?'HOSPITAL STUDY · EXAMPLE SIGNAL':'EXAMPLE SIGNAL',20,20,27,'#3b4b3d',750);
  });
  const pins=points.filter((_,i)=>i%13===0);
  for(const pos of pins)cyl(back,.064,.059,...pos,MAT.trim,23).rotation.x=Math.PI/2;
  return (age,t,reduced)=>{
    const k=reduced?1:smooth(0,2.8,age);
    const count=line.geometry.index.count;
    line.geometry.setDrawRange(0,Math.ceil(mix(.04,1,k)*count/48)*48);
    const idx=Math.min(64,Math.round(k*64));
    marker.position.set(points[idx][0],points[idx][1],.224);
    if(rising){
      back.position.y=mix(-.83,0,smooth(0,3.2,age));
      back.rotation.x=mix(-.24,.04,smooth(0,2.6,age));
    }else back.rotation.y=-.10+drift(.057,age*.61);
  };
}

function doorwayOutline(w,h,r,depth) {
  const x=-w*.5;
  const s=new T.Shape();
  s.moveTo(x,0);s.lineTo(w*.5,0);s.lineTo(w*.5,h-r);
  s.quadraticCurveTo(w*.5,h,w*.5-r,h);s.lineTo(-w*.5+r,h);
  s.quadraticCurveTo(x,h,x,h-r);s.closePath();
  const hole=new T.Path(),border=w*.075;
  hole.moveTo(x+border,border*.27);hole.lineTo(x+border,h-r);
  hole.quadraticCurveTo(x+border,h-border,-w*.5+r,h-border);
  hole.lineTo(w*.5-r,h-border);hole.quadraticCurveTo(w*.5-border,h-border,w*.5-border,h-r);
  hole.lineTo(w*.5-border,border*.27);hole.closePath();
  s.holes.push(hole);
  const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.048,bevelSegments:3,curveSegments:18});
  g.translate(0,0,-depth/2);
  return g;
}

function aperture(parent,width,height,z,material=ceramic) {
  return mesh(parent,doorwayOutline(width,height,height*.29,.38),material,0,.05,z);
}

function field(parent,which){
  const rows=which==='proof'?5:7;
  const cols=10;
  const board=turn(parent);
  const tilt=box(board,7.02,4.24,.26,0,2.26,0,MAT.ivory,.18);
  rim(board,tilt,.29);
  const pegs=[];
  for(let i=0;i<rows*cols;i++){
    const x=(i%cols-4.5)*.52,y=2.21+(Math.floor(i/cols)-(rows-1)*.5)*.39;
    const dot=cyl(board,.087,.115,x,y,.155,which==='proof'?MAT.sage:MAT.trim,32);
    dot.rotation.x=Math.PI/2;
    pegs.push(dot);
  }
  printPlane(board,5,.47,-.24,3.92,.15,ctx=>label(ctx,which==='proof'?'HOME STUDY · TARGET':'HOSPITAL STUDY · PARTICIPANTS',17,23,31,'#304a3e',800));
  return (age,t,reduced)=>{
    const span=reduced?9:age;
    pegs.forEach((dot,i)=>{dot.scale.setScalar(mix(.04,1,smooth(i*.023,.55+i*.023,span)));});
    board.rotation.y=-.13+(!reduced?drift(.041,age*.7):0);
  };
}

function threshold(parent) {
  const steps=turn(parent);
  for(let i=0;i<5;i++)box(steps,6.68-i*.77,.17+i*.09,.68,0,(.17+i*.09)/2,-i*.66, i%2===0?MAT.stone:MAT.sage,.065);
  const left=box(steps,2.1,3.2,1.2,-2.85,1.67,0,thinPaper,.2);
  rim(steps,left,.37);
  aperture(steps,5.39,5.55,-2.82,ceramic);
  const light=tube(steps,[[-2.98,.49,.62],[-2.3,.52,.39],[-.6,.78,-.4],[.37,.87,-1.3],[1.21,1.20,-2.4],[1.76,1.27,-2.74]],.052,coral);
  return (age,t,reduced)=>light.geometry.setDrawRange(0,Math.ceil(light.geometry.index.count*(reduced?1:smooth(.14,2.3,age))/48)*48);
}

function roomShot(parent) {
  const shot=turn(parent);
  const room=document.getElementById('journey-room-image');
  const panel=picture(shot,room,7.80,5.2,0,2.63,-1.28);
  box(shot,7.98,5.41,.19,0,2.63,-1.423,softStone,.11);
  aperture(shot,8.89,6.25,-.78,ceramic);
  for(const x of [-4.24,4.24])box(shot,.32,5.70,1.4,x,2.84,-1.43,MAT.stone,.16);
  const control=turn(shot);control.position.set(-3.16,.18,1.66);
  box(control,.37,.92,.26,0,.48,0,MAT.slate,.08);
  const cap=cyl(control,.14,.046,0,.66,.161,MAT.steel,60);cap.rotation.x=Math.PI/2;
  return (age,t,reduced)=>{
    if(panel)panel.material.color.setScalar(reduced?.99:mix(.89,1.04,smooth(0,2.71,age)));
    cap.rotation.z=reduced?0:.52*smooth(0,3.12,age);
  };
}

function consentMap(parent) {
  const map=turn(parent);
  const node=informationPlate(map,2.26,.93,0,3.26,.32,[['You decide','#335b45',800]],MAT.ivory);
  const choices=['A quieter room','A calming tool','A school log'];
  const rails=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*2.15;
    informationPlate(map,1.91,1.03,x,1.48,.58,[[choices[i],'#284436',800]],i===1?MAT.stone:MAT.ivory);
    rails.push(tube(map,[[0,2.76,.32],[x*.33,2.53,.38],[x,2.26,.49],[x,2.06,.57]],.028,i===1?coral:MAT.sage));
  }
  return (age,t,reduced)=>{
    rails.forEach((rail,i)=>{
      const total=rail.geometry.index.count, k=reduced?1:smooth(i*.14,1.42+i*.22,age);
      rail.geometry.setDrawRange(0,Math.ceil(total*k/48)*48);
    });
    node.slab.position.y=3.26+drift(.025,age*.8);
  };
}

function bridgeWorld(parent) {
  const line=turn(parent);line.rotation.y=-.07;
  const ribs=[];
  for(let i=0;i<15;i++){
    const z=(i-7)*.48;
    const step=turn(line);step.position.set(0,.77,z);
    box(step,3.37,.16,.445,0,0,0,i%4===0?MAT.stone:MAT.ivory,.029);
    for(const x of [-1.50,1.50]){
      box(step,.077,.055,.49,x,.83,0,MAT.steel,.019);
      if(i%2===0)cyl(step,.032,.81,x,.42,0,MAT.trim,20);
    }
    ribs.push(step);
  }
  for(const side of [-1,1]){
    const end=box(line,5.12,.72,2.4,0,.34,side*4.63,MAT.stone,.12);
    rim(line,end,.22);
  }
  const figures=[person(line,-.69,-.87,1.19,MAT.slate),person(line,.23,2.31,.83,MAT.warm)];
  return (age,t,reduced)=>{
    ribs.forEach((r,i)=>{r.rotation.x=mix(i%2?-.86:.91,0,reduced?1:smooth(i*.085,.67+i*.094,age));});
    const q=reduced?.75:smooth(1.12,4.76,age);
    for(const [i,{p,legs}] of figures.entries()){
      p.position.z=[-.87,2.31][i]-q*(i===1?2.35:1.4);
      p.position.y=.83+Math.abs(drift(.045,age*2.9+i))*Math.sin(Math.PI*q);
      legs.forEach((leg,j)=>{leg.rotation.x=drift(.4,age*5.1+j*Math.PI)*Math.sin(Math.PI*q);});
    }
  };
}

const shots = [
  {id:'cover', x:0,z:0, length:2.7, height:5.0, dist:11.9, focus:2.25},
  {id:'loop', x:22,z:-11,length:2.45,height:5.7,dist:12.8,focus:2.1},
  {id:'signal',x:48,z:-21,length:2.65,height:6.3,dist:15.8,focus:4.05},
  {id:'gap',x:70,z:-31,length:2.25,height:5.35,dist:12.3,focus:2.4},
  {id:'emozu',x:92,z:-34,length:2.15,height:4.45,dist:11.0,focus:1.55},
  {id:'concept',x:113,z:-46,length:2.3,height:5.55,dist:14.1,focus:2.45},
  {id:'prove',x:135,z:-53,length:2.05,height:5.42,dist:12.6,focus:2.52},
  {id:'y2028',x:156,z:-64,length:2.6,height:5.35,dist:11.75,focus:1.63},
  {id:'y2031',x:183,z:-82,length:2.85,height:5.4,dist:14.45,focus:3.3},
  {id:'y2035',x:210,z:-91,length:2.5,height:5.22,dist:11.65,focus:2.0},
  {id:'y2040',x:236,z:-103,length:2.85,height:6.6,dist:12.4,focus:1.60},
  {id:'rules',x:262,z:-111,length:2.2,height:5.22,dist:12.78,focus:2.28},
  {id:'back',x:286,z:-122,length:2.6,height:4.97,dist:11.86,focus:2.16},
];

const specimen = (root,id) => {
  const first=document.querySelector('#s-'+id+' .scene-visual img');
  const frame=turn(root);
  const focusY=2.27;
  picture(frame,first,7.39,4.65,.1,focusY,.116);
  box(frame,7.62,4.87,.25,.1,focusY,-.04,MAT.ivory,.14);
  box(frame,8.06,.24,1.7,.1,.06,-.05,ceramic,.10);
  return (age,t,reduced)=>{frame.rotation.y=-.095+(reduced?0:drift(.042,age*.56));};
};

function setScene(root,id) {
  switch(id){
    case 'cover': return specimen(root,id);
    case 'loop': return waveRibbon(root);
    case 'signal': return waveRibbon(root,'wall');
    case 'gap': return threshold(root);
    case 'emozu': return pilot(root);
    case 'concept': return parts(root);
    case 'prove': return field(root,'proof');
    case 'y2028': return home(root);
    case 'y2031': return roomShot(root);
    case 'y2035': return words(root);
    case 'y2040': return bridgeWorld(root);
    case 'rules': return consentMap(root);
    case 'back': return specimen(root,id);
  }
}

function river(parent,mode) {
  const crossing=turn(parent);
  const moving=[];
  if(mode==='arch'){
    for(let i=0;i<6;i++){
      const width=6.1-i*.30,height=6.25-i*.18;
      const frame=aperture(crossing,width,height,(i-2.5)*2.1,i%2===0?ceramic:MAT.ivory);
      moving.push({mesh:frame,x:0,y:.05,z:frame.position.z});
    }
  } else if(mode==='steps'){
    for(let i=0;i<15;i++){
      const z=(i-7)*.62;
      const plank=box(crossing,5.88,.18,.57,0,.32,z,i%3===0?MAT.stone:MAT.ivory,.037);
      moving.push({mesh:plank,x:0,y:.32,z});
    }
    for(const side of [-1,1])tube(crossing,Array.from({length:12},(_,i)=>[side*2.66,.76,-4.7+i*.85]),.034,MAT.trim);
  } else if(mode==='cards'){
    for(let i=0;i<7;i++){
      const x=(i%2)*3.05-1.56,z=(i-3)*1.3;
      const card=box(crossing,3.13,2.9,.103,x,2.02,z,i%2===0?MAT.ivory:MAT.sage,.12);
      moving.push({mesh:card,x,y:2.02,z});
      for(let j=0;j<2;j++)box(card,1.42,.023,.012,-.09,.48-j*.26,.063,MAT.trim,.01);
    }
  } else if(mode==='coil'){
    for(let i=0;i<8;i++){
      const z=(i-3.5)*1.14,r=1.5+i*.41;
      const orbit=torus(crossing,r,.041,0,2.8,z,i%3===0?MAT.trim:coral);
      moving.push({mesh:orbit,x:0,y:2.8,z});
    }
  } else if(mode==='signal'){
    const points=Array.from({length:54},(_,i)=>{
      const u=i/53,z=13*(u-.5);
      return [.13*Math.sin(i*.49),.53+4.4*u**3+.16*Math.sin(i*.67),z];
    });
    const cable=tube(crossing,points,.059,coral,88);
    const spark=bead(crossing,.16,0,0,0,MAT.light);
    return (p,dir)=>{
      const u=dir===1?p:1-p,i=Math.min(points.length-1,Math.round(u*(points.length-1)));
      spark.position.set(...points[i]);
      cable.geometry.setDrawRange(0,Math.ceil(cable.geometry.index.count*smooth(.06,.60,u)/48)*48);
    };
  } else {
    for(let i=0;i<15;i++){
      const x=(i%3-1)*2.32,z=(i-7)*.61, y=.155;
      const tile=box(crossing,1.72,.15,1.45,x,y,z,i%3===0?MAT.stone:MAT.ivory,.085);
      moving.push({mesh:tile,x,y,z});
    }
  }
  return (p,dir)=>{
    const wave=Math.sin(Math.PI*p);
    moving.forEach(({mesh,x,y,z},i)=>{
      mesh.position.set(x+(mode==='cards'?Math.sign(x)*wave*.42:0),y+(mode==='arch'?0:wave*.14*Math.sin(i*.83+p*6)),z);
      mesh.rotation.y=mode==='cards'?(x>0?1:-1)*(1-wave)*1.2:mode==='coil'?dir*wave*.63*Math.sin(i*.9):0;
      mesh.rotation.x=mode==='steps'?(1-wave)*.60*Math.cos(i+p*2):mode==='clay'?Math.sin(i+p*7)*wave*.31:0;
      mesh.rotation.z=mode==='coil'?wave*.34:0;
    });
  };
}

const flightKinds=['clay','signal','arch','coil','clay','signal','steps','arch','cards','steps','signal','coil'];
function buildFlights(root) {
  return flightKinds.map((kind,i)=>{
    const a=shots[i],b=shots[i+1], rig=turn(root);
    const dx=b.x-a.x,dz=b.z-a.z;
    rig.position.set(mix(a.x,b.x,.52),0,mix(a.z,b.z,.52)+1.7);
    rig.rotation.y=Math.atan2(dx,dz);
    rig.visible=false;
    return {rig, animate:river(rig,kind),kind};
  });
}

function stageBackground(scene) {
  scene.fog=new T.Fog(0xe8dccc,22,114);
  const floorMat = new T.MeshStandardMaterial({color:0xe6d5b8,roughness:.84});
  const floor=mesh(scene,new T.PlaneGeometry(1700,1700),floorMat,144,-.03,-69);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;
}

function makeStudio(node){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.065,320);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  node.append(renderer.domElement);
  const env=new T.Scene();env.background=new T.Color(0xadada4);
  for(const [x,y,z,w,h,color] of [[-8,11,5,9,8,0xffe5bd],[9,8,-4,5,8,0x9ab8b8],[0,13,-10,12,6,0xf5e2c7]]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
      color:new T.Color(color).multiplyScalar(1.41),side:T.DoubleSide,
    }));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);env.add(panel);
  }
  const pmrem=new T.PMREMGenerator(renderer);
  const reflections=pmrem.fromScene(env,.1);
  scene.environment=reflections.texture;
  pmrem.dispose();
  scene.add(new T.HemisphereLight(0xfff5e2,0xaca886,1.22));
  const key=new T.DirectionalLight(0xffe9c7,2.43);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);
  key.shadow.camera.left=-12;key.shadow.camera.right=12;
  key.shadow.camera.top=12;key.shadow.camera.bottom=-12;
  key.shadow.normalBias=.026;key.shadow.bias=-.00016;key.shadow.radius=3;
  scene.add(key,key.target);
  const fill=new T.DirectionalLight(0xcde4e5,1.27);
  scene.add(fill,fill.target);
  stageBackground(scene);
  const stages=shots.map(shot=>{
    const root=turn(scene);root.position.set(shot.x,0,shot.z);
    return {root,animate:setScene(root,shot.id)};
  });
  const flights=buildFlights(scene);
  let width=1,height=1,small=false;
  function resize(){
    const r=node.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    small=width/height<1.15 || width<780;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.40));
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(node);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const deck=document.querySelector('.deck');
  let index=Math.max(0,shots.findIndex(shot=>'s-'+shot.id===document.querySelector('.slide.on')?.id));
  let activeAt=performance.now(), flight=null, locked=false;
  let pointer=0, gaze=0;
  const html=document.documentElement;
  window.addEventListener('pointermove',e=>{gaze=(e.clientX/width-.5)*.19;},{passive:true});
  function pose(i){
    const shot=shots[i], factor=small?Math.max(1,1.08/(width/height)):1;
    const eye=v(shot.x+2.6,shot.height+(factor-1)*1.41,shot.z+shot.dist*factor);
    const aim=v(shot.x-(small?.26:3.46),shot.focus+(small?2.45:0),shot.z);
    return {eye,aim};
  }
  function flightPose(q,trip){
    const {a,b,indexA,indexB,direction}=trip;
    const long=(Math.abs(indexB-indexA)>1);
    if(long){
      return {eye:a.eye.clone().lerp(b.eye,smooth(0,1,q)).add(v(0,Math.sin(Math.PI*q)*11,0)),
        aim:a.aim.clone().lerp(b.aim,smooth(0,1,q))};
    }
    const source=shots[indexA],target=shots[indexB];
    const dx=target.x-source.x,dz=target.z-source.z;
    const marker=v(mix(source.x,target.x,.51),2.25,mix(source.z,target.z,.51)+1.69);
    const edge=Math.min(indexA,indexB);
    const type=flightKinds[edge];
    const big=type==='signal'||type==='steps';
    const heightLift=type==='signal'?4.6:type==='steps'?2.65:0;
    const zen=marker.clone().add(v(-dx*.11, .37+heightLift, -dz*.11));
    const turn=marker.clone().add(v(dx*.21,.24+heightLift*.4,dz*.05));
    const curve=new T.CubicBezierCurve3(a.eye, zen, turn, b.eye);
    const travel=smooth(0,1,q);
    const eye=curve.getPoint(travel);
    const inspection=marker.clone().add(v(dx*.41, big?3.20:.04, dz*.19));
    const into=a.aim.clone().lerp(inspection,smooth(.01,.38,q));
    const aim=into.lerp(b.aim,smooth(.52,.97,q));
    return {eye,aim};
  }
  function signalAsWall(p,now){
    const start=pose(1), end=pose(2);
    const smallChart=stages[1], wall=stages[2];
    smallChart.root.visible=false;
    wall.root.visible=true;
    const k=smooth(.01,.92,p);
    const origin=v(mix(shots[1].x,shots[2].x,k),0,mix(shots[1].z,shots[2].z,k));
    const expansion=smooth(.05,.64,p);
    const relief=(.51+1.07*expansion)*(1-.366*smooth(.62,1,p));
    wall.root.position.copy(origin);
    wall.root.scale.set(mix(.82,1,p),relief,1);
    wall.animate(2.15+Math.sin(p*Math.PI)*.78,now,false);
    const dive=Math.sin(Math.PI*p)**1.5;
    const eye=start.eye.clone().lerp(end.eye,k);
    eye.z-=dive*8.1;
    eye.y-=dive*3.3;
    eye.x+=dive*.89;
    const aim=start.aim.clone().lerp(end.aim,k);
    aim.x+=dive*3.4;
    aim.y+=dive*3.65;
    return {eye,aim};
  }

  function arriveInRoom(p){
    const a=pose(7),b=pose(8);
    const target=shots[8], origin=shots[7], t=smooth(0,1,p);
    const q=Math.sin(Math.PI*p)**2;
    const eye=a.eye.clone().lerp(b.eye,t);
    const aim=a.aim.clone().lerp(b.aim,t);
    // Near the end of the fly-through, the doorway opens up to room scale.
    const through=smooth(.25,.70,p)*(1-smooth(.77,1,p));
    eye.z-=q*7.8+through*1.9;
    eye.y-=q*1.73;
    aim.x+=q*3.2;
    aim.y-=q*.35;
    return {eye,aim};
  }
  function render(now){
    if(locked || document.hidden || width<=1)return;
    const rt=now/1000, reduced=reduce.matches;
    const travel=flight&&Math.min(1,(now-flight.start)/flight.duration);
    stages.forEach(({root},i)=>{
      root.visible=false;
      root.position.set(shots[i].x,0,shots[i].z);
      root.scale.setScalar(1);
    });
    flights.forEach(({rig})=>rig.visible=false);
    const elapsed=(now-activeAt)/1000;
    let focus=pose(index);
    let lightPoint=stages[index].root.position.clone();
    let skew=0, fov=38;
    if(flight){
      const {indexA,indexB,fromAge,direction,swap,done}=flight;
      const from=stages[indexA],to=stages[indexB];
      from.root.visible=true;to.root.visible=true;
      from.animate(fromAge+travel*2,rt,false);
      to.animate(Math.max(.02,(travel-.58)*4),rt,false);
      focus=flightPose(travel,flight);
      lightPoint.lerp(stages[indexB].root.position,smooth(0,1,travel));
      const i=Math.min(indexA,indexB), rig=flights[i];
      const adjacent=Math.abs(indexA-indexB)===1;
      const along=direction===1?travel:1-travel;
      if(adjacent&&i===1){
        focus=signalAsWall(along,rt);
        lightPoint.copy(stages[2].root.position);
      }
      if(adjacent&&i===7)focus=arriveInRoom(along);
      if(rig&&i!==1&&adjacent&&travel>.13&&travel<.91){
        rig.rig.visible=true;rig.animate(travel,direction);
      }
      skew=Math.sin(Math.PI*travel)*-.063*direction;
      fov+=Math.sin(Math.PI*travel)*8;
      if(travel>=.73&&!flight.swapped){flight.swapped=true;swap();}
      if(travel>=1){
        index=indexB;activeAt=now-1680;flight=null;
        html.classList.remove('journey-travelling');
        done?.();
      }
    }else{
      const current=stages[index];
      current.root.visible=true;current.animate(reduced?8:elapsed,rt,reduced);
      pointer=mix(pointer,gaze,.062);
      if(!reduced){
        focus.eye.x+=pointer*(small?2.2:4.0)+drift(.28,elapsed*.31);
        focus.eye.y+=drift(.15,elapsed*.27);
      }
    }
    camera.fov=fov;
    camera.up.set(skew,1,0);
    camera.position.copy(focus.eye);
    camera.lookAt(focus.aim);
    camera.updateProjectionMatrix();
    key.target.position.copy(lightPoint);
    key.position.copy(lightPoint).add(v(-5.5,10.6,7.2));
    fill.target.position.copy(lightPoint);
    fill.position.copy(lightPoint).add(v(5.5,5,-5.1));
    renderer.render(scene,camera);
  }
  function frame(t){render(t);requestAnimationFrame(frame);}
  const surface=renderer.domElement;
  surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();locked=true;html.classList.remove('journey-live','journey-travelling');
    const pending=flight;flight=null;
    if(pending){if(!pending.swapped)pending.swap();pending.done?.();}
  });
  surface.addEventListener('webglcontextrestored',()=>{
    locked=false;
    index=Math.max(0,shots.findIndex(shot=>'s-'+shot.id===document.querySelector('.slide.on')?.id));
    html.classList.add('journey-live');
  });
  requestAnimationFrame(frame);
  return {
    busy:()=>!!flight,
    go(i,j,swap,done){
      if(locked)return false;
      if(reduce.matches||i===j){index=j;activeAt=performance.now();swap();done?.();return true;}
      if(flight)return false;
      index=i;
      const adjacent=Math.abs(i-j)===1;
      const direction=Math.sign(j-i);
      flight={start:performance.now(),duration:(adjacent?shots[j].length:1.48)*1000,
        indexA:i,indexB:j,a:pose(i),b:pose(j),direction,swap,done,fromAge:(performance.now()-activeAt)/1000,swapped:false};
      html.classList.add('journey-travelling');
      return true;
    },
  };
}

try{
  const canvas=document.getElementById('journey');
  const init=()=>{
    const stage=makeStudio(canvas);
    window.EMZCinema=stage;
    document.documentElement.classList.add('journey-live');
  };
  const ready=()=>document.documentElement.classList.contains('ready');
  if(ready())init();
  else {
    const watcher=new MutationObserver(()=>{
      if(!ready())return;
      watcher.disconnect();
      try{init();}catch(error){document.documentElement.dataset.journeyError=error.stack||String(error); console.warn('Emozu cinema is unavailable',error);}
    });
    watcher.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  }
}catch(error){document.documentElement.dataset.journeyError=error.stack||String(error); console.warn('Emozu cinema is unavailable',error);}

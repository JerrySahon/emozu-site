// Пролёт в окно. Дом и кухня это два слоя из картинок фильма, поставленные на разной глубине.
// Камера летит по-настоящему: кадров нет, резкость не зависит от прокрутки.
// Координаты картинок везде в сетке 1600 x 900.
(()=>{
const cv=$('#cv'),fly=$('#fly'),hero=$('.hero'),caps=$$('.cap'),shade=$('.shade'),stage=$('.stage');
const small=Math.min(innerWidth,innerHeight)<700,sfx=small?'-m':'';
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
let p=0,mx=0,my=0,tx=0,ty=0,ready=0,vis=true,raf=0,dirty=true;
const band=(p,a,b,f=.05)=>smooth((p-a)/f)*smooth((b-p)/f),mix=(a,b,t)=>a+(b-a)*t;
function text(){const o=1-smooth((p-.02)/.09);hero.style.opacity=o;hero.style.transform=`translateY(${-p*260}px)`;hero.style.visibility=o<.02?'hidden':'visible';caps[0].style.opacity=band(p,.66,.82);caps[1].style.opacity=band(p,.85,1.3);shade.style.opacity=smooth((p-.6)/.08)}
function onScroll(){const r=fly.getBoundingClientRect();p=clamp(-r.top/(r.height-innerHeight));text();kick()}
const kick=()=>{dirty=true;if(!raf&&vis)raf=requestAnimationFrame(frame)};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS=`#version 300 es
precision highp float;
uniform sampler2D H,W,R;uniform vec2 res,camH,camR,camF,off;uniform float sH,sR,sF,t,fa,wa,warm,live;out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
// лес продолжается за краем: зеркалим ровно по стволам, чтобы деревья оставались целыми. Небо уходит вверх в темноту
float wrap(float x){if(x<143.)return 143.+241.-abs(mod(143.-x,482.)-241.);if(x>1537.)return 1537.-170.+abs(mod(x-1537.,340.)-170.);return x;}
vec3 land(vec2 q){vec2 u=q/vec2(1600.,900.);float x=wrap(q.x)/1600.;
 vec3 c=texture(H,vec2(x,max(u.y,.004))).rgb;
 float up=smoothstep(130.,-20.,q.y);vec3 sky=mix(vec3(.004,.205,.47),vec3(.022,.075,.19),smoothstep(60.,-560.,q.y));
 c=mix(c,sky,smoothstep(70.,-10.,q.y));
 vec2 g=floor(q/46.),f=fract(q/46.)-.5;float r=h1(g+3.7);vec2 j=(vec2(h1(g+1.3),h1(g+8.1))-.5)*.7;
 float tw=.62+.38*sin(t*(.6+r*1.4)+r*40.);c+=up*step(.8,r)*tw*(.35+.65*h1(g))*vec3(.86,.92,1.)*smoothstep(1.7,.2,length(f-j)*46.);
 float side=max(-u.x,u.x-1.);c*=1.-.5*smoothstep(-.02,.42,side);return c;}
float hill(float x){float a=686.+34.*smoothstep(300.,30.,x)+66.*smoothstep(330.,560.,x)+smoothstep(560.,720.,x)*160.;
 float b=729.+72.*smoothstep(1330.,930.,x)+smoothstep(960.,660.,x)*95.-8.*smoothstep(1400.,1600.,x);return min(a,b);}
vec3 room(vec2 q){vec2 u=q/vec2(1600.,900.);u.x=abs(mod(u.x+1.,2.)-1.);float ov=max(-q.y,q.y-900.);u.y=clamp(u.y,.002,.998);
 vec3 c=texture(R,u).rgb;c=mix(c,textureLod(R,vec2(u.x,clamp(u.y,.03,.97)),6.5).rgb,smoothstep(-34.,14.,ov));
 float d=length((q-vec2(800.,330.))/vec2(760.,560.));
 c*=mix(1.,1.06-.42*smoothstep(.45,1.5,d),warm);
 c*=1.+live*.022*sin(t*1.7)*exp(-d*d*2.)+live*.012*sin(t*4.3+1.);
 for(int i=0;i<2;i++){vec2 b=i==0?vec2(666.,566.):vec2(936.,568.);vec2 e=q-b;float y=-e.y;if(y>0.&&y<170.){float w=(ns(vec2(y*.018-t*.42,float(i)*9.+t*.1))-.5)*46.*smoothstep(0.,120.,y);
  float a=smoothstep(26.+y*.14,0.,abs(e.x-w))*smoothstep(0.,26.,y)*smoothstep(170.,60.,y);a*=.25+.9*fb(vec2(e.x*.035,y*.022-t*.5)+float(i)*5.);c=mix(c,vec3(1.,.95,.86),a*.3*live);}}
 return c;}
void main(){vec2 s=vec2(gl_FragCoord.x-res.x*.5,res.y*.5-gl_FragCoord.y)/off.x; // экран в единицах сцены
 vec2 q=s/sR+camR;vec3 rm=wa<1.&&sH>900.?vec3(0):room(q);vec3 c=rm;
 if(wa>0.){vec2 h=s/sH+camH;vec3 l=land(h);
  vec2 w=(h-vec2(539.844,369.922))/vec2(400.,290.234);
  vec4 g=texture(W,clamp(w,0.,1.)); // премультиплицированный слой окна
  vec2 ed=min(w,1.-w);float in1=step(0.,min(ed.x,ed.y));float fe=smoothstep(0.,.07,min(ed.x,ed.y))*in1;
  float gl=exp(-dot((h-vec2(735.,640.))/vec2(250.,120.),(h-vec2(735.,640.))/vec2(250.,120.)));vec3 lit=1.+vec3(.5,.26,.06)*gl*.55*(1.+live*.03*sin(t*1.7));l*=lit;
  vec3 win=g.rgb*lit+rm*(1.-g.a);l=mix(l,win,in1*max(fe,1.-g.a));
  if(fa>0.){vec2 f=s/sF+camF;float e=hill(wrap(f.x));float a=smoothstep(-5.,7.,f.y-e)*fa;l=mix(l,land(f)*.93,a);}
  c=mix(c,l,wa);}
 vec2 v=gl_FragCoord.xy/res-.5;c*=1.-.34*smoothstep(.35,.95,length(v*vec2(1.,.9))*1.15);
 c+=(h1(gl_FragCoord.xy+fract(t)*61.)-.5)*.014;o=vec4(c,1.);}`;
if(!gl){stage.classList.add('still');cv.remove();onScroll();return}
const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};
const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};'H W R res camH camR camF off sH sR sF t fa wa warm live'.split(' ').forEach(n=>U[n]=gl.getUniformLocation(P,n));
const an=gl.getExtension('EXT_texture_filter_anisotropic');
['house','window','room'].forEach((n,i)=>{gl.uniform1i(U['HWR'[i]],i);const m=new Image;m.decoding='async';m.onload=async()=>{try{await m.decode()}catch{}
 const T=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i==1);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
 if(++ready==3){cv.classList.add('on');kick()}};m.src=`/a/fly/${n}${sfx}.webp`});
// камера: c это путь вперёд, дом стоит на расстоянии 1, комната на D дальше
const D=.333,K=.43,T=[783,512]; // K: размер комнаты, чтобы она закрывала экран в момент пролёта
function frame(ms){raf=0;if(ready<3)return;const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,2),bw=Math.round(w*d),bh=Math.round(h*d);
 if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;gl.viewport(0,0,bw,bh)}
 const S=Math.max(w/1600,h/900),tall=w<h,s0=tall?.5:.58,e0=1-1/s0,u=clamp(p/.5),v=clamp((p-.5)/.5);
 const sH=Math.exp(mix(Math.log(s0),Math.log(22),Math.pow(u,1.22)));let c=1-1/sH;const c1=1-1/22,cE=1+D-K/(tall?1.05:1.36);if(v>0)c=c1+(cE-c1)*(1.5*v-.5*v*v);
 const c0=[tall?752:800,900-h/2/(S*s0)],kv=(1-smooth(u))*s0/sH,cam=[T[0]-(T[0]-c0[0])*kv,T[1]-(T[1]-c0[1])*kv];
 mx+=(tx-mx)*.07;my+=(ty-my)*.07;cam[0]+=mx*16/Math.min(sH,3);cam[1]+=my*9/Math.min(sH,3);
 // комната: ось проходит через ту же створку, картинка кухни в центре
 const z=1+D-c,sR=K/z,Ox=780,Oy=512+(512-cam[1])*.17,camR=[800+(cam[0]-Ox)/K,(tall?452:436)+(cam[1]-Oy)/K];
 // холмы впереди: в начале точно ложатся на картинку, потом проходят мимо
 const rf=1/s0,zf=1-(c-e0),sF=zf>.02?s0/zf:0,camF=[c0[0]+(cam[0]-c0[0])*rf,c0[1]+(cam[1]-c0[1])*rf];
 const q=QUIET?0:1;
 gl.uniform2f(U.res,bw,bh);gl.uniform2f(U.off,S*d,0);gl.uniform2f(U.camH,...cam);gl.uniform2f(U.camR,...camR);gl.uniform2f(U.camF,...camF);
 gl.uniform1f(U.sH,sH);gl.uniform1f(U.sR,sR);gl.uniform1f(U.sF,sF||1);gl.uniform1f(U.fa,sF?smooth((zf-.12)/.25):0);gl.uniform1f(U.wa,v>0?0:1);
 gl.uniform1f(U.warm,smooth((p-.3)/.4));gl.uniform1f(U.t,(ms||0)/1000%1000);gl.uniform1f(U.live,q);
 gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;if(vis&&(q||Math.abs(tx-mx)>.002))raf=requestAnimationFrame(frame)}
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)kick()}).observe(stage);
if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',e=>{if(!vis||QUIET)return;tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;kick()},{passive:true});
$$('[data-quiet]').forEach(b=>b.addEventListener('click',()=>{tx=ty=0;kick()}));
cv.addEventListener('webglcontextlost',()=>{stage.classList.add('still');cv.remove();vis=false});
onScroll()})();

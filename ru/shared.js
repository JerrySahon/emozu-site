const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;let QUIET=RM;
// петли играют только на экране и молчат в тихом режиме
const seen=new WeakSet,sync=v=>{!QUIET&&v.src&&seen.has(v)&&!document.hidden?v.play().catch(()=>{}):v.pause()};
const vio=new IntersectionObserver(es=>es.forEach(e=>{e.isIntersecting?seen.add(e.target):seen.delete(e.target);sync(e.target)}),{rootMargin:'120px'});
// файл петли берём перед самым показом: на телефоне 900p, на большом экране 1440p
const load=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const v=e.target;load.unobserve(v);v.src=`/a/${v.dataset.v}${Math.min(innerWidth,innerHeight)<700?'-m':''}.mp4`;sync(v)}),{rootMargin:'900px'});
$$('video[data-loop]').forEach(v=>{v.muted=v.loop=v.playsInline=true;load.observe(v);vio.observe(v)});
const setQuiet=q=>{QUIET=q;document.body.classList.toggle('quiet',q);$$('[data-quiet]').forEach(b=>{b.setAttribute('aria-pressed',q);$('.t',b).textContent=q?'Тихая страница: вкл':'Тихая страница'});$$('video[data-loop]').forEach(sync)};
$$('[data-quiet]').forEach(b=>b.onclick=()=>setQuiet(!QUIET));setQuiet(QUIET);
document.addEventListener('visibilitychange',()=>$$('video[data-loop]').forEach(sync));
const dlg=$('#film');if(dlg){const v=$('video',dlg);$$('[data-film]').forEach(b=>b.onclick=()=>{dlg.showModal();if(!v.src)v.src=Math.min(innerWidth,innerHeight)<700?v.dataset.small:v.dataset.full;v.currentTime=0;v.play().catch(()=>{})});dlg.addEventListener('close',()=>v.pause());dlg.onclick=e=>{if(e.target===dlg)dlg.close()}}
// настоящая пряжа из фильма, уложенная вдоль линии
const YARN=new Image;YARN.src='/a/yarn.png';const tints={};
const tint=c=>{const k=c.map(v=>v>>3).join();if(tints[k])return tints[k];const e=document.createElement('canvas');e.width=2048;e.height=80;const x=e.getContext('2d');x.drawImage(YARN,0,0);x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${c})`;x.fillRect(0,0,2048,80);x.globalCompositeOperation='destination-in';x.drawImage(YARN,0,0);return tints[k]=e};
function yarn(x,P,w,c){if(!YARN.naturalWidth||P.length<2)return;const T=tint(c),st=3,z=w/20,Q=[];let left=0;
 for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(!L)continue;for(let d=left;d<L;d+=st)Q.push([a[0]+dx*d/L,a[1]+dy*d/L,dx/L,dy/L]);left=(left-L)%st;if(left<0)left+=st}
 const N=Q.length,sw=st/z,D=Math.round(w*1.6/st);x.lineCap='butt';x.strokeStyle='rgba(25,9,2,.10)';x.lineWidth=w*1.1;
 for(let i=0;i<N;i++){const f=Q[i+D];if(f){x.beginPath();x.moveTo(f[0]-f[2]*4+2,f[1]-f[3]*4+5);x.lineTo(f[0]+2,f[1]+5);x.stroke()}const p=Q[i],en=Math.min(i,N-1-i)*st/(w*.5),s=en<1?.4+.6*en:1,h=80*z*.5*s;x.save();x.transform(p[2],p[3],-p[3],p[2],p[0],p[1]);if(p[2]<0)x.scale(1,-1);x.drawImage(T,(i*sw)%(2046-sw*2),0,sw*1.7,80,-st*.5,-h,st*1.7,h*2);x.restore()}}
const fit=c=>{const d=Math.min(devicePixelRatio||1,1.5),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);return[x,w,h]};
const RGB={coral:[255,122,92],cream:[255,240,214],blue:[142,196,240],sage:[160,196,140],lilac:[196,172,240]};
const FR={hedgehog:'ёжик',ladybug:'божья коровка',turtle:'черепашка'};let friend='ladybug';try{friend=localStorage.emozuFriend||friend}catch{}
const pick=f=>{friend=f;try{localStorage.emozuFriend=f}catch{}document.body.dataset.friend=f;$$('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pick===f));$$('[data-friend-img]').forEach(i=>i.src=`/a/cut/${f}.webp`);$$('[data-friend-name]').forEach(i=>i.textContent=FR[f]);document.dispatchEvent(new Event('friend'))};
$$('[data-pick]').forEach(b=>b.onclick=()=>pick(b.dataset.pick));pick(FR[friend]?friend:'ladybug');
// шапка уходит при прокрутке вниз и возвращается при прокрутке вверх
let ly=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-ly)<6)return;$('.top').classList.toggle('hide',y>ly&&y>300);ly=y},{passive:true});

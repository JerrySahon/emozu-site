(()=>{
// Запись и письма: тот же приёмник и те же поля, что у нынешнего emozu.kids
const API='https://script.google.com/macros/s/AKfycbyhIGlPQOx8sifKIHcONOcBHsb5ACOCOTRmmxJkmex7qTfh5ywVS4YmFyzZEAVy8Mk/exec';
const tidy=v=>v.normalize('NFC').trim().toLowerCase().replace(/[^\p{L}\d._-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,80);
const utm=new URLSearchParams;for(const k of['utm_source','utm_medium','utm_campaign','utm_content']){const v=tidy(new URLSearchParams(location.search).get(k)||'');if(v)utm.set(k,v)}
// Счётчик без cookie и без метки посетителя: уходит только событие, ссылка, с которой пришли, и тип устройства. Приёмник в stats/. ?nocount=1 выключает счёт в этом браузере
const hit=(()=>{const q=new URLSearchParams(location.search),had=new Set;let off=location.hostname!=='emozu.kids'||navigator.webdriver,ref='';
 try{if(q.has('nocount'))q.get('nocount')==='0'?localStorage.removeItem('emozuNoCount'):localStorage.setItem('emozuNoCount','1');off=off||!!localStorage.getItem('emozuNoCount')}catch{}
 try{ref=document.referrer?new URL(document.referrer).hostname:''}catch{}
 const base={...Object.fromEntries(utm),ref,ad:['fbclid','igsh','gclid','ttclid'].find(k=>q.has(k))||'',d:!matchMedia('(pointer:coarse)').matches?'computer':Math.min(screen.width,screen.height)<700?'phone':'tablet'};
 return e=>{if(off||had.has(e))return;had.add(e);const b=JSON.stringify({e,...base});try{if(navigator.sendBeacon&&navigator.sendBeacon('/e',b))return}catch{}fetch('/e',{method:'POST',body:b,keepalive:true}).catch(()=>{})}})();
const start=()=>{const t=performance.getEntriesByType('navigation')[0]?.type;if(t!=='reload'&&t!=='back_forward')hit('visit');let s=0;const i=setInterval(()=>{if(!document.hidden&&++s>=15){hit('read');clearInterval(i)}},1000)};
document.prerendering?document.addEventListener('prerenderingchange',start,{once:true}):start();
$$('[data-film]').forEach(b=>b.addEventListener('click',()=>hit('film')));
{const v=$('#film video');v.addEventListener('timeupdate',()=>{if(v.duration&&v.currentTime/v.duration>.9)hit('film_end')})}
new IntersectionObserver((es,o)=>es.some(e=>e.isIntersecting)&&(hit('form'),o.disconnect()),{threshold:.5}).observe($('#signup'));
$$('a[href*="/crowdfunding/"]').forEach(a=>a.addEventListener('click',()=>hit('back')));
const tail=utm.size?` [${utm}]`:'';
if(utm.size)$$('a[href*="/crowdfunding/"]').forEach(a=>{const u=new URL(a.href);utm.forEach((v,k)=>u.searchParams.set(k,v));a.href=u.href});
async function post(d){const c=new AbortController,t=setTimeout(()=>c.abort(),18000);
 try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},signal:c.signal,body:JSON.stringify({role:'',name:'',contact:'',message:'',link:'',page:'ru',company:'',file:null,...d})});if(!r.ok||!(await r.json()).ok)throw new Error('not accepted')}finally{clearTimeout(t)}}
const FAIL='Не получилось отправить. Попробуйте ещё раз или напишите на y@emozu.kids.';
async function submit(f,data,done){const b=$('.btn',f),m=$('.msg',f),was=b.innerHTML;if(b.disabled||f.elements.company.value)return;
 b.disabled=true;b.textContent='Отправляем…';f.classList.remove('said');
 try{await post(data);f.classList.add('sent');m.textContent=done;hit(f===wr?'message':'signup')}catch{m.textContent=FAIL}
 b.innerHTML=was;b.disabled=false;f.classList.add('said');if(f===wr&&f.classList.contains('sent'))f.scrollIntoView({block:'center'})}
const wr=$('#write'),bad=(f,i,text)=>{f.classList.add('said');$('.msg',f).textContent=text;i.setAttribute('aria-invalid',true);i.focus({preventScroll:f!==wr})};
$$('[data-wl]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const i=f.elements.email;
 if(!i.value.trim()||!i.checkValidity())return bad(f,i,'Проверьте адрес почты.');
 i.removeAttribute('aria-invalid');submit(f,{role:'Parent or family',contact:i.value.trim().toLowerCase(),message:'Parent waitlist'+tail},'Вы в списке. Напишем, когда будут новости о домашних пилотах.')}));
$$('[data-role]').forEach(a=>a.addEventListener('click',()=>{wr.elements.role.value=a.dataset.role}));
wr.addEventListener('submit',e=>{e.preventDefault();const g=n=>wr.elements[n];['contact','message'].forEach(n=>g(n).removeAttribute('aria-invalid'));
 if(!g('contact').value.trim())return bad(wr,g('contact'),'Оставьте почту или LinkedIn, чтобы мы могли ответить.');
 if(!g('message').value.trim())return bad(wr,g('message'),'Добавьте строку о том, почему вы пишете.');
 submit(wr,{role:g('role').value,name:g('name').value.trim(),contact:g('contact').value.trim(),message:g('message').value.trim()+tail},'Спасибо. Юрий читает каждое сообщение и ответит.')});
const prog=el=>{const r=el.getBoundingClientRect();return clamp(-r.top/(r.height-innerHeight))};
// тот же вечер: четыре сцены
const ag=$('#again'),sc=$$('.scene',ag),st=$$('.st',ag),lock=$('.lock');let ai=-1;
const agStep=()=>{const p=prog(ag),i=Math.min(3,Math.floor(p*4.05));if(i===ai)return;ai=i;[sc,st].forEach(a=>a.forEach((e,k)=>e.classList.toggle('on',k===i)));st.forEach((e,k)=>e.setAttribute('aria-hidden',k!==i));lock.classList.toggle('on',i===1)};
// устройство: войлочная коровка сменяется рендером, из-под неё выезжают слои
const dv=$('#device'),felt=$('.felt'),ly={};$$('.ly').forEach(e=>ly[e.dataset.l]=e);const lb=$$('.labels li');
const seq=['battery','tray','cover','board','base','band'],from={battery:[34,-60],tray:[60,-75],cover:[85,-150],board:[100,-240],base:[110,-190],band:[14,30]};
const at={friend:.2,battery:.32,tray:.42,board:.58,base:.68,band:.8};
function dev(){const p=prog(dv),m=smooth((p-.03)/.15),small=innerWidth<=900,s0=small?1.6:1.5;
 // на старте коровка крупная, потом встаёт ровно на место верхней детали
 const s=s0+(1-s0)*m;felt.style.transform=`translate(${(1-m)*(small?-46:-14)}%,${(1-m)*(small?22:6)}%) scale(${s})`;felt.style.opacity=1-smooth((p-.15)/.06);
 ly.friend.style.opacity=smooth((p-.13)/.06);
 seq.forEach((k,i)=>{const e=smooth((p-.19-i*.075)/.11);ly[k].style.opacity=Math.min(1,e*1.6);ly[k].style.transform=`translate(${from[k][0]*(1-e)}%,${from[k][1]*(1-e)}%)`});
 let cur=null;lb.forEach(l=>{const on=p>at[l.dataset.for];l.classList.toggle('on',on);if(on)cur=l});lb.forEach(l=>l.classList.toggle('cur',l===cur))}
let q=0;const upd=()=>{q=0;agStep();dev()},ask=()=>q||(q=requestAnimationFrame(upd));addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);upd();
// Emozu Notes: можно понажимать
const sheet=$('.sheet'),today=$('.today');let kind='';const cls={'Растёт напряжение':'t','Срыв':'m','Спокойно':'c'};
const add=note=>{const li=document.createElement('li');li.className='new';const t=new Date().toLocaleTimeString('ru-RU',{hour:'numeric',minute:'2-digit'});li.innerHTML=`<time>${t}</time><i class=${cls[kind]}></i><b>${kind}</b><span>${note||'Без подробностей'}</span>`;today.prepend(li);while(today.children.length>3)today.lastElementChild.remove()};
$$('[data-log]').forEach(b=>b.onclick=()=>{kind=b.dataset.log;if(kind==='Спокойно')return add('Вы вместе');$('.sh').textContent=kind;$$('.chip').forEach(c=>c.setAttribute('aria-pressed',false));sheet.hidden=false;$('.chip').focus({preventScroll:true})});
$$('.chip').forEach(c=>c.onclick=()=>c.setAttribute('aria-pressed',c.getAttribute('aria-pressed')!=='true'));
$('.done').onclick=()=>{add($$('.chip[aria-pressed=true]').map(c=>c.textContent).join(' · '));sheet.hidden=true;$('[data-log]').focus({preventScroll:true})};
})();

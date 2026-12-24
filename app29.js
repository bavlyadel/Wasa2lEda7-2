/* الفعاليات (events) — محتاجة migration33 */
(function(){
const $=id=>document.getElementById(id),E=escapeHtml;
const make=(t,id,c)=>{const e=document.createElement(t);e.id=id;e.className=c;return e};
const on=k=>{try{return JSON.parse(localStorage.getItem('x-feat')||'{}')[k]!==false}catch{return true}};
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'});
const AUD={all:'الكل',servants:'الخدام',members:'الأعضاء',services:'خدمة معينة',people:'أشخاص معينين'};
const svs=p=>String(p.service_name||'').split('،').map(x=>x.trim()).filter(Boolean);
const hit=(e,p)=>e.audience==='all'||(e.audience==='servants'&&p.role!=='member')||(e.audience==='members'&&p.role==='member')||(e.audience==='services'&&svs(p).some(x=>e.services.includes(x)))||(e.audience==='people'&&e.people.includes(p.id));
const fmt=d=>d?new Date(d+'T12:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'}):'';
let last=0,mine={},ptab='up';
async function rsvp(e){const b=e.target.closest('[data-r]');if(!b)return;const[i,v]=b.dataset.r.split(':');
  const r=v?await db.from('event_replies').upsert({event_id:i,user_id:currentUser.id,answer:v}):await db.from('event_replies').delete().eq('event_id',i).eq('user_id',currentUser.id);
  if(!r.error){last=0;home();if($('x-evp')&&$('x-evp').offsetParent)window.xLoadEv()}}
const card=(e,a)=>`<article class="request-item"><strong>${E(e.title)}</strong><p class="muted">${E(fmt(e.event_date))}${e.when_text?' · '+E(e.when_text):''}</p>${e.details?`<p style="white-space:pre-wrap">${E(e.details)}</p>`:''}${e.needs?`<p><b>محتاجين:</b> ${E(e.needs)}</p>`:''}${e.reply_by?`<p class="muted">الرد قبل ${E(fmt(e.reply_by))}</p>`:''}<div class="row-btns">${a?`<b>ردّك: ${a==='y'?'هحضر ✔':'مش هقدر'}</b><button class="btn ghost" data-r="${e.id}:">تغيير</button>`:`<button class="btn primary" data-r="${e.id}:y">هحضر</button><button class="btn ghost" data-r="${e.id}:n">مش هقدر</button>`}</div></article>`;
/* صفحة الفعاليات (قايمة جانبية) */
window.xLoadEv=async function(){
  const host=window.xEnsure('x-evp'),adm=currentProfile&&currentProfile.role==='admin',T=[['up','الجاية'],...(adm?[['manage','إدارة'],['past','اللي فاتت']]:[])];
  if(!T.some(x=>x[0]===ptab))ptab='up';
  host.innerHTML=`<h2>🎉 الفعاليات</h2><div class="row-btns">${T.map(([k,t])=>`<button type="button" class="btn ${k===ptab?'primary':'ghost'}" data-pt="${k}">${t}</button>`).join('')}</div><div id="evp-b" class="stack"></div>`;
  host.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{ptab=b.dataset.pt;window.xLoadEv()});
  if(!host.dataset.h){host.dataset.h='1';host.addEventListener('click',rsvp)}
  const body=$('evp-b');
  if(ptab==='manage')return admin(body);
  if(ptab==='past'){const r=await db.from('events').select('*').lt('event_date',today()).order('event_date',{ascending:false}).limit(40),rp=(await db.from('event_replies').select('event_id,answer')).data||[];
    body.innerHTML=(r.data||[]).map(e=>{const x=rp.filter(z=>z.event_id===e.id);return `<article class="request-item"><b>${E(e.title)}</b> <span class="muted">${E(fmt(e.event_date))}</span><p>هحضر: ${x.filter(z=>z.answer==='y').length} · مش هقدر: ${x.filter(z=>z.answer==='n').length}</p></article>`}).join('')||'<p class="muted">مفيش فعاليات فاتت.</p>';return}
  const q=await db.from('events').select('*').gte('event_date',today()).order('event_date'),rr=await db.from('event_replies').select('event_id,answer').eq('user_id',currentUser.id),m={};(rr.data||[]).forEach(x=>m[x.event_id]=x.answer);
  body.innerHTML=(q.data||[]).map(e=>card(e,m[e.id])).join('')||'<p class="muted">مفيش فعاليات جاية.</p>'};
async function home(){
  if(!on('events')){$('x-ev')?.remove();return}
  let box=$('x-ev');
  if(!box){const v=$('app-view');box=make('section','x-ev','panel pad stack');box.dataset.v='home';const a=$('x-ann');v.insertBefore(box,a?a.nextSibling:v.firstChild);last=0;
    box.addEventListener('click',rsvp)}
  if(Date.now()-last>60000){last=Date.now();
    const q=await db.from('events').select('*').gte('event_date',today()).order('event_date');
    const rr=await db.from('event_replies').select('event_id,answer').eq('user_id',currentUser.id);mine={};(rr.data||[]).forEach(x=>mine[x.event_id]=x.answer);
    const L=q.data||[];box.dataset.n=L.length;
    box.innerHTML='<h2>📅 فعاليات</h2>'+L.map(e=>card(e,mine[e.id])).join('')}
  box.style.display=(sessionStorage.getItem('xview')||'home')==='home'&&+box.dataset.n?'':'none'}
async function admin(host){
  const b=make('div','x-evw','stack');host.append(b);
  const pr=await db.rpc('all_people'),P=(pr.data||[]).filter(p=>p.approved),names=[...new Set(P.flatMap(svs))].sort();
  b.innerHTML=`<h2>📅 الفعاليات</h2><label>العنوان<input id="ev-t" maxlength="120"></label><label>التاريخ<input type="date" id="ev-d"></label><label>الوقت والمكان (اختياري)<input id="ev-w"></label><label>التفاصيل<textarea id="ev-x" rows="3"></textarea></label>
  <label>محتاجين إيه؟<input id="ev-n" placeholder="مثلًا: بروجيكتور + سماعات"></label><label>عدد الخدام المطلوب (اختياري)<input type="number" id="ev-c" min="0"></label>
  <label>يظهر لمين؟<select id="ev-a">${Object.entries(AUD).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><div id="ev-p" style="max-height:200px;overflow:auto"></div><p class="muted" id="ev-k"></p>
  <label>آخر ميعاد للرد (اختياري)<input type="date" id="ev-l"></label><button type="button" class="btn primary" id="ev-go">نشر الـ event</button><p class="message" id="ev-m"></p><div id="ev-list" class="stack"></div>`;
  const q=s=>b.querySelector(s),sel=()=>[...b.querySelectorAll('#ev-p input:checked')].map(c=>c.value);
  const cur=()=>({audience:q('#ev-a').value,services:q('#ev-a').value==='services'?sel():[],people:q('#ev-a').value==='people'?sel():[]});
  const cnt=()=>{q('#ev-k').textContent='👥 هيوصل لـ '+P.filter(p=>hit(cur(),p)).length+' شخص'};
  q('#ev-a').onchange=()=>{const k=q('#ev-a').value,l=k==='services'?names.map(n=>[n,n]):k==='people'?P.map(p=>[p.id,p.full_name||'—']):[];q('#ev-p').innerHTML=l.map(([v,t])=>`<label style="display:flex;gap:8px"><input type="checkbox" style="width:auto" value="${E(v)}">${E(t)}</label>`).join('');cnt()};
  q('#ev-p').onchange=cnt;cnt();
  const list=async()=>{const r=await db.from('events').select('*').gte('event_date',today()).order('event_date');
    if(r.error){q('#ev-m').textContent='شغّل migration33: '+r.error.message;return}
    const rp=(await db.from('event_replies').select('event_id,user_id,answer')).data||[];
    q('#ev-list').innerHTML=r.data.map(e=>{const to=P.filter(p=>hit(e,p)),R=Object.fromEntries(rp.filter(x=>x.event_id===e.id).map(x=>[x.user_id,x.answer])),y=to.filter(p=>R[p.id]==='y').length,done=to.filter(p=>R[p.id]).length,late=to.length-done;
      return `<div class="request-item"><b>${E(e.title)}</b> <span class="muted">${E(fmt(e.event_date))} · ${AUD[e.audience]}</span><p>ردّوا ${done} من ${to.length}${e.need_count?` — المطلوب ${e.need_count}، هيحضر ${y}${y>=e.need_count?' ✔':''}`:` — هيحضر ${y}`}</p>
      <div style="height:12px;border-radius:6px;overflow:hidden;background:rgba(128,128,128,.25)"><i style="display:block;height:100%;width:${to.length?done/to.length*100:0}%;background:#1f9d63"></i></div>
      ${to.map(p=>`<div class="muted">${E(p.full_name||'—')}: ${R[p.id]==='y'?'✔ هيحضر':R[p.id]==='n'?'✖ مش هيقدر':'… لسه'}</div>`).join('')}
      <div class="row-btns">${late?`<button type="button" class="btn" data-rem="${e.id}">🔔 ذكّر المتأخرين (${late})</button>`:''}<button type="button" class="btn ghost" data-del="${e.id}">🗑 حذف</button></div></div>`}).join('')||'<p class="muted">مفيش فعاليات جاية.</p>';
    q('#ev-list').querySelectorAll('[data-rem]').forEach(n=>n.onclick=async()=>{const x=await db.rpc('remind_event',{p_id:n.dataset.rem});q('#ev-m').textContent=x.error?x.error.message:'اتبعت تذكير لـ '+x.data});
    q('#ev-list').querySelectorAll('[data-del]').forEach(n=>n.onclick=async()=>{if(confirm('حذف الـ event؟')){await db.from('events').delete().eq('id',n.dataset.del);last=0;list()}})};
  q('#ev-go').onclick=async()=>{const t=q('#ev-t').value.trim(),d=q('#ev-d').value,c=cur();
    if(!t||!d)return q('#ev-m').textContent='اكتب العنوان والتاريخ.';if((c.audience==='services'||c.audience==='people')&&!sel().length)return q('#ev-m').textContent='اختار مين.';
    const r=await db.from('events').insert({title:t,event_date:d,when_text:q('#ev-w').value.trim(),details:q('#ev-x').value.trim(),needs:q('#ev-n').value.trim(),need_count:+q('#ev-c').value||0,reply_by:q('#ev-l').value||null,...c});
    q('#ev-m').textContent=r.error?r.error.message:'اتنشر ✅';if(!r.error){['t','d','w','x','n','c','l'].forEach(k=>q('#ev-'+k).value='');last=0;list()}};
  list()}
setInterval(()=>{if(!db||!currentUser||!currentProfile)return;home();
  },700);
})();

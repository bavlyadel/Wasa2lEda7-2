/* تنبيهات الرئيسية + ترتيب إعدادات الأدمن في أقسام (التنبيهات محتاجة migration31) */
(function(){
const $=id=>document.getElementById(id),E=escapeHtml;
const make=(tag,id,cls)=>{const e=document.createElement(tag);e.id=id;e.className=cls;return e};
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'});
const AUD={all:'الكل',servants:'الخدام',members:'الأعضاء',services:'خدمة معينة',people:'أشخاص معينين'};
const svs=p=>String(p.service_name||'').split('،').map(x=>x.trim()).filter(Boolean);
let last=0;
const on=k=>{try{return JSON.parse(localStorage.getItem('x-feat')||'{}')[k]!==false}catch{return true}};
/* الرئيسية: كل واحد بيشوف اللي موجه ليه (السيرفر هو اللي بيفلتر) */
async function home(){
  if(!on('ann')){$('x-ann')?.remove();return}
  let box=$('x-ann');
  if(!box){const v=$('app-view');box=make('section','x-ann','panel pad stack');box.dataset.v='home';v.insertBefore(box,($('x-hero')&&$('x-hero').parentNode===v)?$('x-hero').nextSibling:v.firstChild);last=0}
  if(Date.now()-last>60000){last=Date.now();
    const r=await db.from('announcements').select('*').order('pinned',{ascending:false}).order('created_at',{ascending:false}).limit(30);
    const L=(r.data||[]).filter(a=>!a.until||a.until>=today());box.dataset.n=L.length;
    box.innerHTML='<h2>📢 تنبيهات</h2>'+L.map(a=>`<article class="request-item"><strong>${a.pinned?'📌 ':''}${E(a.title)}</strong><p style="white-space:pre-wrap">${E(a.body)}</p></article>`).join('')}
  box.style.display=(sessionStorage.getItem('xview')||'home')==='home'&&+box.dataset.n?'':'none'}
/* كتابة تنبيه */
async function writer(host){
  const b=make('div','x-aw','stack');host.append(b);
  const q0=await db.rpc('all_people'),P=(q0.data||[]).filter(p=>p.approved);
  const names=[...new Set(P.flatMap(svs))].sort();
  b.innerHTML=`<h2>📢 كتابة تنبيه</h2><label>العنوان<input id="aw-t" maxlength="120"></label><label>النص<textarea id="aw-b" rows="3"></textarea></label>
  <label>يظهر لمين؟<select id="aw-a">${Object.entries(AUD).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
  <div id="aw-pick" style="max-height:220px;overflow:auto"></div><p class="muted" id="aw-n"></p>
  <label>يختفي بعد (اختياري)<input type="date" id="aw-u"></label><label style="display:flex;gap:8px"><input type="checkbox" id="aw-p" style="width:auto">📌 تثبيت فوق</label>
  <button type="button" class="btn primary" id="aw-go">نشر التنبيه</button><p class="message" id="aw-m"></p><div id="aw-l" class="stack"></div>`;
  const q=s=>b.querySelector(s),a=()=>q('#aw-a').value,sel=()=>[...b.querySelectorAll('#aw-pick input:checked')].map(c=>c.value);
  const count=()=>{const s=sel(),k=a();q('#aw-n').textContent='👥 هيوصل لـ '+P.filter(p=>k==='all'||(k==='servants'&&p.role!=='member')||(k==='members'&&p.role==='member')||(k==='services'&&svs(p).some(x=>s.includes(x)))||(k==='people'&&s.includes(p.id))).length+' شخص'};
  q('#aw-a').onchange=()=>{const list=a()==='services'?names.map(n=>[n,n]):a()==='people'?P.map(p=>[p.id,p.full_name||'—']):[];q('#aw-pick').innerHTML=list.map(([v,t])=>`<label style="display:flex;gap:8px"><input type="checkbox" style="width:auto" value="${E(v)}">${E(t)}</label>`).join('');count()};
  q('#aw-pick').onchange=count;count();
  const list=async()=>{const r=await db.from('announcements').select('id,title,audience').order('created_at',{ascending:false});if(r.error){q('#aw-m').textContent='شغّل migration31: '+r.error.message;return}
    q('#aw-l').innerHTML=r.data.map(x=>`<div class="request-item"><b>${E(x.title)}</b> <span class="muted">(${AUD[x.audience]||''})</span> <button type="button" class="btn ghost" data-x="${x.id}">🗑 حذف</button></div>`).join('');
    b.querySelectorAll('[data-x]').forEach(n=>n.onclick=async()=>{if(!confirm('حذف التنبيه؟'))return;await db.from('announcements').delete().eq('id',n.dataset.x);last=0;list()})};
  q('#aw-go').onclick=async()=>{const k=a(),s=sel(),title=q('#aw-t').value.trim();
    if(!title)return q('#aw-m').textContent='اكتب عنوان.';if((k==='services'||k==='people')&&!s.length)return q('#aw-m').textContent='اختار مين.';
    const r=await db.from('announcements').insert({title,body:q('#aw-b').value.trim(),audience:k,services:k==='services'?s:[],people:k==='people'?s:[],until:q('#aw-u').value||null,pinned:q('#aw-p').checked});
    q('#aw-m').textContent=r.error?r.error.message:'اتنشر ✅';if(!r.error){q('#aw-t').value=q('#aw-b').value='';last=0;list()}};
  list()}
/* سجل العمليات */
async function audit(host){
  const b=make('div','x-al','stack');host.append(b);
  const r=await db.from('audit_log').select('*').order('id',{ascending:false}).limit(300);
  if(r.error){b.innerHTML='<h2>📜 سجل العمليات</h2><p class="message">شغّل migration32 في Supabase.</p>';return}
  const L=r.data||[],opts=k=>'<option value="">الكل</option>'+[...new Set(L.map(x=>x[k]||'—'))].map(v=>`<option>${E(v)}</option>`).join('');
  b.innerHTML=`<h2>📜 سجل العمليات</h2><label>العملية<select id="al-a">${opts('action')}</select></label><label>الشخص<select id="al-w">${opts('who')}</select></label><div id="al-l" style="max-height:340px;overflow:auto"></div>`;
  const show=()=>{const a=b.querySelector('#al-a').value,w=b.querySelector('#al-w').value;
    b.querySelector('#al-l').innerHTML=L.filter(x=>(!a||x.action===a)&&(!w||(x.who||'—')===w)).map(x=>`<p style="margin:8px 0"><b>${E(x.who||'—')}</b>: ${E(x.action)} «${E(x.what||'')}»<br><span class="muted">${E(new Date(x.at).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'}))}</span></p>`).join('')||'<p class="empty">لسه مفيش عمليات.</p>'};
  b.onchange=show;show()}
/* أقسام الإعدادات: بنخفي ونظهر بس، من غير ما ننقل أي حاجة */
const CATS=['📢 التنبيهات والتذكيرات','👥 الخدام والتسجيل','📅 الخدمات والجدول','🎨 شكل الموقع','🧩 القوايم والمزايا'];
const cat=t=>/قوايم|مزايا|استخدام|يظهرله|العمليات/.test(t)?4:/تذكير|إشعار|تنبيه/.test(t)?0:/مربع|خلفية|لوجو|المواسم|القبطي|آية|فيديو|البحث/.test(t)?3:/فهرس|التسجيل|تحديث بيانات/.test(t)?1:2;
let tab=0;
function arrange(s){
  let bar=$('x-cats');
  if(!bar){bar=make('div','x-cats','row-btns');CATS.forEach((n,i)=>{const t=document.createElement('button');t.type='button';t.textContent=n;t.onclick=()=>{tab=i;arrange(s)};bar.append(t)});s.prepend(bar)}
  [...bar.children].forEach((t,i)=>t.className='btn '+(i===tab?'primary':'ghost'));
  let c=1;[...s.children].forEach(el=>{if(el===bar)return;const h=el.matches('h2')?el:el.querySelector('h2');if(h)c=cat(h.textContent);const d=c===tab?'':'none';if(el.style.display!==d)el.style.display=d})}
setInterval(()=>{
  if(!db||!currentUser||!currentProfile)return;home();
  const s=$('x-set');if(currentProfile.role==='admin'&&s&&s.offsetParent){if(!on('ann'))$('x-aw')?.remove();else if(!$('x-aw'))writer(s);
    if(!on('audit'))$('x-al')?.remove();else if(!$('x-al'))audit(s);arrange(s)}
},700);
})();

/* v23: أربع مزايا بمفاتيح تشغيل (إعدادات الأدمن): نسخة احتياطية، جدول مقترح، إتاحة الخدام + تأكيد الحضور، قياس الاستخدام. (محتاج migration23) */
(function(){
const E=escapeHtml,$=id=>document.getElementById(id);
const isAdm=()=>!!(currentProfile&&currentProfile.role==='admin');
const isSrv=()=>!!(currentProfile&&currentProfile.role==='server');
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
let F={backup:true,suggest:true,avail:true,usage:true,edit:true,hist:true,ann:true,events:true,audit:true,round:true,multi:true};
try{F=Object.assign(F,JSON.parse(localStorage.getItem('x-feat')||'{}'))}catch{}
async function loadF(){if(!db||!currentUser)return;try{const r=await db.from('app_settings').select('value').eq('key','features').maybeSingle();if(r.data&&r.data.value){F=Object.assign({backup:true,suggest:true,avail:true,usage:true,edit:true,hist:true,ann:true,events:true,audit:true,round:true,multi:true},r.data.value);try{localStorage.setItem('x-feat',JSON.stringify(F))}catch{}}}catch{}}
const iso=d=>d.toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'});
const todayS=()=>iso(new Date());
const addD=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dt=s=>{try{return dateText(s)}catch{return s}};
const box=(el,id,html)=>{let b=el.querySelector('#'+id);if(b)return null;b=document.createElement('div');b.id=id;b.className='stack';el.appendChild(b);b.innerHTML='<hr style="border:0;border-top:1px solid var(--line);width:100%">'+html;return b};

/* ---------- ١) النسخة الاحتياطية ---------- */
async function getAll(){const [s,a]=await Promise.all([db.from('services').select('*').order('service_date'),db.from('service_assignees').select('service_id,name,status')]);
  const A={};(a.data||[]).filter(x=>x.status!=='rejected').forEach(x=>(A[x.service_id]=A[x.service_id]||[]).push(x.name));
  const live=(s.data||[]).map(x=>({...x,names:(A[x.id]||[]).join('، ')}));
  try{const h=await db.from('service_staff_log').select('service_id,title,service_date,service_time,location,name');const g={};
    (h.data||[]).forEach(x=>{const k=x.service_id+'@'+x.service_date;(g[k]=g[k]||{id:k,title:x.title,service_date:x.service_date,service_time:x.service_time,location:x.location,needed:'',n:[]}).n.push(x.name)});
    Object.values(g).forEach(o=>{if(!live.some(l=>String(l.id)===o.id.split('@')[0]&&String(l.service_date)===o.service_date))live.push({...o,names:o.n.join('، ')})})}catch{}
  return live.sort((a,b)=>String(a.service_date).localeCompare(String(b.service_date)))}
const inMonth=(rows,m)=>m?rows.filter(r=>String(r.service_date).slice(0,7)===m):rows;
const dl=(name,blob)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
function csv(rows){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  return '﻿'+['الخدمة','التاريخ','الميعاد','المكان','المكلّفين','المطلوب'].map(q).join(',')+'\r\n'+rows.map(r=>[r.title,r.service_date,r.service_time||'',r.location||'',r.names,r.needed||''].map(q).join(',')).join('\r\n')}
function printHtml(rows,title){const w=window.open('','_blank');if(!w){alert('اسمح بالنوافذ المنبثقة عشان تطبع.');return}
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${E(title)}</title><style>body{font-family:Tahoma,sans-serif;padding:20px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px 8px;font-size:13px;text-align:right}th{background:#eee}</style></head><body><h2>${E(title)}</h2><table><tr><th>الخدمة</th><th>التاريخ</th><th>الميعاد</th><th>المكان</th><th>المكلّفين</th></tr>${rows.map(r=>`<tr><td>${E(r.title)}</td><td>${E(r.service_date)}</td><td>${E(r.service_time||'')}</td><td>${E(r.location||'')}</td><td>${E(r.names)}</td></tr>`).join('')}</table><script>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close()}
function injectBackup(el){
  const cm=todayS().slice(0,7),last=(()=>{try{return localStorage.getItem('x-lastbk')||''}catch{return ''}})();
  const b=box(el,'x-bk',`<h2>💾 نسخة احتياطية من الجدول</h2><p class="muted">نزّل الجدول كملف Excel أو اطبعه PDF. ${last!==cm?'<b style="color:var(--accent)">⏰ نسخة الشهر ده لسه ما اتحمّلتش.</b>':'✅ نسخة الشهر ده اتحمّلت.'}</p>
   <label>الشهر<input type="month" id="bk-m" value="${cm}"></label>
   <div class="row-btns"><button class="btn" id="bk-x" type="button">⬇ Excel (الشهر)</button><button class="btn" id="bk-xa" type="button">⬇ Excel (كل الجدول)</button><button class="btn ghost" id="bk-p" type="button">📄 PDF / طباعة</button></div><p class="message" id="bk-t"></p>`);if(!b)return;
  const t=b.querySelector('#bk-t'),run=async(fn)=>{t.textContent='جارٍ التجهيز…';try{const all=await getAll();fn(all);try{localStorage.setItem('x-lastbk',cm)}catch{}t.textContent='تم ✅'}catch(e){t.textContent='تعذر: '+(e.message||e)}};
  b.querySelector('#bk-x').onclick=()=>run(all=>{const m=b.querySelector('#bk-m').value;dl(`schedule-${m}.csv`,new Blob([csv(inMonth(all,m))],{type:'text/csv;charset=utf-8'}))});
  b.querySelector('#bk-xa').onclick=()=>run(all=>dl(`schedule-all-${todayS()}.csv`,new Blob([csv(all)],{type:'text/csv;charset=utf-8'})));
  b.querySelector('#bk-p').onclick=()=>run(all=>{const m=b.querySelector('#bk-m').value;printHtml(inMonth(all,m),'جدول الخدمات — '+m)});
}

/* ---------- ٢) الجدول المقترح + متابعة التأكيدات ---------- */
let sug=[];
function injectSuggest(el){
  const from=addD(todayS(),1),to=addD(todayS(),31);
  const b=box(el,'x-sg',`<h2>✨ جدول مقترح</h2><p class="muted">الموقع يرشّح خدام للخدمات الناقصة حسب اللي متاح (من إتاحتهم) وعدد خدماتهم القريبة، وانت توافق.</p>
   <div class="row-btns"><label>من<input type="date" id="sg-f" value="${from}"></label><label>إلى<input type="date" id="sg-t" value="${to}"></label></div>
   <div class="row-btns"><button class="btn primary" id="sg-go" type="button">اقترح</button></div><div id="sg-r"></div><p class="message" id="sg-m"></p>`);if(!b)return;
  const m=b.querySelector('#sg-m'),res=b.querySelector('#sg-r');
  const draw=()=>{if(!sug.length){res.innerHTML='<p class="muted">مفيش خدمات ناقصة في المدة دي.</p>';return}
    res.innerHTML=sug.map((r,i)=>`<div class="x-it" style="display:block">${r.user_id?`<label class="chk"><input type="checkbox" data-i="${i}" checked> <b>${E(r.title)}</b> · ${E(dt(r.service_date))} ← <b>${E(r.name)}</b></label><div class="muted">${E(r.reason)}</div>`:`<b>${E(r.title)}</b> · ${E(dt(r.service_date))} <span class="chip" style="margin:2px 3px;display:inline-block" style="color:var(--red)">${E(r.reason)}</span>`}</div>`).join('')
     +'<div class="row-btns"><button class="btn primary" id="sg-ok" type="button">اعتمد المحدد وانشره</button></div>';
    res.querySelector('#sg-ok').onclick=async()=>{const rows=[...res.querySelectorAll('[data-i]:checked')].map(c=>({service_id:sug[+c.dataset.i].service_id,user_id:sug[+c.dataset.i].user_id}));
      if(!rows.length){m.textContent='اختار واحد على الأقل.';return}
      const x=await db.rpc('apply_suggestions',{p_rows:rows});if(x.error){m.textContent=x.error.message;return}
      m.textContent=`اتضاف ${ar(x.data||0)} تكليف واتبعت إشعار لكل خادم ✅`;sug=[];res.innerHTML='';try{if(window.refreshData)await refreshData()}catch{}}};
  b.querySelector('#sg-go').onclick=async()=>{m.textContent='جارٍ الاقتراح…';const x=await db.rpc('suggest_schedule',{p_from:b.querySelector('#sg-f').value,p_to:b.querySelector('#sg-t').value,p_title:null});
    if(x.error){m.textContent='تعذر: '+x.error.message+' (شغّل migration23؟)';return}m.textContent='';sug=x.data||[];draw()};
}
async function injectConfirms(el){
  const b=box(el,'x-cf','<h2>🙋 مين أكّد حضوره</h2><div id="cf-l" class="muted">جارٍ التحميل…</div><div class="row-btns"><button class="btn ghost" id="cf-r" type="button">تحديث</button></div>');if(!b)return;
  const draw=async()=>{const x=await db.rpc('assign_status');const l=b.querySelector('#cf-l');if(x.error){l.textContent='مش متاح (migration23).';return}
    const g={};(x.data||[]).forEach(r=>{const k=r.service_id;(g[k]=g[k]||{t:r.title,d:r.service_date,p:[]}).p.push(r)});
    const ks=Object.keys(g).slice(0,15);l.innerHTML=ks.length?ks.map(k=>`<div class="x-it" style="display:block"><b>${E(g[k].t)}</b> <span class="muted">${E(dt(g[k].d))}</span><div>${g[k].p.map(p=>`<span class="chip" style="margin:2px 3px;display:inline-block">${p.confirmed===true?'✅':p.confirmed===false?'❌':'⏳'} ${E(p.name)}</span>`).join('')}</div></div>`).join(''):'مفيش تكليفات قادمة.'};
  b.querySelector('#cf-r').onclick=draw;draw();
}

/* ---------- ٣) قياس الاستخدام ---------- */
const PN={home:'الرئيسية والجدول',calendar:'التقويم الشهري',reg:'تسجيلي لجمعة',requests:'طلباتي',youth:'التقديم للخدمة',complaints:'شكوى أو اقتراح',tools:'الأدوات',directory:'فهرس الخدام',secretariat:'الأمانة العامة',contacts:'أرقام المسؤولين',video:'فيديو الشرح',approvals:'اعتماد الحسابات',admin:'إدارة الجدول',settings:'الإعدادات',attendance:'الحضور'};
async function injectUsage(el){
  const b=box(el,'x-us','<h2>📈 استخدام الموقع</h2><div id="us-b" class="muted">جارٍ التحميل…</div><div class="row-btns"><button class="btn ghost" id="us-r" type="button">تحديث</button></div>');if(!b)return;
  const draw=async()=>{const x=await db.rpc('usage_stats'),o=b.querySelector('#us-b');if(x.error){o.textContent='مش متاح (شغّل migration23).';return}
    const d=x.data,pct=(n)=>d.total?Math.round(100*n/d.total):0,bar=(n,c)=>`<div style="background:var(--item);border-radius:7px;height:12px"><div style="width:${pct(n)}%;height:12px;border-radius:7px;background:${c}"></div></div>`;
    const mx=Math.max(1,...(d.pages||[]).map(p=>p.n));
    o.innerHTML=`<div class="x-it" style="display:block"><b>فعّلوا الإشعارات</b> ${ar(d.push_on)} / ${ar(d.total)}${bar(d.push_on,'var(--blue)')}</div>
     <div class="x-it" style="display:block"><b>دخلوا آخر ٧ أيام</b> ${ar(d.active7)} / ${ar(d.total)}${bar(d.active7,'var(--green)')}<span class="muted">آخر ٣٠ يوم: ${ar(d.active30)}</span></div>
     <div class="x-it" style="display:block"><b>أكتر الصفحات استخدامًا (٣٠ يوم)</b>${(d.pages||[]).map(p=>`<div style="display:flex;gap:8px;align-items:center"><span style="width:140px">${E(PN[p.page]||p.page)}</span><div style="flex:1;background:var(--item);border-radius:7px;height:10px"><div style="width:${Math.round(100*p.n/mx)}%;height:10px;border-radius:7px;background:var(--blue)"></div></div><span>${ar(p.n)}</span></div>`).join('')||'<span class="muted">لسه مفيش بيانات — بتتجمّع من دلوقتي.</span>'}</div>
     ${(d.push_off||[]).length?`<div class="x-it" style="display:block"><b>لسه ما فعّلوش الإشعارات (${ar(d.push_off.length)})</b><div>${d.push_off.map(n=>`<span class="chip" style="margin:2px 3px;display:inline-block">${E(n)}</span>`).join('')}</div><div class="row-btns"><button class="btn primary" id="us-rm" type="button">🔔 ابعتلهم تذكير</button></div><p class="message" id="us-m"></p></div>`:''}`;
    const rm=o.querySelector('#us-rm');if(rm)rm.onclick=async()=>{const y=await db.rpc('remind_push_off');o.querySelector('#us-m').textContent=y.error?y.error.message:`اتبعت تذكير لـ ${ar(y.data||0)}.`}};
  b.querySelector('#us-r').onclick=draw;draw();
}
let pinged=new Set(),lastView='',pushOn=false,pushAt=0;
async function pushState(){if(Date.now()-pushAt<6e5)return pushOn;pushAt=Date.now();try{const r=await navigator.serviceWorker.getRegistration();const s=r&&await r.pushManager.getSubscription();pushOn=!!s&&Notification.permission==='granted'}catch{pushOn=false}return pushOn}
async function pingView(){if(!F.usage||!currentUser||!db)return;let v='';try{v=sessionStorage.getItem('xview')||'home'}catch{v='home'}
  if(v===lastView&&pinged.has(v))return;lastView=v;if(pinged.has(v))return;pinged.add(v);try{await db.rpc('usage_ping',{p_page:v,p_push:await pushState()})}catch{}}

/* ---------- ٤) إتاحتي + تأكيد الحضور (للخدام) ---------- */
let ov=null,unav=new Set(),pend=0;
const ensureOv=()=>{if(ov)return ov;ov=document.createElement('div');ov.id='x-av';ov.style.cssText='position:fixed;inset:0;z-index:2000;background:rgba(5,8,20,.82);backdrop-filter:blur(5px);display:none;overflow:auto;padding:20px';ov.addEventListener('click',e=>{if(e.target===ov)ov.style.display='none'});document.body.append(ov);return ov};
async function openAvail(){
  const o=ensureOv();o.style.display='block';o.innerHTML='<div class="panel pad" style="max-width:760px;margin:20px auto">جارٍ التحميل…</div>';
  const [u,a]=await Promise.all([db.rpc('my_unavailable'),db.rpc('my_assignments')]);
  if(u.error||a.error){o.innerHTML='<div class="panel pad" style="max-width:760px;margin:20px auto"><p class="empty">الميزة محتاجة تشغيل migration23.</p><button class="btn" id="av-x" type="button">إغلاق</button></div>';$('av-x').onclick=()=>o.style.display='none';return}
  unav=new Set((u.data||[]).map(x=>typeof x==='string'?x:Object.values(x)[0]));const A=a.data||[];
  const days=[];for(let i=0;i<60;i++)days.push(addD(todayS(),i));
  const draw=()=>{o.innerHTML=`<div class="panel pad stack" style="max-width:760px;margin:20px auto"><div class="section-heading"><div><h2>📅 إتاحتي وتأكيداتي</h2></div><button type="button" class="btn ghost" id="av-x">إغلاق ✕</button></div>
   <h3>تكليفاتي القادمة</h3>${A.length?A.map((s,i)=>`<div class="x-it" style="display:block"><b>${E(s.title)}</b> <span class="muted">${E(dt(s.service_date))}${s.service_time?' · '+E(t12(s.service_time)):''}${s.location?' · '+E(s.location):''}</span><div class="row-btns">${s.confirmed===true?'<span class="chip" style="margin:2px 3px;display:inline-block">✅ أكدت حضورك</span>':s.confirmed===false?'<span class="chip" style="margin:2px 3px;display:inline-block">❌ اعتذرت</span>':''}<button class="btn primary" data-y="${i}" type="button">✅ هحضر</button><button class="btn" data-n="${i}" type="button">❌ مش هقدر</button></div></div>`).join(''):'<p class="muted">مفيش تكليفات قادمة.</p>'}
   <h3>الأيام اللي مش متاح فيها</h3><p class="muted">دوس على اليوم اللي مش هتقدر تخدم فيه، وبعدين احفظ. الموقع مش هيرشّحك فيه.</p>
   <div>${days.map(d=>`<button type="button" class="btn ${unav.has(d)?'':'ghost'}" data-d="${d}" style="min-width:64px;margin:3px;${unav.has(d)?'background:#5a1f2a;border-color:#ff8794;color:#ffd4da':''}">${ar(d.slice(8))}/${ar(d.slice(5,7))}</button>`).join('')}</div>
   <div class="row-btns"><button class="btn primary" id="av-s" type="button">حفظ الإتاحة</button></div><p class="message" id="av-m"></p></div>`;
   $('av-x').onclick=()=>o.style.display='none';
   o.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{unav.has(b.dataset.d)?unav.delete(b.dataset.d):unav.add(b.dataset.d);draw()});
   const rs=async(i,ok)=>{const x=await db.rpc('respond_assignment',{p_service:A[i].service_id,p_ok:ok});if(x.error){$('av-m').textContent=x.error.message;return}A[i].confirmed=ok;pend=A.filter(s=>s.confirmed===null).length;syncNav();draw();$('av-m').textContent=ok?'تم تأكيد حضورك ✅':'اتبلّغ المسؤول باعتذارك.'};
   o.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>rs(+b.dataset.y,true));o.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>rs(+b.dataset.n,false));
   $('av-s').onclick=async()=>{const x=await db.rpc('set_unavailable',{p_days:[...unav]});$('av-m').textContent=x.error?x.error.message:'تم حفظ إتاحتك ✅'}};
  pend=A.filter(s=>s.confirmed===null).length;draw();
}
async function refreshPend(){if(!F.avail||!isSrv()||!db)return;try{const a=await db.rpc('my_assignments');if(!a.error)pend=(a.data||[]).filter(s=>s.confirmed===null).length}catch{}syncNav()}
function syncNav(){
  const foot=$('x-nav-foot'),n=$('x-av-nav'),want=foot&&currentUser&&isSrv()&&F.avail;
  if(want&&!n){foot.insertAdjacentHTML('afterbegin','<button id="x-av-nav" class="btn" type="button"></button>');$('x-av-nav').onclick=openAvail}
  else if(!want&&n)n.remove();
  const b=$('x-av-nav');if(b)b.innerHTML='📅 إتاحتي وتأكيداتي'+(pend?` <b class="x-badge">${ar(pend)}</b>`:'');
}

/* ---------- إعدادات الأدمن: مفاتيح التشغيل + حقن اللوحات ---------- */
function injectToggles(el){
  const b=box(el,'x-ft',`<h2>🧩 المزايا الجديدة (تشغيل / إيقاف)</h2><p class="muted">أي ميزة توقفها بتختفي من الموقع، وبياناتها بتفضل محفوظة.</p>
   ${[['backup','💾 النسخة الاحتياطية'],['suggest','✨ الجدول المقترح + متابعة التأكيدات'],['avail','📅 إتاحة الخدام وتأكيد الحضور (للخدام)'],['usage','📈 قياس استخدام الموقع'],['edit','🛠 طلبات تعديل الخدمة (إلغاء / ميعاد / تفاصيل / تناول + إعادة الخدمة)'],['hist','📚 سجل الجداول (تصدير ونسخ أي شهر قديم)'],['ann','📢 تنبيهات الرئيسية'],['events','📅 الفعاليات (events)'],['audit','📜 عرض سجل العمليات'],['round','🔄 نافذة تحديث البيانات عند الخدام'],['multi','📱 أكتر من رقم وخدمة في التسجيل']].map(([k,t])=>`<label class="chk"><input type="checkbox" data-k="${k}" ${F[k]?'checked':''}> ${t}</label>`).join('')}
   <div class="row-btns"><button class="btn primary" id="ft-s" type="button">حفظ</button></div><p class="message" id="ft-m"></p>`);if(!b)return;
  b.querySelector('#ft-s').onclick=async()=>{const v={};b.querySelectorAll('[data-k]').forEach(c=>v[c.dataset.k]=c.checked);const x=await db.rpc('set_setting',{p_key:'features',p_value:v}),m=b.querySelector('#ft-m');
    if(x.error){m.textContent=x.error.message;return}F=v;try{localStorage.setItem('x-feat',JSON.stringify(v))}catch{}m.textContent='تم الحفظ ✅ (اعمل تحديث للصفحة لو لسه شايف الأقسام)';
    ['x-bk','x-sg','x-cf','x-us','x-hs'].forEach(i=>{const e=$(i);if(e)e.remove()})};
}
function tick(){
  syncNav();
  if(isAdm()){const s=$('x-set');if(s&&s.offsetParent){injectToggles(s);if(F.backup)injectBackup(s);if(F.suggest){injectSuggest(s);injectConfirms(s)}if(F.usage)injectUsage(s);
    [['backup','x-bk'],['suggest','x-sg'],['suggest','x-cf'],['usage','x-us']].forEach(([k,i])=>{if(!F[k]){const e=$(i);if(e)e.remove()}})}}
  pingView();
}
const w=setInterval(()=>{if(currentUser){clearInterval(w);loadF().then(()=>{refreshPend();tick()})}},700);
setInterval(tick,1500);setInterval(()=>{if(currentUser){loadF();refreshPend()}},180000);
})();

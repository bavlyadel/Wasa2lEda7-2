/* v24: «تعديل خدمة» من نموذج «طلب جديد» — للخدام المكلّفين بالخدمة بس (الأعضاء والمسؤول من غير تغيير).
   إلغاء الخدمة / تغيير ميعادها أو اسمها أو مكانها أو ملاحظاتها / تعديل جمعة التناول بتاعتها، والمدة بيحددها الخادم.
   المسؤول بيوافق، والتعديل بيتطبق على الخدمة نفسها وبيرجع لوحده بعد المدة. (محتاج migration24) — ليه مفتاح تشغيل/إيقاف في الإعدادات. */
(function(){
const E=escapeHtml,$=id=>document.getElementById(id),ED='تعديل خدمة';
const isSrv=()=>!!(currentProfile&&currentProfile.role!=='admin'&&currentUser); /* أي حد مش أدمن؛ مين يظهرله بالظبط بيتحدد من إعدادات الأدمن (edit_access) */
const isAdm=()=>!!(currentProfile&&currentProfile.role==='admin');
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'});
const addD=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dt=s=>{try{return dateText(s)}catch{return s}};
const feat=()=>{try{const f=JSON.parse(localStorage.getItem('x-feat')||'{}');return f.edit!==false}catch{return true}};
const msg=(t,err)=>{try{message('request-message',t,err)}catch{const m=$('request-message');if(m){m.textContent=t;m.className='message'+(err?' error':'')}}};

/* ---------- عرض التعديل المؤقت على الخدمة نفسها (بعد جمعة التناول) ---------- */
/* تعديل جمعة التناول بمدة: بنطبّقه على نسخة من الخدمة قبل حساب جمعة التناول، ونحتفظ بالأصل في _cb */
window.xCommFor=function(s,ds){const b=s._cb||s,o=s._co;
  if(o&&(s._cf||(s._cu&&ds<=s._cu)))return{on:true,ords:(o.ords&&o.ords.length)?o.ords.map(Number):b.comm_ordinals,time:o.time||b.comm_time,loc:o.loc||b.comm_location};
  return{on:b.comm_on,ords:b.comm_ordinals,time:b.comm_time,loc:b.comm_location}};
const ocs=applyCommShift;
applyCommShift=function(list){
  const pre=list.map(s=>{const o=s.comm_ovr;if(!o||!(s.comm_ovr_forever||(s.comm_ovr_until&&s.service_date<=s.comm_ovr_until)))return s;
    return Object.assign({},s,{_cb:{comm_on:s.comm_on,comm_ordinals:s.comm_ordinals,comm_time:s.comm_time,comm_location:s.comm_location},_co:o,_cu:s.comm_ovr_until,_cf:!!s.comm_ovr_forever,
      comm_on:true,comm_ordinals:(o.ords&&o.ords.length)?o.ords.map(Number):s.comm_ordinals,comm_time:o.time||s.comm_time,comm_location:o.loc||s.comm_location})});
  return ocs(pre).map(s=>{
    const o=s.ovr;if(!o||!(s.ovr_forever||(s.ovr_until&&s.service_date<=s.ovr_until)))return s;
    return Object.assign({},s,{_ott:s.title,_onotes:s.notes,title:s.title,service_time:o.time||s.service_time,location:o.loc||s.location,notes:o.notes_add?(s.notes?s.notes+' — '+o.notes_add:o.notes_add):s.notes,ovr_shift:true});
  });
};

/* ---------- نموذج الطلب (للخادم) ---------- */
let asg=[],loaded=false,sig='',st={k:'c',d:'1'},acc={allowed:false,scope:'a'};
const step=s=>+s.repeat_days||7;
const lbl=s=>`${s.title} — ${dt(s.service_date)}${s.service_time?' · '+t12(s.service_time):''}`;
const mineList=()=>(window.xAllSvc||servicesCache||[]).filter(s=>String(s.service_date)>=today()&&(acc.scope==='b'||asg.includes(String(s.id))));
async function load(){
  if(!db||!isSrv())return;
  try{const a=await db.from('service_assignees').select('service_id,status').eq('user_id',currentUser.id);asg=(a.data||[]).filter(x=>x.status==='approved').map(x=>String(x.service_id));
    const r=await db.rpc('edit_access_me');acc=(!r.error&&r.data&&typeof r.data==='object')?r.data:(isSrv()&&currentProfile.role==='server'?{allowed:asg.length>0,scope:'a'}:{allowed:false,scope:'a'});loaded=true}catch{}
}
const chip=(id,t,on)=>`<span class="ch${on?' on':''}" id="${id}" style="display:inline-block;padding:8px 14px;margin:3px;border:1px solid var(--line2);border-radius:99px;cursor:pointer;background:${on?'var(--blue)':'var(--item)'};color:${on?'#fff':'inherit'}">${t}</span>`;
function ensureBlock(){
  if($('x-ed'))return;const lab=$('request-details')&&$('request-details').closest('label');if(!lab)return;
  lab.insertAdjacentHTML('beforebegin','<div id="x-ed" class="stack hidden"><label>الخدمة<select id="ed-s"></select></label><div><div class="fineprint">إيه التعديل على الخدمة؟</div><div id="ed-k"></div></div><div id="ed-f"></div><div><div class="fineprint">لمدة قد إيه؟ (انت اللي تحدد)</div><div id="ed-d"></div></div><div id="ed-o" class="hidden two-col"><label>عدد المرات<input id="ed-n" type="number" min="1" max="52" placeholder="مثلًا ٤"></label><label>أو لحد تاريخ<input id="ed-u" type="date"></label></div><div id="ed-c" class="hidden stack"></div><p class="fineprint" id="ed-pv"></p></div>');
  const x=$('x-ed');
  x.addEventListener('click',e=>{const c=e.target.closest('.ch');if(!c)return;const id=c.id;
    if(id.startsWith('edk-'))st.k=id.slice(4);else if(id.startsWith('edd-'))st.d=id.slice(4);draw()});
  x.addEventListener('input',pv);x.addEventListener('change',e=>{if(e.target.id==='ed-s'){sig='';draw()}else pv()});
}
const cur=()=>(window.xAllSvc||servicesCache||[]).find(s=>String(s.id)===String($('ed-s').value));
function dates(s,n){const l=[];for(let k=0;k<n;k++)l.push(addD(s.service_date,k*step(s)));return l}
function dur(){const m=st.d;if(m==='f')return{m:'f'};if(m==='1')return{m:'w',n:1};if(m==='2')return{m:'w',n:2};
  const n=+$('ed-n').value,u=$('ed-u').value;if(u&&!n)return{m:'d',until:u};if(n)return{m:'w',n};return null}
function pv(){const s=cur(),e=$('ed-pv');if(!s||!e)return;
  if(st.k==='m'){const d=dur();if(!d){e.textContent='حدد المدة.';return}
    if(d.m==='f'){e.textContent='التعديل على جمعة التناول هيفضل لحد ما المسؤول يرجّعه.';return}
    const ords=[...document.querySelectorAll('.ed-co:checked')].map(x=>+x.value);if(!ords.length){e.textContent='اختار الجمعة.';return}
    const l=[];for(let k=0;k<400&&l.length<60;k++){const t=addD(s.service_date,k*step(s));if(d.m==='d'&&t>d.until)break;if(d.m==='w'&&l.length>=d.n)break;
      const x=new Date(t+'T12:00:00Z');if(x.getUTCDay()===5&&ords.includes(Math.ceil(x.getUTCDate()/7)))l.push(t)}
    e.textContent=l.length?'هيتطبق على جمعة التناول يوم: '+l.slice(0,6).map(dt).join('، ')+(l.length>6?` …(و${ar(l.length-6)} تانيين)`:'')+(d.m==='w'&&l.length<d.n?' (مفيش جمع تناول كفاية في المدة دي)':'')+' وبعدها ترجع زي ما هي.':'مفيش جمعة تناول بالجمع دي في المدة دي.';return}
  const d=dur();if(!d){e.textContent='حدد المدة.';return}
  if(d.m==='f'){e.textContent='هيفضل لحد ما المسؤول يرجّعها.';return}
  let l=[];if(d.m==='w')l=dates(s,Math.min(d.n,52));else for(let t=s.service_date;t<=d.until&&l.length<60;t=addD(t,step(s)))l.push(t);
  e.textContent=l.length?'هيتطبق على: '+l.slice(0,6).map(dt).join('، ')+(l.length>6?` …(و${ar(l.length-6)} تانيين)`:'')+' وبعدها الخدمة ترجع لوضعها.':'التاريخ لازم يكون بعد ميعاد الخدمة الجاية.'}
function draw(){
  const s=cur();if(!s)return;const ot=s.service_time||'',ol=s.location;st.ol=ol;st.ot=ot.slice(0,5); /* المعروض فعلًا (بعد جمعة التناول)، مش الأساسي */
  $('ed-k').innerHTML=chip('edk-c','🚫 إلغاء الخدمة',st.k==='c')+chip('edk-d','🕒📍 الميعاد والمكان',st.k==='d')+chip('edk-m','🍞 جمعة التناول',st.k==='m');
  if(st.k==='t')st.k='d';if(st.d==='comm')st.d='1';
  $('ed-d').innerHTML=chip('edd-1','المرة الجاية',st.d==='1')+chip('edd-2','مرتين',st.d==='2')+chip('edd-o','⚙ مدة أخرى',st.d==='o')+chip('edd-f','دايمًا',st.d==='f');
  $('ed-o').classList.toggle('hidden',st.d!=='o');
  const c=$('ed-c'),f=$('ed-f');c.classList.toggle('hidden',st.k!=='m');
  if(st.k==='m'){f.innerHTML='';const ords=(s.comm_ordinals&&s.comm_ordinals.length)?s.comm_ordinals:[1];
    c.innerHTML='<div class="fineprint">أنهي جمعة في الشهر؟</div><div class="row-btns">'+[1,2,3,4,5].map(n=>`<label class="chk"><input type="checkbox" class="ed-co" value="${n}" ${ords.includes(n)?'checked':''}> الجمعة ${ar(n)}</label>`).join('')+`</div><div class="two-col"><label>الميعاد في التناول<input id="ed-ct" type="time" value="${(s.comm_time||'').slice(0,5)}"></label><label>المكان في التناول<input id="ed-cl" value="${E(s.comm_location||'')}"></label></div>`}
  else if(st.k==='d')f.innerHTML=`<label>الميعاد<input id="ed-t" type="time" value="${ot.slice(0,5)}"></label><label>المكان<input id="ed-lo" value="${E(ol||'')}"></label><label>إضافة ملاحظة (اختياري)<input id="ed-no" placeholder="اكتب الملاحظة اللي عايز تضيفها" maxlength="300"></label><p class="fineprint">غيّر الميعاد والمكان مع بعض أو واحد منهم بس — اللي ما تغيّرهوش بيفضل زي ما هو.</p>`;
  else f.innerHTML='<p class="fineprint">الخدمة كلها هتتلغي في المرات المحددة (مش إنت بس).</p>';
  pv();
}
function fill(){
  const mine=mineList(),key=mine.map(s=>s.id).join(',');
  if(key!==sig){sig=key;const keep=$('ed-s').value;$('ed-s').innerHTML=mine.map(s=>`<option value="${s.id}">${E(lbl(s))}</option>`).join('');if(keep&&[...$('ed-s').options].some(o=>o.value===keep))$('ed-s').value=keep;draw()}
  return mine.length>0;
}
function setup(){
  const sel=$('request-type');if(!sel||!loaded||!isSrv())return;ensureBlock();if(!$('x-ed'))return;
  const on=feat()&&acc.allowed&&fill();let o=[...sel.options].find(x=>x.value===ED);
  if(on&&!o){sel.insertAdjacentHTML('beforeend',`<option value="${ED}">${ED}</option>`);o=[...sel.options].find(x=>x.value===ED)}
  if(!on&&o){if(sel.value===ED){sel.selectedIndex=0}o.remove()}
  change();
}
function change(){const sel=$('request-type');if(!sel||!$('x-ed')||!isSrv())return;const ed=sel.value===ED;$('x-ed').classList.toggle('hidden',!ed);
  const sl=$('request-service')&&$('request-service').closest('label');if(sl&&(ed||sel.value==='تبديل خدمة'||sel.value==='نزول خدمة'))sl.classList.toggle('hidden',true);else if(sl&&!$('x-mv'))sl.classList.remove('hidden');
  if(ed)$('request-details').required=false}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='request-type')change()});

window.addEventListener('submit',async e=>{
  if(!e.target||e.target.id!=='request-form'||!isSrv())return;
  if($('request-type').value!==ED||!$('x-ed'))return;
  e.stopImmediatePropagation();e.preventDefault();
  const btn=e.target.querySelector('button[type=submit]');if(btn)btn.disabled=true;
  try{
    const s=cur();if(!s)return msg('اختار الخدمة.',true);let ch;
    const d=dur();if(!d)return msg('حدد المدة.',true);
    if(d.m==='w'&&(d.n<1||d.n>52))return msg('عدد المرات من ١ لـ ٥٢.',true);
    if(st.k==='m'){const ords=[...document.querySelectorAll('.ed-co:checked')].map(x=>+x.value);
      ch={kind:'comm',ords,time:$('ed-ct').value||null,loc:$('ed-cl').value.trim()||null,dur:d};
      if(!ords.length)return msg('اختار الجمعة.',true);if(!ch.time&&!ch.loc)return msg('اكتب ميعاد أو مكان التناول.',true)}
    else{
      if(st.k==='c')ch={kind:'cancel',dur:d};
      else{const tv=$('ed-t').value,lv=$('ed-lo').value.trim(),nv=$('ed-no').value.trim(),tc=tv&&tv!==st.ot?tv:'',lc=lv&&lv!==(st.ol||'')?lv:'';
        if(!tc&&!lc&&!nv)return msg('غيّر الميعاد أو المكان أو اكتب ملاحظة.',true);
        ch={kind:'details',time:tc,loc:lc,notes_add:nv,dur:d}}}
    const r=await db.rpc('request_edit',{p_service:String(s.id),p_change:ch,p_reason:$('request-details').value.trim()||null});
    if(r.error)return msg(/request_edit|schema cache/i.test(r.error.message)?'الميزة دي لسه متفعّلتش، كلّم المسؤول.':r.error.message,true);
    $('request-details').value='';msg('تم إرسال الطلب للمسؤول.');await refreshData();
  }finally{if(btn)btn.disabled=false}
},true);

/* ---------- قرار المسؤول ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('#admin-requests [data-request]'),it=b&&b.closest('.request-item');
  if(!it||it.dataset.type!==ED||!isAdm())return;
  e.stopImmediatePropagation();e.preventDefault();b.disabled=true;
  const id=b.dataset.request,s2=b.dataset.status,r=await db.rpc('decide_edit',{p_id:id,p_status:s2});
  if(r.error&&!/decide_edit|schema cache|does not exist/i.test(r.error.message)){alert(r.error.message);return refreshData()}
  if(r.error||r.data===false){const u=await db.from('service_requests').update({status:s2}).eq('id',id);if(u.error)alert(u.error.message)}
  refreshData();
},true);

/* ---------- «إعادة الخدمة» + قايمة التعديلات النشطة (إعدادات الأدمن) ---------- */
function injectActive(el){
  if(el.querySelector('#x-ea'))return;const b=document.createElement('div');b.id='x-ea';b.className='stack';el.appendChild(b);draw();
  function draw(){
    const L=(window.xAllSvc||[]).filter(s=>s.ovr_shift||s._co||(typeof xCx==='function'&&xCx(s)));
    b.innerHTML='<hr style="border:0;border-top:1px solid var(--line);width:100%"><h2>🛠 تعديلات الخدمات النشطة</h2>'+(L.length?L.map(s=>{const cx=typeof xCx==='function'&&xCx(s);
      return `<div class="request-item"><div class="request-top"><b>${E(s._ott||s.title)}</b><span class="status pending">${cx?'ملغاة':'معدّلة'}</span></div>${(cx||s.ovr_shift)?`<p>${cx?'الخدمة ملغاة'+(s.cancel_until?' لحد '+E(dt(s.cancel_until)):' لحد ما ترجّعها'):`الخدمة معدّلة${s.ovr&&s.ovr.time?' — الميعاد '+E(s.ovr.time):''}${s.ovr&&s.ovr.notes_add?' — إضافة ملاحظة: '+E(s.ovr.notes_add):''}${s.ovr&&s.ovr.loc?' — المكان: '+E(s.ovr.loc):''}${s.ovr_forever?' (دايمًا)':s.ovr_until?' لحد '+E(dt(s.ovr_until)):''}`}</p>`:''}${s._co?`<p>🍞 جمعة التناول معدّلة${s._co.ords&&s._co.ords.length?' (الجمعة '+s._co.ords.map(ar).join('، ')+')':''}${s._co.time?' — الميعاد '+E(s._co.time):''}${s._co.loc?' — المكان: '+E(s._co.loc):''}${s._cf?' (دايمًا)':s._cu?' لحد '+E(dt(s._cu)):''}</p>`:''}<div class="request-controls"><button class="btn primary" data-ea="${s.id}" data-ecx="${cx?1:0}" type="button">🔁 إعادة الخدمة</button></div></div>`}).join(''):'<p class="muted">مفيش خدمات ملغاة أو معدّلة دلوقتي.</p>');
    b.querySelectorAll('[data-ea]').forEach(x=>x.onclick=async()=>{if(!confirm('إعادة الخدمة لوضعها الأصلي؟'))return;x.disabled=true;
      const r=x.dataset.ecx==='1'?await db.rpc('resume_service',{p_id:x.dataset.ea,p_notify:true}):await db.rpc('restore_service_edit',{p_id:x.dataset.ea});
      if(r.error){alert(r.error.message);x.disabled=false;return}await refreshData();draw()});
  }
}

/* ---------- إعدادات الأدمن: مين يظهرله «تعديل خدمة» ---------- */
async function injectAccess(el){
  if(el.querySelector('#x-ac'))return;const b=document.createElement('div');b.id='x-ac';b.className='stack';el.appendChild(b);
  let c={types:{assigned:true,server:false,member:false},allow:[],deny:[],scope:'a'},P=[];
  try{const r=await db.from('app_settings').select('value').eq('key','edit_access').maybeSingle();if(r.data&&r.data.value)c=Object.assign(c,r.data.value);c.types=Object.assign({assigned:false,server:false,member:false},(r.data&&r.data.value&&r.data.value.types)||{assigned:true});}catch{}
  try{const r=await db.from('profiles').select('id,full_name,role,approved').eq('approved',true).order('full_name');P=(r.data||[]).filter(p=>p.role!=='admin')}catch{}
  const nm=id=>{const p=P.find(x=>x.id===id);return p?`${E(p.full_name||'؟')} (${p.role==='server'?'خادم':'عضو'})`:'محذوف'};
  const list=(k)=>(c[k]||[]).map(id=>`<div class="sc" style="display:flex;justify-content:space-between;padding:6px 10px;border:1px solid var(--line);border-radius:10px;margin:3px 0"><span>${nm(id)}</span><button type="button" class="btn ghost" data-rm="${k}:${id}">✕</button></div>`).join('')||'<p class="muted">مفيش.</p>';
  const opts=k=>`<option value="">+ ضيف شخص…</option>`+P.filter(p=>!(c.allow||[]).includes(p.id)&&!(c.deny||[]).includes(p.id)).map(p=>`<option value="${p.id}">${E(p.full_name||'؟')} (${p.role==='server'?'خادم':'عضو'})</option>`).join('');
  const draw=()=>{b.innerHTML=`<hr style="border:0;border-top:1px solid var(--line);width:100%"><h2>🔐 مين يظهرله «تعديل خدمة»؟</h2><p class="muted">بتغيّره في أي وقت، والتغيير بيسري فورًا.</p>
   <h3>١) حسب النوع</h3>
   <label class="chk"><input type="checkbox" data-t="assigned" ${c.types.assigned?'checked':''}> أي حد مكلّف بخدمة قادمة</label>
   <label class="chk"><input type="checkbox" data-t="server" ${c.types.server?'checked':''}> أي خادم (حتى لو مش مكلّف)</label>
   <label class="chk"><input type="checkbox" data-t="member" ${c.types.member?'checked':''}> الأعضاء</label>
   <h3>٢) أشخاص بعينهم</h3><b>✅ مسموح لهم دايمًا</b>${list('allow')}<select data-add="allow">${opts()}</select>
   <b>🚫 مستبعدين (ما يظهرش لهم حتى لو نوعهم مسموح)</b>${list('deny')}<select data-add="deny">${opts()}</select>
   <h3>يعدّل أنهي خدمة؟</h3>
   <label class="chk"><input type="radio" name="x-sc" value="a" ${c.scope!=='b'?'checked':''}> أ) الخدمات المكلّف بيها بس (الأسلم)</label>
   <label class="chk"><input type="radio" name="x-sc" value="b" ${c.scope==='b'?'checked':''}> ب) أي خدمة قادمة (والموافقة بتفضل ليك)</label>
   <div class="row-btns"><button class="btn primary" id="ac-s" type="button">حفظ</button></div><p class="message" id="ac-m"></p>`;
   b.querySelectorAll('[data-t]').forEach(x=>x.onchange=()=>{c.types[x.dataset.t]=x.checked});
   b.querySelectorAll('[name=x-sc]').forEach(x=>x.onchange=()=>{c.scope=x.value});
   b.querySelectorAll('[data-add]').forEach(x=>x.onchange=()=>{if(!x.value)return;const k=x.dataset.add;(c[k]=c[k]||[]).push(x.value);draw()});
   b.querySelectorAll('[data-rm]').forEach(x=>x.onclick=()=>{const[k,id]=x.dataset.rm.split(':');c[k]=(c[k]||[]).filter(i=>i!==id);draw()});
   b.querySelector('#ac-s').onclick=async()=>{const m=b.querySelector('#ac-m');const v={types:c.types,allow:c.allow||[],deny:c.deny||[],scope:c.scope==='b'?'b':'a'};
     const r=await db.rpc('set_setting',{p_key:'edit_access',p_value:v});m.textContent=r.error?r.error.message:'تم الحفظ ✅ — بيسري فورًا'}};
  draw();
}
function tick(){if(isAdm()&&feat()){const s=$('x-set');if(s&&s.offsetParent){injectActive(s);injectAccess(s)}}
  else{['x-ea','x-ac'].forEach(i=>{const e=$(i);if(e)e.remove()})}}

/* v28: طلب الأدوات — يعرض الميعاد الفعلي (بعد جمعة التناول/التعديل) تحت اختيار الخدمة */
function toolHint(){const sel=$('request-service');const box=$('x-tool');if(!sel||!box)return;let h=$('x-th');
  if(!h){h=document.createElement('p');h.id='x-th';h.className='fineprint';h.style.fontWeight='700';box.appendChild(h)}
  const s=sel.value&&(window.xAllSvc||servicesCache||[]).find(x=>String(x.id)===sel.value);
  if(!s||$('request-type').value!=='طلب أدوات'){h.textContent='';return}
  h.textContent='⏱ ميعاد الخدمة المحسوب للطلب: '+dateText(s.service_date)+' — '+t12((s.service_time||'').slice(0,5))+(s.comm_shift?' (ميعاد جمعة التناول)':'')}
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='request-service'||e.target.id==='request-type'))setTimeout(toolHint,0)});
const orig=refreshData;
refreshData=async function(){await orig();await load();setup();const e=$('x-ea');if(e)e.remove()};
setInterval(()=>{tick();setup()},1500);
if(currentUser&&currentProfile)refreshData();
})();

/* أكتر من رقم + اختيار الخدمات + جولة تحديث البيانات (محتاج migration29) */
(function(){
const $=id=>document.getElementById(id),E=escapeHtml;
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
const norm=v=>{const r=v.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'').replace(/^(00)?20(?=1)/,'').replace(/^0/,'');return /^1[0125]\d{8}$/.test(r)?'+20'+r:null};
const on=k=>{try{return JSON.parse(localStorage.getItem('x-feat')||'{}')[k]!==false}catch{return true}};
const split=s=>String(s||'').split('،').map(x=>x.trim()).filter(Boolean);
let names=[];
const phoneInput=(v='')=>{const i=el('<input type="tel" inputmode="numeric" class="x-ph" placeholder="رقم تاني (اختياري)">');i.value=v;return i};
/* اختيار من القايمة أو كتابة */
function picker(cur,change){
  const have=split(cur),box=el(`<div class="stack"><div class="row-btns">${names.map(n=>`<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" value="${E(n)}" ${have.includes(n)?'checked':''}>${E(n)}</label>`).join('')}</div><input type="text" placeholder="خدمة تانية مش في القايمة (اكتبها)"></div>`);
  const t=box.querySelector('input[type=text]');t.value=have.filter(n=>!names.includes(n)).join('، ');
  box.value=()=>[...[...box.querySelectorAll('input:checked')].map(c=>c.value),...split(t.value)].join('، ');
  if(change)box.addEventListener('input',()=>change(box.value()));
  return box}
/* صفحة إنشاء الحساب */
let extra=[];
async function signup(){
  if((await db.rpc('signup_multi')).data===false)return;
  const r=await db.rpc('service_names');if(r.error)return;names=r.data||[];
  const s=$('service-name');s.type='hidden';s.after(picker('',v=>s.value=v));
  const wrap=el('<div class="stack"><button type="button" class="btn ghost">➕ رقم تاني</button></div>');
  $('phone-field').append(wrap);
  wrap.firstChild.onclick=e=>{e.preventDefault();wrap.insertBefore(phoneInput(),wrap.firstChild)};
  /* بيتحقق من الأرقام الإضافية قبل إنشاء الحساب */
  $('auth-form').addEventListener('submit',e=>{
    if(authMode!=='signup')return;
    const v=[...wrap.querySelectorAll('.x-ph')].map(i=>i.value.trim()).filter(Boolean);
    extra=v.map(norm);
    if(extra.includes(null)){e.preventDefault();e.stopImmediatePropagation();message('auth-message','راجع الرقم الإضافي.',true);return}
    window.xExtra=extra;
  },true)}
/* الأرقام الإضافية محفوظة مع الحساب نفسه، فبتتنقل للملف من أي جهاز */
async function savePending(){
  const x=currentUser.user_metadata?.extra_phones;if(!x||!x.length)return;
  const q=await db.from('profiles').select('phone,phones').eq('id',currentUser.id).maybeSingle();
  if(q.data&&!(q.data.phones||[]).length)await db.rpc('save_my_data',{p:{phones:[q.data.phone,...x].filter(Boolean)}})}
/* نافذة تحديث البيانات عند الخادم */
let later=false;
function ask(round,me){
  const f=round.fields,d=el('<dialog><form class="stack"><h3>🔄 تحديث بياناتك</h3></form></dialog>'),form=d.firstChild;d.id='x-dr';
  let nameI,keepI,ph,sv;
  const field=(label,v)=>{const l=el(`<label>${label}<input type="text" required></label>`);l.lastChild.value=v||'';form.append(l);return l.lastChild};
  if(f.includes('name'))nameI=field('الاسم الكامل',me.full_name);
  if(f.includes('phones')){ph=el('<div class="stack"><b>أرقام الموبايل</b></div>');[me.phone||'',...(me.phones||[]).slice(1)].forEach(n=>ph.append(phoneInput(n)));const a=el('<button type="button" class="btn ghost">➕ رقم تاني</button>');a.onclick=()=>a.before(phoneInput());ph.append(a);form.append(ph)}
  if(f.includes('services')){sv=picker(me.service_name);form.append(el('<b>الخدمات اللي بتخدم فيها</b>'),sv)}
  if(f.includes('keeper'))keepI=field('أمين الخدمة',me.service_keeper);
  const msg=el('<p class="message"></p>'),ok=el('<button class="btn primary">✔ بياناتي صح / حفظ</button>');form.append(msg,ok);
  const out=el(`<button type="button" class="btn ghost">${round.mandatory?'تسجيل الخروج':'بعدين'}</button>`);form.append(out);
  out.onclick=()=>{later=!round.mandatory;d.close();d.remove();if(round.mandatory)db.auth.signOut()};
  d.addEventListener('cancel',e=>e.preventDefault());
  form.onsubmit=async e=>{e.preventDefault();const p={round:round.id};
    if(nameI)p.name=nameI.value.trim();if(keepI)p.keeper=keepI.value.trim();
    if(ph){const v=[...ph.querySelectorAll('.x-ph')].map(i=>i.value.trim()).filter(Boolean).map(norm);if(!v.length||v.includes(null))return msg.textContent='اكتب رقم صحيح واحد على الأقل.';p.phones=v}
    if(sv){p.services=sv.value();if(!p.services)return msg.textContent='اختار أو اكتب خدمة.'}
    const r=await db.rpc('save_my_data',{p});if(r.error)return msg.textContent=r.error.message;d.close();d.remove()};
  document.body.append(d);d.showModal()}
const getRound=async()=>(await db.from('app_settings').select('value').eq('key','data_round').maybeSingle()).data?.value;
async function check(){
  if(!on('round')||later||$('x-dr'))return;const round=await getRound();if(!round||!round.active)return;
  const me=(await db.from('profiles').select('full_name,phone,phones,service_name,service_keeper,role,approved,data_round').eq('id',currentUser.id).maybeSingle()).data;
  if(me&&me.approved!==false&&me.role!=='member'&&me.data_round!==round.id&&!$('x-dr')){names=(await db.rpc('service_names')).data||[];ask(round,me)}}
/* إعدادات الأدمن */
async function panel(host){
  const b=el('<div id="x-du" class="stack"></div>');host.append(b);
  const list=(await db.rpc('service_names')).data||[],round=await getRound();
  const F={name:'الاسم',phones:'أرقام الموبايل',services:'الخدمات',keeper:'أمين الخدمة'};
  b.innerHTML=`<h2>📝 أسماء الخدمات في التسجيل</h2><p class="muted">اسم في كل سطر.</p><textarea id="du-n" rows="6"></textarea><button type="button" class="btn" id="du-s">حفظ الأسماء</button>
  <h2>🔄 تحديث بيانات الخدام</h2>${Object.entries(F).map(([k,v])=>`<label style="display:flex;gap:8px"><input type="checkbox" style="width:auto" data-f="${k}" checked>${v}</label>`).join('')}
  <label>الأسلوب<select id="du-m"><option value="1">إلزامي</option><option value="">تذكير (يقدر يأجّل)</option></select></label>
  <div class="row-btns"><button type="button" class="btn primary" id="du-go">ابدأ جولة جديدة</button>${round?.active?'<button type="button" class="btn ghost" id="du-end">إنهاء الجولة</button>':''}</div><p class="message" id="du-g"></p>`;
  const q=s=>b.querySelector(s),g=q('#du-g'),put=async(k,v)=>{const r=await db.rpc('admin_put',{p_key:k,p_value:v});g.textContent=r.error?r.error.message:'تم ✅';return !r.error};
  q('#du-n').value=list.join('\n');
  q('#du-s').onclick=()=>put('service_names',{list:q('#du-n').value.split('\n').map(x=>x.trim()).filter(Boolean)});
  q('#du-go').onclick=()=>{const fields=[...b.querySelectorAll('[data-f]:checked')].map(c=>c.dataset.f);if(!fields.length||!confirm('تبدأ جولة تحديث جديدة؟'))return;put('data_round',{id:String(Date.now()),active:true,mandatory:!!q('#du-m').value,fields}).then(ok=>{if(ok){b.remove()}})};
  if(q('#du-end'))q('#du-end').onclick=()=>put('data_round',{...round,active:false}).then(ok=>{if(ok)b.remove()});
  if(round?.active){const r=await db.from('profiles').select('full_name,data_round').eq('approved',true).in('role',['server','admin']);const all=r.data||[],no=all.filter(p=>p.data_round!==round.id);
    b.append(el(`<p>حدّثوا: ${all.length-no.length} من ${all.length}${no.length?'<br>لسه: '+no.map(p=>E(p.full_name||'')).join('، '):''}</p>`));
    if(no.length){const t=el('<button type="button" class="btn">🔔 ذكّر المتأخرين</button>');t.onclick=async()=>{t.disabled=true;const x=await db.rpc('remind_late');g.textContent=x.error?'شغّل migration32: '+x.error.message:'اتبعت تذكير لـ '+x.data};b.append(t)}}}
let done=null,busy=false;
async function tick(){
  if(!db||!currentUser||!currentProfile||busy)return;busy=true;
  try{if(done!==currentUser.id){done=currentUser.id;later=false;await savePending()}
    await check();const s=$('x-set');if(currentProfile.role==='admin'&&s&&s.offsetParent&&!$('x-du'))await panel(s)}finally{busy=false}}
if(db){signup();setInterval(tick,5000)}
})();

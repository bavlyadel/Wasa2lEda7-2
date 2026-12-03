/* v21: صفحة «دعم الخدمة» — عامة لأي حد (حتى من غير تسجيل)، الأدمن بيضيف طرق الدفع ويشغّل/يوقّف الصفحة.
   الموقع بيعرض الأرقام بس ومبيستقبلش فلوس. (محتاج migration22) */
(function(){
const E=escapeHtml,$=id=>document.getElementById(id);
const TYPES=[['فودافون كاش','📱'],['اتصالات كاش','📱'],['أورنج كاش','📱'],['إنستاباي','💳'],['حساب بنكي','🏦'],['أخرى','💝']];
const ic=t=>(TYPES.find(x=>x[0]===t)||TYPES[5])[1];
const isAdm=()=>!!(currentProfile&&currentProfile.role==='admin');
let pub={enabled:false,methods:[],intro:''},adm=null,ov=null,tab='pub';
async function loadPub(){try{const r=await db.rpc('support_get');if(!r.error&&r.data)pub=r.data}catch{}}
async function loadAdm(){try{const r=await db.rpc('support_get_admin');if(!r.error&&r.data){adm=r.data;return}}catch{}adm=null}
function copy(txt,btn){const done=()=>{const o=btn.textContent;btn.textContent='✓ تم النسخ';setTimeout(()=>btn.textContent=o,1500)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>fb());else fb();
  function fb(){const t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{document.execCommand('copy');done()}catch{}t.remove()}}
function ensureOv(){if(ov)return ov;ov=document.createElement('div');ov.id='x-sup';ov.style.cssText='position:fixed;inset:0;z-index:2000;background:rgba(5,8,20,.82);backdrop-filter:blur(5px);display:none;overflow:auto;padding:20px';
  ov.addEventListener('click',e=>{if(e.target===ov)close()});document.body.append(ov);return ov}
function close(){if(ov)ov.style.display='none'}
function pubHtml(){
  const ms=pub.methods||[];
  return (pub.intro?`<p>${E(pub.intro)}</p>`:'<p class="muted">اللي تقدر تساهم بيه يوصل للخدمة، وربنا يعوّض تعبكم.</p>')
   +(ms.length?`<div class="dir-grid">${ms.map((m,i)=>`<article class="request-item"><strong>${ic(m.type)} ${E(m.label||m.type)}</strong><h3 style="margin:10px 0;direction:ltr;text-align:right;word-break:break-all">${E(m.value)}</h3>${m.note?`<p class="muted" style="margin:0 0 8px">${E(m.note)}</p>`:''}<button type="button" class="btn" data-cp="${i}">نسخ</button></article>`).join('')}</div>`:'<p class="empty">مفيش طرق دعم متاحة دلوقتي.</p>')
   +'<p class="fineprint muted" style="margin-top:12px">⚠ الموقع بيعرض الأرقام بس، ومبيستقبلش فلوس ولا بيحتفظ بأي بيانات دفع.</p>';
}
function admHtml(){
  if(!adm)return '<p class="empty">إدارة الصفحة محتاجة تشغيل migration22 في Supabase.</p>';
  const rows=(adm.methods||[]).map((m,i)=>`<div class="panel pad stack" data-row="${i}"><label>النوع<select data-f="type">${TYPES.map(t=>`<option${t[0]===m.type?' selected':''}>${t[0]}</option>`).join('')}</select></label>
   <label>الاسم أو العنوان (اختياري)<input data-f="label" maxlength="120" value="${E(m.label||'')}"></label><label>الرقم / الحساب<input data-f="value" maxlength="200" dir="ltr" value="${E(m.value||'')}"></label>
   <label>ملاحظة (اختياري)<input data-f="note" maxlength="200" value="${E(m.note||'')}"></label>
   <label class="chk"><input type="checkbox" data-f="visible"${m.visible===false?'':' checked'}> ظاهرة للكل</label><button type="button" class="btn ghost" data-del="${i}">حذف</button></div>`).join('');
  return `<label class="chk"><input type="checkbox" id="x-sup-on"${adm.enabled?' checked':''}> <b>تشغيل صفحة «دعم الخدمة»</b> (لو وقفتها بتختفي من الموقع والبيانات بتفضل محفوظة)</label>
   <label>نص تمهيدي (اختياري)<textarea id="x-sup-intro" maxlength="600" rows="2">${E(adm.intro||'')}</textarea></label>${rows}
   <div class="row-btns"><button type="button" class="btn" id="x-sup-add">+ إضافة طريقة</button><button type="button" class="btn primary" id="x-sup-save">حفظ</button></div><p id="x-sup-msg" class="message"></p>`;
}
function readAdm(){const ms=[...ov.querySelectorAll('[data-row]')].map(r=>{const g=f=>r.querySelector(`[data-f=${f}]`);return{type:g('type').value,label:g('label').value.trim(),value:g('value').value.trim(),note:g('note').value.trim(),visible:g('visible').checked}});
  return{enabled:ov.querySelector('#x-sup-on').checked,intro:ov.querySelector('#x-sup-intro').value.trim(),methods:ms}}
async function render(){
  const o=ensureOv();const a=isAdm();
  o.innerHTML=`<div class="panel pad stack" style="max-width:760px;margin:20px auto"><div class="section-heading"><div><h2>💝 دعم الخدمة</h2></div><button type="button" class="btn ghost" id="x-sup-x">إغلاق ✕</button></div>`
   +(a?`<div class="tabs"><button type="button" class="tab${tab==='pub'?' active':''}" data-t="pub">الصفحة</button><button type="button" class="tab${tab==='adm'?' active':''}" data-t="adm">⚙ إدارة (للأدمن)</button></div>`:'')
   +(tab==='adm'&&a?admHtml():pubHtml())+'</div>';
  o.style.display='block';$('x-sup-x').onclick=close;
  o.querySelectorAll('[data-t]').forEach(b=>b.onclick=async()=>{tab=b.dataset.t;if(tab==='adm')await loadAdm();else await loadPub();render()});
  o.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>copy(pub.methods[+b.dataset.cp].value,b));
  if(tab==='adm'&&a&&adm){
    o.querySelector('#x-sup-add').onclick=()=>{const d=readAdm();d.methods.push({type:'فودافون كاش',label:'',value:'',note:'',visible:true});adm=Object.assign(adm,d);render()};
    o.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const d=readAdm();d.methods.splice(+b.dataset.del,1);adm=Object.assign(adm,d);render()});
    o.querySelector('#x-sup-save').onclick=async()=>{const d=readAdm(),m=o.querySelector('#x-sup-msg');m.textContent='جارٍ الحفظ…';m.className='message';
      const r=await db.rpc('support_save',{p_enabled:d.enabled,p_intro:d.intro,p_methods:d.methods});
      if(r.error){m.textContent='تعذر الحفظ: '+(r.error.message||'');m.className='message error';return}
      await loadAdm();await loadPub();m.textContent='تم الحفظ ✅';sync()};
  }
}
async function open(){tab='pub';await loadPub();render()}
function sync(){
  // زرار شاشة الدخول
  const f=$('forgot'),b=$('x-sup-login');
  if(f&&pub.enabled&&!b){f.insertAdjacentHTML('afterend','<button id="x-sup-login" class="btn wide" type="button">💝 ادعم الخدمة</button>');$('x-sup-login').onclick=open}
  else if(b&&!pub.enabled)b.remove();
  // زرار القايمة للمسجلين (الأدمن يشوفه دايمًا عشان يدير)
  const foot=$('x-nav-foot'),n=$('x-sup-nav'),want=foot&&currentUser&&(pub.enabled||isAdm());
  if(want&&!n){foot.insertAdjacentHTML('afterbegin','<button id="x-sup-nav" class="btn" type="button">💝 دعم الخدمة</button>');$('x-sup-nav').onclick=open}
  else if(!want&&n)n.remove();
}
(async()=>{await loadPub();sync();setInterval(sync,2500);setInterval(async()=>{await loadPub();sync()},120000)})();
})();

/* v31: سجل الجداول — تصدير/عرض/نسخ أي شهر أو فترة حتى بعد ما الخدمة تتجدد (محتاج migration28).
   بيشتغل بس لما migration28 تكون متشغّلة وميزة «سجل الجداول» مفعّلة من إعدادات الأدمن. */
(function(){
const E=escapeHtml,$=id=>document.getElementById(id);
const isAdm=()=>!!(currentProfile&&currentProfile.role==='admin');
const on=()=>{try{return JSON.parse(localStorage.getItem('x-feat')||'{}').hist!==false}catch{return true}};
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const dt=s=>{try{return dateText(s)}catch{return s}};
const tm=t=>{if(!t)return '';try{return t12(String(t).slice(0,5))}catch{return String(t).slice(0,5)}};
const dn=s=>{try{return new Intl.DateTimeFormat('ar-EG',{weekday:'long',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'))}catch{return ''}};
const nm=r=>(r.names&&r.names.length)?r.names.join('، '):'';
const st=r=>r.cancelled?'ملغاة':r.projected?'متوقّع':r.source==='attendance'?'من سجل الحضور':'';
const who=r=>r.cancelled?'🚫 ملغاة':(nm(r)||(r.projected?'لسه ما اتحدد حد (متوقّع)':'—'));
let ok=null,months=[],last=0;
const tmo=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('انتهت المهلة: قاعدة البيانات مش بترد، جرّب تاني بعد شوية')),ms))]);
async function snap(){if(Date.now()-last<60000)return;last=Date.now();try{await tmo(db.rpc('history_snap_all'),6000)}catch{}}
async function loadMonths(){const r=await db.rpc('history_months');if(r.error){ok=false;return}ok=true;months=r.data||[]}
function rangeOf(f,t,m){
  if(f||t)return{from:f||null,to:t||null,label:(f||'البداية')+' إلى '+(t||'النهاية')};
  if(m&&m!=='all'){const [y,mo]=m.split('-').map(Number),ld=new Date(Date.UTC(y,mo,0)).getUTCDate();return{from:m+'-01',to:m+'-'+String(ld).padStart(2,'0'),label:m}}
  return{from:null,to:null,label:'كل السجل'}}
async function fetchRows(rg){await snap();const r=await tmo(db.rpc('history_list',{p_from:rg.from,p_to:rg.to}),25000);if(r.error)throw r.error;return r.data||[]}
const group=rows=>{const g=[];rows.forEach(r=>{let x=g[g.length-1];if(!x||x.d!==r.service_date){x={d:r.service_date,rows:[]};g.push(x)}x.rows.push(r)});return g};
function csv(rows){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  return '﻿'+['التاريخ','اليوم','الخدمة','الميعاد','المكان','المكلّفين','المطلوب','الحالة'].map(q).join(',')+'\r\n'
   +rows.map(r=>[r.service_date,dn(r.service_date),r.title,tm(r.service_time),r.location||'',nm(r),r.needed||'',st(r)].map(q).join(',')).join('\r\n')}
function text(rows,label){
  return '📋 جدول الخدمات — '+label+'\n\n'+group(rows).map(g=>'📅 '+dn(g.d)+' '+dt(g.d)+'\n'+g.rows.map(r=>'• '+r.title+(r.service_time?' — '+tm(r.service_time):'')+(r.location?' — '+r.location:'')+': '+who(r)).join('\n')).join('\n\n')}
function printIt(rows,label){const w=window.open('','_blank');if(!w){alert('اسمح بالنوافذ المنبثقة عشان تطبع.');return}
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>جدول الخدمات — ${E(label)}</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:20px}h2{margin:0 0 12px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px 8px;font-size:13px;text-align:right}th{background:#eee}tr.d td{background:#f4f4f4;font-weight:700}</style></head><body><h2>جدول الخدمات — ${E(label)}</h2><table><tr><th>الخدمة</th><th>الميعاد</th><th>المكان</th><th>المكلّفين</th></tr>${group(rows).map(g=>`<tr class="d"><td colspan="4">${E(dn(g.d))} ${E(dt(g.d))}</td></tr>`+g.rows.map(r=>`<tr><td>${E(r.title)}</td><td>${E(tm(r.service_time))}</td><td>${E(r.location||'')}</td><td>${E(who(r))}</td></tr>`).join('')).join('')}</table></body></html>`);
  w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch{}},500)} /* من غير سكريبت جوّه الصفحة (الـ CSP بيمنعه) */
const dl=(name,blob)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let r=false;try{r=document.execCommand('copy')}catch{}a.remove();return r}}

/* ---- تحويل أزرار النسخة الاحتياطية القديمة لتقرا من السجل ---- */
document.addEventListener('click',async e=>{
  const b=e.target&&e.target.closest&&e.target.closest('#bk-x,#bk-xa,#bk-p');
  if(!b||!ok||!on()||!isAdm())return;
  e.stopImmediatePropagation();e.preventDefault();
  const t=$('bk-t');if(t)t.textContent='جارٍ التجهيز من سجل الجداول…';
  try{const m=$('bk-m')?$('bk-m').value:'',rg=b.id==='bk-xa'?rangeOf('','','all'):rangeOf('','',m),rows=await fetchRows(rg);
    if(!rows.length){if(t)t.textContent='مفيش جداول محفوظة للفترة دي.';return}
    if(b.id==='bk-p')printIt(rows,rg.label);else dl('schedule-'+(b.id==='bk-xa'?'all':rg.label)+'.csv',new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));
    try{localStorage.setItem('x-lastbk',(new Date()).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'}).slice(0,7))}catch{}
    if(t)t.textContent='تم ✅ ('+ar(rows.length)+' صف من السجل)'}catch(x){if(t)t.textContent='تعذر: '+(x.message||x)}
},true);

/* ---- لوحة «سجل الجداول» في إعدادات الأدمن ---- */
function inject(el){
  if($('x-hs'))return;
  const b=document.createElement('div');b.id='x-hs';b.className='stack';el.appendChild(b);
  const opts=()=>{const have=new Set(months.map(x=>x.m)),t=new Date(),fut=[];for(let i=0;i<=5;i++){const d=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+i,1)),m=d.toISOString().slice(0,7);if(!have.has(m))fut.push(m)}return '<option value="all">كل السجل</option>'+months.map(x=>`<option value="${E(x.m)}">${E(x.m)} (${ar(x.n)})</option>`).concat(fut.map(m=>`<option value="${m}">${m} (متوقّع)</option>`)).join('')};
  b.innerHTML=`<hr style="border:0;border-top:1px solid var(--line);width:100%"><h2>📚 سجل الجداول</h2>
   <p class="muted">كل أسبوع بيتحفظ بالأسماء قبل ما الخدمة تتجدد، فتقدر تنزّل أو تنسخ أي شهر قديم. الشهور الجاية بتظهر بالأسابيع المتوقّعة، والأسابيع القديمة قبل التفعيل بتتسترجع من سجل الحضور. اختار شهر، أو حدد من تاريخ لتاريخ (لو ملأتهم بيتقدّموا على الشهر).</p>
   <label>الشهر<select id="hs-m">${opts()}</select></label>
   <div class="two-col"><label>من تاريخ<input type="date" id="hs-f"></label><label>لحد تاريخ<input type="date" id="hs-t"></label></div>
   <div class="row-btns"><button class="btn" id="hs-v" type="button">👁 عرض</button><button class="btn" id="hs-x" type="button">⬇ Excel</button><button class="btn" id="hs-p" type="button">📄 PDF / طباعة</button><button class="btn" id="hs-c" type="button">📋 نسخ كنص</button></div>
   <p class="message" id="hs-g"></p><div id="hs-l" style="max-height:340px;overflow:auto"></div>
   <details><summary style="cursor:pointer">🧹 إدارة السجل</summary><div class="row-btns" style="margin-top:.6rem"><label>امسح الأقدم من (شهر)<input type="number" id="hs-n" min="3" value="24" style="width:90px"></label><button class="btn ghost" id="hs-d" type="button">مسح</button></div></details>`;
  const g=b.querySelector('#hs-g'),get=()=>rangeOf(b.querySelector('#hs-f').value,b.querySelector('#hs-t').value,b.querySelector('#hs-m').value);
  const run=async fn=>{g.textContent='جارٍ التجهيز…';try{const rg=get(),rows=await fetchRows(rg);if(!rows.length){g.textContent='مفيش جداول محفوظة للفترة دي.';b.querySelector('#hs-l').innerHTML='';return}await fn(rows,rg);}catch(x){g.textContent='تعذر: '+(x.message||x)}};
  const view=rows=>{b.querySelector('#hs-l').innerHTML=group(rows).map(x=>`<div class="x-it" style="display:block"><b>${E(dn(x.d))} ${E(dt(x.d))}</b>`+x.rows.map(r=>`<div class="muted" style="margin-top:4px">• <b>${E(r.title)}</b>${r.service_time?' — '+E(tm(r.service_time)):''}${r.location?' — '+E(r.location):''}: ${r.cancelled?'🚫 ملغاة':(nm(r)?E(nm(r)):'<i>'+(r.projected?'لسه ما اتحدد حد (متوقّع)':'مفيش مكلفين')+'</i>')}${r.source==='attendance'?' <small>(من سجل الحضور)</small>':''}</div>`).join('')+'</div>').join('');g.textContent=ar(rows.length)+' صف'};
  b.querySelector('#hs-v').onclick=()=>run(view);
  b.querySelector('#hs-m').onchange=()=>{b.querySelector('#hs-f').value='';b.querySelector('#hs-t').value='';run(view)};
  b.querySelector('#hs-x').onclick=()=>run((rows,rg)=>{dl('schedule-'+rg.label.replace(/\s+/g,'_')+'.csv',new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));g.textContent='تم ✅ — '+ar(rows.length)+' صف (ملف Excel/CSV)'});
  b.querySelector('#hs-p').onclick=()=>run((rows,rg)=>{printIt(rows,rg.label);g.textContent='اتفتحت صفحة الطباعة — اختار «حفظ كـ PDF»'});
  b.querySelector('#hs-c').onclick=()=>run(async(rows,rg)=>{const t=text(rows,rg.label);g.textContent=(await copy(t))?'اتنسخ ✅ — الصقه في واتساب أو أي مكان':'تعذر النسخ التلقائي'});
  b.querySelector('#hs-d').onclick=async()=>{const n=+b.querySelector('#hs-n').value;if(!(n>=3))return g.textContent='أقل مدة ٣ شهور.';if(!confirm('مسح كل الجداول المحفوظة الأقدم من '+n+' شهر؟ مش هترجع.'))return;
    const r=await db.rpc('history_purge',{p_months:n});g.textContent=r.error?r.error.message:'اتمسح '+ar(r.data||0)+' صف'};
  run(view);
}
async function tick(){
  if(!db||!currentUser||!isAdm())return;
  const s=$('x-set');
  if(!on()){const e=$('x-hs');if(e)e.remove();return}
  if(ok===null){ok=false;await loadMonths()}
  if(!ok){return}
  if(s&&s.offsetParent)inject(s);
}
setInterval(tick,2000);
})();

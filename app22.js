/* v22: البحث — تشغيل/إيقاف من إعدادات الأدمن + لما حد يدوّر على خدمة يظهرله مين نازل فيها (مع التاريخ والميعاد والمكان).
   الإعداد بيتخزن في app_settings['search'] = {on:true, names:true} (بنفس set_setting الموجودة). مفيش SQL جديد. */
(function(){
const E=escapeHtml,$=id=>document.getElementById(id);
const isAdm=()=>!!(currentProfile&&currentProfile.role==='admin');
let cfg={on:true,names:true},asg=[],loaded=false;
const lsG=()=>{try{return JSON.parse(localStorage.getItem('x-search')||'null')}catch{return null}};
const lsS=v=>{try{localStorage.setItem('x-search',JSON.stringify(v))}catch{}};
cfg=Object.assign(cfg,lsG()||{});
async function loadCfg(){if(!db||!currentUser)return;try{const r=await db.from('app_settings').select('value').eq('key','search').maybeSingle();if(r.data&&r.data.value){cfg=Object.assign({on:true,names:true},r.data.value);lsS(cfg)}loaded=true;sync()}catch{}}
const norm=s=>String(s||'').replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();
const BAD=['rejected','declined','cancelled','canceled','removed'];
async function loadAsg(){try{const r=await db.from('service_assignees').select('service_id,name,status');asg=(r.data||[]).filter(a=>a.name&&!BAD.includes(String(a.status||'').toLowerCase()))}catch{asg=[]}}
const sv=()=>(window.xAllSvc||servicesCache||[]);
const lbl=s=>`${dateText(s.service_date)}${s.service_time?' · '+t12(s.service_time):''}${s.location?' · '+s.location:''}`;
async function openSearch(){
  await loadAsg();
  const d=document.createElement('dialog');d.className='x-dlg';
  d.innerHTML='<div class="row-btns" style="align-items:center"><span style="font-size:20px">🔍</span><input id="q-i" placeholder="ابحث عن خدمة أو خادم…" style="flex:1" autocomplete="off"><button class="btn ghost" id="q-x" type="button">✕</button></div><div id="q-r" style="margin-top:10px"></div>';
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove());d.showModal();
  const inp=d.querySelector('#q-i'),res=d.querySelector('#q-r');d.querySelector('#q-x').onclick=()=>d.close();inp.focus();
  const namesOf=s=>[...new Set(asg.filter(a=>String(a.service_id)===String(s.id)).map(a=>a.name))];
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'});
  const run=()=>{const q=norm(inp.value.trim());if(!q){res.innerHTML='<p class="muted">اكتب اسم خدمة أو خادم.</p>';return}
    const S=sv();
    const found=S.filter(s=>norm(s.title).includes(q)||norm(s.location).includes(q)).sort((a,b)=>{const fa=String(a.service_date)>=today,fb=String(b.service_date)>=today;return fa===fb?String(a.service_date).localeCompare(String(b.service_date))*(fa?1:-1):fa?-1:1}).slice(0,25);
    const by={};asg.forEach(a=>{if(norm(a.name).includes(q)){const s=S.find(s=>String(s.id)===String(a.service_id));if(s)(by[a.name]=by[a.name]||[]).push(s)}});
    const ppl=Object.keys(by);
    res.innerHTML=(ppl.length?'<div class="muted" style="font-size:13px">خدام</div>'+ppl.map(n=>`<div class="x-it" style="display:block">👤 <b>${E(n)}</b>${by[n].map(s=>`<div class="muted">${E(s.title)} · ${E(lbl(s))}</div>`).join('')}</div>`).join(''):'')+
     (found.length?'<div class="muted" style="font-size:13px;margin-top:6px">خدمات</div>'+found.map(s=>{const n=namesOf(s);return `<div class="x-it" style="display:block">📋 <b>${E(s.title)}</b><div class="muted">${E(lbl(s))}</div>`+(cfg.names?`<div style="margin-top:4px">${n.length?n.map(x=>`<span class="chip">👤 ${E(x)}</span>`).join(''):'<span class="muted">مفيش حد نازل فيها لسه</span>'}</div>`:'')+'</div>'}).join(''):'')||'<p class="muted">مفيش نتايج.</p>'};
  inp.oninput=run;run();
}
// التقاط الضغط على 🔍 قبل الكود القديم
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#x-sbtn');if(!b)return;e.stopImmediatePropagation();e.preventDefault();if(cfg.on)openSearch()},true);
function sync(){const b=$('x-sbtn');if(b)b.style.display=cfg.on?'':'none'}
async function injectSet(el){
  if(!isAdm()||el.querySelector('#x-srs'))return;
  const box=document.createElement('div');box.id='x-srs';box.className='stack';el.appendChild(box);
  box.innerHTML=`<hr style="border:0;border-top:1px solid var(--line);width:100%"><h2>🔍 البحث</h2><p class="muted">تقدر تقفله خالص أو تخفي أسماء المكلّفين من نتايجه.</p>
   <label class="chk"><input type="checkbox" id="sr-on" ${cfg.on?'checked':''}> تشغيل البحث (زرار 🔍 فوق)</label>
   <label class="chk"><input type="checkbox" id="sr-n" ${cfg.names?'checked':''}> لما حد يدوّر على خدمة يظهرله مين نازل فيها</label>
   <div class="row-btns"><button class="btn primary" id="sr-s" type="button">حفظ</button></div><p class="message" id="sr-m"></p>`;
  box.querySelector('#sr-s').onclick=async()=>{const v={on:box.querySelector('#sr-on').checked,names:box.querySelector('#sr-n').checked},m=box.querySelector('#sr-m');
    const x=await db.rpc('set_setting',{p_key:'search',p_value:v});if(x.error){m.textContent=x.error.message;return}cfg=v;lsS(v);sync();m.textContent='تم الحفظ ✅'};
}
setInterval(()=>{sync();if(isAdm()){const s=$('x-set');if(s&&s.offsetParent)injectSet(s)}},900);
setInterval(()=>{if(currentUser)loadCfg()},120000);
const w=setInterval(()=>{if(currentUser){clearInterval(w);loadCfg()}},700);
})();

/* الخدمات اللي فاتت (محفوظة تلقائيًا) تحت التقويم الشهري — محتاج migration34 */
(function(){
const $=id=>document.getElementById(id),E=escapeHtml;
let ym=null,box=null,busy=false;
async function load(){
  const m=$('xh-m').value;if(!m)return;const a=m+'-01',n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),1)).toISOString().slice(0,10);
  const r=await db.from('service_staff_log').select('title,service_date,name').gte('service_date',a).lt('service_date',n).order('service_date');
  if(r.error){$('xh-l').innerHTML='<p class="muted">شغّل migration34 في Supabase.</p>';return}
  const g={};(r.data||[]).forEach(x=>{const k=x.service_date+'|'+x.title;(g[k]=g[k]||[]).push(x.name)});
  $('xh-l').innerHTML=Object.keys(g).map(k=>{const[d,t]=k.split('|');return `<div class="request-item"><b>${E(t)}</b> <span class="muted">${E(new Date(d+'T12:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'}))}</span><div>${E(g[k].join('، '))}</div></div>`}).join('')||'<p class="muted">مفيش خدمات محفوظة في الشهر ده.</p>'}
const AR={present:'حاضر',late:'متأخر',absent:'غايب'};
/* الحضور والغياب: خدام الأيام اللي فاتت (اللي اتشالوا من الجدول) بيفضلوا يتسجّل لهم حضور */
async function att(){
  const box=$('at-body'),di=$('at-date');if(!box||!di||!di.value)return;const d=di.value,key=d+':'+(box.dataset.n||0);
  if(box.dataset.hx===key||box.dataset.hxb)return;box.dataset.hxb='1';
  try{
    const [h,t,ds]=await Promise.all([db.from('service_staff_log').select('service_id,title,name,user_id').eq('service_date',d).not('user_id','is',null),db.from('attendance').select('service_id,user_id,status').eq('service_date',d),db.from('service_staff_log').select('service_date').order('service_date',{ascending:false}).limit(60)]);
    if(h.error||!$('at-body')||$('at-date').value!==d)return;
    const st={};(t.data||[]).forEach(x=>st[x.service_id+'|'+x.user_id]=x.status);
    const have=new Set([...box.querySelectorAll('[data-m][data-s]')].map(b=>b.dataset.s+'|'+b.dataset.u)),g={};
    (h.data||[]).filter(x=>!have.has(x.service_id+'|'+x.user_id)).forEach(x=>(g[x.service_id]=g[x.service_id]||{t:x.title,p:[]}).p.push(x));
    const dates=[...new Set((ds.data||[]).map(x=>x.service_date))].slice(0,4),bar=box.querySelector('.row-btns[data-hd]')||box.querySelector('.row-btns');
    if(bar&&!bar.dataset.hd){bar.dataset.hd='1';dates.filter(x=>!bar.querySelector(`[data-d="${x}"]`)).forEach(x=>{const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=x.slice(8)+'/'+x.slice(5,7)+' 🗂';b.onclick=()=>{di.value=x;di.dispatchEvent(new Event('change'))};bar.append(b)})}
    Object.entries(g).forEach(([sid,o])=>{const a=document.createElement('article');a.className='request-item stack';
      a.innerHTML=`<b>${E(o.t)}</b> <span class="muted">(من السجل المحفوظ)</span>`+o.p.map(x=>{const s=st[sid+'|'+x.user_id];return `<div class="row-btns" style="align-items:center;justify-content:space-between"><span>${E(x.name||'—')}${s?` <span class="status">${AR[s]}</span>`:''}</span><span class="row-btns">${['present','late','absent'].map(k=>`<button class="btn ${s===k?'primary':'ghost'}" data-hm="${k}" data-s="${E(sid)}" data-u="${x.user_id}" type="button">${AR[k]}</button>`).join('')}${s?`<button class="btn ghost" data-hm="clear" data-s="${E(sid)}" data-u="${x.user_id}" type="button">↩</button>`:''}</span></div>`}).join('');
      a.querySelectorAll('[data-hm]').forEach(b=>b.onclick=async()=>{b.disabled=true;const r=await db.rpc('attendance_mark',{p_service_id:b.dataset.s,p_date:d,p_user:b.dataset.u,p_status:b.dataset.hm==='clear'?null:b.dataset.hm});if(r.error){b.disabled=false;return alert(r.error.message)}window.xLoadAtt()});
      box.append(a)});
    box.dataset.hx=key;
  }finally{box.dataset.hxb=''}}
function tick(){
  if(!db||!currentUser||busy)return;
  if(!currentProfile||currentProfile.role!=='admin'){$('x-hist')?.remove();return}
  att();const cal=$('x-cal');
  if(cal&&!$('x-hist')){box=document.createElement('section');box.id='x-hist';box.className='panel pad stack';box.dataset.v='calendar';
    const now=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'}).slice(0,7);
    box.innerHTML=`<h2>🗂 الخدمات اللي فاتت</h2><p class="muted">بتتحفظ تلقائيًا بعد انتهاء اليوم.</p><input type="month" id="xh-m" value="${now}"><div id="xh-l" class="stack"></div>`;
    cal.after(box);$('xh-m').onchange=load;load()}
  if($('x-hist'))$('x-hist').style.display=(sessionStorage.getItem('xview')||'home')==='calendar'?'':'none'}
setInterval(tick,700);
})();

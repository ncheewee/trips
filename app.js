const $=s=>document.querySelector(s),app=$('#app'),P=new URLSearchParams(location.search);
const SHARE=P.get('view')==='share',LS='trips.local.v1',OWN='trips.owner.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._);t._=setTimeout(()=>t.classList.remove('on'),1600)};
const ICON={plan:'🗺️','hotel-checkin':'🛎','hotel-checkout':'🧳',flight:'✈️',event:'🎟',place:'📍',train:'🚄',food:'🍜'};
const theme=localStorage.getItem('theme');if(theme)document.documentElement.dataset.theme=theme;
let DATA={trips:[]};
function hue(str){let h=0;for(const c of str)h=(h*31+c.charCodeAt(0))>>>0;return h%360}
function themeOf(t){if(t.theme)return t.theme;const h=hue(t.id||t.title);return{accent:`hsl(${h} 85% 66%)`,accent2:`hsl(${(h+50)%360} 60% 38%)`,tint:`hsl(${(h+50)%360} 55% 22%)`,chip:`hsl(${h} 90% 88%)`}}
const imgOf=(t,s)=>`${t.image||'img/travel'}-${s}.webp`;
const bgOf=(t,s)=>{const th=themeOf(t);return `linear-gradient(180deg,rgba(0,0,0,.05) 0%,color-mix(in srgb,${th.tint} 55%,transparent) 55%,color-mix(in srgb,${th.tint} 92%,black) 100%),linear-gradient(135deg,color-mix(in srgb,${th.accent} 35%,transparent),transparent 60%),url('${imgOf(t,s)}') center/cover`};
function applyTheme(t){const r=document.documentElement.style;if(!t){['--acc','--acc2','--chip','--tint'].forEach(k=>r.removeProperty(k));return}const th=themeOf(t);r.setProperty('--acc',th.accent);r.setProperty('--acc2',th.accent2);r.setProperty('--chip',th.chip);r.setProperty('--tint',th.tint)}
const local=()=>JSON.parse(localStorage.getItem(LS)||'{}');const saveLocal=o=>localStorage.setItem(LS,JSON.stringify(o));
const PRIV='trips.private.v1';const priv=()=>{if(SHARE)return{};try{return(JSON.parse(localStorage.getItem(PRIV)||'{}').items)||{}}catch(e){return{}}};
const owner=()=>JSON.parse(localStorage.getItem(OWN)||'{}');
function merged(){const l=local();return DATA.trips.map(t=>({...t,items:[...t.items,...(l[t.id]||[])]}))}
const dayKey=(iso,tz)=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
const fmtDay=(k)=>{const d=new Date(k+'T12:00:00Z');return{w:d.toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'}),d:d.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})}};
const fmtTime=(iso,tz)=>new Date(iso).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:tz})+' '+(({'Asia/Tokyo':'JST','Asia/Seoul':'KST','Asia/Singapore':'SGT'}[tz]||''));
function rel(t){const today=dayKey(new Date().toISOString(),t.timezone);const d=(a,b)=>Math.round((new Date(a)-new Date(b))/864e5);
 if(today<t.start){const n=d(t.start,today);return n===1?'Tomorrow':`In ${n} days`}if(today>t.end){return 'Completed'}return `Day ${d(today,t.start)+1} of ${d(t.end,t.start)+1}`}
const range=t=>{const a=fmtDay(t.start),b=fmtDay(t.end);return `${a.w.slice(0,3)} ${a.d} – ${b.w.slice(0,3)} ${b.d}`};
function home(){applyTheme(null);const ts=merged(),today=new Date().toISOString().slice(0,10);
 const up=ts.filter(t=>t.end>=today).sort((a,b)=>a.start.localeCompare(b.start)),past=ts.filter(t=>t.end<today).sort((a,b)=>b.start.localeCompare(a.start));
 const card=(t,p)=>`<a class="trip ${p?'past':''}" href="?trip=${t.id}" style="background:${bgOf(t,'card')};--acc:${themeOf(t).accent}"><span class="em">${t.emoji||'✈️'}</span><div class="t">${esc(t.title)}</div><div class="d">${esc(t.destination)} · ${range(t)}</div><span class="pill">${rel(t)}</span></a>`;
 app.innerHTML=`<header><h1 class="logo">Tripie<span class="plane" aria-hidden="true">✈️</span></h1><div class="row">${SHARE?'':'<button class="btn pri" id="scan">📥 Check inbox</button>'}<button class="btn pri" id="installApp" hidden>⤓ Install app</button><button class="btn" id="inst" aria-label="Install help">?</button>${SHARE?'':'<button class="btn" id="pm" aria-label="Private details">🔑</button>'}<button class="btn" id="th">◐</button></div></header><div id="scanst" class="sharebar"></div>
 ${up.length?'<h2>Upcoming</h2>'+up.map(t=>card(t)).join(''):'<p class="sharebar">No upcoming trips.</p>'}${past.length?'<h2>Past</h2>'+past.map(t=>card(t,1)).join(''):''}`;
 $('#th').onclick=toggleTheme;$('#pm')&&($('#pm').onclick=privMenu);$('#scan')&&($('#scan').onclick=scan);$('#inst').onclick=installHelp;syncInstall();$('#installApp').onclick=doInstall;if(SCAN.msg)$('#scanst').textContent=SCAN.msg}
function toggleTheme(){const cur=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');const n=cur==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('theme',n)}
const OPEN=new Set(),sid=s=>String(s).replace(/[^\w-]/g,'_');
const chevH='<span class="chev" aria-hidden="true"></span>';
function photosHTML(it){const ph=it.photos||[];if(!ph.length)return '';
 const cr=[...new Map(ph.filter(p=>p.credit).map(p=>[p.credit,p])).values()].map(p=>p.creditUrl?'<a target="_blank" rel="noopener" href="'+esc(p.creditUrl)+'">'+esc(p.credit)+'</a>':esc(p.credit));
 return '<div class="ph'+(ph.length>1?' strip':'')+'">'+ph.map(p=>'<img src="'+esc(p.src)+'" alt="'+esc(p.alt||it.title)+'" loading="lazy" decoding="async" data-zoom>').join('')+'</div>'+(cr.length?'<div class="pc">📷 '+cr.join(' · ')+'</div>':'')}
function accHTML(id,cls,dot,hd,body){const o=OPEN.has(id),k=sid(id);
 return '<div class="item acc '+cls+(o?' open':'')+'" data-acc="'+esc(id)+'"><span class="dot">'+dot+'</span><div class="ah" role="button" tabindex="0" aria-expanded="'+o+'" aria-controls="ab-'+k+'">'+hd+chevH+'</div><div class="ab" id="ab-'+k+'"><div class="abi"'+(o?'':' inert')+'><div class="abb">'+body+'</div></div></div></div>'}
function itemHTML(it,t){const tz=it.tz||t.timezone,o=SHARE?{}:(owner()[it.id]||{});
 const rows=[];const pv=priv()[it.id]||{};
 if(!SHARE){Object.entries(pv).forEach(([k,v])=>rows.push([k,v,1]));if(it.confirmation)rows.unshift(['Confirmation',it.confirmation,1])}
 (it.card||[]).forEach(([k,v])=>rows.push([k,v]));
 if(it.address)rows.push(['Address',it.address,0,'map']);
 if(it.phone&&!SHARE)rows.push(['Phone',it.phoneDisplay||it.phone,0,'tel',it.phone]);
 const row=([k,v,p,kind,raw])=>'<div class="cr'+(p?' pv':'')+'"><span class="ck">'+(p?'🔒 ':'')+esc(k)+'</span><span class="cv">'+(kind==='map'?'<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v)+'">'+esc(v)+'</a>':kind==='tel'?'<a href="tel:'+esc(raw)+'">'+esc(v)+'</a>':esc(v))+'</span><button class="cp" type="button" data-copy="'+esc(v)+'" aria-label="Copy '+esc(k)+'">Copy</button></div>';
 const ph=it.photos||[],th=ph[0]?'<img class="th" src="'+esc(ph[0].src)+'" alt="" width="46" height="46" decoding="async">':'';
 const hd=th+'<div class="hm"><div class="tm">'+(it.plan?'<span class="ptag">Plan</span>':'')+(it.allTrip?'Throughout the trip':fmtTime(it.start,tz))+(it.provider&&!SHARE?' · '+esc(it.provider):'')+'</div><div class="ti">'+esc(it.title)+'</div></div>';
 const body=photosHTML(it)+(it.subtitle?'<div class="su">'+esc(it.subtitle)+'</div>':'')
  +(rows.length?'<div class="ccard">'+rows.map(row).join('')+'</div>':'')
  +((it.links||[]).length?'<div class="lks">'+it.links.map(l=>'<a class="btn sm" target="_blank" rel="noopener" href="'+esc(l.url)+'">'+esc(l.label)+' ↗</a>').join('')+'</div>':'')
  +(it.note?'<div class="su" style="margin-top:8px">'+esc(it.note)+'</div>':'')+(o.notes?'<div class="su">🔒 '+esc(o.notes)+'</div>':'')
  +(!SHARE&&it._local?'<button class="btn" data-del="'+it.id+'" style="margin-top:8px">Remove</button>':'');
 return accHTML(it.id,(it.allTrip?'all':'')+(it.plan?' plan':''),it.icon||ICON[it.type]||'•',hd,body)}
function trip(id){const t=merged().find(x=>x.id===id);if(!t){app.innerHTML='<p>Trip not found. <a href="./">Home</a></p>';return}
 applyTheme(t);const groups={},all=[];t.items.forEach(i=>{if(i.allTrip||!i.start)return all.push(i);const k=dayKey(i.start,i.tz||t.timezone);(groups[k]=groups[k]||[]).push(i)});
 const days=[];for(let d=new Date(t.start+'T00:00:00Z');d<=new Date(t.end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1))days.push(d.toISOString().slice(0,10));
 Object.keys(groups).forEach(k=>{if(!days.includes(k))days.push(k)});days.sort();
 const today=dayKey(new Date().toISOString(),t.timezone);const S=sugSections(t,days);const hm=i=>new Date(i.start).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:i.tz||t.timezone});
 app.innerHTML=`<header>${SHARE?'<span></span>':'<a class="btn" href="./">‹ Tripie</a>'}<div class="row"><button class="btn" id="ics">📅 Calendar</button><button class="btn" id="sh">↗ Share</button></div></header>
 <div class="hero" style="background:${bgOf(t,'hero')}"><div style="font-size:40px">${t.emoji||''}</div><div class="t">${esc(t.title)}</div><div>${esc(t.destination)} · ${range(t)}</div><span class="pill">${rel(t)}</span></div>
 ${SHARE?'<div class="sharebar">Shared via Tripie · bookings read-only · add ideas &amp; 👍</div>':''}
 ${trayHTML(S)}<div class="xrow"><button type="button" class="xall" id="xall">Expand all</button></div>
 ${all.length?`<div class="day"><div class="dh"><b>Key places</b></div>${all.map(i=>itemHTML(i,t)).join('')}</div>`:''}
 ${days.map(k=>{const f=fmtDay(k),its=(groups[k]||[]).sort((a,b)=>a.start.localeCompare(b.start)),ents=[...its.map(i=>[hm(i),itemHTML(i,t)]),...S.plans(k).map(s=>[s.time_of_day?TOD[s.time_of_day][2]:'23:59',planHTML(s)])].sort((a,b)=>a[0].localeCompare(b[0])),ids=S.ideas(k);return `<div class="day ${k===today?'today':''}" ${k===today?'id="now"':''}><div class="dh"><b>${f.w}</b><span>${f.d}</span><button type="button" class="sg" data-suggest="${k}">＋ Suggest</button></div>${ents.length?ents.map(e=>e[1]).join(''):(ids.length?'':'<div class="item" style="opacity:.55"><span class="dot">·</span><div class="su">Free day</div></div>')}${ids.map(ideaHTML).join('')}</div>`}).join('')}
 ${SHARE?'':packHTML(t)}${SHARE?'':`<div class="row" style="margin-top:24px"><button class="btn" id="add">＋ Add item</button><button class="btn" id="exp">⇩ Export JSON</button></div><div id="form"></div>`}`;
 if(!window._scrolled){window._scrolled=1;$('#now')?.scrollIntoView({behavior:'smooth',block:'start'})}
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const l=local();l[t.id]=(l[t.id]||[]).filter(i=>i.id!==b.dataset.del);saveLocal(l);trip(id)});
 syncAll();
 $('#sh').onclick=async()=>{const url=location.origin+location.pathname+`?trip=${t.id}&view=share`;if(navigator.share){try{await navigator.share({title:t.title,text:`My itinerary: ${t.title}`,url})}catch(e){}}else{await navigator.clipboard.writeText(url);toast('Share link copied')}};
 $('#ics').onclick=()=>ics(t);if(!SHARE)bindPack(t);
 if(!SHARE){$('#add').onclick=()=>form(t);$('#exp').onclick=()=>{const l=local();const out={trips:DATA.trips.map(x=>({...x,items:[...x.items,...(l[x.id]||[]).map(({_local,...r})=>r)]}))};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));a.download='trips.json';a.click()}}}
function form(t){$('#form').innerHTML=`<form id="f"><label>Type<select name="type"><option value="event">Event</option><option value="flight">Flight</option><option value="hotel-checkin">Hotel check-in</option><option value="hotel-checkout">Hotel check-out</option><option value="train">Train</option><option value="food">Food</option><option value="place">Place</option><option value="plan">Plan</option></select></label>
 <label>Title<input name="title" required></label><label>Details<input name="subtitle"></label><label>Date & time (${t.timezone})<input type="datetime-local" name="dt" required></label>
 <label>Address<input name="address"></label><label>Phone<input name="phone"></label><label>Confirmation #<input name="confirmation"></label>
 <label>🔒 Private notes (this device only — PINs etc.)<textarea name="notes"></textarea></label><button class="btn pri">Save</button></form>`;
 $('#f').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const off=t.timezone==='Asia/Singapore'?'+08:00':'+09:00';
  const it={id:'l'+Date.now(),_local:true,type:f.type,title:f.title,subtitle:f.subtitle,start:f.dt+':00'+off,tz:t.timezone,address:f.address,phone:f.phone,confirmation:f.confirmation};
  Object.keys(it).forEach(k=>it[k]===''&&delete it[k]);const l=local();(l[t.id]=l[t.id]||[]).push(it);saveLocal(l);
  if(f.notes){const o=owner();o[it.id]={notes:f.notes};localStorage.setItem(OWN,JSON.stringify(o))}toast('Saved');trip(t.id)}}
function ics(t){const s=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');const e=x=>String(x||'').replace(/[,;\\]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const ev=t.items.filter(i=>i.start&&!i.allTrip).map(i=>['BEGIN:VEVENT',`UID:${i.id}@trips`,`DTSTAMP:${s(Date.now())}`,`DTSTART:${s(i.start)}`,`DTEND:${s(i.end||new Date(i.start).getTime()+36e5)}`,`SUMMARY:${e(i.title)}`,i.address?`LOCATION:${e(i.address)}`:'',`DESCRIPTION:${e([i.subtitle,SHARE?'':i.confirmation&&'Conf '+i.confirmation].filter(Boolean).join('\n'))}`,'END:VEVENT'].filter(Boolean).join('\r\n'));
 const all=['BEGIN:VEVENT',`UID:${t.id}@trips`,`DTSTAMP:${s(Date.now())}`,`DTSTART;VALUE=DATE:${t.start.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${(()=>{const d=new Date(t.end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10).replace(/-/g,'')})()}`,`SUMMARY:${e(t.title)}`,'END:VEVENT'].join('\r\n');
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tripie//EN',all,...ev,'END:VCALENDAR'].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download=t.id+'.ics';a.click()}
async function boot(){try{DATA=await (await fetch('data/trips.json',{cache:'no-cache'})).json()}catch(e){}
 const id=P.get('trip');id?trip(id):home();refreshPriv();sugStart();if('serviceWorker'in navigator)navigator.serviceWorker.register('/trips/sw.js',{scope:'/trips/'}).catch(()=>navigator.serviceWorker.register('sw.js'))}
boot();

const SCAN={msg:''};
const MAILTO='mailto:cheewee-bot+trips@mail.grokbot.com?subject='+encodeURIComponent('Check inbox')+'&body='+encodeURIComponent('Scan my Gmail for new bookings since the last scan.');
const setSt=m=>{SCAN.msg=m;const el=$('#scanst');if(el)el.textContent=m};
function scan(){location.href=MAILTO;setSt('Tap Send in your email app. Your trip updates within a few minutes.');poll()}
async function poll(){const base=JSON.stringify(DATA);let n=0;const t=setInterval(async()=>{n++;
 try{const nd=await (await fetch('data/trips.json?t='+Date.now(),{cache:'no-store'})).json();if(JSON.stringify(nd)!==base){DATA=nd;clearInterval(t);setSt('New bookings added ✓');const id=P.get('trip');id?trip(id):home();return}}catch(e){}
 if(n>=15){clearInterval(t);setSt('No new bookings yet — check back later')}},20000)}

function copyNow(v,b){let ok=true;try{const p=navigator.clipboard&&navigator.clipboard.writeText(v);if(!p)throw 0;p.catch(()=>fallbackCopy(v))}catch(e){ok=fallbackCopy(v)}
 if(b){b.classList.add('done');b.textContent='Copied ✓';clearTimeout(b._t);b._t=setTimeout(()=>{b.classList.remove('done');b.textContent='Copy'},1500)}toast('Copied')}
function fallbackCopy(v){const ta=document.createElement('textarea');ta.value=v;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();let r=false;try{r=document.execCommand('copy')}catch(e){}ta.remove();return r}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-copy]');if(!b)return;e.preventDefault();copyNow(b.dataset.copy,b)});
const PASS='trips.pass.v1',b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function decryptPriv(pass){const e=await (await fetch('data/private.enc.json?t='+Date.now(),{cache:'no-store'})).json();
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(e.salt),iterations:e.iter},base,{name:'AES-GCM',length:256},false,['decrypt']);
 const j=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(e.iv)},key,b64(e.ct))));if(!j||typeof j.items!=='object')throw 0;return j}
async function refreshPriv(){if(SHARE)return;const pw=localStorage.getItem(PASS);if(!pw)return;try{const j=await decryptPriv(pw);const cur=localStorage.getItem(PRIV);const n=JSON.stringify(j);if(cur!==n){localStorage.setItem(PRIV,n);rerender()}}catch(e){}}
function privMenu(){const el=document.createElement('div');el.className='sheet';const n=Object.keys(priv()).length,on=!!localStorage.getItem(PASS);
 el.innerHTML=`<form id="pu"><b>Private details</b><div class="su">${on?'Unlocked on this device'+(n?' ('+n+' bookings).':'.'):'Enter your passcode once on this device to show confirmation numbers and PINs.'}</div>
 ${on?'':'<label>Passcode<input name="pw" type="password" autocomplete="current-password" required></label>'}
 <div class="row">${on?'':'<button class="btn pri">Unlock</button>'}${n||on?'<button class="btn" type="button" id="pc">Lock &amp; clear</button>':''}<button class="btn" type="button" id="px">Close</button></div></form>
 <details><summary class="su">Import a file instead</summary><form id="pf"><label>Paste JSON<textarea name="j" rows="4" placeholder='{"version":1,"items":{...}}'></textarea></label>
 <label>…or open a file<input type="file" name="f" accept="application/json,.json"></label><div class="row"><button class="btn">Import</button></div></form></details>`;
 document.body.appendChild(el);const close=()=>el.remove();el.onclick=e=>{if(e.target===el)close()};el.querySelector('#px').onclick=close;
 el.querySelector('#pc')&&(el.querySelector('#pc').onclick=()=>{localStorage.removeItem(PRIV);localStorage.removeItem(PASS);close();toast('Private details locked');rerender()});
 el.querySelector('#pu').onsubmit=async e=>{e.preventDefault();const pw=new FormData(e.target).get('pw');if(!pw)return;
  try{const j=await decryptPriv(pw);localStorage.setItem(PASS,pw);localStorage.setItem(PRIV,JSON.stringify(j));close();toast('Unlocked '+Object.keys(j.items).length+' bookings');rerender()}catch(_){toast('Wrong passcode')}};
 el.querySelector('#pf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);let txt=fd.get('j');const f=fd.get('f');if(f&&f.size)txt=await f.text();
  try{const j=JSON.parse(txt);if(!j||typeof j.items!=='object')throw 0;localStorage.setItem(PRIV,JSON.stringify(j));close();toast('Imported '+Object.keys(j.items).length+' bookings');rerender()}catch(_){toast('Not valid private-details JSON')}}}
const PK='trips.pack.v1';const packAll=()=>{try{return JSON.parse(localStorage.getItem(PK)||'{}')}catch(e){return{}}};
const packOf=id=>{const a=packAll();return Object.assign({ticks:{},added:[],removed:[]},a[id]||{})};
const savePack=(id,p)=>{const a=packAll();a[id]=p;localStorage.setItem(PK,JSON.stringify(a))};
function packSections(t){const p=packOf(t.id),secs=(t.packing||[]).map(s=>({section:s.section,items:s.items.filter(i=>!p.removed.includes(i.id))}));
 p.added.forEach(i=>{let s=secs.find(x=>x.section===i.section);if(!s)secs.push(s={section:i.section,items:[]});s.items.push(i)});return{p,secs}}
function packHTML(t){const{p,secs}=packSections(t);const all=secs.flatMap(s=>s.items),done=all.filter(i=>p.ticks[i.id]).length;
 return `<div class="day pack" id="pack"><div class="dh"><b>🧳 Packing</b><span id="pkc">${done}/${all.length}</span></div>
 ${secs.map(s=>`<div class="pks"><div class="pkh">${esc(s.section)}</div>${s.items.map(i=>`<label class="pki${p.ticks[i.id]?' on':''}"><input type="checkbox" data-pk="${esc(i.id)}" ${p.ticks[i.id]?'checked':''}><span>${esc(i.text)}</span><button type="button" class="pkx" data-pkx="${esc(i.id)}" aria-label="Remove">×</button></label>`).join('')}</div>`).join('')}
 <form class="pkadd" id="pkf"><select name="s">${[...new Set([...secs.map(s=>s.section),'Other'])].map(x=>`<option>${esc(x)}</option>`).join('')}</select><input name="x" placeholder="Add item" required><button class="btn pri">Add</button></form></div>`}
function bindPack(t){const box=$('#pack');if(!box)return;
 box.addEventListener('change',e=>{const c=e.target.closest('[data-pk]');if(!c)return;const p=packOf(t.id);if(c.checked)p.ticks[c.dataset.pk]=1;else delete p.ticks[c.dataset.pk];savePack(t.id,p);c.parentElement.classList.toggle('on',c.checked);
  const{secs}=packSections(t);const all=secs.flatMap(s=>s.items);$('#pkc').textContent=all.filter(i=>p.ticks[i.id]).length+'/'+all.length});
 box.addEventListener('click',e=>{const x=e.target.closest('[data-pkx]');if(!x)return;e.preventDefault();const id=x.dataset.pkx,p=packOf(t.id);
  if(p.added.some(i=>i.id===id))p.added=p.added.filter(i=>i.id!==id);else p.removed.push(id);delete p.ticks[id];savePack(t.id,p);box.outerHTML=packHTML(t);bindPack(t)});
 $('#pkf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),p=packOf(t.id);p.added.push({id:'u'+Date.now(),section:f.get('s'),text:String(f.get('x')).trim()});savePack(t.id,p);box.outerHTML=packHTML(t);bindPack(t);$('#pkf [name=x]').focus()}}
function rerender(){const id=P.get('trip');id?trip(id):home()}
let deferredInstall=null,appInstalled=false;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function syncInstall(){const b=document.getElementById('installApp'),h=document.getElementById('inst');const sa=isStandalone()||appInstalled;if(b)b.hidden=!deferredInstall||sa;if(h)h.hidden=sa}
async function doInstall(){if(!deferredInstall)return;const p=deferredInstall;deferredInstall=null;p.prompt();try{await p.userChoice}catch{}syncInstall()}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;syncInstall()});
addEventListener('appinstalled',()=>{appInstalled=true;deferredInstall=null;syncInstall()});
matchMedia('(display-mode: standalone)').addEventListener?.('change',syncInstall);
function installHelp(){const el=document.createElement('div');el.className='sheet';
 const ua=navigator.userAgent,android=/Android/i.test(ua),ios=/iPhone|iPad/i.test(ua),mac=/Macintosh/.test(ua)&&!/Chrome/.test(ua);
 const steps=[['Android · Chrome (Pixel)',`<ol><li>Tap <b>⋮</b> (top right) → <b>Install app</b> (or <b>Add to home screen</b> → <b>Install</b>).</li><li>If Chrome says it's already installed or shows <b>Open in app</b>, an old copy is on your phone: long-press the old <b>Trips</b>, <b>Tripie</b> (or <b>2048</b>) icon → <b>App info</b> → <b>Uninstall</b>.</li><li>Then Chrome → <b>Settings</b> → <b>Site settings</b> → <b>All sites</b> → <b>ncheewee.github.io</b> → <b>Clear &amp; reset</b>, reopen this page and install again.</li></ol>`,android],
 ['iPhone · Safari','<ol><li>Tap <b>Share</b> → <b>Add to Home Screen</b> → <b>Add</b>.</li></ol>',ios],
 ['Mac · Safari','<ol><li><b>File</b> → <b>Add to Dock…</b></li></ol>',mac],
 ['Chrome · desktop','<ol><li>Click the install icon in the address bar, or <b>⋮</b> → <b>Cast, save and share</b> → <b>Install page as app…</b></li></ol>',false]];
 steps.sort((a,b)=>(b[2]?1:0)-(a[2]?1:0));
 el.innerHTML=`<form><b>Install Tripie</b>${deferredInstall?'<button class="btn pri" type="button" id="ip">Install now</button>':''}${steps.map(([h,b])=>`<div><div class="ti">${h}</div><div class="su">${b}</div></div>`).join('')}<button class="btn" type="button" id="ix">Close</button></form>`;
 document.body.appendChild(el);el.onclick=e=>{if(e.target===el)el.remove()};el.querySelector('#ix').onclick=()=>el.remove();
 el.querySelector('#ip')&&(el.querySelector('#ip').onclick=async()=>{deferredInstall.prompt();await deferredInstall.userChoice.catch(()=>{});deferredInstall=null;el.remove()})}

/* ---- Family ideas & votes (Supabase, publishable key only) ---- */
const SB='https://udajruwgcbshupsvoocn.supabase.co/rest/v1',SBK='sb_publishable_8XaJxJGZPLXfbfUGH68E9Q_yWyQzcN2',NAME='tripie.name.v1';
const SUG={};let pendingRefresh=false,sugTimer=null;
const sugKey=id=>'tripie.sug.'+id;
const sugOf=id=>SUG[id]||(SUG[id]=(()=>{try{return JSON.parse(localStorage.getItem(sugKey(id))||'[]')}catch(e){return[]}})());
const saveSug=id=>{try{localStorage.setItem(sugKey(id),JSON.stringify(sugOf(id)))}catch(e){}};
const myName=()=>localStorage.getItem(NAME)||'';
const TOD={morning:['🌅','Morning','09:00'],afternoon:['☀️','Afternoon','13:30'],evening:['🌙','Evening','18:30']};
const votesOf=s=>(s.tripie_votes||[]).map(v=>v.voter);
const byVotes=(a,b)=>votesOf(b).length-votesOf(a).length||String(a.created_at).localeCompare(String(b.created_at));
function tripDays(t){const d=[];for(let x=new Date(t.start+'T00:00:00Z');x<=new Date(t.end+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+1))d.push(x.toISOString().slice(0,10));return d}
const curTrip=()=>merged().find(x=>x.id===P.get('trip'));
async function sb(path,opt={}){const r=await fetch(SB+path,{...opt,cache:'no-store',headers:{apikey:SBK,'Content-Type':'application/json',Prefer:'return=representation',...(opt.headers||{})}});
 if(!r.ok)throw new Error(r.status+' '+await r.text());return r.status===204?null:r.json()}
async function loadSug(id,manual){if(!id)return;try{const rows=await sb('/tripie_suggestions?trip_id=eq.'+encodeURIComponent(id)+'&select=id,day,time_of_day,title,notes,author,status,created_at,tripie_votes(voter)&order=created_at.asc');
 const n=JSON.stringify(rows);if(n!==JSON.stringify(sugOf(id))){SUG[id]=rows;saveSug(id);sugRefresh()}if(manual)toast('Ideas up to date')}catch(e){if(manual)toast('Offline — showing saved ideas')}}
function sugRefresh(){if(!DATA.trips.length||!P.get('trip'))return;if(document.querySelector('.sheet')||($('#form')&&$('#form').innerHTML)){pendingRefresh=true;return}rerender()}
function sugStart(){const id=P.get('trip');if(!id)return;loadSug(id);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadSug(id)});addEventListener('focus',()=>loadSug(id));addEventListener('online',()=>loadSug(id));
 sugTimer=setInterval(()=>{if(!document.hidden)loadSug(id)},30000)}
function sugSections(t,days){const live=sugOf(t.id).filter(s=>s.status!=='dismissed'),ds=new Set(days);
 return{ideas:k=>live.filter(s=>s.status==='idea'&&s.day===k).sort(byVotes),plans:k=>live.filter(s=>s.status==='planned'&&s.day===k),
  any:live.filter(s=>s.status==='idea'&&(!s.day||!ds.has(s.day))).sort(byVotes),anyPlans:live.filter(s=>s.status==='planned'&&(!s.day||!ds.has(s.day))),
  dismissed:sugOf(t.id).filter(s=>s.status==='dismissed')}}
function ideaHTML(s){const vs=votesOf(s),me=myName().toLowerCase(),on=!!me&&vs.some(v=>v.toLowerCase()===me),tod=TOD[s.time_of_day];
 const hd='<div class="hm"><div class="tm"><span class="itag">Idea</span>'+(tod?'<span class="tbadge">'+tod[0]+' '+tod[1]+'</span>':'')+'</div><div class="ti">'+esc(s.title)+'</div></div>'
  +'<button type="button" class="vote'+(on?' on':'')+'" data-vote="'+esc(s.id)+'" aria-pressed="'+on+'" aria-label="Vote">👍<b>'+(vs.length||'')+'</b></button>';
 const body=(s.notes?'<div class="su">'+esc(s.notes)+'</div>':'')+'<div class="by">from '+esc(s.author)+'</div>'+(vs.length?'<div class="vn">👍 '+vs.map(esc).join(', ')+'</div>':'')
  +(SHARE?'':'<div class="oc"><button type="button" class="btn sm pri" data-plan="'+esc(s.id)+'">＋ Add to Plan</button><button type="button" class="btn sm" data-dismiss="'+esc(s.id)+'">Dismiss</button></div>');
 return accHTML('s-'+s.id,'idea','💡',hd,body)}
function planHTML(s){const vs=votesOf(s),tod=TOD[s.time_of_day];
 const hd='<div class="hm"><div class="tm"><span class="ptag">Plan</span>'+(tod?tod[0]+' '+tod[1]:'Anytime')+'</div><div class="ti">'+esc(s.title)+'</div></div>';
 const body=(s.notes?'<div class="su">'+esc(s.notes)+'</div>':'')+'<div class="su by">💡 '+esc(s.author)+'’s idea'+(vs.length?' · 👍 '+vs.length:'')+'</div>'
  +(SHARE?'':'<div class="oc sub"><button type="button" class="lnk" data-move="'+esc(s.id)+'">Move day</button><button type="button" class="lnk" data-unplan="'+esc(s.id)+'">Back to idea</button><button type="button" class="lnk" data-dismiss="'+esc(s.id)+'">Dismiss</button></div>');
 return accHTML('s-'+s.id,'plan sbp','🗺️',hd,body)}
function trayHTML(S){return '<div class="tray"><div class="trh"><b>💡 Ideas</b><span>Any day · suggest &amp; 👍</span><button type="button" class="rf" data-refresh aria-label="Refresh ideas">↻</button><button type="button" class="sg pri" data-suggest="">＋ Suggest</button></div>'
 +(S.anyPlans.length?S.anyPlans.map(planHTML).join(''):'')
 +(S.any.length?S.any.map(ideaHTML).join(''):'<div class="su tre">No ideas yet. Tap <b>＋ Suggest</b> here or on any day, and 👍 the ones you like.</div>')
 +(!SHARE&&S.dismissed.length?'<details class="dis"><summary>Dismissed ('+S.dismissed.length+')</summary>'+S.dismissed.map(s=>'<div class="disr"><span>'+esc(s.title)+' <i>· '+esc(s.author)+'</i></span><button type="button" class="lnk" data-unplan="'+esc(s.id)+'">Restore</button></div>').join('')+'</details>':'')+'</div>'}
function sheet(html,onSubmit){const el=document.createElement('div');el.className='sheet';el.innerHTML=html;document.body.appendChild(el);
 const close=()=>{if(!el.isConnected)return;el.remove();el.dispatchEvent(new Event('closed'));if(pendingRefresh){pendingRefresh=false;rerender()}};
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))close()});
 el.querySelector('form').onsubmit=e=>{e.preventDefault();onSubmit(new FormData(e.target),close)};
 setTimeout(()=>el.querySelector('input[type=text],input:not([type]),select')?.focus(),60);return{el,close}}
function askName(){return new Promise(res=>{const{el}=sheet('<form><b>Hi! What’s your name?</b><div class="su">So everyone can see whose 👍 it is. Asked once on this device.</div><label>First name<input name="n" maxlength="40" required autocomplete="given-name"></label><div class="row"><button class="btn pri">Save &amp; vote</button><button type="button" class="btn" data-x>Cancel</button></div></form>',
 (f,close)=>{const n=String(f.get('n')).trim();if(!n)return;localStorage.setItem(NAME,n);res(n);close()});el.addEventListener('closed',()=>res(''))})}
const todPills=cur=>'<div class="lbl">Time of day</div><div class="tods">'+[['','Any'],['morning','🌅 Morning'],['afternoon','☀️ Afternoon'],['evening','🌙 Evening']].map(([v,l])=>'<label class="tod"><input type="radio" name="tod" value="'+v+'"'+((cur||'')===v?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>';
const dayOpts=(days,cur,any)=>(any?'<option value="">Any day</option>':'')+days.map(k=>{const f=fmtDay(k);return '<option value="'+k+'"'+(k===cur?' selected':'')+'>'+f.w.slice(0,3)+' '+f.d+'</option>'}).join('');
function suggest(day){const t=curTrip();if(!t)return;const days=tripDays(t);
 sheet('<form class="sgf"><b>💡 Suggest an idea</b><label>What<input name="title" maxlength="160" required placeholder="e.g. Skyline Luge after the temple"></label>'
 +'<label>Day<select name="day">'+dayOpts(days,day,true)+'</select></label>'+todPills('')
 +'<label>Note (optional)<input name="notes" maxlength="500" placeholder="Why, cost, booking tip…"></label>'
 +'<label>Your name<input name="author" maxlength="40" required autocomplete="given-name" value="'+esc(myName())+'"></label>'
 +'<div class="row"><button class="btn pri">Add idea</button><button type="button" class="btn" data-x>Cancel</button></div></form>',async(f,close)=>{
  const row={trip_id:t.id,day:f.get('day')||null,time_of_day:f.get('tod')||null,title:String(f.get('title')).trim(),notes:String(f.get('notes')||'').trim()||null,author:String(f.get('author')).trim()};
  if(!row.title||!row.author)return;localStorage.setItem(NAME,row.author);
  const tmp={...row,id:'tmp'+Date.now(),status:'idea',created_at:new Date().toISOString(),tripie_votes:[]};sugOf(t.id).push(tmp);saveSug(t.id);close();rerender();toast('Idea added 💡');
  try{const r=await sb('/tripie_suggestions',{method:'POST',body:JSON.stringify(row)});Object.assign(tmp,r[0],{tripie_votes:[]});saveSug(t.id);rerender()}
  catch(e){SUG[t.id]=sugOf(t.id).filter(x=>x!==tmp);saveSug(t.id);rerender();toast('Couldn’t send — check your connection')}})}
async function patchSug(id,patch,msg){const t=curTrip();if(!t)return;if(String(id).startsWith('tmp'))return toast('Still sending…');const s=sugOf(t.id).find(x=>x.id===id);if(!s)return;
 const old={...s};Object.assign(s,patch);saveSug(t.id);rerender();
 try{await sb('/tripie_suggestions?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify(patch)});if(msg)toast(msg)}catch(e){Object.assign(s,old);saveSug(t.id);rerender();toast('Couldn’t save — offline?')}}
function planSheet(s,title){const t=curTrip();if(!t)return;const days=tripDays(t);
 sheet('<form><b>'+title+'</b><div class="su">'+esc(s.title)+'</div><label>Day<select name="day" required>'+dayOpts(days,s.day,false)+'</select></label>'+todPills(s.time_of_day)
 +'<div class="row"><button class="btn pri">Save to plan</button><button type="button" class="btn" data-x>Cancel</button></div></form>',(f,close)=>{close();patchSug(s.id,{status:'planned',day:f.get('day'),time_of_day:f.get('tod')||null},'Slotted into the plan 🗺️')})}
async function toggleVote(id){if(String(id).startsWith('tmp'))return toast('Still sending…');let me=myName();if(!me){me=await askName();if(!me)return}
 const t=curTrip();if(!t)return;const s=sugOf(t.id).find(x=>x.id===id);if(!s)return;s.tripie_votes=s.tripie_votes||[];
 const has=s.tripie_votes.find(v=>v.voter.toLowerCase()===me.toLowerCase());
 s.tripie_votes=has?s.tripie_votes.filter(v=>v!==has):[...s.tripie_votes,{voter:me}];saveSug(t.id);rerender();
 try{if(has)await sb('/tripie_votes?suggestion_id=eq.'+encodeURIComponent(id)+'&voter=eq.'+encodeURIComponent(has.voter),{method:'DELETE'});
  else await sb('/tripie_votes',{method:'POST',body:JSON.stringify({suggestion_id:id,voter:me})})}catch(e){if(!String(e.message).startsWith('409')){toast('Couldn’t save vote');loadSug(t.id)}}}
app.addEventListener('click',e=>{const b=e.target.closest('[data-suggest],[data-vote],[data-plan],[data-dismiss],[data-move],[data-unplan],[data-refresh]');if(!b||!P.get('trip'))return;
 const d=b.dataset,t=curTrip();if(!t)return;const find=id=>sugOf(t.id).find(x=>x.id===id);
 if('refresh' in d)return loadSug(t.id,true);
 if('suggest' in d)return suggest(d.suggest||null);
 if(d.vote)return toggleVote(d.vote);
 if(SHARE)return;
 if(d.plan){const x=find(d.plan);if(!x)return;if(x.day&&tripDays(t).includes(x.day))return patchSug(x.id,{status:'planned'},'Added to plan 🗺️ · tap Move day to change');return planSheet(x,'Add to plan — which day?')}
 if(d.dismiss)return patchSug(d.dismiss,{status:'dismissed'},'Dismissed · restore from Ideas');
 if(d.move){const x=find(d.move);if(x)planSheet(x,'Move to another day');return}
 if(d.unplan)return patchSug(d.unplan,{status:'idea'},'Back in ideas 💡')});

/* ---- Accordion + lightbox ---- */
function setAcc(el,open){const id=el.dataset.acc;el.classList.toggle('open',open);const h=el.querySelector(':scope>.ah'),i=el.querySelector(':scope>.ab>.abi');h.setAttribute('aria-expanded',open);i.toggleAttribute('inert',!open);open?OPEN.add(id):OPEN.delete(id)}
function syncAll(){const b=$('#xall');if(!b)return;const all=[...app.querySelectorAll('[data-acc]')];b.textContent=all.length&&all.every(x=>x.classList.contains('open'))?'Collapse all':'Expand all'}
function lightbox(img){const el=document.createElement('div');el.className='lb';el.innerHTML='<img alt="'+esc(img.alt)+'" src="'+esc(img.currentSrc||img.src)+'"><button type="button" aria-label="Close">×</button>';el.onclick=()=>el.remove();document.body.appendChild(el);const k=e=>{if(e.key==='Escape'){el.remove();removeEventListener('keydown',k)}};addEventListener('keydown',k)}
app.addEventListener('click',e=>{const z=e.target.closest('img[data-zoom]');if(z)return lightbox(z);
 if(e.target.closest('#xall')){const all=[...app.querySelectorAll('[data-acc]')],open=!all.every(x=>x.classList.contains('open'));all.forEach(x=>setAcc(x,open));return syncAll()}
 const h=e.target.closest('.ah');if(!h||e.target.closest('button,a'))return;setAcc(h.parentElement,!h.parentElement.classList.contains('open'));syncAll()});
app.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('ah')){e.preventDefault();setAcc(e.target.parentElement,!e.target.parentElement.classList.contains('open'));syncAll()}});

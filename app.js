const KEY='kuriero_v01';
const state=JSON.parse(localStorage.getItem(KEY)||'null')||{
  companies:[{id:'C001',name:'Firma przykładowa'}],
  packages:[],
  routes:[],
  settings:{detourLimit:100}
};
let scanner=null;
const $=s=>document.querySelector(s);
function save(){localStorage.setItem(KEY,JSON.stringify(state));renderAll()}
function id(){return 'PK-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+String(state.packages.length+1).padStart(4,'0')}
function esc(x=''){return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function routeForCity(city){
  const c=city.trim().toLowerCase();
  const matches=state.routes.filter(r=>r.cities.some(x=>x.toLowerCase()===c));
  return matches.length?matches[0]:null;
}
function go(name){
  document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));
  const el=$('#'+name); if(el) el.classList.add('active');
  if(name==='scan') startScanner();
  else stopScanner();
  renderAll();
  window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
function renderCompanies(){
  $('#company').innerHTML=state.companies.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
}
function renderStats(){
  $('#statPackages').textContent=state.packages.length;
  $('#statSorted').textContent=state.packages.filter(p=>p.routeId).length;
  $('#statUnassigned').textContent=state.packages.filter(p=>!p.routeId).length;
}
function renderPackages(){
  const q=($('#packageSearch')?.value||'').toLowerCase();
  const list=state.packages.filter(p=>JSON.stringify(p).toLowerCase().includes(q));
  $('#packageList').innerHTML=list.length?list.map(p=>{
    const r=state.routes.find(x=>x.id===p.routeId);
    return `<div class="package"><span class="status">${r?esc(r.name):'BEZ TRASY'}</span><div class="id">${esc(p.id)}</div><div>${esc(p.companyName)} • ${esc(p.city)}</div><small>${esc(p.street)} ${esc(p.postal)}</small></div>`
  }).join(''):'<div class="empty">Brak paczek.</div>';
}
function renderRoutes(){
  $('#detourLimit').value=state.settings.detourLimit;
  $('#routeList').innerHTML=state.routes.length?state.routes.map(r=>`<div class="route"><h3>${esc(r.name)}</h3><p>${r.cities.map(esc).join(' → ')}</p><small>${state.packages.filter(p=>p.routeId===r.id).length} paczek</small></div>`).join(''):'<div class="empty">Nie dodano jeszcze tras.</div>';
}
function renderAll(){renderCompanies();renderStats();renderPackages();renderRoutes()}
$('#packageForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const companyId=$('#company').value, company=state.companies.find(c=>c.id===companyId);
  const city=$('#city').value.trim(), route=routeForCity(city);
  const p={id:id(),companyId,companyName:company?.name||'',recipient:$('#recipient').value.trim(),street:$('#street').value.trim(),postal:$('#postal').value.trim(),city,phone:$('#phone').value.trim(),raw:$('#raw').value.trim(),createdAt:new Date().toISOString(),routeId:route?.id||null,sorted:false};
  state.packages.push(p); save(); showCreated(p);
});
function showCreated(p){
  go('created');
  $('#createdId').textContent=p.id;
  $('#createdAddress').textContent=`${p.street}, ${p.postal} ${p.city}`;
  const r=state.routes.find(x=>x.id===p.routeId);
  $('#createdRoute').textContent=r?`TRASA: ${r.name}`:'TRASA: do przypisania';
  $('#qrBox').innerHTML='';
  if(window.QRCode) QRCode.toCanvas(p.id,{width:230,margin:2},(err,canvas)=>{if(!err){canvas.className='qr';$('#qrBox').appendChild(canvas)}})
}
$('#printBtn').addEventListener('click',()=>{
  const p=state.packages.at(-1); if(!p)return;
  const r=state.routes.find(x=>x.id===p.routeId);
  const win=window.open('','_blank');
  win.document.write(`<html><head><title>${p.id}</title><style>body{font-family:Arial;text-align:center;width:58mm;margin:auto;padding:5mm}h2{font-size:18px}p{font-size:12px}#qr{width:48mm}</style></head><body><h2>${esc(p.companyName)}</h2><div id="qr"></div><b>${esc(p.id)}</b><p>${esc(p.street)}<br>${esc(p.postal)} ${esc(p.city)}</p><p>${r?'TRASA: '+esc(r.name):'TRASA: DO PRZYPISANIA'}</p><script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js"><\/script><script>QRCode.toCanvas(document.getElementById('qr'),'${p.id}',{width:180,margin:1});<\/script></body></html>`);
  win.document.close(); setTimeout(()=>win.print(),500);
});
$('#packageSearch').addEventListener('input',renderPackages);
$('#routeForm').addEventListener('submit',e=>{
  e.preventDefault();
  const cities=$('#routeCities').value.split(',').map(x=>x.trim()).filter(Boolean);
  state.routes.push({id:'R'+Date.now(),name:$('#routeName').value.trim(),cities});
  $('#routeName').value='';$('#routeCities').value='';save();
});
$('#detourLimit').addEventListener('change',()=>{state.settings.detourLimit=Number($('#detourLimit').value)||100;save()});
$('#csvBtn').addEventListener('click',()=>{
  const rows=[['ID','Firma','Odbiorca','Ulica','Kod','Miasto','Trasa','Status']];
  state.packages.forEach(p=>{const r=state.routes.find(x=>x.id===p.routeId);rows.push([p.id,p.companyName,p.recipient,p.street,p.postal,p.city,r?.name||'',p.sorted?'POSORTOWANA':'NIEPOSORTOWANA'])});
  const csv=rows.map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(';')).join('\\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='kuriero-paczki.csv';a.click();
});
async function startScanner(){
  if(scanner||!window.Html5Qrcode)return;
  scanner=new Html5Qrcode('reader');
  try{
    await scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:230,height:230}},decoded=>{
      const p=state.packages.find(x=>x.id===decoded);
      $('#scanResult').classList.remove('hidden');
      $('#scanResult').innerHTML=p?`<h3>${esc(p.id)}</h3><p>${esc(p.companyName)}<br>${esc(p.street)}, ${esc(p.postal)} ${esc(p.city)}</p><p class="pill">${esc(state.routes.find(r=>r.id===p.routeId)?.name||'BEZ TRASY')}</p><button class="primary" id="markSorted">Oznacz jako posortowaną</button>`:`<h3>Nie znaleziono</h3><p>QR: ${esc(decoded)}</p>`;
      const b=$('#markSorted'); if(b)b.onclick=()=>{p.sorted=true;save();$('#scanResult').innerHTML='<p class="ok"><b>✓ Paczka oznaczona jako posortowana.</b></p>'};
    },()=>{});
  }catch(err){$('#reader').innerHTML='<div style="padding:25px;color:white">Nie udało się uruchomić aparatu. Sprawdź zgodę na kamerę.</div>'}
}
async function stopScanner(){if(scanner){try{await scanner.stop()}catch(e){}scanner.clear();scanner=null}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._install=e;$('#installBtn').classList.remove('hidden')});
$('#installBtn').addEventListener('click',()=>{window._install?.prompt()});
renderAll();

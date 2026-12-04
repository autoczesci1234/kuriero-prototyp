const KEY='kuriero_v02';
const LEGACY_KEY='kuriero_v01';
const oldState=JSON.parse(localStorage.getItem(KEY)||'null');
const legacy=JSON.parse(localStorage.getItem(LEGACY_KEY)||'null');
const state=oldState||legacy||{
  companies:[{id:'C001',name:'Firma przykładowa'}],packages:[],routes:[],orders:[],
  settings:{detourLimit:100}
};
state.companies ||= [{id:'C001',name:'Firma przykładowa'}];
state.packages ||= []; state.routes ||= []; state.orders ||= [];
state.settings ||= {detourLimit:100};
let scanner=null;
const $=s=>document.querySelector(s);
const ranges={
  bumper:[250,300],hood:[250,350],tailgate:[150,400],oversize:[400,500],
  pallet:[350,400],halfPallet:[200,300],other:[0,0]
};
const labels={bumper:'Zderzak',hood:'Maska',tailgate:'Klapa bagażnika',oversize:'Gabaryt niestandardowy',pallet:'Paleta 120 × 80 cm',halfPallet:'Półpaleta 60 × 40 cm',other:'Inna / indywidualna'};
function save(){localStorage.setItem(KEY,JSON.stringify(state));renderAll()}
function id(){return 'PK-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+String(state.packages.length+1).padStart(4,'0')}
function esc(x=''){return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){return (Number(n)||0).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł'}
function routeForCity(city){const c=city.trim().toLowerCase();const matches=state.routes.filter(r=>r.cities.some(x=>x.toLowerCase()===c));return matches.length?matches[0]:null}
function go(name){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));const el=$('#'+name);if(el)el.classList.add('active');if(name==='scan')startScanner();else stopScanner();renderAll();window.scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
function renderCompanies(){$('#company').innerHTML=state.companies.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
function renderOrders(){
  const sel=$('#orderChoice'); if(!sel)return;
  const companyId=$('#company').value;
  const options=state.orders.filter(o=>!companyId||o.companyId===companyId);
  sel.innerHTML='<option value="new">＋ Nowe zlecenie</option>'+options.map(o=>`<option value="${esc(o.id)}">${esc(o.id)} — ${esc(o.companyName||'')}</option>`).join('');
}
function renderStats(){$('#statPackages').textContent=state.packages.length;$('#statSorted').textContent=state.packages.filter(p=>p.routeId).length;$('#statUnassigned').textContent=state.packages.filter(p=>!p.routeId).length}
function renderPackages(){
 const q=($('#packageSearch')?.value||'').toLowerCase();
 const list=state.packages.filter(p=>JSON.stringify(p).toLowerCase().includes(q));
 $('#packageList').innerHTML=list.length?list.map(p=>{
  const r=state.routes.find(x=>x.id===p.routeId);
  return `<div class="package"><span class="status">${r?esc(r.name):'BEZ TRASY'}</span><div class="id">${esc(p.id)}</div><div>${esc(p.companyName)} • ${esc(p.city)}</div><small>${esc(p.street)} ${esc(p.postal)}</small><p><b>Przewóz: ${money(p.transportPrice)}</b> · Do pobrania: ${money(p.codAmount)}</p><small>${esc(p.paymentLabel||'Status nieustalony')} · Zlecenie: ${esc(p.orderId||'—')}</small></div>`
 }).join(''):'<div class="empty">Brak paczek.</div>';
}
function renderRoutes(){
 $('#detourLimit').value=state.settings.detourLimit;
 $('#routeList').innerHTML=state.routes.length?state.routes.map(r=>`<div class="route"><h3>${esc(r.name)}</h3><p>${r.cities.map(esc).join(' → ')}</p><small>${state.packages.filter(p=>p.routeId===r.id).length} paczek</small></div>`).join(''):'<div class="empty">Nie dodano jeszcze tras.</div>';
}
function renderAll(){renderCompanies();renderStats();renderPackages();renderRoutes();renderOrders()}
function detourValue(){const v=$('#detourFee').value;return v==='custom'?Number($('#customDetour').value)||0:Number(v)||0}
function recalc(){
 const base=Number($('#basePrice').value)||0;
 const discount=$('#manualDiscount').checked?base*.5:0;
 const det=detourValue(), codFee=Number($('#codFee').value)||0;
 const total=Math.max(0,base-discount+det+codFee);
 $('#customDetourWrap').classList.toggle('hidden',$('#detourFee').value!=='custom');
 $('#sumBase').textContent=money(base);$('#sumDiscount').textContent='− '+money(discount);
 $('#sumDetour').textContent=money(det);$('#sumCodFee').textContent=money(codFee);
 $('#sumTotal').textContent=money(total);$('#sumCollect').textContent=money($('#codAmount').value);
 const range=ranges[$('#parcelType').value]||[0,0];
 $('#priceHint').textContent=range[1]?`Dopuszczalny przedział: ${range[0]}–${range[1]} zł. Pracownik wpisuje konkretną cenę ręcznie.`:'Wpisz uzgodnioną cenę indywidualną.';
}
$('#company').addEventListener('change',()=>{renderOrders()});
$('#orderChoice').addEventListener('change',()=>{
 const orderId=$('#orderChoice').value;
 const companyId=$('#company').value;

 const hasPreviousPackage=state.packages.some(p=>
   p.orderId===orderId && p.companyId===companyId
 );

 $('#manualDiscount').checked=orderId!=='new' && hasPreviousPackage;
 recalc();
});
['parcelType','basePrice','manualDiscount','detourFee','customDetour','codFee','codAmount'].forEach(id=>$('#'+id).addEventListener('input',recalc));
$('#packageForm').addEventListener('submit',e=>{
 e.preventDefault();
 const companyId=$('#company').value,company=state.companies.find(c=>c.id===companyId);
 const city=$('#city').value.trim(),route=routeForCity(city);
 const base=Number($('#basePrice').value)||0,discount=$('#manualDiscount').checked?base*.5:0;
 const detour=detourValue(),codFee=Number($('#codFee').value)||0;
 const transportPrice=Math.max(0,base-discount+detour+codFee);
 const codAmount=Number($('#codAmount').value)||0;
 let orderId=$('#orderChoice').value;
 if(orderId==='new'){
   orderId='ZL-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+String(state.orders.length+1).padStart(3,'0');
   state.orders.push({id:orderId,companyId,companyName:company?.name||'',createdAt:new Date().toISOString()});
 }
 const status=$('#paymentStatus').value;
 const paymentLabel={prepaid:'Opłacona z góry',cod:'Do zapłaty przy dostawie',unpaid:'Nieopłacona — do wyjaśnienia'}[status];
 const p={id:id(),orderId,companyId,companyName:company?.name||'',recipient:$('#recipient').value.trim(),street:$('#street').value.trim(),postal:$('#postal').value.trim(),city,phone:$('#phone').value.trim(),raw:$('#raw').value.trim(),parcelType:$('#parcelType').value,parcelLabel:labels[$('#parcelType').value],weight:Number($('#weight').value)||null,basePrice:base,discount,detourFee:detour,codFee,codAmount,transportPrice,paymentStatus:status,paymentLabel,createdAt:new Date().toISOString(),routeId:route?.id||null,sorted:false};
 state.packages.push(p);save();showCreated(p);
});
function showCreated(p){
 go('created');$('#createdId').textContent=p.id;
 $('#createdAddress').textContent=`${p.street}, ${p.postal} ${p.city}`;
 const r=state.routes.find(x=>x.id===p.routeId);
 $('#createdRoute').textContent=(r?`TRASA: ${r.name}`:'TRASA: do przypisania')+` • Przewóz: ${money(p.transportPrice)} • Do pobrania: ${money(p.codAmount)}`;
 $('#qrBox').innerHTML='';
 if(window.QRCode)QRCode.toCanvas(p.id,{width:230,margin:2},(err,canvas)=>{if(!err){canvas.className='qr';$('#qrBox').appendChild(canvas)}});
}
$('#printBtn').addEventListener('click',()=>{
 const p=state.packages.at(-1);if(!p)return;const r=state.routes.find(x=>x.id===p.routeId);
 const win=window.open('','_blank');if(!win)return;
 win.document.write(`<html><head><title>${esc(p.id)}</title><style>body{font-family:Arial;text-align:center;width:58mm;margin:auto;padding:5mm}h2{font-size:18px}p{font-size:12px}#qr{width:48mm}</style></head><body><h2>${esc(p.companyName)}</h2><div id="qr"></div><b>${esc(p.id)}</b><p>${esc(p.street)}<br>${esc(p.postal)} ${esc(p.city)}</p><p>${r?'TRASA: '+esc(r.name):'TRASA: DO PRZYPISANIA'}</p><p>Przewóz: ${money(p.transportPrice)}<br>Do pobrania: ${money(p.codAmount)}</p><script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js"><\/script><script>QRCode.toCanvas(document.getElementById('qr'),'${p.id}',{width:180,margin:1});<\/script></body></html>`);
 win.document.close();setTimeout(()=>win.print(),500);
});
$('#packageSearch').addEventListener('input',renderPackages);
$('#routeForm').addEventListener('submit',e=>{e.preventDefault();const cities=$('#routeCities').value.split(',').map(x=>x.trim()).filter(Boolean);state.routes.push({id:'R'+Date.now(),name:$('#routeName').value.trim(),cities});$('#routeName').value='';$('#routeCities').value='';save()});
$('#detourLimit').addEventListener('change',()=>{state.settings.detourLimit=Number($('#detourLimit').value)||100;save()});
$('#csvBtn').addEventListener('click',()=>{
 const rows=[['ID','Zlecenie','Firma','Odbiorca','Ulica','Kod','Miasto','Trasa','Rodzaj','Waga kg','Cena podstawowa','Rabat','Dopłata trasa','Dopłata pobranie','Cena przewozu','Kwota pobrania','Status płatności','Status sortowania']];
 state.packages.forEach(p=>{const r=state.routes.find(x=>x.id===p.routeId);rows.push([p.id,p.orderId,p.companyName,p.recipient,p.street,p.postal,p.city,r?.name||'',p.parcelLabel,p.weight,p.basePrice,p.discount,p.detourFee,p.codFee,p.transportPrice,p.codAmount,p.paymentLabel,p.sorted?'POSORTOWANA':'NIEPOSORTOWANA'])});
 const csv=rows.map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(';')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='kuriero-paczki.csv';a.click();
});
async function startScanner(){
 if(scanner||!window.Html5Qrcode)return;scanner=new Html5Qrcode('reader');
 try{await scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:230,height:230}},decoded=>{
  const p=state.packages.find(x=>x.id===decoded);$('#scanResult').classList.remove('hidden');
  $('#scanResult').innerHTML=p?`<h3>${esc(p.id)}</h3><p>${esc(p.companyName)}<br>${esc(p.street)}, ${esc(p.postal)} ${esc(p.city)}</p><p>Przewóz: ${money(p.transportPrice)}<br>Do pobrania: <b>${money(p.codAmount)}</b><br>${esc(p.paymentLabel||'')}</p><p class="pill">${esc(state.routes.find(r=>r.id===p.routeId)?.name||'BEZ TRASY')}</p><button class="primary" id="markSorted">Oznacz jako posortowaną</button>`:`<h3>Nie znaleziono</h3><p>QR: ${esc(decoded)}</p>`;
  const b=$('#markSorted');if(b)b.onclick=()=>{p.sorted=true;save();$('#scanResult').innerHTML='<p class="ok"><b>✓ Paczka oznaczona jako posortowana.</b></p>'};
 },()=>{});}catch(err){$('#reader').innerHTML='<div style="padding:25px;color:white">Nie udało się uruchomić aparatu. Sprawdź zgodę na kamerę.</div>'}
}
async function stopScanner(){if(scanner){try{await scanner.stop()}catch(e){}scanner.clear();scanner=null}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._install=e;$('#installBtn').classList.remove('hidden')});
$('#installBtn').addEventListener('click',()=>{window._install?.prompt()});
renderAll();recalc();

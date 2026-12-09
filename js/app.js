(()=>{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const f1=n=>(Math.round(n*10)/10).toString().replace('.',',');
const TITLES={units:'Unit',map:'Peta',log:'Logbook',qr:'QR Code',dash:'Ringkasan'};
let units=load('lp_units_v4',SEED_UNITS), logs=load('lp_logs_v4',SEED_LOGS), sim=load('lp_sim_v4',SIM_DEFAULT);
let cond='Normal', pay='Tunai', qrUnit=units[0]?.id||'PB-01', filter='Semua';
let selectedMapUnit=null, liveActive=true, liveTick=0;

// Google Maps configuration. Paste your browser API key between the quotes.
// Enable Maps JavaScript API and restrict the key to your GitHub Pages domain.
const GOOGLE_MAPS_API_KEY = 'AIzaSyAvSN6CYuES8cgh-XVy95OztKA5X-LQPUA';
const BOGOR_CENTER = {lat:-6.5950,lng:106.8167};
// Existing prototype X/Y positions are retained and projected into a small demo area around Bogor.
// These are illustrative map points, not coordinates received from physical GPS trackers.
const DEMO_MAP_SCALE = 0.00012;
let googleMap=null, leafletMap=null, mapProvider=null, mapMarkers=new Map(), routeLine=null, infoWindow=null;
let googleMapLoading=false, leafletLoading=false;
const mapPoint = p => ({
  lat: BOGOR_CENTER.lat - ((Number(p.y)||250)-250)*DEMO_MAP_SCALE,
  lng: BOGOR_CENTER.lng + ((Number(p.x)||250)-250)*DEMO_MAP_SCALE
});
function loadLeafletMap(){
  if(window.L){initLeafletMap();return;}
  if(leafletLoading)return;
  leafletLoading=true;
  if(!document.querySelector('link[data-lp-leaflet]')){
    const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';css.dataset.lpLeaflet='1';document.head.appendChild(css);
  }
  const script=document.createElement('script');
  script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  script.onload=()=>{leafletLoading=false;initLeafletMap();};
  script.onerror=()=>{leafletLoading=false;toast('Peta gagal dimuat. Periksa koneksi internet.');};
  document.head.appendChild(script);
}
function loadGoogleMap(){
  if(window.google?.maps){initGoogleMap();return;}
  if(googleMapLoading)return;
  googleMapLoading=true;
  window.lagiPlayGoogleMapsReady=()=>{googleMapLoading=false;initGoogleMap();};
  window.lagiPlayGoogleMapsFailed=()=>{googleMapLoading=false;toast('Google Maps gagal dimuat. Beralih ke OpenStreetMap.');loadLeafletMap();};
  window.gm_authFailure=()=>{googleMapLoading=false;toast('Google Maps menolak API Key/referrer. Beralih ke OpenStreetMap.');loadLeafletMap();};
  const script=document.createElement('script');
  script.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(GOOGLE_MAPS_API_KEY)+'&callback=lagiPlayGoogleMapsReady&loading=async';
  script.async=true;script.onerror=window.lagiPlayGoogleMapsFailed;document.head.appendChild(script);
}
function ensureMap(){
  const el=$('#mapCanvas');if(!el)return;
  if(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_API_KEY!=='PASTE_GOOGLE_MAPS_API_KEY_HERE'){
    if(window.google?.maps)initGoogleMap();else loadGoogleMap();
  }else{
    loadLeafletMap();
  }
}


function load(k,d){try{const raw=localStorage.getItem(k);return raw?JSON.parse(raw):structuredClone(d)}catch(e){return structuredClone(d)}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
const batCol=p=>p>50?'#30d158':p>20?'#ff9f0a':'#ff453a';
const batt=u=>u.gps?`<span class="bat"><i style="--p:${u.battery}%;--c:${batCol(u.battery)}"></i>${u.battery}%</span>`:'<span>Tanpa GPS</span>';
const badge=s=>`<span class="badge ${s==='Normal'?'':s==='Tidak tersedia'?'bad':'warn'}">${s}</span>`;
const mini=c=>`<svg class="${c}" viewBox="0 0 320 230"><use href="#playbox" width="320" height="230"/></svg>`;

/* statistik pemakaian */
function stats(){
  const per={};units.forEach(u=>per[u.id]={days:new Set(),h:0,rev:0,last:null});
  [...logs].sort((a,b)=>a.date.localeCompare(b.date)).forEach(l=>{const p=per[l.unit];if(!p)return;p.days.add(l.date);p.h+=l.hours;p.rev+=l.rev;p.last=l.cond});
  units.forEach(u=>{const p=per[u.id];p.avg=p.days.size?p.h/p.days.size:0});
  const act=units.filter(u=>per[u.id].days.size);
  const avg=act.length?act.reduce((a,u)=>a+per[u.id].avg,0)/act.length:0;
  const area={};AREAS.forEach(a=>area[a]=0);
  logs.forEach(l=>{const u=units.find(x=>x.id===l.unit);if(u)area[u.area]=(area[u.area]||0)+l.hours});
  const band={'Siang (≤15.00)':0,'Sore (15–18)':0,'Malam (≥18.00)':0};
  logs.forEach(l=>{for(let t=toH(l.start);t<toH(l.end);t+=.5){band[t<15?'Siang (≤15.00)':t<18?'Sore (15–18)':'Malam (≥18.00)']+=.5}});
  return{per,avg,area,band,total:logs.reduce((a,l)=>a+l.hours,0)};
}

/* navigasi */
$('#start').onclick=()=>{$('#welcome').classList.add('out');$('#shell').hidden=false};
function go(v){
  $$('.view').forEach(e=>e.classList.toggle('active',e.id==='v-'+v));
  $$('#tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  $('#title').textContent=TITLES[v];$('main').scrollTop=0;closeSheet();
  if(v==='map')renderMap();if(v==='log')renderLog();if(v==='dash')renderDash();if(v==='qr')renderQR();
}
$$('#tabbar button').forEach(b=>b.onclick=()=>go(b.dataset.v));
$('#addLog').onclick=()=>go('log');

/* pelacakan GPS real-time */
function stepRealtime(){
  if(!liveActive)return;
  liveTick++;
  const timeStr=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const clk=$('#liveClock');if(clk)clk.textContent='Live · '+timeStr;
  units.forEach((u,idx)=>{
    if(!u.gps)return;
    if(u.path&&u.path.length>1){
      const pt=u.path[(liveTick+idx)%u.path.length];
      u.x=pt.x;u.y=pt.y;
    }else{
      const ang=(liveTick*.6+idx)*Math.PI/4;
      u.x=Math.max(40,Math.min(320,Math.round((u.baseX||u.x)+Math.cos(ang)*4)));
      u.y=Math.max(50,Math.min(390,Math.round((u.baseY||u.y)+Math.sin(ang)*4)));
    }
    u.last='Live · Baru saja';
    if(liveTick%12===0&&u.battery>15)u.battery=Math.max(15,u.battery-1);
  });
  if($('#v-map').classList.contains('active')){
    renderMap();
    if(selectedMapUnit)updateRouteCard(selectedMapUnit);
  }
  if($('#v-units').classList.contains('active')){
    units.forEach(u=>{
      const el=$(`.unit[data-id="${u.id}"] .u-last`);
      if(el&&u.gps)el.textContent=u.last;
    });
  }
}
setInterval(stepRealtime,3000);

$('#btnToggleLive').onclick=()=>{
  liveActive=!liveActive;
  $('#liveStateTxt').textContent=liveActive?'● Live':'❚❚ Jeda';
  $('#btnToggleLive').classList.toggle('paused',!liveActive);
  toast(liveActive?'Pelacakan real-time aktif':'Pelacakan real-time dijeda');
};

/* unit */
function renderUnits(){
  const cities=['Semua',...new Set(units.map(u=>u.city))];
  if(!cities.includes(filter))filter='Semua';
  $('#chips').innerHTML=cities.map(c=>`<button class="chip ${c===filter?'on':''}" data-c="${c}">${c}<small>${c==='Semua'?units.length:units.filter(u=>u.city===c).length} unit</small></button>`).join('');
  $$('.chip').forEach(b=>b.onclick=()=>{filter=b.dataset.c;renderUnits()});
  const list=units.filter(u=>filter==='Semua'||u.city===filter),st=stats();
  $('#unitCount').textContent=list.length;
  $('#unitList').innerHTML=list.map(u=>`<article class="unit" data-id="${u.id}">
    <div class="unit-h"><div><h4>${u.name}</h4>
      <div class="unit-meta"><span>${u.partner}</span>${batt(u)}</div>
      <div class="unit-meta"><span class="u-last">${u.last}</span><span>Rata-rata ${f1((st.per[u.id]||{avg:0}).avg)} jam/hari</span></div></div>
      <div style="text-align:right">${mini('mini')}${badge(u.status)}</div></div>
    <div class="unit-act">
      ${u.gps?`<button class="pill ping" data-ping="${u.id}"><span class="dot b">▶</span>Bunyikan</button>`:'<span class="pill off">Tanpa GPS</span>'}
      <button class="pill" data-loc="${u.id}"><span class="dot g">➤</span>${u.gps?'Rute & lokasi':'Rute terdaftar'}</button></div></article>`).join('');
  $$('.unit').forEach(a=>a.onclick=e=>{
    const pg=e.target.closest('[data-ping]');
    if(pg){pg.classList.add('on');beep();toast('Playbox berbunyi (jika tracker mendukung)');setTimeout(()=>pg.classList.remove('on'),1800);return}
    if(e.target.closest('[data-loc]')){go('map');selectMapRoute(a.dataset.id);return}
    openSheet(a.dataset.id)});
}
function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)();[880,1175,880].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.connect(g);g.connect(c.destination);const t=c.currentTime+i*.22;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.2,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.start(t);o.stop(t+.22)})}catch(e){}}

/* modal tambah unit playbox */
const openAddModal=()=>{
  const n=units.length+1,pad=n<10?'0'+n:n;
  $('#newId').value='PB-'+pad;
  $('#newName').value='Playbox '+pad;
  $('#newPartner').value='';
  $('#newCity').value='Mitra Bogor';
  $('#newLoc').value='';
  $('#newX').value=Math.floor(70+Math.random()*220);
  $('#newY').value=Math.floor(80+Math.random()*270);
  $('#addModalBackdrop').hidden=false;
};
const closeAddModal=()=>{$('#addModalBackdrop').hidden=true};
$('#btnAddDevice').onclick=openAddModal;
$('#closeAddModal').onclick=closeAddModal;
$('#cancelAddModal').onclick=closeAddModal;
$('#addModalBackdrop').onclick=e=>{if(e.target===$('#addModalBackdrop'))closeAddModal()};
$('#newGps').onchange=e=>{
  const on=e.target.value==='true';
  $('#newBatWrap').style.opacity=on?'1':'.4';
  $('#newBat').disabled=!on;
};
$('#addDeviceForm').onsubmit=e=>{
  e.preventDefault();
  const id=$('#newId').value.trim().toUpperCase();
  if(units.some(u=>u.id===id)){toast('ID '+id+' sudah digunakan');return}
  const gps=$('#newGps').value==='true';
  const x=Math.max(40,Math.min(320,+$('#newX').value||180));
  const y=Math.max(50,Math.min(390,+$('#newY').value||200));
  const partner=$('#newPartner').value.trim();
  const loc=$('#newLoc').value.trim();
  const midX=Math.round((BASECAMP.x+x)/2);
  units.push({
    id,name:$('#newName').value.trim(),partner,city:$('#newCity').value.trim(),area:$('#newArea').value,
    x,y,baseX:x,baseY:y,battery:gps?Math.max(5,Math.min(100,+$('#newBat').value||95)):null,
    gps,status:'Normal',last:gps?'Live · Baru terdaftar':'Baru terdaftar',loc,
    routePts:[
      {x:BASECAMP.x,y:BASECAMP.y,dir:'Berangkat dari Ruko utama LagiPlay'},
      {x:midX,y:BASECAMP.y,dir:'Menuju koridor utama arah '+(x<BASECAMP.x?'Barat':'Timur')},
      {x:midX,y:y,dir:'Belok menuju jalur '+(y<BASECAMP.y?'Utara':'Selatan')},
      {x,y,dir:'Tiba di '+partner}
    ]
  });
  save('lp_units_v4',units);
  closeAddModal();renderUnits();renderLog();renderQR();
  if($('#v-map').classList.contains('active'))renderMap();
  toast(id+' berhasil ditambahkan');
};

/* peta & routing */
function buildRoutePoints(u){
  if(u.routePts&&u.routePts.length){
    const pts=u.routePts.map(p=>({...p}));
    pts[pts.length-1].x=u.x;pts[pts.length-1].y=u.y;
    return pts;
  }
  const midX=Math.round((BASECAMP.x+u.x)/2);
  return[
    {x:BASECAMP.x,y:BASECAMP.y,dir:'Berangkat dari Ruko utama LagiPlay'},
    {x:midX,y:BASECAMP.y,dir:'Ikuti Jl. Raya Bogor'},
    {x:midX,y:u.y,dir:'Belok menuju lokasi mitra'},
    {x:u.x,y:u.y,dir:'Tiba di '+u.partner}
  ];
}
function calcRouteStats(pts){
  let px=0;
  for(let i=1;i<pts.length;i++)px+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
  const km=Math.max(.3,px*.045);
  const mins=Math.max(3,Math.round(km*3.2));
  return{km:f1(km)+' km',mins:mins+' mnt'};
}
function renderMap(){
  ensureMap();
  if(mapProvider==='google'&&googleMap)updateGoogleMapOverlays();
  if(mapProvider==='leaflet'&&leafletMap)updateLeafletOverlays();
}
function initGoogleMap(){
  const el=$('#mapCanvas');if(!el||!window.google?.maps)return;
  if(!googleMap){
    googleMap=new google.maps.Map(el,{
      center:BOGOR_CENTER,zoom:13,mapTypeControl:true,streetViewControl:false,
      fullscreenControl:true,gestureHandling:'greedy',
      mapTypeId:google.maps.MapTypeId.ROADMAP
    });
    infoWindow=new google.maps.InfoWindow();
    googleMap.addListener('click',()=>{});
  }
  mapProvider='google';
  google.maps.event.trigger(googleMap,'resize');
  updateGoogleMapOverlays();
}
function updateGoogleMapOverlays(){
  if(!googleMap||!window.google?.maps)return;
  const activeIds=new Set(units.map(u=>u.id));
  mapMarkers.forEach((marker,id)=>{if(!activeIds.has(id)){marker.setMap(null);mapMarkers.delete(id);}});
  units.forEach(u=>{
    const pos=mapPoint(u);
    let marker=mapMarkers.get(u.id);
    if(!marker){
      marker=new google.maps.Marker({
        map:googleMap,position:pos,title:`${u.name} (${u.id})`,
        label:{text:u.id.replace('PB-',''),color:'#201456',fontWeight:'700',fontSize:'11px'}
      });
      marker.addListener('click',()=>selectMapRoute(u.id));
      mapMarkers.set(u.id,marker);
    }else marker.setPosition(pos);
    marker.setIcon({
      path:google.maps.SymbolPath.CIRCLE,scale:selectedMapUnit===u.id?10:8,
      fillColor:selectedMapUnit===u.id?'#ff453a':(u.gps?'#2f8fd6':'#8a8aa0'),
      fillOpacity:1,strokeColor:'#ffffff',strokeWeight:2
    });
  });
  if(routeLine){routeLine.setMap(null);routeLine=null;}
  if(selectedMapUnit){
    const target=units.find(u=>u.id===selectedMapUnit);
    if(target){
      const path=buildRoutePoints(target).map(mapPoint);
      routeLine=new google.maps.Polyline({path,geodesic:true,strokeColor:'#2f8fd6',strokeOpacity:.9,strokeWeight:5,map:googleMap});
      googleMap.fitBounds(path.reduce((b,p)=>b.extend(p),new google.maps.LatLngBounds()),55);
    }
  }
}
function initLeafletMap(){
  const el=$('#mapCanvas');if(!el||!window.L)return;
  if(!leafletMap){
    leafletMap=L.map(el).setView([BOGOR_CENTER.lat,BOGOR_CENTER.lng],13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; OpenStreetMap contributors'
    }).addTo(leafletMap);
  }
  mapProvider='leaflet';
  setTimeout(()=>leafletMap.invalidateSize(),80);
  updateLeafletOverlays();
}
function updateLeafletOverlays(){
  if(!leafletMap||!window.L)return;
  mapMarkers.forEach(marker=>leafletMap.removeLayer(marker));mapMarkers.clear();
  units.forEach(u=>{
    const p=mapPoint(u);
    const marker=L.circleMarker([p.lat,p.lng],{
      radius:selectedMapUnit===u.id?10:8,
      color:'#ffffff',weight:2,
      fillColor:selectedMapUnit===u.id?'#ff453a':(u.gps?'#2f8fd6':'#8a8aa0'),
      fillOpacity:1
    }).addTo(leafletMap);
    marker.bindTooltip(`${u.id} · ${u.name}`);
    marker.on('click',()=>selectMapRoute(u.id));
    mapMarkers.set(u.id,marker);
  });
  if(routeLine){leafletMap.removeLayer(routeLine);routeLine=null;}
  if(selectedMapUnit){
    const target=units.find(u=>u.id===selectedMapUnit);
    if(target){
      const path=buildRoutePoints(target).map(p=>{const q=mapPoint(p);return[q.lat,q.lng]});
      routeLine=L.polyline(path,{color:'#2f8fd6',weight:5,opacity:.9}).addTo(leafletMap);
      leafletMap.fitBounds(routeLine.getBounds().pad(.25));
    }
  }
}
function selectMapRoute(id){
  selectedMapUnit=id;
  renderMap();
  updateRouteCard(id);
  $('#routeCard').hidden=false;
}
function updateRouteCard(id){
  const u=units.find(x=>x.id===id);if(!u)return;
  const pts=buildRoutePoints(u),st=calcRouteStats(pts);
  $('#rtUnitName').textContent=`${u.name} (${u.id})`;
  $('#rtUnitPartner').textContent=u.partner+' · '+u.loc;
  $('#rtDist').textContent=st.km;
  $('#rtEta').textContent=st.mins;
  $('#rtStatus').textContent=u.gps?`GPS ${u.battery}%`:'Terdaftar';
  $('#rtSteps').innerHTML=pts.map((step,i)=>`<div class="r-step"><span class="r-num ${i===pts.length-1?'dest':''}">${i===0?'A':i===pts.length-1?'B':i}</span><span>${step.dir}</span></div>`).join('');
  $('#rtStartNav').onclick=()=>{toast(`Rute ke ${u.name} (${st.km}, ±${st.mins}) dimulai`);beep()};
  $('#rtDetailBtn').onclick=()=>openSheet(u.id);
}
$('#rtClose').onclick=()=>{selectedMapUnit=null;$('#routeCard').hidden=true;renderMap()};

/* detail unit */
function openSheet(id){
  const u=units.find(x=>x.id===id),p=stats().per[id]||{avg:0,h:0};
  $('#sheet').innerHTML=`<div class="grab"></div><div class="big">${mini('')}</div><h3>${u.name} (${u.id})</h3><p class="muted">${u.partner}</p>
  ${u.gps?`<div class="wave" id="wave">${Array.from({length:42},(_,i)=>`<i style="--h:${12+Math.abs(Math.sin(i*.6))*40}px;animation-delay:${i*.03}s"></i>`).join('')}</div>`:'<div style="height:14px"></div>'}
  <div class="det"><div>Rata-rata pakai<b>${f1(p.avg)} jam/hari</b></div><div>Total jam (catatan)<b>${f1(p.h)} jam</b></div><div>Status<b>${u.status}</b></div><div>${u.gps?'Baterai tracker':'Pengawasan'}<b>${u.gps?u.battery+'%':'Lokasi terdaftar'}</b></div><div style="grid-column:1/-1">${u.gps?'Pembaruan terakhir':'Terakhir diperiksa'}<b>${u.last}</b></div><div style="grid-column:1/-1">Lokasi<b>${u.loc}</b></div></div>
  <p class="note" style="text-align:left;margin:0 0 14px">${u.gps?'GPS hanya info pendukung dan bisa gagal di dalam bangunan; kegagalan GPS bukan bukti kehilangan. Konfirmasi ke mitra dulu.':'Pengawasan dasar: lokasi terdaftar, foto serah terima, pemeriksaan berkala, dan pelaporan insiden.'}</p>
  ${u.gps?'<button class="btn" id="sPing">Bunyikan Playbox</button>':''}
  <button class="btn alt" id="sRoute">Lihat rute di peta</button>
  <button class="btn alt" id="sLog">Isi logbook unit ini</button>`;
  if(u.gps)$('#sPing').onclick=()=>{$('#wave').classList.add('on');beep();setTimeout(()=>$('#wave').classList.remove('on'),1800)};
  $('#sRoute').onclick=()=>{closeSheet();go('map');selectMapRoute(id)};
  $('#sLog').onclick=()=>{go('log');$('#fUnit').value=id};
  $('#sheet').classList.add('on');$('#scrim').classList.add('on');
}
function closeSheet(){$('#sheet').classList.remove('on');$('#scrim').classList.remove('on')}
$('#scrim').onclick=closeSheet;

/* logbook */
function fCalc(){
  const s=$('#fStart').value,e=$('#fEnd').value;
  if(!s||!e){$('#fCalc').textContent='Isi jam mulai dan selesai untuk melihat durasi dan pendapatan.';return null}
  const h=toH(e)-toH(s);if(h<=0){$('#fCalc').textContent='Jam selesai harus setelah jam mulai.';return null}
  const rev=Math.max(0,h*sim.rate-(+$('#fDisc').value||0)-(+$('#fRef').value||0));
  $('#fCalc').innerHTML=`Durasi <b>${f1(h)} jam</b> · Pendapatan rental <b>${rp(rev)}</b>`;return{h,rev};
}
function renderLog(){
  $('#fUnit').innerHTML=units.map(u=>`<option value="${u.id}">${u.name} – ${u.partner}</option>`).join('');
  const curU=$('#logFilterUnit').value||'ALL';
  $('#logFilterUnit').innerHTML=`<option value="ALL">Semua Unit (${units.length})</option>`+units.map(u=>`<option value="${u.id}">${u.id} · ${u.name}</option>`).join('');
  $('#logFilterUnit').value=curU;
  if(!$('#fDate').value)$('#fDate').value=new Date().toISOString().slice(0,10);
  fCalc();

  const q=($('#logSearch').value||'').toLowerCase().trim();
  const uFilt=$('#logFilterUnit').value;
  const pFilt=$('#logFilterPay').value;
  const l=[...logs].sort((a,b)=>b.date.localeCompare(a.date)||b.start.localeCompare(a.start)).filter(x=>{
    if(uFilt!=='ALL'&&x.unit!==uFilt)return false;
    if(pFilt!=='ALL'&&x.pay!==pFilt)return false;
    if(q&&!`${x.id} ${x.unit} ${x.op} ${x.note} ${x.proof} ${x.cond}`.toLowerCase().includes(q))return false;
    return true;
  });

  const totRev=l.reduce((a,b)=>a+b.rev,0),totHrs=l.reduce((a,b)=>a+b.hours,0);
  $('#logSummaryTxt').textContent=`Menampilkan ${l.length} dari ${logs.length} transaksi`;
  $('#logMiniStats').innerHTML=`
    <div class="kpi"><small>Total sesi</small><b>${l.length} sesi</b></div>
    <div class="kpi"><small>Total durasi</small><b>${f1(totHrs)} jam</b></div>
    <div class="kpi"><small>Pendapatan</small><b>${rp(totRev)}</b></div>`;

  const tbody=$('#logTbody');
  if(!l.length){tbody.innerHTML='';$('#logEmpty').hidden=false;return}
  $('#logEmpty').hidden=true;
  tbody.innerHTML=l.map(x=>`<tr>
    <td><div class="td-id">${x.id}</div><div class="td-sub">${x.date}${x.proof?' · '+x.proof:''}</div></td>
    <td><span class="u-tag">${x.unit}</span></td>
    <td><div>${x.start}–${x.end}</div><div class="td-sub">${f1(x.hours)} jam</div></td>
    <td><span class="pay-tag ${x.pay==='Tunai'?'cash':''}">${x.pay}</span></td>
    <td>${badge(x.cond)}${x.note?`<div class="td-sub">${x.note}</div>`:''}</td>
    <td><b>${x.op}</b></td>
    <td class="num"><b>${rp(x.rev)}</b>${(x.disc||x.refund)?`<div class="td-sub">Pot: ${rp((x.disc||0)+(x.refund||0))}</div>`:''}</td>
    <td><button type="button" class="del-btn" data-del="${x.id}" title="Hapus">&times;</button></td>
  </tr>`).join('');

  $$('.del-btn').forEach(b=>b.onclick=()=>{
    logs=logs.filter(item=>item.id!==b.dataset.del);
    save('lp_logs_v4',logs);renderLog();renderUnits();toast('Catatan dihapus');
  });
}
['logSearch','logFilterUnit','logFilterPay'].forEach(id=>{const el=$('#'+id);if(el)el.oninput=renderLog});
$('#btnExportCsv').onclick=()=>{
  const headers=['ID_Transaksi','Unit','Tanggal','Mulai','Selesai','Durasi_Jam','Diskon','Refund','Pendapatan','Metode_Bayar','Bukti','Kondisi','Operator','Catatan'];
  const rows=logs.map(l=>[l.id,l.unit,l.date,l.start,l.end,l.hours,l.disc||0,l.refund||0,l.rev,l.pay,l.proof||'',l.cond,l.op,`"${(l.note||'').replace(/"/g,'""')}"`].join(','));
  const blob=new Blob([[headers.join(','),...rows].join('\n')],{type:'text/csv;charset=utf-8;'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=`logbook-lagiplay-${new Date().toISOString().slice(0,10)}.csv`;a.click();
  toast('CSV Logbook diunduh');
};
function seg(sel,set){$$(sel+' button').forEach(b=>b.onclick=()=>{set(b.dataset.v);$$(sel+' button').forEach(x=>x.classList.toggle('on',x===b))})}
seg('#fCond',v=>cond=v);seg('#fPay',v=>pay=v);
['fStart','fEnd','fDisc','fRef'].forEach(i=>$('#'+i).oninput=fCalc);
$('#logForm').onsubmit=e=>{e.preventDefault();const c=fCalc();if(!c){toast('Periksa jam mulai dan selesai');return}
  const d=$('#fDate').value,u=$('#fUnit').value,s=$('#fStart').value;
  logs.push({id:'TRX-'+u+'-'+d.replace(/-/g,'')+'-'+s.replace(':',''),unit:u,date:d,start:s,end:$('#fEnd').value,hours:c.h,disc:+$('#fDisc').value||0,refund:+$('#fRef').value||0,rev:c.rev,pay,cond,op:$('#fOp').value.trim().toUpperCase(),note:$('#fNote').value.trim(),proof:$('#fProof').value.trim()});
  save('lp_logs_v4',logs);
  const st=units.find(x=>x.id===u);if(st&&cond!=='Normal')st.status=cond;
  save('lp_units_v4',units);
  e.target.reset();$('#fDate').value=new Date().toISOString().slice(0,10);cond='Normal';pay='Tunai';$$('#fCond button,#fPay button').forEach(b=>b.classList.toggle('on',b.dataset.v==='Normal'||b.dataset.v==='Tunai'));
  renderLog();renderUnits();toast('Catatan disimpan')};

/* QR */
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function renderQR(){
  if(!units.some(u=>u.id===qrUnit))qrUnit=units[0]?.id||'PB-01';
  $('#qrUnits').innerHTML=units.map(u=>`<button data-id="${u.id}" class="${u.id===qrUnit?'on':''}">${u.id}</button>`).join('');
  $$('#qrUnits button').forEach(b=>b.onclick=()=>{qrUnit=b.dataset.id;renderQR()});
  const N=29;let seed=hash(qrUnit),r=()=>(seed=Math.imul(seed^seed>>>15,2246822507)>>>0,(seed&255)/255);
  const fin=(x,y)=>[[0,0],[N-7,0],[0,N-7]].some(([a,b])=>x>=a&&x<a+7&&y>=b&&y<b+7);
  let s='';
  [[0,0],[N-7,0],[0,N-7]].forEach(([a,b])=>{s+=`<rect x="${a}" y="${b}" width="7" height="7" fill="#000"/><rect x="${a+1}" y="${b+1}" width="5" height="5" fill="#fff"/><rect x="${a+2}" y="${b+2}" width="3" height="3" fill="#000"/>`});
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(fin(x,y)||(x<8&&y<8)||(x>N-9&&y<8)||(x<8&&y>N-9))continue;if(r()>.52)s+=`<rect x="${x}" y="${y}" width="1" height="1"/>`}
  $('#qrSvg').innerHTML=s;
  const u=units.find(x=>x.id===qrUnit);
  $('#qrName').textContent=u.name;$('#qrUrl').textContent='lagiplay.example/logbook?unit='+u.id;
  $('#qrOpen').onclick=()=>{go('log');$('#fUnit').value=u.id;toast('Formulir '+u.id+' dibuka')};
}

/* ringkasan */
function calc(){const g=sim.rate*sim.hours*sim.days,lp=g*sim.share/100,sur=lp-sim.cost;return{g,lp,mt:g-lp,sur,pay:sur>0?sim.invest/sur:null}}
function hbars(obj,max,unit){return Object.entries(obj).map(([k,v])=>`<div class="hb"><span>${k}</span><div class="prog"><i style="width:${max?v/max*100:0}%"></i></div><b>${f1(v)} ${unit}</b></div>`).join('')}
function renderDash(){
  const st=stats(),tot=logs.reduce((a,l)=>a+l.rev,0),warn=units.filter(u=>u.status!=='Normal').length;
  $('#kpis').innerHTML=[['Rata-rata jam/unit/hari',f1(st.avg)+' jam'],['Total jam tercatat',f1(st.total)+' jam'],['Total pendapatan',rp(tot)],['Perlu perhatian',warn+' / '+units.length+' unit']].map(k=>`<div class="kpi"><small>${k[0]}</small><b>${k[1]}</b></div>`).join('');
  const topArea=Object.entries(st.area).sort((a,b)=>b[1]-a[1])[0]||['-',0],topBand=Object.entries(st.band).sort((a,b)=>b[1]-a[1])[0]||['-',0];
  const near=[2,4,6].reduce((a,b)=>Math.abs(b-st.avg)<Math.abs(a-st.avg)?b:a);
  const mx=Math.max(...Object.values(st.area),1),mb=Math.max(...Object.values(st.band),1);
  $('#usage').innerHTML=`
  <div class="card"><h3>Rata-rata pemakaian Playbox</h3>
    <div class="hero-n">${f1(st.avg)} <small>jam/unit/hari</small></div>
    <div class="prog tgt"><i style="width:${Math.min(100,st.avg/6*100)}%"></i><b style="left:${4/6*100}%"></b></div>
    <p class="note">Target utilisasi ≥4 jam terjual/unit/hari (Tabel 4.4). ${st.avg>=4?'Terpenuhi pada data ilustrasi.':'Belum terpenuhi pada data ilustrasi.'}</p>
    <div class="scn">${[[2,'Rendah'],[4,'Dasar'],[6,'Tinggi']].map(([h,l])=>`<span class="${h===near?'on':''}">${l}<br>${h} jam/hari</span>`).join('')}</div>
    <p class="note">Skenario simulasi laporan: 2 / 4 / 6 jam per hari pada tarif ${rp(RATE)}/jam.</p></div>
  <div class="card"><h3>Area dan jam pemakaian</h3>${hbars(st.area,mx,'jam')}
    <p class="note">Terbanyak: <b>${topArea[0]}</b>. Kampus/event baru dipertimbangkan di fase berikutnya setelah izin penyelenggara.</p>
    <h3 style="margin-top:18px">Jam ramai</h3>${hbars(st.band,mb,'jam')}
    <p class="note">Paling ramai: <b>${topBand[0]}</b>.</p></div>
  <div class="card wide"><h3>Ringkasan perangkat</h3><div class="devs">${units.map(u=>{const p=st.per[u.id]||{days:new Set(),h:0,rev:0,avg:0};return`<div class="dev"><div><b>${u.name} · ${u.area}</b><small>${p.days.size} hari tercatat · ${f1(p.h)} jam · ${rp(p.rev)}</small><small>${u.gps?'GPS opsional · baterai '+u.battery+'% · '+u.last:'Tanpa GPS · '+u.last}</small></div><div style="text-align:right"><b>${f1(p.avg)} jam/hari</b>${badge(u.status)}</div><div class="prog tgt"><i style="width:${Math.min(100,p.avg/6*100)}%"></i><b style="left:${4/6*100}%"></b></div></div>`}).join('')}</div>
    <p class="note">Data ilustrasi untuk prototype. Garis hitam = target 4 jam/hari. Data pilot nyata belum ada.</p></div>
  <div class="card wide"><h3>Use case: alur layanan Smart Playbox</h3>
    <div class="roles"><span><b>Owner</b> (Surabaya): setujui investasi/kontrak, evaluasi</span><span><b>PIC LagiPlay</b>: inventaris, rekonsiliasi mingguan</span><span><b>Staf mitra</b>: catat sesi dan transaksi harian</span></div>
    <ol class="flow">${FLOW.map((f,i)=>`<li><button data-go="${f[3]}"><i>${i+1}</i><span><b>${f[0]}</b> · ${f[1]}<small>${f[2]}</small></span><em>${f[4]} →</em></button></li>`).join('')}</ol>
    <p class="note">Mengacu Tabel 2.2 dan SOP Lampiran A. Ketuk langkah untuk membuka layar terkait.</p></div>`;
  $$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=d.toISOString().slice(0,10);return{l:['Mg','Sn','Sl','Rb','Km','Jm','Sb'][d.getDay()],v:logs.filter(x=>x.date===k).reduce((a,x)=>a+x.rev,0)}});
  const mxv=Math.max(...days.map(d=>d.v),1);
  $('#bars').innerHTML=days.map(d=>`<div><span style="height:${d.v/mxv*85}%"></span>${d.l}</div>`).join('');
  const f=[['rate','Tarif per jam',2000,20000,1000,rp],['hours','Jam per hari',1,12,.5,v=>v+' jam'],['days','Hari per bulan',10,30,1,v=>v+' hari'],['share','Bagi hasil LagiPlay',40,90,5,v=>v+'%'],['cost','Biaya rutin bulanan',0,500000,25000,rp]];
  $('#sim').innerHTML=`<div class="seg" id="preset"><button data-p="base" class="${sim.invest===425000?'on':''}">Tanpa GPS · Rp425rb</button><button data-p="gps" class="${sim.invest===950000?'on':''}">Dengan GPS · Rp950rb</button></div><p class="note" style="margin:8px 0 14px">Anggaran awal ${rp(sim.invest)}</p>`+f.map(([k,l,mn,mx2,s,fm])=>`<label>${l}<b id="o-${k}">${fm(sim[k])}</b></label><input type="range" data-k="${k}" min="${mn}" max="${mx2}" step="${s}" value="${sim[k]}">`).join('');
  $$('#preset button').forEach(b=>b.onclick=()=>{Object.assign(sim,b.dataset.p==='base'?{invest:425000,cost:175000}:{invest:950000,cost:200000});save('lp_sim_v4',sim);renderDash()});
  $$('#sim input').forEach(i=>i.oninput=()=>{sim[i.dataset.k]=+i.value;const m=f.find(x=>x[0]===i.dataset.k);$('#o-'+i.dataset.k).textContent=m[5](sim[i.dataset.k]);save('lp_sim_v4',sim);simOut()});
  simOut();
  $('#road').innerHTML=ROADMAP.map(r=>`<li><b>${r[1]}</b><small>${r[0]}</small></li>`).join('');
  $('#risk').innerHTML=RISKS.map(r=>`<div class="risk"><b>${r[0]}</b><span>${r[1]}</span></div>`).join('');
}
function simOut(){const c=calc();$('#simOut').innerHTML=`<div><span>Pendapatan kotor/bulan</span><span>${rp(c.g)}</span></div><div><span>LagiPlay (${sim.share}%)</span><span>${rp(c.lp)}</span></div><div><span>Mitra (${100-sim.share}%)</span><span>${rp(c.mt)}</span></div><div><span>Surplus kas LagiPlay</span><span>${rp(c.sur)}</span></div><div><span>Balik modal sederhana</span><span>${c.pay?c.pay.toFixed(2).replace('.',',')+' bulan':'—'}</span></div>`}

renderUnits();renderMap();renderLog();
})();

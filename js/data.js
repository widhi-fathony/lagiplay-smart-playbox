// Data ILUSTRATIF untuk prototype (belum ada data pilot). Acuan angka: laporan Tubes 2 Kelompok 5.
const RATE=8000;
const BASECAMP={name:'Ruko utama LagiPlay',x:250,y:250};
function daysAgo(n){const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)}
function toH(t){const[a,b]=t.split(':');return +a+ +b/60}
const AREAS=['Kafe/warkop mitra','Ruko utama','Kampus/event (fase lanjut)'];
const SEED_UNITS=[
 {id:'PB-01',name:'Playbox 01',partner:'Kafe/warkop mitra (pilot)',city:'Mitra pilot',area:AREAS[0],x:120,y:170,battery:82,gps:true,status:'Normal',last:'Live · Baru saja',loc:'Lokasi terdaftar: kafe mitra, Kab. Bogor',
  path:[{x:120,y:170},{x:126,y:167},{x:131,y:173},{x:123,y:176}],
  routePts:[{x:250,y:250,dir:'Berangkat dari Ruko utama LagiPlay'},{x:195,y:215,dir:'Ikuti Jl. Raya Bogor arah Barat Laut'},{x:145,y:185,dir:'Masuk jalur akses kafe mitra'},{x:120,y:170,dir:'Tiba di Kafe/warkop mitra (pilot)'}]},
 {id:'PB-02',name:'Playbox 02',partner:'Ruko utama LagiPlay',city:'Ruko utama',area:AREAS[1],x:250,y:250,battery:null,gps:false,status:'Normal',last:'Inventaris kemarin',loc:'Ruko utama, Kab. Bogor',
  routePts:[{x:250,y:250,dir:'Unit berada di Ruko utama LagiPlay'}]},
 {id:'PB-03',name:'Playbox 03',partner:'Ruko utama LagiPlay',city:'Ruko utama',area:AREAS[1],x:215,y:330,battery:null,gps:false,status:'Perlu perbaikan',last:'Inventaris 3 hari lalu',loc:'Ruko utama, Kab. Bogor',
  routePts:[{x:250,y:250,dir:'Dari Ruko utama menuju ruang servis Selatan'},{x:215,y:330,dir:'Tiba di titik servis Playbox 03'}]},
 {id:'PB-04',name:'Playbox 04',partner:'Ruko utama LagiPlay',city:'Ruko utama',area:AREAS[1],x:290,y:150,battery:null,gps:false,status:'Normal',last:'Inventaris kemarin',loc:'Ruko utama, Kab. Bogor',
  routePts:[{x:250,y:250,dir:'Dari Ruko utama menuju koridor Timur Laut'},{x:290,y:150,dir:'Tiba di titik simpan Playbox 04'}]}
];
const S=(u,d,s,e,disc=0,cond='Normal',op='AR',note='',pay='Tunai',proof='')=>{const h=toH(e)-toH(s),date=daysAgo(d);
 return{id:'TRX-'+u+'-'+date.replace(/-/g,'')+'-'+s.replace(':',''),unit:u,date,start:s,end:e,hours:h,disc,refund:0,rev:Math.max(0,h*RATE-disc),pay,cond,op,note,proof:proof||(pay==='Non-tunai'?'QRIS-7412':'STRUK-108')}};
const SEED_LOGS=[
 S('PB-01',1,'15:00','19:30',0,'Normal','AR','','Tunai','STRUK-201'),
 S('PB-01',2,'16:00','20:00',0,'Normal','AR','','Non-tunai','QRIS-8821'),
 S('PB-01',3,'18:00','22:00',2000,'Normal','AR','Promo akhir pekan','Tunai','STRUK-198'),
 S('PB-01',4,'14:30','17:30',0,'Normal','AR','','Tunai','STRUK-194'),
 S('PB-01',5,'19:00','23:00',0,'Normal','AR','','Non-tunai','QRIS-8790'),
 S('PB-01',6,'17:00','21:30',0,'Normal','AR','','Tunai','STRUK-189'),
 S('PB-02',1,'16:00','19:00',0,'Normal','AR','','Tunai','STRUK-204'),
 S('PB-02',2,'13:00','15:30',0,'Normal','AR','','Non-tunai','QRIS-8835'),
 S('PB-02',4,'18:00','21:00',0,'Normal','AR','','Tunai','STRUK-195'),
 S('PB-02',6,'15:00','17:00',0,'Normal','AR','','Tunai','STRUK-190'),
 S('PB-03',1,'19:00','23:00',0,'Normal','RN','','Tunai','STRUK-205'),
 S('PB-03',3,'20:00','23:30',0,'Perlu perbaikan','RN','Controller kiri longgar','Tunai','STRUK-199'),
 S('PB-03',5,'12:00','15:00',0,'Normal','RN','','Tunai','STRUK-192'),
 S('PB-04',2,'14:00','16:00',0,'Normal','AR','','Non-tunai','QRIS-8840'),
 S('PB-04',5,'18:00','20:00',0,'Normal','AR','','Tunai','STRUK-193')
];
const SIM_DEFAULT={rate:8000,hours:4,days:26,share:70,cost:200000,invest:950000};
// Tabel 2.2 alur layanan -> layar prototype
const FLOW=[
 ['Persiapan','PIC LagiPlay','ID aset, foto, daftar komponen','qr','QR'],
 ['Serah terima','PIC + mitra','Berita acara dan lokasi terdaftar','map','Peta'],
 ['Penggunaan','Staf mitra','Jam mulai/selesai, tarif, bukti bayar','log','Logbook'],
 ['Penutupan harian','Staf mitra','Rekap pendapatan dan kondisi','log','Logbook'],
 ['Rekonsiliasi','PIC LagiPlay','Selisih billing, tindak lanjut','dash','Ringkasan'],
 ['Evaluasi','Owner','Lanjut, perbaiki, atau relokasi','dash','Ringkasan']
];
// Tabel 4.2
const ROADMAP=[
 ['Minggu 1','Validasi kebutuhan, audit aset dan anggaran'],
 ['Minggu 2','Rancang logbook, label, SOP; seleksi mitra'],
 ['Minggu 3','Survei, negosiasi, perjanjian'],
 ['Minggu 4','Instalasi, pelatihan, uji transaksi (GPS bila disetujui)'],
 ['Minggu 5–6','Soft launching satu unit'],
 ['Minggu 7','Evaluasi biaya, permintaan, kepatuhan'],
 ['Minggu 8','Keputusan: lanjut terbatas, ulang pilot, atau berhenti']
];
// Tabel 5.3 (ringkas)
const RISKS=[
 ['Kehilangan/pemindahan tanpa izin','Kontrak, inventaris, inspeksi, opsi GPS (PIC)'],
 ['Kerusakan/overheating','Ventilasi, inspeksi, hentikan penggunaan jika tidak aman'],
 ['Selisih transaksi','Billing, bukti bayar, rekonsiliasi mingguan (PIC)'],
 ['GPS offline/baterai habis','Cek daya, lokasi terakhir, konfirmasi mitra. Bukan bukti kehilangan'],
 ['Pelaporan terlambat','Formulir sederhana, pengingat, rekap harian'],
 ['Konflik bagi hasil','Definisi pendapatan, jadwal transfer, kontrak (owner)']
];

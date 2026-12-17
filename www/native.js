/* Lớp thay thế cho bản app: OCR offline (Tesseract), lưu/chia sẻ file, kho lưu trên máy (IndexedDB) */
(function(){
  const Cap=window.Capacitor,isNative=!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());

  /* ---- OCR offline ---- */
  let worker=null,logCb=null;
  async function getWorker(){
    if(!worker)worker=Tesseract.createWorker('vie',1,{workerPath:'lib/tess/worker.min.js',corePath:'lib/tess/core',langPath:'lib/tess/lang',gzip:true,workerBlobURL:false,
      logger:m=>{if(logCb&&m.status)logCb(m)}});
    return worker}
  const ST={'loading tesseract core':'Đang nạp bộ đọc chữ','initializing tesseract':'Đang khởi động','loading language traineddata':'Đang nạp dữ liệu tiếng Việt','initializing api':'Đang khởi động','recognizing text':'Đang nhận dạng chữ'};
  async function recognize(blob,onText){
    logCb=m=>onText&&onText({text:(ST[m.status]||m.status)+'… '+Math.round((m.progress||0)*100)+'%'});
    const w=await getWorker();const r=await w.recognize(blob);logCb=null;
    return r.data.text.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}

  /* ---- tách trường chứng từ từ văn bản ---- */
  const money=s=>{const n=Number(String(s).replace(/[^\d]/g,''));return n>=1000?n:null};
  function parse(t){
    const T=t.replace(/\r/g,''),line=re=>{const m=T.match(re);return m?m[1].trim().replace(/\s{2,}/g,' '):''};
    const o={loai:'',so:'',ngay:'',doi_tac:'',dia_chi:'',noi_dung:'',so_tien:null,ma_so_thue:'',ghi_chu:'Đọc offline, nên kiểm tra lại'};
    const L=T.match(/(PHI[ẾE]U\s+(?:THU|CHI|XU[ẤA]T\s+KHO|NH[ẬA]P\s+KHO)|H[OÓ]A?\s*Đ[ƠO]N(?:\s+(?:GI[ÁA]\s+TR[ỊI]\s+GIA\s+T[ĂA]NG|GTGT|B[ÁA]N\s+H[ÀA]NG))?|BI[ÊE]N\s+LAI[^\n]{0,30}|BI[ÊE]N\s+B[ẢA]N[^\n]{0,40}|H[ỢO]P\s+Đ[ỒO]NG[^\n]{0,40}|GI[ẤA]Y\s+[^\n]{3,40})/i);
    if(L)o.loai=L[1].trim().toLowerCase().replace(/^./,c=>c.toUpperCase());
    const sos=[...T.matchAll(/(M[ẫa]u\s*)?S[ốo]\s*(?:phi[ếe]u|H[ĐD]|h[óo]a\s*đ[ơo]n|ch[ứu]ng\s*t[ừu])?\s*[:.]\s*([A-Z0-9][A-Z0-9\/\-.]{2,20})/gi)].filter(m=>!m[1]).map(m=>m[2].replace(/[.\-]+$/,''));
    o.so=sos.find(x=>/[A-Z]/i.test(x)&&/\d{3}/.test(x))||sos.find(x=>/\d{3}/.test(x))||'';
    let m=T.match(/ng[àa]y\s*(\d{1,2})\s*th[áa]ng\s*(\d{1,2})\s*n[ăa]m\s*(\d{4})/i)||T.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/);
    if(m)o.ngay=m[1].padStart(2,'0')+'/'+m[2].padStart(2,'0')+'/'+m[3];
    o.doi_tac=line(/(?:H[ọo]\s*(?:v[àa]\s*)?t[êe]n[^:\n]{0,25}|Ng[ưu][ờo]i\s*n[ộo]p\s*ti[ềe]n|Ng[ưu][ờo]i\s*mua\s*h[àa]ng|Kh[áa]ch\s*h[àa]ng|T[êe]n\s*đ[ơo]n\s*v[ịi]|Đ[ơo]n\s*v[ịi]\s*b[áa]n\s*h[àa]ng)\s*[:.]\s*([^\n]{2,80})/i);
    o.dia_chi=line(/Đ[ịi]a\s*ch[ỉi]\s*[:.]\s*([^\n]{4,120})/i);
    o.noi_dung=line(/(?:L[ýy]\s*do[^:\n]{0,10}|N[ộo]i\s*dung|Di[ễe]n\s*gi[ảa]i)\s*[:.]\s*([^\n]{2,120})/i);
    o.ma_so_thue=(line(/(?:MST|M[ãa]\s*s[ốo]\s*thu[ếe])\s*[:.]?\s*([\d][\d\- ]{8,15})/i)).replace(/\s/g,'');
    const nums=[];for(const ln of T.split('\n')){const ms=ln.match(/\d{1,3}(?:[.,]\d{3})+/g);if(!ms)continue;const key=/(t[ổo]ng\s*c[ộo]ng|^\W*c[ộo]ng\b|\bc[ộo]ng\s+\d|total)/i.test(ln)?3:/s[ốo]\s*ti[ềe]n|thanh\s*to[áa]n/i.test(ln)?2:/th[àa]nh\s*ti[ềe]n/i.test(ln)?1:0;for(const x of ms){const v=money(x);if(v)nums.push([v,key])}}
    const top=Math.max(0,...nums.map(n=>n[1])),k=nums.filter(n=>n[1]===top);o.so_tien=top?k[k.length-1][0]:(nums.length?Math.max(...nums.map(n=>n[0])):null);
    return o}

  const smp=async(prompt,opt)=>({text:await recognize(opt.images[0],opt.onText),truncated:false});
  smp.json=async(prompt,opt)=>parse(await recognize(opt.images[0]));
  smp.limits=async()=>({images:true});

  /* ---- lưu & chia sẻ file ---- */
  const b64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(b)});
  let dl=null,print=null;
  if(isNative){const FS=Cap.registerPlugin('Filesystem'),SH=Cap.registerPlugin('Share'),PR=Cap.registerPlugin('Printer');
    print=async(blob,name)=>{const r=await FS.writeFile({path:'in-'+Date.now()+'.pdf',data:await b64(blob),directory:'CACHE'});return PR.printPdf({uri:r.uri,name})};
    dl={save:async({filename,data})=>{const r=await FS.writeFile({path:filename,data:await b64(data),directory:'CACHE'});
      try{await SH.share({title:filename,files:[r.uri],dialogTitle:'Lưu hoặc gửi file'})}catch(e){if(!/cancel/i.test(e&&e.message||''))throw e}}}}

  /* ---- kho lưu trên máy ---- */
  let dbp=null;const idb=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('docscan',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(store,mode,fn)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(store,mode),s=t.objectStore(store),q=fn(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
  const urls={};const subs=[];
  async function notify(){const keys=await tx('docs','readonly',s=>s.getAllKeys()),vals=await tx('docs','readonly',s=>s.getAll());
    for(const v of vals)if(v.thumb&&!urls[v.thumb]){const b=await tx('blobs','readonly',s=>s.get(v.thumb));if(b)urls[v.thumb]=URL.createObjectURL(b)}
    const snap={docs:keys.map((k,i)=>({id:k,data:()=>vals[i]}))};subs.forEach(f=>f(snap))}
  const db={collection:()=>({onSnapshot:(cb)=>{subs.push(cb);notify();return()=>{}}}),
    doc:path=>{const id=path.split('/').pop();return{set:async o=>{await tx('docs','readwrite',s=>s.put(o,id));notify()},delete:async()=>{await tx('docs','readwrite',s=>s.delete(id));notify()}}}};
  const as={upload:async b=>{const id='b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await tx('blobs','readwrite',s=>s.put(b,id));return{id,sizeBytes:b.size,url:''}},
    delete:async id=>{if(urls[id]){URL.revokeObjectURL(urls[id]);delete urls[id]}await tx('blobs','readwrite',s=>s.delete(id))},
    get:id=>tx('blobs','readonly',s=>s.get(id))};

  window.NATIVE={isNative,print,smp,dl,db,as,url:id=>urls[id]||'',live:!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)};
})();

// Copies the offline libraries the app needs from node_modules into www/lib
import {cpSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
const nm='node_modules/',L='www/lib/';
mkdirSync(L+'tess/core',{recursive:true});mkdirSync(L+'tess/lang',{recursive:true});mkdirSync(L+'fonts/files',{recursive:true});
const cp=(a,b)=>cpSync(nm+a,L+b);
cp('@capacitor/core/dist/capacitor.js','capacitor.js');
cp('jspdf/dist/jspdf.umd.min.js','jspdf.umd.min.js');
cp('xlsx/dist/xlsx.full.min.js','xlsx.full.min.js');
cp('jsqr/dist/jsQR.js','jsQR.js');
cp('@zxing/library/umd/index.min.js','zxing.min.js');
cp('tesseract.js/dist/tesseract.min.js','tess/tesseract.min.js');
cp('tesseract.js/dist/worker.min.js','tess/worker.min.js');
for(const f of readdirSync(nm+'tesseract.js-core'))if(/lstm\.wasm\.js$/.test(f))cp('tesseract.js-core/'+f,'tess/core/'+f);
cp('@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz','tess/lang/vie.traineddata.gz');
let css='';const fd=nm+'@fontsource/be-vietnam-pro/';
for(const w of[400,500,600,700]){let c=readFileSync(fd+w+'.css','utf8');
  c=c.replace(/@font-face\s*{[^}]*}/g,b=>/vietnamese|latin-ext|-latin-/.test(b)?b:'').replace(/url\(\.\/files\/([^)]+)\)/g,(m,f)=>{if(f.endsWith('.woff2'))cpSync(fd+'files/'+f,L+'fonts/files/'+f);return 'url(./files/'+f+')'}).replace(/,\s*url\(\.\/files\/[^)]+\.woff\)\s*format\('woff'\)/g,'');
  css+=c}
writeFileSync(L+'fonts/fonts.css',css);console.log('libs copied');

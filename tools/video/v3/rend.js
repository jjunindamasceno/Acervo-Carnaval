/* node rend.js <v|h> <saida.mp4|pasta> [tempos] ; PARTE=k/N para dividir */
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
const [,,modo,saida,am]=process.argv,FPS=60,T=JSON.parse(fs.readFileSync('tempos3.json')),CAP=JSON.parse(fs.readFileSync('../capas.json'));const [W,H]=modo==='h'?[1920,1080]:[1080,1920];
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERRO',e.message));p.on('console',m=>console.log(m.text()));
await p.addInitScript(([B,c])=>{window.BAT=B;window.CAPAS=c},[T.B,CAP]);await p.goto('file://'+path.resolve('filme.html')+(modo==='h'?'?h':''));await p.evaluate(()=>window.pronto);
if(am){fs.mkdirSync(saida,{recursive:true});for(const t of am.split(',')){await p.evaluate(t=>render(t),+t*T.B);await p.screenshot({path:path.join(saida,modo+(+t).toFixed(2).padStart(5,'0')+'.jpg'),type:'jpeg',quality:85})}await b.close();return}
const [k,N]=process.env.PARTE.split('/').map(Number),tot=Math.round(T.total*FPS),tam=Math.ceil(tot/N);
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',saida],{stdio:['pipe','inherit','inherit']});
for(let i=k*tam;i<Math.min(tot,(k+1)*tam);i++){await p.evaluate(t=>render(t),i/FPS);const s=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('parte',k);await b.close()})()

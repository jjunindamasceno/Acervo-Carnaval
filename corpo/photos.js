// Fotos de progresso: ficam no IndexedDB deste aparelho. Nada é enviado.
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('medida-fotos',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const run=async(mode,f)=>{const db=await open();try{return await new Promise((ok,no)=>{const t=db.transaction('f',mode),q=f(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}finally{db.close()}};
export const all=async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id-b.id);
export const del=id=>run('readwrite',s=>s.delete(id));
export const clear=()=>run('readwrite',s=>s.clear());
export const put=o=>run('readwrite',s=>s.add(o));
// reduz para no máximo 1280 px; o redesenho também descarta localização e outros dados da câmera
export async function add(file,d,pose){
  const b=await createImageBitmap(file),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close?.();
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));if(!blob)throw Error('imagem');return put({d,pose,blob})}
const url=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
export const dump=async()=>Promise.all((await all()).map(async({d,pose,blob})=>({d,pose,u:await url(blob)})));
export async function restore(a){for(const{d,pose,u}of a){if(!/^data:image\/jpeg;base64,/.test(u)||!/^\d{4}-\d\d-\d\d$/.test(d))continue;const s=atob(u.split(',')[1]),x=Uint8Array.from(s,c=>c.charCodeAt(0));await put({d,pose:['frente','lado','costas'].includes(pose)?pose:'frente',blob:new Blob([x],{type:'image/jpeg'})})}}

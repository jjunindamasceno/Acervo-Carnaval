// Corpo 3D: malha anatômica do MakeHuman (CC0) deformada até bater com as medidas da fita.
import * as T from './vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Preenche o que não foi medido com uma estimativa a partir de altura, peso e sexo.
export function fill(m,sex,H){
  const bmi=m.kg/(H/100)**2,f=sex==='f',e=bmi-23,w=m.cintura||H*((f?.43:.47)+e*.0125);
  const d={pescoco:H*((f?.19:.213)+e*.0025),torax:H*((f?.51:.545)+e*.0095),cintura:w,abdomen:w*(f?1.07:1.03),
    quadril:H*((f?.575:.545)+e*.0095),coxa:H*((f?.335:.315)+e*.0065),panturrilha:H*(.207+e*.003),braco:H*((f?.162:.178)+e*.0045)};
  const o={kg:m.kg};for(const k in d)o[k]=+m[k]||d[k];return o;
}
// Efeito médio e ilustrativo de mudar de peso sobre cada circunferência (cm por kg).
export function project(m,kg){
  const r={pescoco:.15,torax:.55,cintura:.9,abdomen:1,quadril:.6,coxa:.4,panturrilha:.15,braco:.2},o={kg};
  for(const k in r)o[k]=Math.max(m[k]*.6,m[k]-(m.kg-kg)*r[k]);return o;
}

const cache={};
async function load(sex){
  return cache[sex]??=(async()=>{
    const r=await fetch(`model/${sex}.bin`);if(!r.ok)throw Error('modelo '+r.status);
    const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(buf).getUint32(0,true);
    const h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,get=(C,[p,l])=>new C(buf.slice(o+p,o+p+l*C.BYTES_PER_ELEMENT));
    const pos=Float32Array.from(get(Int16Array,h.pos),v=>v*h.scale); // cm
    const M={};for(const m of h.morphs)M[m.k]={i:get(Uint16Array,m.i),d:Float32Array.from(get(Int16Array,m.d),v=>v*h.scale)};
    const parts=h.parts.map(p=>({k:p.k,s:get(Uint16Array,p.s),uv:get(Float32Array,p.uv),t:get(Uint16Array,p.t)}));
    // laços da fita métrica já projetados no plano, com o efeito de cada variação
    const at=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,new Map(Array.from(m.i,(v,j)=>[v,j*3]))]));
    const loops={};for(const[k,l]of Object.entries(h.loops)){
      const pr=f=>{const o=new Float32Array(l.a.length*2);l.a.forEach((a,i)=>{const b=l.b[i],t=l.t[i],p=f(a),q=f(b);for(let c=0;c<3;c++){const x=p[c]*(1-t)+q[c]*t;o[i*2]+=x*l.u[c];o[i*2+1]+=x*l.v[c]}});return o};
      loops[k]={b:pr(v=>[pos[v*3],pos[v*3+1],pos[v*3+2]]),m:Object.fromEntries(Object.entries(M).map(([q,m])=>[q,pr(v=>{const j=at[q].get(v);return j===undefined?[0,0,0]:[m.d[j],m.d[j+1],m.d[j+2]]})]))}}
    let hi=0,lo=0;const sk=parts[0].s;for(const v of sk){if(pos[v*3+1]>pos[hi*3+1])hi=v;if(pos[v*3+1]<pos[lo*3+1])lo=v}
    const dy=Object.fromEntries(Object.entries(M).map(([q,m])=>{const g=v=>{const j=at[q].get(v);return j===undefined?0:m.d[j+1]};return[q,g(hi)-g(lo)]}));
    return{pos,M,parts,loops,H:pos[hi*3+1]-pos[lo*3+1],dy,mask:get(Uint8Array,h.mask)};
  })().catch(e=>{delete cache[sex];throw e});
}
function hull(p){ // perímetro do contorno convexo: é o que a fita mede
  const q=[];for(let i=0;i<p.length;i+=2)q.push([p[i],p[i+1]]);q.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const half=a=>{const h=[];for(const c of a){while(h.length>1){const x=h[h.length-2],y=h[h.length-1];if((y[0]-x[0])*(c[1]-x[1])-(y[1]-x[1])*(c[0]-x[0])>0)break;h.pop()}h.push(c)}h.pop();return h};
  const h=half(q).concat(half(q.reverse()));let s=0;h.forEach((a,i)=>{const b=h[(i+1)%h.length];s+=Math.hypot(a[0]-b[0],a[1]-b[1])});return s}
const PAIR={pescoco:'neck',torax:'bust',cintura:'waist',abdomen:'belly',quadril:'hips',coxa:'thigh',panturrilha:'calf',braco:'upperarm'};
const coefs=x=>{const c={arms:clamp(x.w*.9,0,1)};for(const k in x)if(x[k])c[k+(x[k]>0?'+':'-')]=Math.abs(x[k]);return c};
function fit(D,m,H){
  const x={w:0,neck:0,bust:0,waist:0,belly:0,hips:0,thigh:0,calf:0,upperarm:0};
  const size=k=>{const c=coefs(x),l=D.loops[k],p=l.b.slice();let h=D.H;for(const q in c){const d=l.m[q],w=c[q];h+=D.dy[q]*w;for(let i=0;i<p.length;i++)p[i]+=d[i]*w}return hull(p)*H/h};
  let best=1e9,bw=0;for(let w=-1;w<=1.5;w+=.05){x.w=w;let e=0;for(const k in PAIR){const r=size(k)/m[k]-1;e+=r*r*(k==='abdomen'||k==='cintura'?2:1)}if(e<best){best=e;bw=w}}x.w=bw;
  for(let n=0;n<7;n++)for(const k in PAIR){const v=PAIR[k],x0=x[v],a=size(k),e=m[k]-a;if(Math.abs(e)<.15)continue;x[v]=x0+(e>0?.12:-.12);const g=(size(k)-a)/(e>0?.12:-.12);x[v]=g>.2?clamp(x0+clamp(e/g,-.6,.6)*.85,v==='belly'?-1.2:-1.4,v==='belly'?3:1.8):x0}
  x.err=Object.fromEntries(Object.keys(PAIR).map(k=>[k,+(size(k)-m[k]).toFixed(1)]));return x;
}
function shape(D,x,H,arms){
  const{err,...y}=x,c=coefs(y);if(arms!==undefined)c.arms=arms;const p=D.pos.slice();let h=D.H;
  for(const q in c){const{i,d}=D.M[q],w=c[q];h+=D.dy[q]*w;for(let j=0;j<i.length;j++){const v=i[j]*3;p[v]+=d[j*3]*w;p[v+1]+=d[j*3+1]*w;p[v+2]+=d[j*3+2]*w}}
  const s=H/h;let lo=1e9;for(const v of D.parts[0].s)lo=Math.min(lo,p[v*3+1]);for(let i=0;i<p.length;i+=3){p[i]*=s;p[i+1]=(p[i+1]-lo)*s;p[i+2]*=s}return p}
function normals(D,p){const n=new Float32Array(p.length);
  for(const{s,t}of D.parts)for(let i=0;i<t.length;i+=3){const a=s[t[i]]*3,b=s[t[i+1]]*3,c=s[t[i+2]]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;for(const q of[a,b,c]){n[q]+=X;n[q+1]+=Y;n[q+2]+=Z}}
  for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return n}

function blur(D,h,n){const{s,t}=D.parts[0],a=new Float32Array(h.length),c=new Float32Array(h.length);
  while(n--){a.fill(0);c.fill(0);for(let i=0;i<t.length;i+=3){const x=s[t[i]],y=s[t[i+1]],z=s[t[i+2]],m=h[x]+h[y]+h[z];for(const v of[x,y,z]){a[v]+=m;c[v]+=3}}for(let i=0;i<h.length;i++)if(c[i])h[i]=a[i]/c[i]}}

const tex={},loader=new T.TextureLoader();
const map=u=>tex[u]??=loader.loadAsync('model/'+u+'.webp').then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});
async function materials(sex,tone){
  const[skin,eye,brow,hair]=await Promise.all([`skin-${sex}${tone}`,'eye','brow','hair-'+sex].map(map));
  const S=new T.MeshPhysicalMaterial({map:skin,roughness:.56,sheen:.35,sheenRoughness:.5,sheenColor:new T.Color('#d98b70')});
  // gordura: tinge a pele conforme os centímetros a mais naquele ponto
  S.onBeforeCompile=s=>{s.vertexShader='attribute float heat;varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=heat;');
    s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat ha=smoothstep(0.,1.,vH);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.1,.045)*(.4+dot(diffuseColor.rgb,vec3(.62))),ha*.7);')};
  return{skin:S,cloth:new T.MeshStandardMaterial({color:'#2b3036',roughness:.9,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),eye:new T.MeshStandardMaterial({map:eye,roughness:.2,alphaTest:.3}),
    brow:new T.MeshStandardMaterial({map:brow,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2}),hair:new T.MeshStandardMaterial({map:hair,alphaTest:.35,side:T.DoubleSide,roughness:.75,color:'#8a7568'})};
}

export class Body{
  constructor(el){
    this.el=el;const r=this.r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2.5,Math.max(1.5,devicePixelRatio)));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;el.append(r.domElement);
    this.s=new T.Scene();this.c=new T.PerspectiveCamera(22,1,10,3000);
    this.s.add(new T.HemisphereLight('#f6f4ff','#9a6f5c',1.25));
    for(const[c,i,x,y,z]of[['#fff1e2',2.7,-150,230,190],['#e6eeff',.9,190,120,140],['#ffffff',1.9,60,190,-220]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);this.s.add(l)}
    this.g=new T.Group();this.s.add(this.g);this.rot=-.45;let px=null;
    const cv=r.domElement;cv.style.touchAction='pan-y';
    cv.onpointerdown=e=>{px=e.clientX;cv.setPointerCapture(e.pointerId)};
    cv.onpointermove=e=>{if(px===null)return;this.turn((e.clientX-px)*.011);px=e.clientX};
    cv.onpointerup=cv.onpointercancel=()=>px=null;
    const k=document.createElement('canvas');k.width=k.height=128;const x=k.getContext('2d'),gr=x.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.42)');gr.addColorStop(.5,'rgba(0,0,0,.14)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);this.sh=new T.CanvasTexture(k);
    this.ro=new ResizeObserver(()=>this.size());this.ro.observe(el);
  }
  turn(d){this.rot+=d;this.draw()}
  face(a){this.rot=a;this.draw()}
  size(){const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;this.r.setSize(w,h);this.c.aspect=w/h;this.c.updateProjectionMatrix();this.draw()}
  // items: [{m, lean}] — medidas do corpo e as do mesmo corpo com pouca gordura (ou null para não colorir)
  async set(items,sex,H,tone=1){
    const[D,M]=await Promise.all([load(sex),materials(sex,tone)]);if(this.dead)return;this.mats=M;this.fits=[];
    items.forEach((it,n)=>{
      const x=fit(D,it.m,H),arms=clamp(x.w*.9,0,1),p=shape(D,x,H),N=normals(D,p),heat=new Float32Array(p.length/3);this.fits.push(x);
      if(it.lean){const q=shape(D,fit(D,it.lean,H),H,arms);for(let i=0;i<heat.length;i++){const j=i*3;if(D.mask[i])heat[i]=clamp(((p[j]-q[j])*N[j]+(p[j+1]-q[j+1])*N[j+1]+(p[j+2]-q[j+2])*N[j+2]-.3)/7,0,1)*D.mask[i]/255}}
      if(it.lean)blur(D,heat,10);
      const o=new T.Group();
      for(const{k,s,uv,t}of D.parts){const G=new T.BufferGeometry(),A=new Float32Array(s.length*3),B=new Float32Array(s.length*3),C=new Float32Array(s.length);
        s.forEach((v,i)=>{for(let c=0;c<3;c++){A[i*3+c]=p[v*3+c];B[i*3+c]=N[v*3+c]}C[i]=heat[v]});
        G.setAttribute('position',new T.BufferAttribute(A,3));G.setAttribute('normal',new T.BufferAttribute(B,3));G.setAttribute('uv',new T.BufferAttribute(uv,2));if(k==='skin')G.setAttribute('heat',new T.BufferAttribute(C,1));G.setIndex(new T.BufferAttribute(t,1));o.add(new T.Mesh(G,M[k]))}
      const f=new T.Mesh(new T.PlaneGeometry(95,70),new T.MeshBasicMaterial({map:this.sh,transparent:true,depthWrite:false}));f.rotation.x=-Math.PI/2;f.position.y=.1;o.add(f);
      o.position.x=items.length>1?(n?1:-1)*H*.25:0;this.g.add(o)});
    this.H=H;this.n=items.length;this.size();
  }
  draw(){if(!this.H)return;const wide=this.H*(this.n>1?1:.6),t=Math.tan(this.c.fov*Math.PI/360),d=Math.max(this.H*1.07/2/t,wide/2/t/this.c.aspect);
    this.c.position.set(0,this.H*.55,d);this.c.lookAt(0,this.H*.495,0);this.g.children.forEach(o=>o.rotation.y=this.rot);this.r.render(this.s,this.c)}
  dispose(){this.dead=1;this.ro.disconnect();this.g.traverse(o=>o.geometry?.dispose());for(const k in this.mats)this.mats[k].dispose();this.r.dispose();this.r.forceContextLoss()}
}

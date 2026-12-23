// Corpo 3D calculado a partir das medidas: um campo de distância suave vira malha (surface nets).
import * as T from './vendor/three.module.min.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4};
const smax=(a,b,k)=>-smin(-a,-b,k);
// Curva suave (Hermite monotônica) por pontos [y, v1, v2, ...] em ordem crescente de y.
function curve(P){
  const n=P.length,c=P[0].length-1,M=P.map((p,i)=>Array.from({length:c},(_,j)=>{if(!i||i===n-1)return 0;const a=(p[j+1]-P[i-1][j+1])/(p[0]-P[i-1][0]),b=(P[i+1][j+1]-p[j+1])/(P[i+1][0]-p[0]);return a*b<=0?0:2*a*b/(a+b)}));
  return y=>{y=clamp(y,P[0][0],P[n-1][0]);let i=0;while(i<n-2&&y>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(y-P[i][0])/h,u=t*t,w=u*t,o=[];
    for(let j=0;j<c;j++)o.push((2*w-3*u+1)*P[i][j+1]+(w-2*u+t)*h*M[i][j]+(3*u-2*w)*P[i+1][j+1]+(w-u)*h*M[i+1][j]);return o}}
// semi-eixo lateral de uma elipse com perímetro P e razão profundidade/largura q
const semi=(P,q)=>P/(Math.PI*(3*(1+q)-Math.sqrt((3+q)*(1+3*q))));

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

function field(m,sex,H){
  const f=sex==='f',belly=Math.max(0,m.abdomen/H-.48),q=clamp(.68+belly*.9,.66,.92);
  const L=[[.43,m.quadril*.55,.85],[.475,m.quadril*.86,.78],[.515,m.quadril,.72],[.585,m.abdomen,q],[.635,m.cintura,q-.04],[.725,m.torax,.67],[.775,m.torax*.97,.6],[.81,m.torax*.8,.54],[.835,m.torax*.52,.6],[.855,m.pescoco*1.02,.92]]
    .map(([y,P,k])=>{const a=semi(P,k)*.98;return[y*H,a,a*k]});
  const at=curve(L),hip=L[2],chest=L[5],top=L[9][0];
  const back=hip[2]*.92; // as costas ficam planas; o volume extra vai para a frente
  const zc=(y,b)=>{const t=clamp(1-Math.abs(y/H-.595)/.13,0,1);return Math.max(0,b-back)*.75*t*t*(3-2*t)};
  const rt=m.coxa/6.283,rc=m.panturrilha/6.283,ra=m.braco/6.283,hipA=hip[1],sh=chest[1];
  // membros: [altura, x, z, raio]
  const limb=P=>{P=P.map(p=>[p[0]*H,p[1],p[2],p[3]]).sort((a,b)=>a[0]-b[0]);const c=curve(P),y0=P[0][0],y1=P.at(-1)[0];return(x,y,z)=>{const[cx,cz,r]=c(y),dy=y<y0?y0-y:y>y1?y-y1:0;return(Math.hypot(x-cx,dy,z-cz)-r)*.96}};
  const lx=Math.max(hipA-rt*1.04,rt*.97+.3),kx=Math.max(lx*.9,rc+1.6);
  const leg=limb([[.485,lx*.98,-.4,rt*.97],[.43,lx,.3,rt],[.36,mix(lx,kx,.55),.8,rt*.86],[.3,kx,.9,Math.min(rt*.72,rc*1.06)],[.275,kx,.9,rc*.93],[.21,kx+.3,-1,rc],[.13,kx+.2,-1.2,rc*.74],[.06,kx,-1.2,rc*.56],[.03,kx,-1.2,rc*.6]]);
  const ax=sh+ra*.2,W=[ax+13,.49*H,2.6];
  const arm=limb([[.79,ax,-.6,ra*1.16],[.755,ax+1.2,-.6,ra*1.16],[.7,ax+3.6,-.6,ra*1.02],[.635,ax+6.6,-.7,ra*.82],[.59,ax+8.6,-.2,ra*.86],[.53,ax+11.2,1.4,ra*.64],[.49,W[0],W[2],ra*.5]]);
  const seg=(x,y,z,A,B)=>{const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];
    const h=clamp((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz),0,1);return Math.hypot(px-dx*h,py-dy*h,pz-dz*h)-mix(A[3],B[3],h)};
  const ell=(x,y,z,c,r)=>{const X=(x-c[0])/r[0],Y=(y-c[1])/r[1],Z=(z-c[2])/r[2],k=Math.hypot(X,Y,Z);return (k-1)*Math.min(r[0],r[1],r[2])};
  const rn=m.pescoco/6.283,hd=H*.01,foot=[[kx,.022*H,-3,3.3],[kx+2,.013*H,13,2.7]];
  const trap=[[0,.862*H,-1.6,rn*.72],[ax*.9,.808*H,-1.2,ra*.8]];
  const F=(x0,y,z)=>{
    const x=Math.abs(x0);let d;
    { const [a,b]=at(y),z1=z-zc(y,b),n=2.35,k=(Math.abs(x/a)**n+Math.abs(z1/b)**n)**(1/n),r=Math.hypot(x,z1);
      d=r<.01?-b:r*(1-1/k);d=smax(smax(d,L[0][0]-y,12),y-top,2); }
    d=smin(d,leg(x,y,z),8);
    d=smin(d,seg(x,y,z,[0,.83*H,-.8,rn*1.02],[0,.89*H,.6,rn*.94]),4);
    d=smin(d,seg(x,y,z,trap[0],trap[1]),6);
    d=smin(d,arm(x,y,z),mix(1.5,5,clamp((y/H-.67)/.08,0,1)));
    d=smin(d,ell(x,y,z,[lx*.92,.497*H,-hip[2]*.5],[hipA*.5,H*.05,hip[2]*.56]),5);
    d=smin(d,f?ell(x,y,z,[sh*.46,.715*H,chest[2]*.72],[sh*.4,H*.034,chest[2]*.5]):ell(x,y,z,[sh*.42,.742*H,chest[2]*.55],[sh*.46,H*.034,chest[2]*.5]),5);
    d=smin(d,seg(x,y,z,foot[0],foot[1]),3);
    d=smin(d,ell(x,y,z,[W[0]+1.4,W[1]-7,W[2]+1],[2.3,8.5,4]),3);
    d=smin(d,ell(x,y,z,[0,H-hd*6.4,0],[hd*4.5,hd*6.4,hd*5.6]),1);
    d=smin(d,ell(x,y,z,[0,H*.893,2.2],[hd*3.5,hd*3.6,hd*4]),3);
    d=smin(d,ell(x,y,z,[hd*4.5,H*.93,-.4],[.7,2.6,1.5]),.8);
    return smin(d,ell(x,y,z,[0,H*.925,hd*5.3],[1,2.2,1.5]),1.6);
  };
  F.arm=(x,y,z)=>arm(Math.abs(x),y,z);return F;
}

function mesh(F,H,maxX,maxZ){
  const s=H/140,nx=Math.ceil(maxX*2/s)+3,ny=Math.ceil(H/s)+7,nz=Math.ceil(maxZ*2/s)+3,ox=-(nx-1)*s/2,oy=-3*s,oz=-(nz-1)*s/2;
  const g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=F(ox+i*s,oy+j*s,oz+k*s);
  const V=[],map=new Int32Array(g.length).fill(-1),I=[],step=[1,nx,nx*ny];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const b=id(i,j,k);let n=0,X=0,Y=0,Z=0;
    for(let e=0;e<3;e++)for(let u=0;u<2;u++)for(let v=0;v<2;v++){
      const p=[0,0,0];p[(e+1)%3]=u;p[(e+2)%3]=v;const a=b+p[0]+p[1]*nx+p[2]*nx*ny,A=g[a],B=g[a+step[e]];
      if((A<0)!==(B<0)){p[e]=A/(A-B);X+=p[0];Y+=p[1];Z+=p[2];n++}}
    if(n){map[b]=V.length/3;V.push(ox+(i+X/n)*s,oy+(j+Y/n)*s,oz+(k+Z/n)*s)}
  }
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const b=id(i,j,k);
    for(let e=0;e<3;e++){const A=g[b]<0,B=g[b+step[e]]<0;if(A===B)continue;
      const u=step[(e+1)%3],v=step[(e+2)%3],q=[map[b],map[b-u],map[b-u-v],map[b-v]];if(!A)q.reverse();
      I.push(q[0],q[1],q[2],q[0],q[2],q[3])}
  }
  const N=new Float32Array(V.length),h=.35;
  for(let i=0;i<V.length;i+=3){const x=V[i],y=V[i+1],z=V[i+2];let a=F(x+h,y,z)-F(x-h,y,z),b=F(x,y+h,z)-F(x,y-h,z),c=F(x,y,z+h)-F(x,y,z-h);const l=Math.hypot(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(V,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setIndex(I);return G;
}

// heat = {abdomen,quadril,coxa,torax,braco} de 0 a 1
function paint(G,H,heat,F){
  const p=G.attributes.position,c=new Float32Array(p.count*3),base=new T.Color('#c9b8aa'),lo=new T.Color('#f0b24a'),hi=new T.Color('#d63a24'),t=new T.Color();
  const bump=(y,c,w)=>Math.exp(-(((y-c)/w)**2));
  for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i))/H,y=p.getY(i)/H,z=p.getZ(i)/H,front=clamp(.6+z*7,.3,1);let v=0;
    if(heat){const w=clamp(1-(F.arm(p.getX(i),p.getY(i),p.getZ(i))-.2)/2.5,0,1)*(y>.8?0:1);
      const body=Math.max(heat.abdomen*bump(y,.585,.085)*front*(1-clamp((x-.06)/.16,0,.6)),heat.quadril*bump(y,.505,.06)*(1.2-front*.55),heat.coxa*bump(y,.425,.07)*.75,heat.torax*bump(y,.735,.05)*front*.6);
      v=mix(body,heat.braco*bump(y,.715,.06)*.7,w)}
    t.copy(base);if(v>0){const w=clamp(v,0,1);t.lerp(w<.4?lo:lo.clone().lerp(hi,(w-.4)/.6),w*w*(3-2*w)*.45+w*.55)}
    c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b}
  G.setAttribute('color',new T.BufferAttribute(c,3));
}

export class Body{
  constructor(el){
    this.el=el;this.r=new T.WebGLRenderer({antialias:true,alpha:true});this.r.setPixelRatio(Math.min(2,devicePixelRatio));el.append(this.r.domElement);
    this.s=new T.Scene();this.c=new T.PerspectiveCamera(24,1,1,2000);
    this.s.add(new T.HemisphereLight('#ffffff','#8d8078',1.5));
    const k=new T.DirectionalLight('#fff4e8',2.6);k.position.set(-120,220,190);const b=new T.DirectionalLight('#dbe6ff',1.3);b.position.set(160,90,-160);this.s.add(k,b);
    this.g=new T.Group();this.s.add(this.g);this.rot=-.5;let px=null;
    const cv=this.r.domElement;cv.style.touchAction='pan-y';
    cv.onpointerdown=e=>{px=e.clientX;cv.setPointerCapture(e.pointerId)};
    cv.onpointermove=e=>{if(px===null)return;this.turn((e.clientX-px)*.011);px=e.clientX};
    cv.onpointerup=cv.onpointercancel=()=>px=null;
    this.ro=new ResizeObserver(()=>this.size());this.ro.observe(el);
  }
  turn(d){this.rot+=d;this.draw()}
  face(a){this.rot=a;this.draw()}
  size(){const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;this.r.setSize(w,h);this.c.aspect=w/h;this.c.updateProjectionMatrix();this.draw()}
  // items: [{m,heat}] — um ou dois corpos lado a lado
  set(items,sex,H){
    for(const o of [...this.g.children]){o.geometry.dispose();o.material.dispose();this.g.remove(o)}
    const mat=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0});
    items.forEach((it,i)=>{const F=field(it.m,sex,H),w=semi(it.m.torax,.68)+it.m.braco/6.283+26,G=mesh(F,H,w,Math.max(26,it.m.abdomen/5));paint(G,H,it.heat,F);
      const o=new T.Mesh(G,mat());o.position.x=items.length>1?(i?1:-1)*H*.27:0;this.g.add(o)});
    this.H=H;this.n=items.length;this.size();
  }
  draw(){if(!this.H)return;const wide=this.n>1?this.H*1.12:this.H*.62,t=Math.tan(this.c.fov*Math.PI/360),d=Math.max(this.H*1.06/2/t,wide/2/t/this.c.aspect);
    this.c.position.set(0,this.H*.53,d);this.c.lookAt(0,this.H*.5,0);this.g.children.forEach(o=>o.rotation.y=this.rot);this.r.render(this.s,this.c)}
  dispose(){this.ro.disconnect();this.g.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});this.r.dispose();this.r.forceContextLoss()}
}

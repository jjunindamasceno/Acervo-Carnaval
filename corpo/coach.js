// Tendência do peso e revisão da meta de calorias. Funções puras: recebem dados, devolvem números.
export const T=d=>Math.round(Date.parse(d+'T12:00:00Z')/864e5);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
// [dia, kg] em ordem: pesagens avulsas têm prioridade sobre o peso da ficha do mesmo dia
export const weights=S=>Object.entries({...Object.fromEntries(S.log.map(l=>[l.d,l.kg])),...S.w}).sort((a,b)=>a[0]<b[0]?-1:1);
// média das pesagens nos `n` dias que terminam `back` dias antes de hoje
export function avg(ws,hoje,back=0,n=7){const t=T(hoje)-back,a=ws.filter(([d])=>T(d)<=t&&T(d)>t-n).map(w=>w[1]);return a.length?{v:mean(a),n:a.length}:null}
export const smooth=ws=>ws.map(([d])=>[d,avg(ws,d).v]);
function slope(ws){ // mínimos quadrados: kg por dia e erro padrão
  const x=ws.map(w=>T(w[0])),y=ws.map(w=>w[1]),mx=mean(x),my=mean(y),sx=x.reduce((s,v)=>s+(v-mx)**2,0),b=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/sx;
  const r=x.reduce((s,v,i)=>s+(y[i]-my-b*(v-mx))**2,0);return{b,se:Math.sqrt(r/Math.max(1,x.length-2)/sx)}}
export const MAIN=['cafe','almoco','lanche','jantar'];
export const total=e=>Object.values(e||{}).reduce((s,m)=>({k:s.k+m.k,p:s.p+m.p}),{k:0,p:0});
export const full=e=>MAIN.filter(k=>e?.[k]).length>=3;
/* Compara o previsto com o que a balança mostrou.
   A primeira semana fica fora da conta: a queda inicial é, em boa parte, água. */
export function review(S,E,hoje){
  const ws=weights(S);if(!ws.length)return{s:'wait',left:21};
  const t=T(hoje),start=Math.max(T(ws[0][0])+7,S.adj?.d?T(S.adj.d)+7:0,t-27),W=ws.filter(w=>T(w[0])>=start&&T(w[0])<=t);
  const span=W.length?T(W.at(-1)[0])-T(W[0][0]):0;
  if(span<13||W.length<6)return{s:'wait',left:Math.max(1,start+13-t),n:Math.max(0,6-W.length)};
  const{b,se}=slope(W),wk=b*7,kg=avg(ws,W.at(-1)[0]).v,out={wk,kg};
  if(-wk>kg*.01&&-wk-se*7>kg*.008)return{...out,s:'fast',step:150};
  const from=T(W[0][0]),ds=Object.keys(S.eat).filter(d=>T(d)>=from&&T(d)<t&&full(S.eat[d]));
  if(ds.length<(t-from)*.6)return{...out,s:'log',got:ds.length,of:t-from};
  const ate=mean(ds.map(d=>total(S.eat[d]).k));out.ate=ate;
  if(Math.abs(ate/E.kcal-1)>.1)return{...out,s:'off'};
  const diff=ate-b*7700-E.tdee;out.diff=diff;
  if(Math.abs(diff)<Math.max(150,1.7*se*7700))return{...out,s:'ok'};
  let step=Math.max(-200,Math.min(200,Math.round(diff*.6/50)*50));
  step=Math.max(-500,Math.min(500,(S.adj?.v||0)+step))-(S.adj?.v||0);
  if(step<0){const c=S.log.filter(l=>l.cintura&&T(l.d)>=t-42);
    if(c.length>1&&c.at(-1).cintura-c[0].cintura<=-1.5)return{...out,s:'waist',cm:c[0].cintura-c.at(-1).cintura};
    if(E.floor)return{...out,s:'floor'}}
  return{...out,s:step?'adj':'ok',step}}
// Meta da refeição `k` descontando o que já foi comido hoje. Limites evitam "compensar" pulando comida.
export function budget(E,shares,e,k,soft=1){
  const m=shares.find(s=>s[0]===k);if(!m||!m[2])return{k:0,p:0,moved:false};
  const o={...e};delete o[k];const T0=total(o),open=shares.filter(s=>s[2]&&!o[s[0]]).reduce((a,s)=>a+s[2],0),c=(v,a,b)=>Math.min(b,Math.max(a,v));
  const bk=E.kcal*m[2],bp=E.prot*m[2];if(!soft)return{k:bk,p:bp,moved:false};
  const kk=c((E.kcal-T0.k)*m[2]/open,bk*(E.hold?1:.7),bk*1.3),pp=c((E.prot-T0.p)*m[2]/open,bp*.8,bp*1.5);
  return{k:kk,p:pp,moved:Math.abs(kk/bk-1)>.07}}

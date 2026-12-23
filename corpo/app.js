import {EX,DAYS,HOME,FOCUS,DIETS,PHOTO} from './data.js';
import {parse,say,plate,stepOf,custom} from './food.js';
import * as K from './coach.js';
import * as F from './photos.js';
import {MUSCLES} from './muscles.js';

/* ---------- estado: tudo fica só neste aparelho ---------- */
const KEY='medida1';
const blank=()=>({p:{},log:[],focus:'barriga',sets:{},done:{},water:{},sleep:{},bloat:{},med:{c:{},x:{},doses:[]},diet:'brasileira',have:{},meal:null,swap:{},w:{},eat:{},adj:null,my:[],dish:[],home:{}});
let S=blank();try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast('Não foi possível salvar neste navegador.')}};
const $=(q,r=document)=>r.querySelector(q),main=$('#main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ago=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return d};
const br=s=>s.split('-').reverse().slice(0,2).join('/');
const nf=(v,n=1)=>v.toLocaleString('pt-BR',{maximumFractionDigits:n});
const num=v=>{const x=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(x)?x:undefined};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}

/* ---------- cálculos ---------- */
const SAMPLE={kg:88,cintura:98,abdomen:103,quadril:104,torax:106,pescoco:39,coxa:59,panturrilha:38,braco:34};
const last=()=>{const l=S.log.at(-1);return l&&{...l,kg:K.weights(S).at(-1)[1]}};
const kgAvg=()=>{const a=K.avg(K.weights(S),day());return a?.n>2?a.v:last().kg};
const ready=()=>S.p.sex&&S.p.h&&S.p.age&&last();
function fat(m,p){
  const f=p.sex==='f';
  const folds=['dPeito','dAxilar','dTriceps','dSub','dAbdomen','dSupra','dCoxa'].map(k=>m[k]);
  if(folds.every(Boolean)&&p.age>=18){const s=folds.reduce((a,b)=>a+b),d=f?1.097-.00046971*s+.00000056*s*s-.00012828*p.age:1.112-.00043499*s+.00000055*s*s-.00028826*p.age;return{v:495/d-450,by:'7 dobras cutâneas'}}
  const w=f?m.cintura:(m.abdomen||m.cintura);
  if(!w||!m.pescoco||(f&&!m.quadril)||w+(f?m.quadril:0)<=m.pescoco)return null;
  const v=f?495/(1.29579-.35004*Math.log10(w+m.quadril-m.pescoco)+.221*Math.log10(p.h))-450:495/(1.0324-.19077*Math.log10(w-m.pescoco)+.15456*Math.log10(p.h))-450;
  return v>2&&v<65?{v,by:'fita métrica'}:null;
}
const bmi=()=>last().kg/(S.p.h/100)**2;
function energy(){
  const p=S.p,kg=kgAvg(),b=10*kg+6.25*p.h-5*p.age+(p.sex==='f'?-161:5),tdee=Math.max(b,b*(+p.act||1.45)+(S.adj?.v||0)),I=bmi();
  const hold=p.age<18||p.preg||I<22,fim=!hold&&p.goal&&kg<=p.goal,min=Math.max(p.sex==='f'?1200:1500,b*.95),cut=tdee-Math.min(600,tdee*.2);
  const kcal=hold||fim?tdee:Math.max(cut,min);
  const ref=Math.min(kg,27*(p.h/100)**2),prot=ref*(p.kidney||p.preg||p.age<18?.9:1.6),fatg=kcal*.28/9;
  return{b,tdee,kcal,hold,fim,floor:cut<=min,prot,fatg,carb:(kcal-prot*4-fatg*9)/4};
}
const secs=v=>`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`;
function plan(i){
  const home=S.home[day()],f=home?{s:2,r:'10–12',rest:30,cardio:0}:FOCUS[S.focus],d=home?{...HOME[i%2],d:DAYS[i].d}:DAYS[i];let ex=[...d.ex];if(f.cut)ex.splice(3,1);
  const items=ex.map(id=>{const x=EX[id];if(x.cardio)return{id,x,sets:1,txt:`${f.cardio} min`,min:f.cardio};
    const sets=x.core?Math.min(3,f.s):f.s,rest=x.core?Math.min(60,f.rest):f.rest;
    return{id,x,sets,rest,txt:`${sets} × ${x.sec_?x.sec_.join('–')+' s':x.reps||f.r}${x.per?' '+x.per:''}`,min:sets*((x.per?75:45)+rest)/60}});
  return{...d,items,min:Math.round((5+items.reduce((a,b)=>a+b.min,0))/5)*5};
}

/* ---------- peças visuais ---------- */
const ic=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const NAV=[['hoje','Hoje','<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'],['treino','Treino','<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>'],['corpo','Corpo','<circle cx="12" cy="5" r="2.5"/><path d="M8 10h8l-1.5 5v6h-5v-6z"/>'],['dieta','Dieta','<path d="M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-2 1-3 4-3 7h3zM17 10v11"/>'],['mais','Mais','<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>','more'],['agua','Água','<path d="M12 3c4 5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>','wide'],['sono','Sono','<path d="M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z"/>','wide'],['inchaco','Inchaço','<circle cx="12" cy="12" r="8"/><path d="M8 12c1.500-2 2.500 2 4 0s2.500 2 4 0"/>','wide'],['remedio','Remédio','<path d="m7 17 10-10M5.500 12.500l6-6a4.600 4.600 0 0 1 6.500 6.500l-6 6A4.600 4.600 0 0 1 5.500 12.500z"/>','wide'],['fotos','Fotos','<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.500"/><path d="M8.500 6 10 3.500h4L15.500 6"/>','wide'],['relatorio','Relatório','<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/>','wide'],['dados','Meus dados','<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>','wide']];
const head=(t,s='')=>`<h1>${t}</h1>${s?`<p class="mut">${s}</p>`:''}`;
const seg=(act,opts,cur)=>`<div class="seg">${opts.map(([v,t])=>`<button data-act="${act}" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${t}</button>`).join('')}</div>`;
const inp=(n,l,v,x='')=>`<label>${l}<input id="f-${n}" name="${n}" inputmode="decimal" autocomplete="off" value="${esc(v??'')}" ${x}></label>`;
const ck=(n,l,on,act='')=>`<label class="ck"><input type="checkbox" id="f-${n}" name="${n}" ${on?'checked':''} ${act?`data-chg="${act}" data-v="${n}"`:''}><span>${l}</span></label>`;
const src=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const map=x=>`<div class="map" role="img" aria-label="Músculos trabalhados">${['front','back'].map((s,i)=>`<svg viewBox="${i*724} 0 724 1448">${Object.entries(MUSCLES[s]).map(([k,ps])=>ps.map(p=>`<path d="${p}" class="${x.main.includes(k)?'m':x.sec.includes(k)?'s':''}"/>`).join('')).join('')}</svg>`).join('')}</div>`;
const MN={chest:'peitoral',deltoids:'ombros',triceps:'tríceps',trapezius:'trapézio','upper-back':'dorsais e meio das costas',biceps:'bíceps',forearm:'antebraço','lower-back':'lombar',quadriceps:'frente da coxa',gluteal:'glúteos',hamstring:'posterior da coxa',adductors:'parte interna da coxa',abs:'abdômen',obliques:'oblíquos',calves:'panturrilha'};
const mn=a=>a.map(k=>MN[k]).join(', ');
function line(rows,unit,soft){
  if(rows.length<2)return'<p class="mut">O gráfico aparece a partir do segundo registro.</p>';
  const raw=rows.map(r=>r[1]);if(soft)rows=soft;const v=rows.map(r=>r[1]),a=Math.min(...raw,...v),b=Math.max(...raw,...v),R=b-a||1,t=rows.map(r=>+new Date(r[0]+'T12:00')),T=t.at(-1)-t[0]||1;
  const P=rows.map((r,i)=>[8+(t[i]-t[0])/T*304,125-(r[1]-a)/R*90]);
  return`<svg class="chart" viewBox="0 0 320 170" role="img" aria-label="De ${nf(v[0])} para ${nf(v.at(-1))} ${unit}"><polyline points="${P.map(p=>p.join()).join(' ')}" fill="none" stroke="var(--hot)" stroke-width="2.5" stroke-linejoin="round"/>${P.map((p,i)=>`<circle cx="${p[0]}" cy="${125-(raw[i]-a)/R*90}" r="${soft?2.5:4}" fill="var(${soft?'--mut':'--hot'})"><title>${br(rows[i][0])}: ${nf(raw[i])} ${unit}</title></circle>`).join('')}<text x="0" y="${P[0][1]-12}">${nf(v[0])} ${unit}</text><text x="320" y="${P.at(-1)[1]+(v.at(-1)<v.at(-2)?20:-12)}" text-anchor="end">${nf(v.at(-1))} ${unit}</text><text x="0" y="160">${br(rows[0][0])}</text><text x="320" y="160" text-anchor="end">${br(rows.at(-1)[0])}</text></svg>`;
}

/* ---------- telas ---------- */
const V={};let ui={day:null,cmp:'now',heat:true,sleep:0};
const today=()=>{const d=new Date().getDay();return d>=1&&d<=5?d-1:null};
const waterGoal=()=>(S.p.sex==='f'?1600:2000)+(today()!==null?500:0);
const drank=()=>(S.water[day()]||[]).reduce((a,b)=>a+b,0);
const dur=s=>{if(!s?.a||!s?.b)return 0;const m=t=>{const[h,i]=t.split(':');return h*60+ +i};return((m(s.b)-m(s.a)+1440)%1440)/60};

const sg=v=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v));
function weigh(){
  const ws=K.weights(S),a=K.avg(ws,day()),b=K.avg(ws,day(),7),t=S.w[day()]??S.log.find(l=>l.d===day())?.kg;
  return`<h2>Peso</h2>${a?`<div class="fig" style="margin:6px 0 14px"><div><b>${nf(a.v)} kg</b><span>${a.n>1?`média de ${a.n} pesagens em 7 dias`:'uma pesagem em 7 dias'}</span></div>${b&&a.n>1?`<div><b>${sg(+(a.v-b.v).toFixed(1))} kg</b><span>contra a semana anterior</span></div>`:''}</div>`:''}
  <form id="fpeso" class="row" style="flex-wrap:nowrap;align-items:end"><label style="flex:1">Peso de hoje (kg)<input id="f-w" name="w" inputmode="decimal" autocomplete="off" required value="${t?nf(t):''}" placeholder="${nf(last().kg)}"></label><button class="${t?'':'main'}">${t?'Corrigir':'Registrar'}</button></form>
  <p style="margin-top:10px"><small>${S.bloat[day()]?.n>=6?'Você registrou inchaço hoje: parte desse peso pode ser água ou gases. ':''}Pese ao acordar, depois do banheiro. Um dia sozinho engana; olhe a média.</small></p>`}
// revisão da meta de calorias
function coach(){
  const E=energy();if(E.hold||S.p.kidney||S.med.x.te)return'';
  if(E.fim)return`<div class="note"><h3>Você chegou à sua meta</h3><p>As porções agora são para manter o peso. Se quiser mudar a meta, ajuste em <a href="#dados">Meus dados</a>.</p></div>`;
  const R=K.review(S,E,day()),tr=R.wk===undefined?'':`Nas últimas semanas, ${Math.abs(R.wk)<.05?'seu peso ficou estável':`você ${R.wk<0?'perdeu':'ganhou'} cerca de ${nf(Math.abs(R.wk))} kg por semana`}. `,go=(t,x)=>`<h3>${t}</h3><p>${x}</p>`;
  const undo=S.adj?.v?`<p><small>Ajuste atual: ${sg(S.adj.v)} kcal sobre a fórmula. <button class="link" style="min-height:0;padding:0" data-act="unadj">Voltar à fórmula</button></small></p>`:'';
  const btn=`<p><button class="main" data-act="adj" data-v="${R.step}">${R.step>0?'Aumentar':'Reduzir'} ${Math.abs(R.step)} kcal por dia</button></p>`;
  const x={wait:()=>go('Ajuste das calorias',`O número de hoje vem de uma fórmula. ${R.n?`Faltam ${R.n>1?`${R.n} pesagens`:'uma pesagem'} e `:'Falta'}${R.n?'':' '}cerca de ${R.left} ${R.left>1?'dias':'dia'} para comparar com o que a balança mostrar.`),
    log:()=>go('Falta saber quanto você come',`${tr}Para ajustar a meta, registre pelo menos três refeições na maioria dos dias. Você tem ${R.got} de ${R.of} dias completos.`),
    off:()=>go('A meta ainda não foi testada',`${tr}Pelos registros, você come perto de ${nf(Math.round(R.ate/50)*50,0)} kcal por dia, e a meta é ${nf(Math.round(E.kcal/50)*50,0)}. Mudar o número agora não ajudaria: tente primeiro chegar perto dele.`),
    ok:()=>go('A meta está funcionando',`${tr}Está dentro do esperado. Não precisa mudar.`),
    waist:()=>go('Não corte ainda',`${tr}Sua cintura diminuiu ${nf(R.cm)} cm. Você pode estar perdendo gordura mesmo com a balança lenta.`),
    floor:()=>go('Não vale comer menos que isso',`${tr}Sua meta já está no mínimo que o app sugere. Prefira caminhar mais e converse com nutricionista.`),
    fast:()=>go('Está rápido demais',`${tr}Passar de 1% do peso por semana aumenta a perda de músculo. Sugiro comer um pouco mais. Se usa remédio para emagrecer, ou se não esperava essa perda, avise o médico.`)+btn,
    adj:()=>go('Sugestão de ajuste',`${tr}Pelo que você comeu, seu gasto real parece ${R.diff<0?'menor':'maior'} que o da fórmula. A mudança é pequena de propósito; em três semanas o app confere de novo.`)+btn}[R.s]();
  return`<div class="note">${x}${undo}</div>`}

V.hoje=()=>{
  const t=today(),P=t===null?null:plan(t),w=drank(),g=waterGoal(),sl=dur(S.sleep[day()]),te=K.total(S.eat[day()]);
  return head(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase()))+
  (ready()?'':`<div class="note"><p><b>Comece pelas suas medidas.</b> Com elas o app monta seu corpo em 3D e calcula dieta e hidratação.</p><a class="btn main" href="#dados">Colocar minhas medidas</a></div>`)+
  (ready()?weigh():'')+
  `<h2>Treino</h2>${P?`<h3 style="font-size:24px;letter-spacing:-.02em">${P.t}</h3><p class="mut">Cerca de ${P.min} min, ${P.items.length} exercícios. ${S.done[day()]?'<span class="ok">Concluído</span>':''}</p>${map(sumM(P))}<p style="margin-top:14px"><a class="btn main" href="#treino">${S.done[day()]?'Rever treino':'Começar treino'}</a></p>`:'<p>Dia de descanso da musculação. Uma caminhada leve de 20 a 40 minutos já ajuda a recuperar.</p><a class="btn" href="#treino">Ver a semana</a>'}
  <h2>Cuidados do dia</h2><ul class="list">${ready()?`<li><a class="row sp" href="#dieta" style="text-decoration:none"><h3>Comida</h3><span class="mut">${te?.k?`${nf(te.k,0)} de ${nf(energy().kcal,0)} kcal`:'registrar o que comi'}</span></a></li>`:''}
  <li><div class="row sp"><a href="#agua"><h3>Água</h3></a><span class="mut">${nf(w/1000,2)} de ${nf(g/1000)} L</span></div><div class="bar" style="margin:10px 0"><i style="width:${clamp(w/g*100,0,100)}%"></i></div><button data-act="water" data-v="300">Bebi 300 ml</button></li>
  <li><a class="row sp" href="#sono" style="text-decoration:none"><h3>Sono</h3><span class="mut">${sl?nf(sl)+' h na última noite':'registrar a noite'}</span></a></li>
  <li><a class="row sp" href="#inchaco" style="text-decoration:none"><h3>Inchaço</h3><span class="mut">${S.bloat[day()]?`${S.bloat[day()].n} de 10 hoje`:'registrar como estou'}</span></a></li></ul>`;
};
const sumM=P=>{const m=[...new Set(P.items.filter(i=>!i.x.cardio).flatMap(i=>i.x.main))];return{main:m,sec:[...new Set(P.items.filter(i=>!i.x.cardio).flatMap(i=>i.x.sec))]}};

V.treino=()=>{
  const i=ui.day??today()??0,P=plan(i),D=S.sets[day()]||{};
  return head('Treino da semana')+`<div style="margin-bottom:10px">${seg('home',[[0,'Academia'],[1,'Em casa, 20 min']],S.home[day()]?1:0)}</div>`+seg('day',DAYS.map((d,k)=>[k,d.d.slice(0,3)]),i)+
  `<div class="cols"><div><h2>${P.t}</h2><p class="mut">Cerca de ${P.min} min, com aquecimento e descansos.</p>
  <ul class="list"><li><h3>Aquecimento</h3><small>5 min leves e ${S.home[day()]?'uma série fácil do primeiro exercício':'uma série com metade da carga no primeiro exercício'}.</small></li>${P.items.map(({id,x,sets,txt})=>{const n=(D[id]||[]).filter(s=>s?.ok).length;return`<li><a class="exb btn" href="#ex-${id}"><img src="${PHOTO+x.img}/0.jpg" alt="" loading="lazy"><span><b style="font-weight:600">${x.name}</b><small>${txt}</small></span><span class="ok">${n>=sets?'Feito':n?`${n}/${sets}`:''}</span></a></li>`}).join('')}</ul>
  <p style="margin-top:18px"><button class="main" data-act="finish">${S.done[day()]?'Desmarcar treino de hoje':'Concluir treino'}</button></p></div>
  <div>${S.home[day()]?'<div class="note"><h3>Para o dia em que não dá para ir</h3><p>Sem equipamento e só por hoje; amanhã o app volta ao plano da academia. Mantém o hábito, mas não substitui a musculação com carga.</p></div>':''}<h2>Foco</h2><label>Objetivo do treino<select id="focus" data-chg="focus">${Object.entries(FOCUS).map(([k,f])=>`<option value="${k}" ${k===S.focus?'selected':''}>${f.n}</option>`).join('')}</select></label><p class="mut" style="margin-top:10px">${FOCUS[S.focus].x}</p>${map(sumM(P))}
  <div class="note"><h3>Abdominal sozinho não seca a barriga</h3><p>Ele fortalece o músculo que está embaixo. A gordura diminui no corpo todo com alimentação, musculação e cardio juntos. Uma ${src('https://doi.org/10.5114/HM.2022.110373','meta-análise')} não encontrou perda localizada; um ${src('https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10680576/','ensaio pequeno, com 16 homens,')} sugeriu algum efeito.</p></div>
  <div class="note"><h3>Quanto peso usar</h3><p>Termine cada série sentindo que faria mais umas duas repetições. Quando atingir o topo da faixa em todas as séries, aumente a menor carga disponível.</p><p>Pare se tiver dor no peito, falta de ar fora do normal, tontura ou dor aguda.</p></div></div></div>`;
};
V.ex=id=>{
  const x=EX[id];if(!x)return V.treino();const k=ui.day??today()??0,P=[k,0,1,2,3,4].map(plan).find(p=>p.items.some(i=>i.id===id))||plan(k),it=P.items.find(i=>i.id===id)||{sets:3,txt:'',rest:60},n=P.items.indexOf(it),nx=P.items[n+1];
  const D=S.sets[day()]?.[id]||[],prev=Object.keys(S.sets).filter(d=>d<day()&&S.sets[d][id]?.some(s=>s?.ok)).sort().at(-1),pv=prev?S.sets[prev][id]:[];
  return`<a href="#treino" class="btn link">Voltar ao treino</a>`+head(x.name,it.txt+(it.rest?`, ${it.rest} s de descanso`:''))+
  `<div class="media"><div><button class="vid" data-act="play" data-v="${x.yt}" aria-label="Assistir ao vídeo de ${x.name}"><img src="https://i.ytimg.com/vi/${x.yt}/hqdefault.jpg" alt=""><span>Assistir ao vídeo</span></button><small><a href="https://www.youtube.com/watch?v=${x.yt}" target="_blank" rel="noopener">Abrir no YouTube</a>${x.lang?` (${x.lang})`:''}</small></div>
  <div class="two"><div class="move" role="img" aria-label="Posição inicial e final"><img src="${PHOTO+x.img}/0.jpg" alt=""><img src="${PHOTO+x.img}/1.jpg" alt=""></div>${map(x)}</div></div>
  <p><b>Principais:</b> ${mn(x.main)}.${x.sec.length?` <span class="mut">Auxiliares: ${mn(x.sec)}.</span>`:''}</p>
  <div class="cols"><div><h2>${x.cardio?'Tempo':'Séries de hoje'}</h2>${x.cardio?`<div class="row"><button class="main" data-act="timer" data-v="${it.min*60}">Iniciar ${it.min} min</button><button data-act="cardio" data-id="${id}">${D[0]?.ok?'Desmarcar':'Marcar como feito'}</button></div>`:
  `${pv.length?`<p class="mut">Última vez, ${br(prev)}: ${pv.filter(s=>s?.ok).map(s=>`${s.kg?nf(s.kg)+' kg × ':''}${s.r||'?'}`).join(', ')}</p>`:''}<div class="sets"><span></span><small>Carga (kg)</small><small>${x.sec_?'Segundos':'Repetições'}</small><small>Feita</small></div>${Array.from({length:it.sets},(_,i)=>{const s=D[i]||{};return`<div class="sets"><span class="mut">${i+1}ª</span><input id="kg${i}" aria-label="Carga da série ${i+1}" inputmode="decimal" data-chg="set" data-id="${id}" data-i="${i}" data-k="kg" value="${esc(s.kg??'')}" placeholder="${esc(pv[i]?.kg??'')}"><input id="r${i}" aria-label="Repetições da série ${i+1}" inputmode="numeric" data-chg="set" data-id="${id}" data-i="${i}" data-k="r" value="${esc(s.r??'')}" placeholder="${esc(pv[i]?.r??'')}"><button data-act="set" data-id="${id}" data-i="${i}" data-rest="${it.rest}" aria-pressed="${!!s.ok}" aria-label="Marcar série ${i+1} como feita">${ic('<path d="m5 12 5 5 9-10"/>').replace('class="i"','class="i" width="22"')}</button></div>`}).join('')}${x.sec_?`<button data-act="timer" data-v="${x.sec_[1]}">Cronômetro de ${x.sec_[1]} s</button>`:''}`}</div>
  <div><h2>Como fazer</h2><ol>${x.how.map(h=>`<li>${h}</li>`).join('')}</ol><p><b>Erro comum:</b> ${x.err}</p></div></div>
  <p style="margin-top:24px">${nx?`<a class="btn main" href="#ex-${nx.id}">Próximo: ${nx.x.name}</a>`:'<a class="btn main" href="#treino">Terminar</a>'}</p>`;
};

V.corpo=()=>{
  const ok=ready(),p=ok?S.p:{sex:'m',h:175,age:35},m=ok?last():SAMPLE,I=m.kg/(p.h/100)**2,f=fat(m,p),r=(m.cintura||0)/p.h,ws=K.weights(S),first=S.log[0];
  const opts=[['now','Agora']];if(ok&&S.log.length>1)opts.push(['first','Início e agora']);if(!ok||p.goal&&p.goal<m.kg)opts.push(['goal','Agora e meta']);
  return head('Meu corpo',ok?`Medidas de ${br(m.d)}, altura ${nf(p.h)} cm.`:'Este é um corpo de exemplo. Coloque suas medidas para ver o seu.')+
  `<div class="cols"><div>${opts.length>1?seg('cmp',opts,ui.cmp):''}<div class="body"><div class="names" id="names"></div><div class="stage" id="stage" role="img" aria-label="Modelo 3D do corpo feito com as medidas"></div></div>
  <div class="row sp"><div class="row"><button data-act="face" data-v="0">Frente</button><button data-act="face" data-v="-1.57">Lado</button><button data-act="face" data-v="3.14">Costas</button></div><button data-act="heat" aria-pressed="${ui.heat}">${ui.heat?'Ocultar gordura':'Mostrar gordura'}</button></div>
  ${ui.heat?'<p class="scale" style="margin-top:12px">menos <i></i> mais gordura estimada</p>':''}<div class="row" style="margin-top:12px"><small>Tom de pele</small>${seg('tone',[[0,'Claro'],[1,'Médio'],[2,'Escuro']],S.tone??1)}</div><p><small>Arraste para girar. O corpo é ajustado às suas circunferências; o rosto é genérico e as cores são estimativa, não exame. ${ui.cmp==='goal'?'O corpo da meta é uma projeção média: ninguém escolhe de onde a gordura sai primeiro.':''}</small></p></div>
  <div><a class="btn main" href="#dados">${ok?'Registrar novas medidas':'Colocar minhas medidas'}</a>
  <div class="fig"><div><b>${nf(m.kg)} kg</b><span>peso${ok&&S.log.length>1?`, ${m.kg-first.kg>0?'+':''}${nf(m.kg-first.kg)} kg desde ${br(first.d)}`:''}</span></div><div><b>${nf(I)}</b><span>IMC: ${I<18.5?'abaixo do peso':I<25?'faixa de referência':I<30?'sobrepeso':'obesidade'}</span></div>
  ${f?`<div><b>${nf(f.v,0)}%</b><span>gordura estimada por ${f.by}</span></div><div><b>${nf(m.kg*(1-f.v/100))} kg</b><span>massa magra estimada</span></div>`:''}${r?`<div><b>${nf(r,2)}</b><span>cintura ÷ altura: ${r<.5?'risco menor':r<.6?'risco aumentado':'risco alto'}</span></div>`:''}</div>
  ${f?`<p><small>A porcentagem de gordura pode errar cerca de 3 a 4 pontos para mais ou para menos. Compare sempre pelo mesmo método e no mesmo horário.</small></p>`:'<p><small>Para estimar a gordura, informe pescoço e abdômen (homens) ou pescoço, cintura e quadril (mulheres).</small></p>'}
  ${r>=.5?'<p>Cintura acima de metade da altura indica mais gordura na região abdominal, a que mais pesa para diabetes e coração. É o número que vale acompanhar, mais do que a balança.</p>':''}
  ${ok?`<h2>Peso</h2>${line(ws,'kg',ws.length>1?K.smooth(ws):0)}${ws.length>1?'<p><small>Pontos: cada pesagem. Linha: média de 7 dias.</small></p>':''}<h2>Cintura</h2>${line(S.log.filter(l=>l.cintura).map(l=>[l.d,l.cintura]),'cm')}
  <p><a class="btn" href="#fotos">Fotos de progresso</a></p><h2>Registros</h2><table><tr><th>Data</th><th>Peso</th><th>Cintura</th><th></th></tr>${[...S.log].reverse().slice(0,20).map(l=>`<tr><td>${br(l.d)}</td><td>${nf(l.kg)}</td><td>${l.cintura?nf(l.cintura):'–'}</td><td><button data-act="dellog" data-v="${l.d}">Apagar</button></td></tr>`).join('')}</table>`:''}</div></div>`;
};
let B=null;
async function draw3d(){
  const el=$('#stage');if(!el)return;
  try{
    const M=await import('./body3d.js');if(!el.isConnected)return;B?.dispose();const b=B=new M.Body(el);
    const ok=ready(),p=ok?S.p:{sex:'m',h:175,age:35},m=ok?last():SAMPLE;
    const mk=x=>{const q=M.fill(x,p.sex,p.h),bf=fat(x,p)?.v??fat(q,p)?.v??25,lean=p.sex==='f'?20:11;return{m:q,lean:ui.heat&&bf>lean?M.project(q,x.kg*(1-bf/100)/(1-lean/100)):null}},now=mk(m);
    let items=[now],names=[];
    if(ui.cmp==='first'&&S.log.length>1){items=[mk(S.log[0]),now];names=[`${nf(S.log[0].kg)} kg`,`${nf(m.kg)} kg`]}
    if(ui.cmp==='goal'){const g=ok?p.goal:76;if(g){items=[now,mk(M.project(now.m,g))];names=[`${nf(m.kg)} kg`,`meta ${nf(g)} kg`]}}
    $('#names').innerHTML=names.map(n=>`<span>${n}</span>`).join('');await b.set(items,p.sex,p.h,S.tone??1);el.classList.add('on');if(location.hostname==='localhost')window.__fits=b.fits;
  }catch(e){console.error(e);el.innerHTML='<p style="padding:24px">Este navegador não conseguiu abrir o modelo 3D.</p>'}
}

V.dados=()=>{
  const p=S.p,m=last()||{};
  return head('Meus dados','Use as medidas da ficha do personal. O que faltar, o app estima.')+
  `<form id="fdados"><h2>Sobre você</h2><div class="grid g4"><label>Sexo (para as fórmulas)<select id="f-sex" name="sex" required><option value="">Escolher</option><option value="m" ${p.sex==='m'?'selected':''}>Masculino</option><option value="f" ${p.sex==='f'?'selected':''}>Feminino</option></select></label>${inp('age','Idade',p.age,'required')}${inp('h','Altura (cm)',p.h,'required placeholder="175"')}${inp('goal','Peso que quero (kg)',p.goal)}</div>
  <label style="margin-top:14px">Rotina fora e dentro da academia<select id="f-act" name="act">${[[1.3,'Sentado quase o dia todo, sem treinar'],[1.45,'Trabalho sentado e treino algumas vezes'],[1.6,'Em pé ou andando bastante e treino'],[1.75,'Trabalho pesado e treino']].map(([v,t])=>`<option value="${v}" ${+(p.act||1.45)===v?'selected':''}>${t}</option>`).join('')}</select></label>
  ${ck('preg','Estou grávida ou amamentando',p.preg)}${ck('kidney','Tenho doença nos rins, no coração ou no fígado',p.kidney)}
  <h2>Peso e circunferências</h2><div class="grid g4">${inp('kg','Peso (kg)',m.kg,'required')}${[['pescoco','Pescoço'],['torax','Tórax'],['cintura','Cintura (parte mais fina)'],['abdomen','Abdômen (no umbigo)'],['quadril','Quadril'],['coxa','Coxa'],['panturrilha','Panturrilha'],['braco','Braço relaxado']].map(([k,l])=>inp(k,l+(k==='cintura'||k==='abdomen'?', cm':' (cm)'),m[k])).join('')}</div>
  <details style="margin-top:20px" ${m.dPeito?'open':''}><summary>Dobras cutâneas, se o personal usar adipômetro (mm)</summary><div class="grid g4">${[['dPeito','Peitoral'],['dAxilar','Axilar média'],['dTriceps','Tríceps'],['dSub','Subescapular'],['dAbdomen','Abdominal'],['dSupra','Suprailíaca'],['dCoxa','Coxa']].map(([k,l])=>inp(k,l,m[k])).join('')}</div></details>
  <p style="margin-top:20px"><button class="main">Salvar medidas de hoje</button></p></form>
  <h2>Cópia de segurança</h2><p>Seus dados ficam só neste aparelho. Se limpar o navegador ou trocar de celular, eles somem; guarde uma cópia de vez em quando. A cópia com fotos inclui suas imagens: cuidado com onde guarda.</p><div class="row"><button data-act="export">Baixar cópia</button><button data-act="export" data-v="1">Baixar cópia com fotos</button><label class="btn" style="display:inline-flex;color:inherit;font-size:16px" for="imp">Restaurar cópia</label><input type="file" id="imp" accept="application/json" data-chg="import" style="position:absolute;width:1px;min-height:0;height:1px;opacity:0"><button data-act="wipe">${ui.wipe?'Tocar de novo para apagar tudo, inclusive fotos':'Apagar tudo'}</button></div>`;
};

function menu(){
  const E=energy(),d=DIETS[S.diet],meals=d.m.map(([n,o],i)=>({n,i,it:o[(S.swap[S.diet+i]||0)%o.length]}));
  // dois fatores: um para as fontes de proteína (p) e outro para as de energia (c)
  const s={p:[0,0],c:[0,0],f:[0,0]};meals.forEach(m=>m.it.forEach(([,g,k,pr,t])=>{s[t][0]+=g*k/100;s[t][1]+=g*pr/100}));
  const D=s.p[0]*s.c[1]-s.c[0]*s.p[1],K=E.kcal-s.f[0],Q=E.prot-s.f[1];
  const p=clamp((K*s.c[1]-s.c[0]*Q)/D,.6,1.9),c=clamp((K-p*s.p[0])/s.c[0],.4,3);
  let kc=0,pt=0;meals.forEach(m=>{m.k=m.p=0;m.it=m.it.map(([n,g,k,pr,t])=>{const q=t==='f'?g:Math.round(g*(t==='p'?p:c)/5)*5;m.k+=q*k/100;m.p+=q*pr/100;pt+=q*pr/100;return[n,q]});kc+=m.k});
  return{E,meals,kc,pt};
}
const MEALS=[['cafe','Café',.22],['almoco','Almoço',.34],['lanche','Lanche',.14],['jantar','Jantar',.3],['extra','Extra',0]];
const COR={b:['Bom para o objetivo','var(--ok)'],a:['Bom, mas ruim em excesso','var(--warn)'],r:['Atrapalha o objetivo','var(--hot)']};
const mealNow=()=>{const h=new Date().getHours();return S.meal?.d===day()&&S.meal.h===h?S.meal.k:h<10?'cafe':h<15?'almoco':h<18?'lanche':'jantar'};
function eat(){
  const E=energy(),k=mealNow(),M=MEALS.find(m=>m[0]===k),X=k==='extra',day_=S.eat[day()]||{},done=day_[k],B=K.budget(E,MEALS,day_,k,!S.med.x.te),txt=S.have[k]||'',{got,miss}=parse(txt,S.my),R=plate(got,B.k,B.p);
  const ord={b:0,a:1,r:2},q=ui.q||{},rows=[...R.rows].sort((x,y)=>ord[x.f.c]-ord[y.f.c]).map(r=>{const n=q[r.f.n]??(X?0:r.n),g=n*r.f.g;return{f:r.f,n,g,k:g*r.f.k/100,p:g*r.f.p/100}}),tk=rows.reduce((a,r)=>a+r.k,0),tp=rows.reduce((a,r)=>a+r.p,0);ui.rows=rows;
  const tip=[];if(got.length&&!X){if(R.noP)tip.push('Falta proteína. Se tiver, junte ovo, frango, carne, atum ou queijo branco.');if(R.noV&&(k==='almoco'||k==='jantar'))tip.push('Falta verdura ou legume. Qualquer um serve e enche o prato com poucas calorias.');if(!R.noP&&tp<B.p*.65)tip.push('A proteína ficou baixa; compense na próxima refeição.');if(tk<B.k*.75)tip.push('O prato ficou abaixo da referência. Se continuar com fome, junte outro alimento verde da lista.')}
  return`<h2>O que tenho para comer</h2>${seg('meal',MEALS.map(m=>[m[0],m[1]+(day_[m[0]]?' ✓':'')]),k)}
  ${S.dish.length?`<div class="row" style="margin-top:12px">${S.dish.map((d,i)=>`<button data-act="dish" data-v="${i}">${esc(d.n)}</button>`).join('')}</div>`:''}
  <form id="feat" style="margin-top:14px"><label for="have">${X?'Escreva o que você comeu ou bebeu fora das refeições':'Escreva os alimentos separados por vírgula'}</label><textarea id="have" name="t" rows="2" placeholder="${X?'pão de queijo, refrigerante':'arroz, feijão, ovo, tomate'}" autocomplete="off">${esc(txt)}</textarea><div class="row" style="margin-top:10px"><button class="main">${X?'Continuar':'Montar meu prato'}</button>${txt?'<button type="button" class="link" data-act="clearmeal">Limpar</button>':''}</div></form>
  ${B.moved&&got.length?`<div class="note"><p>Ajustei esta refeição para cerca de ${nf(B.k,0)} kcal pelo que você já registrou hoje. O ajuste é limitado: não precisa pular comida para compensar.</p></div>`:''}
  ${miss.length?`<div class="note"><p>Não reconheci: <b>${miss.map(esc).join(', ')}</b>. Tente um nome mais simples ou cadastre com os dados do rótulo.</p><p><button data-act="newfood" data-v="${esc(miss[0])}">Cadastrar ${esc(miss[0])}</button></p></div>`:''}
  ${got.length?`<ul class="list foods">${rows.map(({f,n,g,k})=>`<li><i style="background:${f.c==='a'?'var(--yel)':COR[f.c][1]}"></i><div><div class="row sp"><h3>${esc(f.n)}</h3><small style="color:${COR[f.c][1]};font-weight:600">${COR[f.c][0]}</small></div><div class="row sp" style="flex-wrap:nowrap"><p class="qt">${n?esc(say(f,n)):X?'Quanto você comeu?':f.t==='x'?'Melhor deixar de fora':'Não precisa neste prato'}</p><span class="qb"><button data-act="qty" data-v="-1" data-n="${esc(f.n)}" aria-label="Menos ${esc(f.n)}" ${n?'':'disabled'}>−</button><button data-act="qty" data-v="1" data-n="${esc(f.n)}" aria-label="Mais ${esc(f.n)}">+</button></span></div><small>${n?`cerca de ${nf(g,0)} g, ${nf(k,0)} kcal. `:X?`${esc(say(f,1))}: ${nf(f.g*f.k/100,0)} kcal. `:f.t==='x'?`Se fizer questão: ${esc(say(f,1))}, ${nf(f.g*f.k/100,0)} kcal, e não todo dia. `:'Já há outro alimento com a mesma função. '}${f.w}</small></div></li>`).join('')}</ul>
  <p style="margin-top:14px"><b>${X?'Total':'Prato'}: ${nf(tk,0)} kcal e ${nf(tp,0)} g de proteína.</b>${X?'':` <span class="mut">Referência para esta refeição: ${nf(B.k,0)} kcal e ${nf(B.p,0)} g.</span>`}</p>
  <div class="row"><button class="main" data-act="eaten" ${tk||rows.some(r=>r.n)?'':'disabled'}>${done&&!X?'Atualizar registro':'Comi isso'}</button>${X||!rows.some(r=>r.n)?'':'<button data-act="savedish">Salvar este prato</button>'}</div>${ui.dish?`<form id="fdish" class="row" style="margin-top:12px;flex-wrap:nowrap;align-items:end"><label style="flex:1">Nome do prato<input id="f-dn" name="n" required maxlength="30" placeholder="Almoço de sempre"></label><button>Salvar</button></form>`:''}
  <p style="margin-top:10px"><small>Se comeu uma quantidade diferente, acerte em − e + antes de registrar.</small></p>${tip.length?`<div class="note"><ul>${tip.map(t=>`<li>${t}</li>`).join('')}</ul></div>`:''}
  <p><small>A colher é a de sopa comum, e o peso é o do alimento pronto. São medidas aproximadas. A cor olha o papel do alimento no seu objetivo: nenhum alimento sozinho engorda ou emagrece.</small></p>`:''}
  <details ${ui.food!==undefined?'open':''} id="mine" style="margin-top:18px"><summary>Meus alimentos e pratos</summary>
  <form id="ffood"><div class="grid g4"><label>Nome<input id="f-fn" name="n" required maxlength="40" value="${esc(ui.food||'')}"></label><label>Tipo<select id="f-ft" name="t">${[['p','Proteína: carne, ovo, laticínio'],['e','Energia: arroz, pão, massa'],['l','Feijão e grãos'],['v','Verdura ou legume'],['f','Fruta'],['g','Gordura: óleo, castanha, molho'],['x','Doce, fritura ou ultraprocessado']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><label>Medida<select id="f-fu" name="u">${['colher de sopa cheia','unidade','fatia média','copo de 200 ml','concha média','pote'].map(u=>`<option>${u}</option>`).join('')}</select></label>${inp('fg','Peso de uma medida (g)','','required')}${inp('fk','Calorias em 100 g','','required')}${inp('fp','Proteína em 100 g (g)','','required')}</div><p style="margin-top:14px"><button>Salvar alimento</button></p></form>
  ${S.my.length||S.dish.length?`<ul class="list">${S.my.map((f,i)=>`<li class="row sp"><span>${esc(f.n)}<br><small>${nf(f.k,0)} kcal e ${nf(f.p)} g de proteína em 100 g</small></span><button data-act="delfood" data-v="${i}">Apagar</button></li>`).join('')}${S.dish.map((d,i)=>`<li class="row sp"><span>${esc(d.n)}<br><small>Prato: ${esc(d.t)}</small></span><button data-act="deldish" data-v="${i}">Apagar</button></li>`).join('')}</ul>`:'<p><small>Use a tabela nutricional do rótulo. Se ela traz valores por porção, divida pelo peso da porção e multiplique por 100.</small></p>'}</details>`;
}
function eatenDay(E){
  const e=S.eat[day()]||{},t=K.total(e);if(!Object.keys(e).length)return'';
  return`<h2>Hoje até agora</h2><div class="row sp"><b>${nf(t.k,0)} de ${nf(E.kcal,0)} kcal</b><span class="mut">${nf(t.p,0)} de ${nf(E.prot,0)} g de proteína</span></div><div class="bar" style="margin:10px 0"><i style="width:${clamp(t.k/E.kcal*100,0,100)}%"></i></div>
  <ul class="list">${MEALS.filter(m=>e[m[0]]).map(m=>`<li class="row sp" style="flex-wrap:nowrap"><span><b style="font-weight:600">${m[1]}</b><br><small>${esc(e[m[0]].t)}, ${nf(e[m[0]].k,0)} kcal</small></span><button data-act="uneat" data-v="${m[0]}">Apagar</button></li>`).join('')}</ul>`}
V.dieta=()=>{
  if(!ready())return head('Dieta')+`<div class="note"><p>Suas porções são calculadas por peso, altura, idade e rotina.</p><a class="btn main" href="#dados">Colocar minhas medidas</a></div>`;
  const{E,meals,kc,pt}=menu(),A=S.eat[day()]||{};
  return head(E.hold?'Comer bem, sem cortar calorias':E.fim?`Manter com cerca de ${nf(Math.round(E.kcal/50)*50,0)} kcal`:`Cerca de ${nf(Math.round(E.kcal/50)*50,0)} kcal por dia`,E.hold?(S.p.preg?'Na gravidez e na amamentação, só faça restrição com orientação médica.':S.p.age<18?'Antes dos 18 anos, dieta para emagrecer precisa de acompanhamento profissional.':'Seu IMC não pede déficit de calorias. O caminho para firmar o abdômen é treino e proteína.'):E.fim?'Você está na meta de peso.':`Seu gasto estimado é ${nf(Math.round(E.tdee/50)*50,0)} kcal. A diferença tende a dar por volta de ${nf((E.tdee-E.kcal)*7/7700)} kg por semana no começo.`)+
  `<div class="fig"><div><b>${nf(E.prot,0)} g</b><span>proteína</span></div><div><b>${nf(E.carb,0)} g</b><span>carboidrato</span></div><div><b>${nf(E.fatg,0)} g</b><span>gordura</span></div></div>
  ${S.p.kidney?'<div class="note alert"><p>Você marcou doença nos rins, no coração ou no fígado. Leve este plano ao médico ou nutricionista antes de seguir.</p></div>':''}
  ${coach()}${eatenDay(E)}
  ${eat()}
  <h2>Sem ideia? Cardápio pronto</h2>${seg('diet',Object.entries(DIETS).map(([k,d])=>[k,d.n]),S.diet)}<p class="mut" style="margin-top:12px">${DIETS[S.diet].x}</p>
  <ul class="list">${meals.map(m=>`<li><div class="row sp"><label class="ck" style="padding:0"><input type="checkbox" id="ate${m.i}" data-chg="ate" data-v="${m.i}" ${A[MEALS[m.i][0]]?.c===S.diet+m.i?'checked':''}><b>${m.n}</b></label><button data-act="swap" data-v="${m.i}">Trocar</button></div><p style="margin:8px 0 0 34px">${m.it.map(([n,q])=>`${n} <span class="mut">${q} g</span>`).join('<br>')}</p><small style="margin-left:34px">${nf(m.k,0)} kcal</small></li>`).join('')}</ul>
  <p style="margin-top:12px"><small>Este cardápio soma ${nf(kc,0)} kcal e ${nf(pt,0)} g de proteína, com pesos de alimentos prontos e valores médios. Troque os itens se tiver alergia ou intolerância.</small></p>
  <h2>O que mais pesa no resultado</h2><ul><li>Bebida alcoólica, refrigerante e suco somam calorias sem dar saciedade.</li><li>Proteína em todas as refeições ajuda a segurar a fome e o músculo. ${src('https://doi.org/10.1136/bjsports-2017-097608','Uma meta-análise')} encontrou ganho até cerca de 1,6 g por kg.</li><li>Nenhum estilo de dieta queima gordura da barriga por si só. Funciona o que você consegue manter.</li></ul>
  <div class="note"><p>É um ponto de partida, não uma prescrição. Quem faz plano alimentar individual é o nutricionista. Se contar comida causa ansiedade, culpa ou compulsão, deixe os números de lado e procure ajuda.</p></div>`;
};

V.agua=()=>{const w=drank(),g=waterGoal(),a=S.water[day()]||[];return head(`${nf(w/1000,2)} de ${nf(g/1000)} L`,w>=g?'Referência de hoje atingida.':`Faltam ${nf((g-w)/1000,2)} L.`)+
  `<div class="row" style="gap:28px;margin:26px 0;flex-wrap:nowrap"><div class="glass"><i style="height:${clamp(w/g*100,0,100)}%"></i></div><div class="row">${[200,300,500,750].map(v=>`<button data-act="water" data-v="${v}">+ ${v} ml</button>`).join('')}<button class="link" data-act="unwater" ${a.length?'':'disabled'}>Desfazer último</button></div></div>
  <h2>Últimos 7 dias</h2><div class="week">${Array.from({length:7},(_,i)=>{const d=ago(6-i),v=(S.water[day(d)]||[]).reduce((x,y)=>x+y,0);return`<div><span>${v?nf(v/1000):''}</span><i style="height:${clamp(v/g*75,0,75)}%"></i><span>${d.toLocaleDateString('pt-BR',{weekday:'short'}).slice(0,3)}</span></div>`}).join('')}</div>
  ${S.p.kidney?'<div class="note alert"><p><b>Siga o limite do seu médico, não este.</b> Com doença nos rins, no coração ou no fígado, beber demais pode piorar o inchaço.</p></div>':''}
  <h2>De onde vem esse número</h2><p>A referência europeia é ${src('https://doi.org/10.2903/j.efsa.2010.1459','2,5 L de água por dia para homens e 2 L para mulheres')}, contando a dos alimentos. Descontada a comida, sobram cerca de 2 L e 1,6 L em bebidas. O app soma 500 ml em dia de treino; no calor, pode precisar de mais.</p><ul><li>Urina amarelo-clara é um bom sinal prático.</li><li>Café e chá sem açúcar contam.</li><li>Água não queima gordura. Ajuda ao substituir bebida calórica.</li><li>Não force litros de uma vez: excesso rápido também é perigoso.</li></ul>`};

V.sono=()=>{const d=day(ago(ui.sleep)),s=S.sleep[d]||{},all=Array.from({length:7},(_,i)=>[ago(6-i),dur(S.sleep[day(ago(6-i))])]),v=all.filter(x=>x[1]),avg=v.reduce((a,b)=>a+b[1],0)/v.length;
  return head(v.length?`Média de ${nf(avg)} h por noite`:'Sono',v.length?(avg>=7?'Dentro do recomendado para adultos: 7 horas ou mais.':'Abaixo das 7 horas recomendadas para adultos.'):'Registre a hora em que dormiu e acordou.')+
  `<form id="fsono">${seg('slday',[[0,'Última noite'],[1,'Noite anterior']],ui.sleep)}<div class="grid" style="margin:16px 0"><label>Dormi às<input type="time" id="f-a" name="a" required value="${s.a||''}"></label><label>Acordei às<input type="time" id="f-b" name="b" required value="${s.b||''}"></label></div><label>Como acordei<select id="f-q" name="q">${['Descansado','Mais ou menos','Cansado'].map(q=>`<option ${s.q===q?'selected':''}>${q}</option>`).join('')}</select></label><p style="margin-top:16px"><button class="main">Salvar noite</button></p></form>
  <h2>Últimos 7 dias</h2><div class="week">${all.map(([d,h])=>`<div class="${h&&h<7?'low':''}"><span>${h?nf(h):''}</span><i style="height:${clamp(h/10*78,0,78)}%"></i><span>${d.toLocaleDateString('pt-BR',{weekday:'short'}).slice(0,3)}</span></div>`).join('')}</div>
  <h2>Por que importa para emagrecer</h2><p>Dormir pouco costuma aumentar a fome e tirar energia do treino. A recomendação para adultos é de ${src('https://doi.org/10.5665/sleep.4716','7 horas ou mais por noite')}.</p>
  <h2>Preparar a noite</h2><ul><li>Acorde em horário parecido todos os dias, inclusive no fim de semana.</li><li>Corte café e energético umas 8 horas antes de dormir.</li><li>Jante duas a três horas antes de deitar; isso também alivia o estufamento.</li><li>Deixe o quarto escuro, fresco e o celular longe da cama.</li></ul>
  <div class="note"><p><b>Ronca alto, engasga dormindo ou sente sono o dia todo?</b> Pode ser apneia, comum em quem está acima do peso. Procure um médico.</p></div>`};

V.inchaco=()=>{const s=S.bloat[day()]||{},R=Array.from({length:14},(_,i)=>[day(ago(13-i)),S.bloat[day(ago(13-i))]]).filter(x=>x[1]);
  const tags={sal:'Comida salgada ou industrializada',gas:'Refrigerante ou cerveja',leite:'Leite ou queijo',feijao:'Feijão, repolho ou cebola',preso:'Intestino preso',perna:'Pés ou pernas inchados'};
  const avg=k=>{const a=R.filter(r=>r[1].t?.[k]).map(r=>r[1].n),b=R.filter(r=>!r[1].t?.[k]).map(r=>r[1].n),m=x=>x.reduce((p,c)=>p+c,0)/x.length;return a.length>2&&b.length>2&&m(a)-m(b)>=1?`<li>${tags[k]}: ${nf(m(a))} nesses dias, contra ${nf(m(b))} nos outros.</li>`:''},hint=Object.keys(tags).map(avg).join('');
  return head('Entender o inchaço','Inchaço, gases e gordura são coisas diferentes. Registrar por duas semanas ajuda a separar.')+
  `<div class="note alert"><p><b>Vá ao pronto-socorro agora</b> se tiver falta de ar, dor no peito, dor abdominal forte, vômito que não para, sangue nas fezes ou uma perna só inchada e dolorida.</p></div>
  <div class="cols"><form id="finch"><h2>Como estou hoje</h2><label>Estufamento: <output id="bn" style="color:var(--ink);font-size:22px">${s.n??3} de 10</output><input type="range" id="f-n" name="n" min="0" max="10" value="${s.n??3}"></label><div class="grid" style="margin:14px 0">${inp('cm','Cintura ao acordar (cm)',s.cm)}${inp('cn','Cintura à noite (cm)',s.cn)}</div>${Object.entries(tags).map(([k,t])=>ck(k,t,s.t?.[k])).join('')}<p style="margin-top:12px"><button class="main">Salvar dia</button></p></form>
  <div><h2>O que apareceu</h2>${R.length?`<table><tr><th>Dia</th><th>Nota</th><th>Manhã</th><th>Noite</th></tr>${R.slice(-7).map(([d,r])=>`<tr><td>${br(d)}</td><td>${r.n}</td><td>${r.cm?nf(r.cm):'–'}</td><td>${r.cn?nf(r.cn):'–'}</td></tr>`).join('')}</table>`:'<p class="mut">Seus registros aparecem aqui.</p>'}${hint?`<p style="margin-top:14px">Dias piores coincidiram com:</p><ul>${hint}</ul><small>É uma pista, não prova de causa.</small>`:''}</div></div>
  <h2>Qual parece ser o seu caso</h2>
  <details open><summary>Barriga cresce ao longo do dia e volta de manhã</summary><p>Aponta para gases ou digestão. Coma mais devagar, reduza bebida com gás e chiclete, caminhe 10 minutos após as refeições. Se piora com leite, teste uma a duas semanas sem lactose.</p></details>
  <details><summary>Intestino preso junto</summary><p>Aumente fibras aos poucos, com água, e mantenha o corpo em movimento. Subir a fibra de uma vez piora os gases.</p></details>
  <details><summary>Pés, pernas ou mãos inchados, com marca ao apertar</summary><p>Aponta para retenção de líquido. Reduza o sal: o limite da ${src('https://www.who.int/news-room/fact-sheets/detail/sodium-reduction','OMS é menos de 5 g por dia')}, perto de uma colher de chá. Se durar mais que alguns dias, consulte: pode envolver coração, rins, fígado, tireoide ou remédios. Não tome diurético por conta própria.</p></details>
  <details><summary>Barriga igual de manhã e à noite</summary><p>É mais provável ser gordura abdominal. Quem resolve é o conjunto de treino, dieta e sono.</p></details>
  <div class="note"><p><b>Marque consulta</b> se durar mais de três semanas, voltar sempre, ou vier com perda de peso sem motivo, febre, falta de apetite, caroço ou mudança no intestino.</p></div>`};

V.remedio=()=>{const M=S.med,ok=ready(),I=ok?bmi():0,co={has:'Pressão alta',dm:'Diabetes ou pré-diabetes',col:'Colesterol ou triglicerídeos altos',ap:'Apneia do sono',cv:'Doença do coração ou vasos'},ci={cmt:'Eu ou alguém da família teve carcinoma medular de tireoide, ou NEM 2',al:'Alergia à tirzepatida ou a componentes',pan:'Já tive pancreatite',gr:'Estou grávida, amamentando ou tentando engravidar',gi:'Doença grave do estômago, como gastroparesia',ve:'Já tive pedra ou crise de vesícula',ins:'Uso insulina ou sulfonilureia (ex.: glibenclamida)',te:'Já tive transtorno alimentar'};
  const hasC=Object.keys(co).some(k=>M.c[k]),abs=M.x.cmt||M.x.al,car=Object.keys(ci).some(k=>M.x[k])||S.p.preg;let t,x;
  if(!ok){t='Coloque suas medidas primeiro';x='O critério da bula começa pelo IMC.'}
  else if(S.p.age<18){t='Só com especialista';x='Os critérios desta tela são para adultos.'}
  else if(abs){t='Contraindicado em bula para você';x='Um dos itens marcados impede o uso de tirzepatida. Fale com o médico sobre outros caminhos.'}
  else if(I>=30||I>=27&&hasC){t='Você atinge o critério de peso da bula';x=`Seu IMC é ${nf(I)}${I<30?' e há uma condição associada':''}. Isso permite discutir o remédio, não significa que ele seja necessário.${car?' Mas você marcou um item que exige avaliação cuidadosa antes.':''}`}
  else if(I>=27){t='Pelo IMC sozinho, não';x=`Seu IMC é ${nf(I)}. Entre 27 e 30, a bula pede pelo menos uma condição associada. Vale medir pressão, glicose e colesterol.`}
  else{t='Você não atinge o critério de peso da bula';x=`Seu IMC é ${nf(I)}. Para barriga e inchaço nesse IMC, o caminho é treino, alimentação e investigar a causa. Se tem diabetes, a indicação é outra: converse com o médico.`}
  return head('Preciso de remédio?','Mounjaro (tirzepatida) e similares tratam obesidade. Não são remédio para inchaço.')+
  `<div class="note ${abs?'alert':''}" id="verd"><h3 style="font-size:20px;margin-bottom:6px">${t}</h3><p>${x}</p>${ok?'':'<a class="btn main" href="#dados">Colocar minhas medidas</a>'}</div>
  <div class="cols"><div><h2>Tenho alguma destas condições</h2>${Object.entries(co).map(([k,l])=>ck(k,l,M.c[k],'mc')).join('')}</div><div><h2>Algum destes riscos se aplica</h2>${Object.entries(ci).map(([k,l])=>ck(k,l,M.x[k],'mx')).join('')}</div></div>
  <h2>O que se sabe</h2>
  <details open><summary>Quando é indicado no Brasil</summary><p>Desde junho de 2025 a Anvisa aceita o Mounjaro para controle de peso em adultos com IMC a partir de 30, ou a partir de 27 com condição associada, sempre junto de dieta e atividade física. A venda exige ${src('https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/monitoramento/farmacovigilancia/perguntas-e-respostas/perguntas-respostas-mudancas-na-comercializacao-e-escrituracao-dos-medicamentos-inibidores-glp-1','receita em duas vias, com retenção na farmácia')}.</p></details>
  <details><summary>Quanto funciona</summary><p>No estudo ${src('https://doi.org/10.1056/NEJMoa2206038','SURMOUNT-1')}, a perda média em 72 semanas foi de 15% a 21% do peso, conforme a dose, contra 3% com placebo. Os dois grupos receberam orientação de dieta e exercício. São médias de pessoas com obesidade ou sobrepeso com complicações.</p></details>
  <details><summary>O que acontece ao parar</summary><p>No ${src('https://doi.org/10.1001/jama.2023.24945','SURMOUNT-4')}, quem trocou o remédio por placebo recuperou em média 14% do peso em um ano. Obesidade é tratada como condição crônica: pergunte ao médico qual é o plano de longo prazo e o custo.</p></details>
  <details><summary>Efeitos e sinais de alerta</summary><p>Náusea, diarreia, vômito e intestino preso são os mais comuns, sobretudo quando a dose sobe. Estufamento também pode ocorrer. Procure atendimento por dor forte e contínua na barriga, vômito que impede beber água, alteração na visão ou reação alérgica.</p><p>Quem usa pílula anticoncepcional deve perguntar sobre método extra no início e a cada aumento de dose. Avise também antes de cirurgia ou exame com sedação.</p></details>
  <details><summary>O que não fazer</summary><ul><li>Comprar caneta sem receita, fracionada, de rede social ou sem registro na Anvisa.</li><li>Copiar a dose de outra pessoa ou aumentar por conta própria.</li><li>Trocar o treino pelo remédio: parte do peso perdido é massa magra, e musculação com proteína ajuda a proteger.</li><li>Usar diurético, laxante ou hormônio de tireoide para emagrecer.</li></ul></details>
  <details><summary>O que perguntar na consulta</summary><ul><li>Há algo causando meu ganho de peso ou inchaço, como tireoide ou outro remédio?</li><li>Quais exames faço antes: glicose, colesterol, fígado, rins?</li><li>Quais opções existem e qual combina com meu histórico?</li><li>Como vamos medir se funcionou e quando parar?</li></ul></details>
  <h2>Já tenho receita</h2><p>Registre o que o médico prescreveu. O app não sugere dose.</p><form id="fmed"><div class="grid g4"><label>Remédio<input id="f-mn" name="n" required value="${esc(M.doses.at(-1)?.n)}"></label><label>Dose prescrita<input id="f-md" name="dose" required value="${esc(M.doses.at(-1)?.dose)}"></label><label>Data<input id="f-mt" type="date" name="d" required value="${day()}"></label><label>Como me senti<input id="f-me" name="e"></label></div><p style="margin-top:14px"><button class="main">Registrar aplicação</button></p></form>
  ${M.doses.length?`<ul class="list">${M.doses.map((d,i)=>`<li class="row sp"><span>${br(d.d)}: ${esc(d.n)}, ${esc(d.dose)}<br><small>${esc(d.e)}</small></span><button data-act="deldose" data-v="${i}">Apagar</button></li>`).reverse().join('')}</ul>`:''}<p style="margin-top:20px"><small>Conteúdo revisado em dezembro de 2026. Regras e bulas mudam; confirme com médico ou farmacêutico.</small></p>`};

const POSE=[['frente','Frente'],['lado','Lado'],['costas','Costas']];
V.fotos=()=>S.p.age<18?head('Fotos de progresso','Este recurso é só para maiores de 18 anos.'):head('Fotos de progresso','Uma a cada quatro semanas mostra mudanças que a balança não mostra.')+
  `${seg('pose',POSE,ui.pose||'frente')}<p style="margin-top:16px"><label class="btn main" for="foto" style="display:inline-flex;font-size:16px">Adicionar foto</label><input type="file" id="foto" accept="image/*" data-chg="foto" style="position:absolute;width:1px;min-height:0;height:1px;opacity:0"></p><div id="fotos"><p class="mut">Carregando.</p></div>
  <h2>Para poder comparar</h2><ul><li>Mesmo lugar, mesma luz e mesma distância.</li><li>De manhã, antes de comer: o inchaço do dia muda a barriga.</li><li>Roupa de treino parecida, postura relaxada, sem prender o ar.</li></ul><div class="note"><p>As fotos ficam só neste aparelho e não são enviadas. Quem desbloquear seu celular consegue abrir. Se elas pioram como você se sente, não use: não são necessárias para o resto funcionar.</p></div>`;
let urls=[];
async function drawFotos(){
  const el=$('#fotos'),pose=ui.pose||'frente';if(!el)return;let a;try{a=(await F.all()).filter(f=>f.pose===pose)}catch{el.innerHTML='<p>Este navegador não permite guardar fotos. O modo anônimo costuma bloquear.</p>';return}
  if(!el.isConnected)return;urls.forEach(URL.revokeObjectURL);urls=a.map(f=>URL.createObjectURL(f.blob));const n=a.length,im=(i,t)=>`<figure><img src="${urls[i]}" alt="Foto de ${br(a[i].d)}"><figcaption>${t} ${br(a[i].d)}</figcaption></figure>`;
  el.innerHTML=!n?'<p class="mut">Nenhuma foto nesta posição ainda.</p>':`<div class="pair">${n>1?im(0,'Início,')+im(n-1,'Última,'):im(0,'')}</div><p class="mut">Próxima sugerida: ${br(day(new Date(+new Date(a[n-1].d+'T12:00')+28*864e5)))}.</p><ul class="list">${a.map((f,i)=>`<li class="row sp"><span class="row"><img class="th" src="${urls[i]}" alt="">${br(f.d)}</span><span class="row"><a class="btn" href="${urls[i]}" download="medida-${f.d}-${pose}.jpg">Baixar</a><button data-act="delfoto" data-v="${f.id}">${ui.df===f.id?'Confirmar':'Apagar'}</button></span></li>`).reverse().join('')}</ul>`}

function report(n){
  const from=day(ago(n)),inn=o=>Object.entries(o).filter(([d])=>d>=from),ws=K.weights(S).filter(w=>w[0]>=from),a=K.avg(ws,ws.at(-1)?.[0]||day()),z=ws.length>1?K.avg(ws,ws[0][0]):null,L=S.log.filter(l=>l.d>=from),i=L[0],f=L.at(-1),out=[];
  const m=x=>x.reduce((p,c)=>p+c,0)/x.length,LB={pescoco:'Pescoço',torax:'Tórax',cintura:'Cintura',abdomen:'Abdômen',quadril:'Quadril',coxa:'Coxa',panturrilha:'Panturrilha',braco:'Braço'};
  const p=[];if(a){p.push(`Peso médio recente: ${nf(a.v)} kg${z&&ws.length>1?`; no início do período: ${nf(z.v)} kg`:''}`);const g=last()&&fat(last(),S.p);if(g)p.push(`Gordura estimada: ${nf(g.v,0)}% (${g.by}, margem de 3 a 4 pontos)`)}
  if(f)Object.entries(LB).forEach(([k,t])=>f[k]&&p.push(`${t}: ${nf(f[k])} cm${i!==f&&i[k]?` (${sg(+(f[k]-i[k]).toFixed(1))} cm)`:''}`));out.push(['Peso e medidas',p]);
  const tr=inn(S.done).length,c=[];c.push(`${tr} ${tr===1?'treino concluído':'treinos concluídos'}, cerca de ${nf(tr/(n/7))} por semana`);
  const best={};inn(S.sets).sort((x,y)=>x[0]<y[0]?-1:1).forEach(([,D])=>Object.entries(D).forEach(([id,s])=>{const k=Math.max(0,...s.filter(x=>x?.ok&&x.kg).map(x=>x.kg));if(k&&EX[id])(best[id]??=[]).push(k)}));
  Object.entries(best).filter(([,v])=>v.length>1).forEach(([id,v])=>c.push(`${EX[id].name}: de ${nf(v[0])} para ${nf(v.at(-1))} kg`));out.push(['Treino',c]);
  const sl=inn(S.sleep).map(x=>dur(x[1])).filter(Boolean),wa=inn(S.water).map(x=>x[1].reduce((p,c)=>p+c,0)).filter(Boolean),fd=inn(S.eat).filter(x=>x[0]<day()&&K.full(x[1])).map(x=>K.total(x[1])),b=inn(S.bloat).map(x=>x[1]),h=[];
  if(fd.length)h.push(`Comida: média de ${nf(m(fd.map(x=>x.k)),0)} kcal e ${nf(m(fd.map(x=>x.p)),0)} g de proteína, em ${fd.length} dias completos`);
  if(sl.length)h.push(`Sono: média de ${nf(m(sl))} h, em ${sl.length} noites`);if(wa.length)h.push(`Água e bebidas: média de ${nf(m(wa)/1000)} L, em ${wa.length} dias`);
  if(b.length){const t={sal:'comida salgada',gas:'bebida com gás',leite:'leite ou queijo',feijao:'feijão, repolho ou cebola',preso:'intestino preso',perna:'pés ou pernas inchados'},ct=Object.entries(t).map(([k,l])=>[l,b.filter(x=>x.t?.[k]).length]).filter(x=>x[1]);h.push(`Inchaço: média ${nf(m(b.map(x=>x.n)))} de 10, em ${b.length} dias${ct.length?`. Presentes: ${ct.map(([l,q])=>`${l} (${q})`).join(', ')}`:''}`);const d=b.filter(x=>x.cm&&x.cn);if(d.length)h.push(`Cintura da manhã para a noite: ${sg(+m(d.map(x=>x.cn-x.cm)).toFixed(1))} cm em média`)}
  out.push(['Hábitos registrados',h]);if(ui.rm)out.push(['Remédio',S.med.doses.filter(d=>d.d>=from).map(d=>`${br(d.d)}: ${d.n}, ${d.dose}${d.e?`. ${d.e}`:''}`)]);
  return out.map(([t,l])=>[t,l.length?l:['Sem registros no período']])}
V.relatorio=()=>{
  if(!ready())return head('Relatório')+'<div class="note"><p>O relatório usa suas medidas e registros.</p><a class="btn main" href="#dados">Colocar minhas medidas</a></div>';
  const n=ui.rd||30;return`<div class="np">${head('Relatório','Resumo para levar ao personal, nutricionista ou médico.')}${seg('rd',[[30,'30 dias'],[90,'90 dias'],[180,'6 meses']],n)}${ck('rm','Incluir remédio e doses',ui.rm,'rm')}<div class="row" style="margin:10px 0 24px"><button class="main" data-act="print">Imprimir ou salvar em PDF</button><button data-act="share">Enviar como texto</button></div></div>
  <section class="paper"><p><b>Medida: ${br(day(ago(n)))} a ${br(day())}</b><br>${S.p.age} anos, ${nf(S.p.h)} cm${S.p.goal?`, meta de ${nf(S.p.goal)} kg`:''}</p>${report(n).map(([t,l])=>`<h2>${t}</h2><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')}<p><small>Registros feitos pela própria pessoa. Calorias e gordura são estimativas.</small></p></section>`};

V.mais=()=>head('Mais')+`<ul class="list">${NAV.filter(n=>n[3]==='wide').map(([k,t,p])=>`<li><a href="#${k}" class="row" style="text-decoration:none;min-height:36px">${ic(p).replace('class="i"','class="i" width="24"')}<h3>${t}</h3></a></li>`).join('')}</ul>${prompt_?'<p style="margin-top:22px"><button class="main" data-act="install">Instalar no celular</button></p>':matchMedia('(display-mode:standalone)').matches?'':'<div class="note"><p><b>Usar como app:</b> no iPhone, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. No Android, abra o menu do Chrome e toque em Instalar app.</p></div>'}`;

/* ---------- navegação ---------- */
let prompt_=null,cur='';addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;if(cur==='mais')render()});
function render(top){
  const h=location.hash.slice(1)||'hoje',ex=h.startsWith('ex-'),k=ex?'ex':V[h]?h:'hoje',f=document.activeElement?.id;cur=k;
  B?.dispose();B=null;main.innerHTML=ex?V.ex(h.slice(3)):V[k]();
  const a=ex?'treino':k;$('#nav').innerHTML=NAV.map(([n,t,p,c])=>`<a href="#${n}" class="${c||''}" ${n===a||n==='mais'&&NAV.find(x=>x[0]===a)?.[3]==='wide'?'aria-current="page"':''}>${ic(p)}<span>${t}</span></a>`).join('');
  main.querySelectorAll('img').forEach(i=>i.onerror=()=>i.style.visibility='hidden');
  if(k==='corpo')draw3d();if(k==='fotos')drawFotos();if(top){scrollTo(0,0);main.focus({preventScroll:true})}else if(f)document.getElementById(f)?.focus({preventScroll:true});
}
addEventListener('hashchange',()=>{ui.wipe=0;render(1)});

/* ---------- cronômetro ---------- */
let end=0,tick,ac,lock;
function timer(s){end=Date.now()+s*1000;try{ac??=new AudioContext();ac.resume()}catch{}navigator.wakeLock?.request('screen').then(l=>lock=l,()=>{});clearInterval(tick);tick=setInterval(show,250);show()}
function stop(){clearInterval(tick);$('#rest').hidden=true;lock?.release();lock=null}
function show(){const r=$('#rest'),l=Math.ceil((end-Date.now())/1000);
  if(l<=0){stop();navigator.vibrate?.([200,100,200]);try{const o=ac.createOscillator(),g=ac.createGain();g.gain.value=.15;o.frequency.value=880;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.5)}catch{}return toast('Tempo concluído')}
  if(r.hidden){r.innerHTML='<b></b><span><button data-act="more">+15 s</button> <button data-act="skip">Parar</button></span>';r.hidden=false}$('b',r).textContent=secs(l)}

/* ---------- ações ---------- */
const setOf=(id,i)=>((S.sets[day()]??={})[id]??=[])[i]??={};
const KEEP=Symbol('sem redesenhar');
const A={
  day:v=>ui.day=+v,cmp:v=>ui.cmp=v,tone:v=>S.tone=+v,meal:v=>{S.meal={k:v,d:day(),h:new Date().getHours()};ui.q={};ui.dish=0},clearmeal:()=>{S.have[mealNow()]='';ui.q={}},
  qty:(v,b)=>{const r=ui.rows.find(r=>r.f.n===b.dataset.n),s=stepOf(r.f);(ui.q??={})[r.f.n]=clamp(r.n+v*s,0,40)},
  eaten:()=>{const k=mealNow(),r=ui.rows.filter(r=>r.n),o={k:r.reduce((a,x)=>a+x.k,0),p:r.reduce((a,x)=>a+x.p,0),t:r.map(x=>`${x.f.n} (${say(x.f,x.n)})`).join(', ')},e=S.eat[day()]??={};
    if(k==='extra'){const a=e.extra;e.extra=a?{k:a.k+o.k,p:a.p+o.p,t:a.t+', '+o.t}:o;S.have.extra='';ui.q={}}else e[k]=o;toast('Refeição registrada')},
  uneat:v=>{delete S.eat[day()][v]},savedish:()=>{ui.dish=1},
  dish:v=>{const d=S.dish[v],k=mealNow();S.have[k]=d.t;ui.q={...d.q}},deldish:v=>S.dish.splice(+v,1),delfood:v=>S.my.splice(+v,1),
  newfood:v=>{ui.food=v;setTimeout(()=>{$('#mine')?.scrollIntoView({block:'start'});$('#f-fg')?.focus({preventScroll:true})})},
  adj:v=>{S.adj={v:(S.adj?.v||0)+ +v,d:day()};toast('Meta ajustada')},unadj:()=>S.adj=null,home:v=>{+v?S.home[day()]=1:delete S.home[day()]},
  pose:v=>{ui.pose=v;ui.df=0},delfoto:v=>{if(ui.df!==+v)ui.df=+v;else{ui.df=0;F.del(+v).then(drawFotos);return KEEP}},
  rd:v=>ui.rd=+v,print:()=>{print();return KEEP},
  share:()=>{const n=ui.rd||30,t=`Medida: ${br(day(ago(n)))} a ${br(day())}\n`+report(n).map(([a,l])=>`\n${a}\n${l.map(x=>'- '+x).join('\n')}`).join('\n');(navigator.share?navigator.share({text:t}):navigator.clipboard.writeText(t).then(()=>toast('Texto copiado'))).catch(()=>{});return KEEP},heat:()=>ui.heat=!ui.heat,face:v=>{B?.face(+v);return KEEP},
  water:v=>{(S.water[day()]??=[]).push(+v);toast(`${v} ml registrados`)},unwater:()=>S.water[day()]?.pop(),
  finish:()=>{S.done[day()]?delete S.done[day()]:(S.done[day()]=1,toast('Treino registrado'))},
  set:(v,b)=>{const s=setOf(b.dataset.id,b.dataset.i),i=b.dataset.i;s.ok=!s.ok;if(s.ok){for(const[k,q]of[['kg','#kg'],['r','#r']]){const e=$(q+i);const n=num(e.value||e.placeholder);if(n!==undefined)s[k]=n}timer(+b.dataset.rest)}},
  cardio:(v,b)=>{const s=setOf(b.dataset.id,0);s.ok=!s.ok},timer:v=>{timer(+v);return KEEP},more:()=>{end+=15000;show();return KEEP},skip:()=>{stop();return KEEP},
  play:(v,b)=>{const d=document.createElement('div');d.className='vid';d.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&rel=0" title="Vídeo do exercício" allow="autoplay;fullscreen;encrypted-media;picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;b.replaceWith(d);return KEEP},
  diet:v=>S.diet=v,swap:v=>S.swap[S.diet+v]=(S.swap[S.diet+v]||0)+1,slday:v=>ui.sleep=+v,
  dellog:v=>{S.log=S.log.filter(l=>l.d!==v);delete S.w[v]},deldose:v=>S.med.doses.splice(+v,1),
  export:v=>{(async()=>{const o=v?{...S,fotos:await F.dump()}:S,a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=`medida-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)})().catch(()=>toast('Não foi possível gerar a cópia.'));return KEEP},
  wipe:()=>{if(!ui.wipe)ui.wipe=1;else{S=blank();F.clear().catch(()=>{});ui.wipe=0;toast('Dados apagados')}},
  install:()=>{prompt_?.prompt();prompt_=null}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;if(b.type==='submit'&&b.form)e.preventDefault();if(A[b.dataset.act](b.dataset.v,b)!==KEEP){save();render()}});
const C={focus:e=>S.focus=e.value,ate:e=>{const i=+e.dataset.v,k=MEALS[i][0],m=menu().meals[i],o=S.eat[day()]??={};if(e.checked)o[k]={k:m.k,p:m.p,t:m.it.map(([n,q])=>`${n} ${q} g`).join(', '),c:S.diet+i};else delete o[k]},rm:e=>{ui.rm=e.checked},
  foto:e=>{const f=e.files[0];if(f)F.add(f,day(),ui.pose||'frente').then(()=>{toast('Foto guardada neste aparelho');render()}).catch(()=>toast('Não foi possível guardar esta imagem.'));return KEEP},mc:e=>S.med.c[e.dataset.v]=e.checked,mx:e=>S.med.x[e.dataset.v]=e.checked,
  set:e=>{setOf(e.dataset.id,e.dataset.i)[e.dataset.k]=num(e.value);save();return KEEP},
  import:e=>{e.files[0]?.text().then(async t=>{const{fotos,...d}=JSON.parse(t);if(!Array.isArray(d.log)||!d.p)throw 0;S={...blank(),...d};save();if(Array.isArray(fotos)){await F.clear();await F.restore(fotos)}render();toast('Cópia restaurada')}).catch(()=>toast('Este arquivo não é uma cópia do Medida.'));return KEEP}};
document.addEventListener('change',e=>{const k=e.target.dataset.chg;if(k&&C[k](e.target)!==KEEP){save();render()}});
document.addEventListener('input',e=>{if(e.target.id==='f-n')$('#bn').textContent=e.target.value+' de 10'});
const LIM={age:[12,100],h:[120,220],kg:[30,300],goal:[30,300],pescoco:[20,70],torax:[50,200],cintura:[40,220],abdomen:[40,220],quadril:[50,220],coxa:[25,120],panturrilha:[18,80],braco:[14,80]};
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),bad=(n,m)=>{const i=f.elements[n];i.closest('details')&&(i.closest('details').open=true);i.setCustomValidity(m);i.reportValidity();i.addEventListener('input',()=>i.setCustomValidity(''),{once:true})};
  if(f.id==='fdados'){
    if(num(v.h)<3)v.h=num(v.h)*100;
    const o={};for(const k in v)if(!['sex','act','preg','kidney'].includes(k)&&v[k].toString().trim()){o[k]=num(v[k]);const[a,b]=LIM[k]||[2,90];if(o[k]===undefined||o[k]<a||o[k]>b)return bad(k,`Use um valor entre ${a} e ${b}.`)}
    const mg=18.5*(o.h/100)**2;if(o.goal&&o.goal<mg)return bad('goal',`Para sua altura, a meta mínima saudável é ${Math.ceil(mg)} kg.`);
    const{age,h,goal,...m}=o;S.p={sex:v.sex,act:+v.act,preg:!!v.preg,kidney:!!v.kidney,age,h,goal};S.log=[...S.log.filter(l=>l.d!==day()),{d:day(),...m}].sort((a,b)=>a.d<b.d?-1:1);S.w[day()]=m.kg;save();toast('Medidas salvas');location.hash='corpo';return}
  if(f.id==='fpeso'){const w=num(v.w);if(!(w>=30&&w<=300))return bad('w','Use um valor entre 30 e 300.');S.w[day()]=w;const l=S.log.find(l=>l.d===day());if(l)l.kg=w}
  if(f.id==='fdish'){S.dish=[...S.dish.filter(d=>d.n!==v.n.trim()),{n:v.n.trim(),t:S.have[mealNow()],q:Object.fromEntries(ui.rows.map(r=>[r.f.n,r.n]))}];ui.dish=0}
  if(f.id==='ffood'){const o={n:v.n.trim().replace(/[,;+\n]/g,' ').replace(/^./,c=>c.toUpperCase()),t:v.t,u:v.u};for(const[k,a,b]of[['fg',1,1000],['fk',0,900],['fp',0,100]]){const x=num(v[k]);if(x===undefined||x<a||x>b)return bad(k,`Use um valor entre ${a} e ${b}.`);o[k[1]]=x}
    if(o.p*4>o.k*1.15+5)return bad('fp','A proteína não fecha com as calorias. Confira se os dois valores são de 100 g.');if(!/[\p{L}]/u.test(o.n))return bad('n','Escreva o nome do alimento.');S.my=[...S.my.filter(x=>x.n!==o.n),custom(o)];delete ui.food}
  if(f.id==='feat'){ui.q={};ui.dish=0;S.have[mealNow()]=v.t.trim();save();document.activeElement?.blur();render();return}
  if(f.id==='fsono')S.sleep[day(ago(ui.sleep))]=v;
  if(f.id==='finch'){const t={};['sal','gas','leite','feijao','preso','perna'].forEach(k=>v[k]&&(t[k]=1));S.bloat[day()]={n:+v.n,cm:num(v.cm),cn:num(v.cn),t}}
  if(f.id==='fmed'){S.med.doses.push(v);S.med.doses.sort((a,b)=>a.d<b.d?-1:1)}
  save();toast('Salvo');render();
});
let D0=day();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day()!==D0){D0=day();ui.day=null;render()}});
render();navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});

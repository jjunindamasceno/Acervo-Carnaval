/* Confere tools/email_comentarios/regras.json num simulador. Uso: npm i targaryen && node tools/teste_regras_firebase.js */
const t=require('targaryen');const R=JSON.parse(require('fs').readFileSync(process.argv[2]||'tools/email_comentarios/regras.json','utf8')),now=Date.now();
const D=(d,a)=>t.database(R,d,now).as(a),A={uid:'ana1'},B={uid:'beto2'},O={uid:'DONO1'},d='2019_mangueira';
const pend={d,n:'Ana',t:'Muito bom',e:5,q:now},pub={n:'Ana',t:'Muito bom',e:5,q:now};
const base={salas:{ABCD:{x:1}},estrelas:{[d]:{ana1:4}},comentarios:{[d]:{ana1:pub}},pendentes:{[d+'__ana1']:pend},denuncias:{[d]:{ana1:{beto2:true}}},fila:{F1:{k:'segredo'}}};
let ok=0,no=0;const c=(n,r,e)=>{r.allowed===e?ok++:(no++,console.log('ERRO',n,r.allowed,r.info))};
const w=(a,p,v)=>D(base,a).write(p,v,undefined,now),r=(a,p)=>D(base,a).read(p);
c('quiz le',r(null,'/salas/ABCD'),true);c('quiz grava',w(null,'/salas/WXYZ',{a:1}),true);c('quiz sala ruim',w(null,'/salas/abc',{a:1}),false);
c('le estrelas',r(null,'/estrelas/'+d),true);c('le tudo',r(A,'/estrelas'),false);c('raiz',r(O,'/'),false);
c('vota',w(B,`/estrelas/${d}/beto2`,5),true);c('muda voto',w(A,`/estrelas/${d}/ana1`,2),true);c('voto de outro',w(B,`/estrelas/${d}/ana1`,1),false);c('sem login',w(null,`/estrelas/${d}/x`,1),false);
for(const v of [0,6,4.5,'5',{a:1}])c('voto '+v,w(B,`/estrelas/${d}/beto2`,v),false);
c('chave ruim',w(B,`/estrelas/LIXO!/beto2`,5),false);
c('pendente',w(B,`/pendentes/${d}__beto2`,pend),true);c('pendente de outro',w(B,`/pendentes/${d}__ana1`,pend),false);c('hora falsa',w(B,`/pendentes/${d}__beto2`,{...pend,q:1}),false);c('campo extra',w(B,`/pendentes/${d}__beto2`,{...pend,z:1}),false);c('longo',w(B,`/pendentes/${d}__beto2`,{...pend,t:'a'.repeat(601)}),false);
c('visitante le pendentes',r(A,'/pendentes'),false);c('visit le denuncias',r(A,'/denuncias'),false);
c('publica sozinho',w(B,`/comentarios/${d}/beto2`,pub),false);c('edita aprovado',w(A,`/comentarios/${d}/ana1`,{...pub,t:'x'}),false);c('apaga o seu',w(A,`/comentarios/${d}/ana1`,null),true);c('apaga de outro',w(B,`/comentarios/${d}/ana1`,null),false);
c('pendente nao troca dono',w(A,`/pendentes/${d}__ana1`,null),false);c('decide',w(null,'/decisoes/F1',{k:'segredo',a:'sim'}),true);c('decide nao',w(null,'/decisoes/F1',{k:'segredo',a:'nao'}),true);c('chave errada',w(null,'/decisoes/F1',{k:'x',a:'sim'}),false);c('sem chave',w(null,'/decisoes/F1',{a:'sim'}),false);c('fila inexistente',w(null,'/decisoes/F9',{k:null,a:'sim'}),false);c('fila inexistente 2',w(null,'/decisoes/F9',{a:'sim'}),false);c('acao ruim',w(null,'/decisoes/F1',{k:'segredo',a:'z'}),false);c('le fila',r(A,'/fila'),false);c('le chave',r(null,'/fila/F1/k'),false);c('le decisoes',r(A,'/decisoes'),false);c('grava fila',w(A,'/fila/F2',{k:'a'}),false);
c('denuncia',w(B,`/denuncias/${d}/ana1/beto2`,true),true);c('denuncia fantasma',w(B,`/denuncias/${d}/nada/beto2`,true),false);c('visit limpa',w(B,`/denuncias/${d}/ana1`,null),false);
const u2=D(base,B).update('/',{[`pendentes/${d}__ana1`]:null,[`comentarios/${d}/beto2`]:pub},now);c('lote de visitante',u2,false);
console.log('certos',ok,'errados',no);

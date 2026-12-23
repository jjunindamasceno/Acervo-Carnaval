// Alimentos prontos para comer. Valores médios por 100 g (referência: TACO/Unicamp, arredondados).
// [nome, apelidos, kcal, proteína, medida, gramas por medida, papel, faixa, motivo]
// papel: p proteína · e energia (arroz, pão…) · l leguminosa · v verdura/legume · f fruta · g gordura · x evitar
// faixa: b verde · a amarelo (ruim em excesso) · r vermelho (atrapalha)
const R=`Arroz branco|arroz|128|2.5|colher de sopa cheia|25|e|a|Boa energia, mas é fácil passar da conta.
Arroz integral|arroz integral|124|2.6|colher de sopa cheia|25|e|b|Tem mais fibra e sacia um pouco mais.
Feijão|feijao carioca,feijao preto,feijao|77|4.7|concha média|90|l|b|Fibra e proteína; segura a fome.
Lentilha|lentilha|93|6.3|concha média|90|l|b|Fibra e proteína; segura a fome.
Grão-de-bico|grao de bico,grao|150|8.4|colher de sopa cheia|25|l|b|Fibra e proteína; segura a fome.
Ervilha|ervilha|75|5|colher de sopa cheia|20|l|b|Tem fibra e alguma proteína.
Feijoada|feijoada|117|8.7|concha média|130|l|a|Muito sal e gordura; pode aumentar a retenção de líquido.
Macarrão|macarrao,espaguete,massa,talharim|138|4.8|colher de servir|60|e|a|Boa energia, mas é fácil passar da conta.
Macarrão instantâneo|miojo,macarrao instantaneo,lamen|150|3.3|colher de servir|60|x|r|Muito sal e gordura, pouca proteína.
Batata cozida|batata cozida,batata inglesa,batata|60|1.2|colher de sopa cheia|30|e|b|Sacia bem para as calorias que tem.
Batata-doce|batata doce|77|.6|colher de sopa cheia|30|e|b|Boa energia, com fibra.
Batata frita|batata frita,fritas|267|5|colher de sopa cheia|25|x|r|A fritura multiplica as calorias da batata.
Purê de batata|pure de batata,pure|105|1.8|colher de sopa cheia|40|e|a|Leva manteiga e leite; modere.
Mandioca|mandioca,aipim,macaxeira|125|.6|colher de sopa cheia|30|e|a|Boa energia, mas é densa.
Inhame|inhame,cara|97|2|colher de sopa cheia|30|e|b|Boa energia, com fibra.
Cuscuz de milho|cuscuz|113|2.2|colher de sopa cheia|30|e|a|Boa energia; combine com ovo ou queijo.
Farofa|farofa|406|2.1|colher de sopa rasa|12|e|a|Poucas colheres já somam muitas calorias.
Farinha de mandioca|farinha de mandioca,farinha|361|1.6|colher de sopa rasa|12|e|a|Poucas colheres já somam muitas calorias.
Tapioca|tapioca,goma|240|.1|colher de sopa cheia de goma|20|e|a|Quase só amido; precisa de recheio com proteína.
Milho|milho verde,milho|98|3.2|colher de sopa cheia|20|e|b|Tem fibra; conta como energia, no lugar do arroz.
Polenta ou angu|polenta,angu|103|2.3|colher de sopa cheia|40|e|a|Boa energia; modere.
Pão francês|pao frances,pao de sal,pao|300|8|unidade|50|e|a|Uma unidade costuma bastar por refeição.
Pão integral|pao integral|253|9.4|fatia|25|e|b|Mais fibra que o branco.
Pão de forma|pao de forma|253|8|fatia|25|e|a|Sacia pouco; confira o rótulo.
Pão de queijo|pao de queijo|363|5.1|unidade média|40|x|a|Denso em calorias e com pouca proteína.
Aveia|aveia|394|14|colher de sopa|10|e|b|Rica em fibra; ajuda na saciedade.
Granola|granola|420|9|colher de sopa|11|e|a|Costuma ter açúcar; poucas colheres.
Frango grelhado|peito de frango,frango grelhado,frango desfiado,frango cozido,file de frango,frango|159|32|colher de sopa cheia, desfiado|25|p|b|Muita proteína e pouca gordura.
Coxa ou sobrecoxa sem pele|sobrecoxa,coxa de frango,coxa|190|26|unidade média|65|p|b|Boa proteína; retire a pele.
Frango frito ou empanado|frango frito,frango empanado,nuggets,empanado,milanesa|280|20|pedaço médio|50|x|r|A fritura e a farinha multiplicam as calorias.
Carne moída|carne moida|212|27|colher de sopa cheia|25|p|b|Boa proteína; prefira patinho ou acém.
Bife magro|patinho,bife,carne bovina,alcatra,coxao mole,file mignon,carne|219|33|bife pequeno|80|p|b|Boa proteína e ferro.
Carne gorda ou churrasco|picanha,costela,cupim,churrasco,fraldinha|300|26|fatia média|50|p|a|Tem proteína, mas muita gordura.
Carne de porco magra|lombo,carne de porco,porco,bisteca|210|32|fatia média|50|p|b|O lombo é magro e tem boa proteína.
Peixe|tilapia,peixe,merluza,pescada,salmao|140|25|filé pequeno|80|p|b|Proteína de boa qualidade.
Atum em água|atum|116|26|colher de sopa cheia|20|p|b|Muita proteína, fácil de ter em casa.
Sardinha|sardinha|210|24|unidade|35|p|b|Proteína e ômega 3; escorra o óleo.
Ovo|ovo cozido,ovo mexido,ovos,ovo|146|13.3|unidade|50|p|b|Proteína barata e que sacia.
Ovo frito|ovo frito|240|15.6|unidade|50|p|a|Use pouco óleo ou prefira cozido.
Queijo branco|queijo minas,queijo branco,queijo fresco,ricota,cottage|240|17|fatia média|30|p|b|Boa proteína, menos gordura que os amarelos.
Queijo amarelo|mussarela,mucarela,queijo prato,queijo|330|23|fatia|20|p|a|Tem proteína, mas é gorduroso e salgado.
Requeijão|requeijao|257|9.6|colher de sopa rasa|15|g|a|Mais gordura do que proteína.
Iogurte natural|iogurte natural,iogurte|51|4.1|pote de 170 g|170|p|b|Proteína leve; evite os adoçados.
Leite|leite|60|3.2|copo de 200 ml|200|p|b|Proteína e cálcio. Se incha, teste sem lactose.
Whey|whey,proteina em po|390|78|colher de sopa cheia|10|p|b|Prático, mas não é obrigatório.
Tofu|tofu|64|6.6|fatia média|50|p|b|Proteína vegetal com poucas calorias.
Proteína de soja|soja,pts,proteina de soja|110|16|colher de sopa cheia, hidratada|25|p|b|Proteína vegetal barata.
Presunto ou peito de peru|presunto,peito de peru,blanquet|110|15|fatia|15|p|a|Embutido: muito sal, que favorece o inchaço.
Salsicha, linguiça ou bacon|salsicha,linguica,bacon,calabresa,mortadela,salame|300|14|unidade ou fatia grossa|50|x|r|Embutido gorduroso e muito salgado.
Hambúrguer industrializado|hamburguer|250|15|unidade|56|x|r|Muita gordura e sal.
Folhas|alface,rucula,couve,agriao,salada,espinafre,repolho,folhas|18|1.7|colher de servir|20|v|b|Enche o prato com quase nenhuma caloria.
Tomate ou pepino|tomate,pepino|14|1|fatia|15|v|b|Enche o prato com quase nenhuma caloria.
Brócolis ou couve-flor|brocolis,couve flor|25|2.1|colher de sopa cheia|20|v|b|Muita fibra e volume. Em algumas pessoas dá gases.
Cenoura, abobrinha ou chuchu|cenoura,abobrinha,chuchu,vagem,quiabo,berinjela,legumes,legume|28|1|colher de sopa cheia|25|v|b|Volume e fibra com poucas calorias.
Abóbora ou beterraba|abobora,jerimum,beterraba|40|1.3|colher de sopa cheia|30|v|b|Fibra e poucas calorias.
Banana|banana|98|1.3|unidade média|80|f|b|Boa antes do treino.
Maçã ou pera|maca,pera|56|.3|unidade média|130|f|b|Fibra que ajuda na saciedade.
Laranja ou tangerina|laranja,tangerina,mexerica,bergamota|42|1|unidade média|130|f|b|Coma a fruta em vez do suco.
Mamão|mamao|42|.6|fatia média|140|f|b|Ajuda o intestino.
Melancia ou melão|melancia,melao|32|.8|fatia média|180|f|b|Muita água e poucas calorias.
Manga ou uva|manga,uva|60|.6|xícara picada|120|f|a|Fruta boa, porém mais doce.
Morango ou abacaxi|morango,abacaxi,kiwi|42|.9|xícara picada|130|f|b|Fibra e poucas calorias.
Café sem açúcar|cafe,cafezinho|2|.1|xícara pequena|50|z|b|Quase sem calorias. Evite à noite, para não perder o sono.
Chá sem açúcar|cha|1|0|xícara|200|z|b|Sem calorias e ajuda na hidratação.
Água|agua|0|0|copo de 200 ml|200|z|b|A melhor bebida para acompanhar.
Limão ou temperos|limao,vinagre,alho,cebola,tempero,cheiro verde|20|.5|colher de chá|5|z|b|Dá sabor sem precisar de mais sal ou óleo.
Abacate|abacate|96|1.2|colher de sopa cheia|30|g|a|Gordura boa, mas calórica.
Azeite ou óleo|azeite,oleo|884|0|colher de chá|4|g|a|Gordura boa, mas uma colher de sopa tem mais de 100 kcal.
Manteiga ou margarina|manteiga,margarina|730|.4|ponta de faca|5|g|a|Muita caloria em pouca quantidade.
Maionese|maionese|600|1|colher de chá|5|g|a|Muita caloria em pouca quantidade.
Castanhas ou amendoim|castanha,amendoim,nozes,amendoas|600|20|colher de sopa|12|g|a|Nutritivo, mas fácil de exagerar.
Pasta de amendoim|pasta de amendoim|600|24|colher de chá|6|g|a|Nutritiva, mas fácil de exagerar.
Refrigerante|refrigerante,coca,guarana,refri|40|0|copo de 200 ml|200|x|r|Açúcar sem saciedade, e o gás pode estufar.
Refrigerante zero|refrigerante zero,coca zero,zero|0|0|copo de 200 ml|200|x|a|Quase sem calorias, mas o gás pode estufar.
Suco|suco|45|.4|copo de 200 ml|200|f|a|Tem o açúcar da fruta sem a fibra.
Cerveja|cerveja,chope|41|.6|lata de 350 ml|350|x|r|Calorias do álcool, e o gás pode estufar.
Vinho ou destilado|vinho,cachaca,vodka,whisky,caipirinha,gin|120|0|dose ou taça|100|x|r|Álcool soma calorias e piora o sono.
Chocolate|chocolate|540|7|quadradinho|6|x|r|Açúcar e gordura; deixe para ocasiões.
Doce, bolo ou sorvete|bolo,doce,sorvete,brigadeiro,pudim,torta,sobremesa,leite condensado|350|4|colher de sopa|25|x|r|Muito açúcar e pouca saciedade.
Açúcar ou mel|acucar,mel,rapadura,achocolatado|380|.2|colher de chá|5|x|r|Caloria sem saciedade.
Biscoito ou bolacha|biscoito,bolacha,cream cracker|450|7|unidade|7|x|r|Some fácil e não sacia.
Salgadinho|salgadinho,chips,doritos|530|6|punhado|15|x|r|Muito sal e gordura.
Pizza|pizza|270|11|fatia|110|x|r|Uma fatia tem cerca de 300 kcal.
Salgado frito|coxinha,pastel,salgado,kibe,quibe|300|9|unidade pequena|40|x|r|Fritura densa em calorias.
Lasanha ou massa com molho branco|lasanha,estrogonofe,strogonoff,molho branco|170|9|colher de servir|80|x|a|Leva creme e queijo; porção pequena.`;
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-–]/g,' ').replace(/\s+/g,' ').trim();
export const FOODS=R.split('\n').map((l,id)=>{const[n,a,k,p,u,g,t,c,w]=l.split('|');return{id,n,a:a.split(',').map(norm),k:+k,p:+p,u,g:+g,t,c,w}});
const KEYS=FOODS.flatMap(f=>[...f.a,norm(f.n)].map(a=>[a,f])).sort((a,b)=>b[0].length-a[0].length);
const one=w=>w.replace(/aes\b/g,'ao').replace(/oes\b/g,'ao').replace(/([aeiou])s\b/g,'$1');
// Lê "arroz, feijão e 2 ovos" e devolve os alimentos conhecidos e o que não reconheceu.
export function parse(txt,my=[]){
  const keys=[...my.map(f=>[norm(f.n),f]).sort((a,b)=>b[0].length-a[0].length),...KEYS];
  const got=[],miss=[];
  for(const raw of txt.split(/[,;\n+]|\s(?:e|com)\s/i)){let s=one(norm(raw).replace(/^\d+\s*/,''));if(!s)continue;let hit=0;
    for(const[a,f]of keys){const k=one(a),re=new RegExp('(^| )'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( |$)');if(re.test(s)){hit=1;s=s.replace(re,' # ');if(!got.includes(f))got.push(f)}}
    if(!hit)miss.push(raw.trim())}
  return{got,miss}}
const word=(u,n)=>n<=1?u:u.replace(/^(\S+?)(l|r|m)?(?= |$)/,(m,a,e)=>e==='r'?a+'res':e==='m'?a+'ns':e==='l'?a+'is':a+'s').replace(/ (cheia|rasa|média|médio|pequeno|pequena|grossa|picada)\b/g,' $1s');
export const say=(f,n)=>`${n===.5?'meia':n%1?Math.floor(n)+' e meia':n} ${word(f.u,n)}`.replace(/^meia (unidade|colher|concha|fatia|xícara|dose|ponta|lata)/,'meia $1').replace(/^meia (?=bife|filé|pedaço|copo|pote|pegador|punhado|quadradinho)/,'meio ').replace(/e meia (?=bifes|filés|pedaços|copos|potes|pegadores|punhados|quadradinhos)/,'e meio ');
// Teto por refeição, em medidas, para o que é fácil exagerar.
const MAX={'Arroz branco':8,'Arroz integral':8,'Macarrão':3,'Purê de batata':4,'Mandioca':5,'Farofa':2,'Farinha de mandioca':2,'Tapioca':4,'Cuscuz de milho':6,'Polenta ou angu':5,'Pão francês':1,'Pão integral':3,'Pão de forma':2,'Aveia':4,'Granola':3,'Ovo':3,'Ovo frito':2,'Queijo branco':3,'Queijo amarelo':2,'Presunto ou peito de peru':3,'Leite':1,'Iogurte natural':1,'Whey':3,'Carne gorda ou churrasco':2,'Feijoada':1};
/* Monta o prato: metade do que importa é proteína suficiente e muita verdura; o resto cabe nas calorias da refeição. */
export const stepOf=f=>/unidade|fatia/.test(f.u)||/^Ovo/.test(f.n)?1:'pel'.includes(f.t)?.5:1;
export function plate(foods,kcal,prot){
  const by=t=>foods.filter(f=>f.t===t),out=new Map(),put=(f,g)=>out.set(f,Math.max(0,g));
  const step=stepOf,cap=f=>MAX[f.n]??99;
  by('v').forEach(f=>put(f,(by('v').length>1?80:120)));by('f').slice(0,1).forEach(f=>put(f,f.g));by('f').slice(1).forEach(f=>put(f,0));
  by('g').forEach((f,i)=>put(f,i?0:f.g*(f.k<200?2:1)));by('x').forEach(f=>put(f,f.c==='a'?f.g:0));by('z').forEach(f=>put(f,f.g));
  const sum=(k='k')=>[...out].reduce((s,[f,g])=>s+g*f[k]/100,0);
  const L=by('l'),E=by('e'),P=by('p');
  L.forEach(f=>put(f,Math.min(180,kcal*(E.length?.18:.32)/f.k*100)/L.length));
  if(P.length){const need=Math.max(prot-sum('p')-(E.length?kcal*.01:0),prot*.45);P.forEach(f=>put(f,Math.min(need/P.length/f.p*100,(f.p<8?300:200)/P.length,kcal*.6/P.length/f.k*100)))}
  if(E.length){const left=Math.max(kcal-sum(),kcal*.12);E.forEach(f=>put(f,Math.min(left/E.length/f.k*100,(f.k>200?100:260)/E.length)))}
  const rows=foods.map(f=>{let n=(out.get(f)||0)/f.g;const s=step(f);n=out.get(f)>0?Math.min(cap(f),Math.max(s,Math.round(n/s)*s)):0;return{f,n,g:n*f.g,k:n*f.g*f.k/100,p:n*f.g*f.p/100}});
  // o arredondamento não pode estourar a refeição: corta primeiro da energia
  for(let i=0;i<20&&rows.reduce((s,r)=>s+r.k,0)>kcal*1.08;i++){const r=rows.filter(r=>r.f.t==='e'&&r.n>1).sort((a,b)=>b.k-a.k)[0]||rows.filter(r=>r.f.t==='p'&&r.n>1).sort((a,b)=>b.k-a.k)[0];if(!r)break;r.n-=step(r.f);r.g=r.n*r.f.g;r.k=r.g*r.f.k/100;r.p=r.g*r.f.p/100}
  return{rows,k:rows.reduce((s,r)=>s+r.k,0),p:rows.reduce((s,r)=>s+r.p,0),noP:!P.length&&!L.length,noV:!by('v').length}}

// Alimento cadastrado pela pessoa: a cor sai do papel e da concentração de proteína e calorias.
export function custom({n,u,g,k,p,t}){
  const c=t==='x'?'r':t==='v'||t==='f'||t==='l'?'b':t==='p'?(p*4/Math.max(k,1)>=.28?'b':'a'):t==='e'?(k<=130?'b':'a'):'a';
  return{n,u,g,k,p,t,c,my:1,a:[norm(n)],w:{b:'Cadastrado por você.',a:'Cadastrado por você. Fácil de passar da conta.',r:'Cadastrado por você como doce, fritura ou ultraprocessado.'}[c]}}

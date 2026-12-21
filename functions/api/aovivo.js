/* Apuração ao vivo do Acervo Carnaval, no Cloudflare Pages (mesmo endereço do site).
   GET /api/aovivo?ano=2027 (ou sp-2027) devolve as notas no formato que o site lê (data/<ano>/aovivo.json).
   Fonte: o arquivo público de notas que o g1 usa na própria página da apuração (notas da leitura oficial da LIESA ou da
   Liga-SP). O g1 só libera esse arquivo para os sites da Globo no navegador, por isso a leitura passa por aqui.
   A resposta do g1 fica 10 s no cache do Cloudflare: o g1 recebe no máximo algumas leituras por minuto,
   qualquer que seja o número de visitantes.
   Reserva (notas lançadas à mão pelo formulário do Tally): ver tally.js; só funciona com o KV "APURACAO" ligado ao projeto. */
const ANO = "2027";
const UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)";
const CURTOS = { "Alegorias": "Alegorias", "Comissão de Frente": "Comissão", "Bateria": "Bateria", "Mestre-sala e Porta-bandeira": "MS & PB", "Alegorias e Adereços": "Alegorias", "Harmonia": "Harmonia", "Fantasias": "Fantasias", "Enredo": "Enredo", "Evolução": "Evolução", "Samba-enredo": "Samba" };
export const QUESITOS = ["Comissão de Frente", "Bateria", "Mestre-sala e Porta-bandeira", "Alegorias e Adereços", "Harmonia", "Fantasias", "Enredo", "Evolução", "Samba-enredo"];
export const ESCOLAS = {
  "União de Maricá": "uniao-de-marica", "Beija-Flor de Nilópolis": "beija-flor", "Paraíso do Tuiuti": "paraiso-do-tuiuti",
  "Unidos de Vila Isabel": "vila-isabel", "Mocidade Independente de Padre Miguel": "mocidade", "Unidos da Tijuca": "unidos-da-tijuca",
  "Acadêmicos do Salgueiro": "salgueiro", "Imperatriz Leopoldinense": "imperatriz-leopoldinense", "Portela": "portela",
  "Unidos do Viradouro": "viradouro", "Acadêmicos do Grande Rio": "grande-rio", "Estação Primeira de Mangueira": "mangueira",
};
export const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const QNOMES = [[/comiss/, "Comissão de Frente"], [/bateria/, "Bateria"], [/mestre|sala/, "Mestre-sala e Porta-bandeira"],
  [/alegori/, "Alegorias e Adereços"], [/harmon/, "Harmonia"], [/fantasi/, "Fantasias"], [/samba/, "Samba-enredo"], [/enredo/, "Enredo"], [/evolu/, "Evolução"]];
/* em São Paulo o quesito se chama só "Alegoria" */
const nomeQ = q => /alegoria$/.test(norm(q)) ? "Alegorias" : (QNOMES.find(([r]) => r.test(norm(q))) || [])[1] || q;
const num = v => v == null || v === "" ? null : parseFloat(String(v).replace(",", "."));
const CAB = { "access-control-allow-origin": "*", "cache-control": "public, max-age=10" };

function doG1(ano, g1, idx) {
  if (!g1?.quesitos?.length || !g1?.escolas?.length) return null;
  /* escolas do acervo: o nome completo do g1 ("Unidos do Viradouro") ou o curto ("Viradouro") leva ao slug do site */
  const nossas = (idx?.noites || []).flatMap(n => n.escolas).map(e => ({ slug: e.slug, nome: norm(e.nome) }));
  const slugDe = e => { const c = norm(e.nomeCompleto), k = norm(e.escola);
    const x = nossas.find(o => o.nome === c) || nossas.find(o => c && (o.nome.includes(c) || c.includes(o.nome))) || nossas.find(o => k.length > 3 && o.nome.includes(k));
    return x ? x.slug : c.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  const completo = Object.fromEntries((g1.classificacao || []).map(c => [c.idEscola, c.nomeCompleto]));
  const ids = g1.quesitos.map(q => q.idQuesito);      /* ordem de leitura */
  const quesitos = g1.quesitos.map(q => nomeQ(q.nomeQuesito));
  const escolas = {}, penalidades = {};
  let jurados = 0;
  for (const e of g1.escolas) {
    const slug = slugDe({ ...e, nomeCompleto: e.nomeCompleto || completo[e.idEscola] });
    const porId = Object.fromEntries((e.quesitos || []).map(q => [q.idQuesito, q]));
    const notas = ids.map(id => { const q = porId[id] || {}; return [1, 2, 3, 4, 5, 6].map(i => num(q["nota" + i])).filter(v => v != null); });
    notas.forEach(ns => { jurados = Math.max(jurados, ns.length); });
    escolas[slug] = { notas };
    const p = num(e.penalidade); if (p) penalidades[slug] = Math.abs(p);
  }
  const a = g1.atualizacao || {};
  const sp = ano.startsWith("sp-");
  return {
    aoVivo: true, encerrado: !!a.encerrado, atualizado: a.atualizado || new Date().toISOString(), jurados: jurados || 4, regra: "descarte",
    quesitos, curtos: quesitos.map(q => CURTOS[q] || q),
    desempate: quesitos.map((_, i) => quesitos.length - 1 - i), /* do último quesito lido para o primeiro */
    fonte: `leitura oficial das notas pela ${sp ? "Liga-SP" : "LIESA"}; dados do g1`,
    escolas, penalidades,
  };
}

export async function onRequestGet({ request, env }) {
  const ano = new URL(request.url).searchParams.get("ano") || ANO;
  /* só o Grupo Especial do Rio e de São Paulo têm o arquivo do g1 */
  const m = /^(sp-)?(\d{4})$/.exec(ano);
  if (m) {
    const url = `https://s.glbimg.com/jo/ca/${m[2]}/apuracao/apuracao-${m[1] ? "sao-paulo" : "rio-de-janeiro"}-especial.json`;
    const g1 = await fetch(url, { headers: { "user-agent": UA }, cf: { cacheTtl: 10, cacheEverything: true }, signal: AbortSignal.timeout(6000) })
      .then(r => r.ok ? r.json() : null).catch(() => null);
    if (g1) {
      const idx = await env.ASSETS.fetch(new URL(`/data/${ano}/index.json`, request.url)).then(r => r.ok ? r.json() : null).catch(() => null);
      const r = doG1(ano, g1, idx);
      if (r) return Response.json(r, { headers: CAB });
    }
  }
  /* reserva: notas lançadas no formulário (só com o KV ligado) */
  const est = ano === ANO && env.APURACAO ? await env.APURACAO.get(ANO, { type: "json" }) : null;
  if (!est) return new Response("sem apuração", { status: 404, headers: CAB });
  /* quesitos na ordem em que foram lidos; os que faltam vêm depois, na ordem habitual */
  const quesitos = [...est.ordem, ...QUESITOS.filter(q => !est.ordem.includes(q))];
  const escolas = Object.fromEntries(Object.values(ESCOLAS).map(s => [s, { totais: quesitos.map(q => est.totais[q]?.[s] ?? null) }]));
  return Response.json({
    aoVivo: true, encerrado: est.encerrado, atualizado: est.atualizado, jurados: 4, regra: "descarte",
    quesitos, curtos: quesitos.map(q => CURTOS[q]),
    desempate: quesitos.map((_, i) => quesitos.length - 1 - i), /* do último quesito lido para o primeiro, como na LIESA */
    fonte: "leitura oficial das notas pela LIESA, lançada pelo Acervo Carnaval",
    escolas, penalidades: est.penalidades,
  }, { headers: CAB });
}

export const onRequestOptions = () => new Response(null, { headers: { ...CAB, "access-control-allow-methods": "GET" } });

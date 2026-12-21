/* SUBSTITUÍDO por functions/api/aovivo.js e functions/api/tally.js (Cloudflare Pages, no mesmo endereço do site):
   este serviço no Netlify nunca chegou a ser publicado por falta de créditos. Mantido só como referência. */
/* Apuração ao vivo do Acervo Carnaval.
   GET  /api/aovivo?ano=2027 (ou sp-2027)  devolve as notas no formato que o site lê (data/<ano>/aovivo.json).
        Fonte principal: o arquivo público de notas que o g1 usa na própria página da apuração (as notas são as da
        leitura oficial da LIESA ou da Liga-SP). O g1 só libera esse arquivo para os sites da Globo no navegador,
        por isso a leitura passa por aqui; o CDN do Netlify guarda a resposta por 10 s, então o g1 recebe no
        máximo algumas leituras por minuto, qualquer que seja o número de visitantes.
   POST /api/tally  reserva: recebe as notas lançadas à mão no formulário do Tally (webhook assinado),
        usadas só se o arquivo do g1 não estiver disponível. */
import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";
import { createHmac, timingSafeEqual } from "node:crypto";

const ANO = "2027";
const QUESITOS = ["Comissão de Frente", "Bateria", "Mestre-sala e Porta-bandeira", "Alegorias e Adereços", "Harmonia", "Fantasias", "Enredo", "Evolução", "Samba-enredo"];
const CURTOS: Record<string, string> = { "Alegorias": "Alegorias", "Comissão de Frente": "Comissão", "Bateria": "Bateria", "Mestre-sala e Porta-bandeira": "MS & PB", "Alegorias e Adereços": "Alegorias", "Harmonia": "Harmonia", "Fantasias": "Fantasias", "Enredo": "Enredo", "Evolução": "Evolução", "Samba-enredo": "Samba" };
const ESCOLAS: Record<string, string> = {
  "União de Maricá": "uniao-de-marica", "Beija-Flor de Nilópolis": "beija-flor", "Paraíso do Tuiuti": "paraiso-do-tuiuti",
  "Unidos de Vila Isabel": "vila-isabel", "Mocidade Independente de Padre Miguel": "mocidade", "Unidos da Tijuca": "unidos-da-tijuca",
  "Acadêmicos do Salgueiro": "salgueiro", "Imperatriz Leopoldinense": "imperatriz-leopoldinense", "Portela": "portela",
  "Unidos do Viradouro": "viradouro", "Acadêmicos do Grande Rio": "grande-rio", "Estação Primeira de Mangueira": "mangueira",
};
type Estado = { ordem: string[]; totais: Record<string, Record<string, number>>; penalidades: Record<string, number>; encerrado: boolean; atualizado: string };
const vazio = (): Estado => ({ ordem: [], totais: {}, penalidades: {}, encerrado: false, atualizado: new Date().toISOString() });
const store = () => getStore({ name: "apuracao", consistency: "strong" });
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const num = (v: unknown) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };

function assinaturaOk(corpo: string, assinatura: string | null) {
  const seg = Netlify.env.get("TALLY_SECRET");
  if (!seg || !assinatura) return false;
  const esperado = createHmac("sha256", seg).update(corpo).digest("base64");
  const a = Buffer.from(esperado), b = Buffer.from(assinatura);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function receber(req: Request) {
  const corpo = await req.text();
  if (!assinaturaOk(corpo, req.headers.get("tally-signature"))) return new Response("assinatura inválida", { status: 401 });
  const ev = JSON.parse(corpo);
  const campos: any[] = ev?.data?.fields || [];
  const est: Estado = (await store().get(ANO, { type: "json" })) || vazio();
  const campoQ = campos.find(f => norm(f.label || "") === "quesito");
  const idQ = Array.isArray(campoQ?.value) ? campoQ.value[0] : campoQ?.value;
  const quesito = (campoQ?.options || []).find((o: any) => o.id === idQ)?.text;
  if (quesito && QUESITOS.includes(quesito)) {
    if (!est.ordem.includes(quesito)) est.ordem.push(quesito);
    const t = (est.totais[quesito] ||= {});
    for (const f of campos) {
      const slug = ESCOLAS[(f.label || "").trim()];
      const v = num(f.value);
      if (slug && v != null) t[slug] = v;
    }
  }
  const pen = campos.find(f => norm(f.label || "").startsWith("penalidades"));
  if (pen?.value) for (const linha of String(pen.value).split(/\n+/)) {
    const [nome, pts] = linha.split(":"); const v = num(pts); if (!nome || v == null) continue;
    const alvo = Object.entries(ESCOLAS).find(([n]) => norm(n).includes(norm(nome)));
    if (alvo) est.penalidades[alvo[1]] = v;
  }
  const fim = campos.find(f => norm(f.label || "").startsWith("apuracao encerrada"));
  if (fim && (Array.isArray(fim.value) ? fim.value.length : fim.value === true)) est.encerrado = true;
  est.atualizado = new Date().toISOString();
  await store().setJSON(ANO, est);
  return Response.json({ ok: true, quesito: quesito || null });
}

/* ---------- notas do g1 ---------- */
const UA = "AcervoCarnavalBot/1.0 (projeto academico sem fins lucrativos)";
const SITE = "https://jjunindamasceno.github.io/Acervo-Carnaval/";
const QNOMES: [RegExp, string][] = [[/comiss/, "Comissão de Frente"], [/bateria/, "Bateria"], [/mestre|sala/, "Mestre-sala e Porta-bandeira"],
  [/alegori/, "Alegorias e Adereços"], [/harmon/, "Harmonia"], [/fantasi/, "Fantasias"], [/samba/, "Samba-enredo"], [/enredo/, "Enredo"], [/evolu/, "Evolução"]];
/* em São Paulo o quesito se chama só "Alegoria" */
const nomeQ = (q: string) => /alegoria$/.test(norm(q)) ? "Alegorias" : QNOMES.find(([r]) => r.test(norm(q)))?.[1] || q;
const buscar = async (url: string) => { const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

async function doG1(ano: string, g1: any, idx: any) {
  if (!g1?.quesitos?.length || !g1?.escolas?.length) return null;
  /* escolas do acervo: o nome completo do g1 ("Unidos do Viradouro") ou o curto ("Viradouro") leva ao slug do site */
  const nossas: { slug: string; nome: string }[] = (idx?.noites || []).flatMap((n: any) => n.escolas).map((e: any) => ({ slug: e.slug, nome: norm(e.nome) }));
  const slugDe = (e: any) => { const c = norm(e.nomeCompleto || ""), k = norm(e.escola || "");
    const x = nossas.find(o => o.nome === c) || nossas.find(o => c && (o.nome.includes(c) || c.includes(o.nome))) || nossas.find(o => k.length > 3 && o.nome.includes(k));
    return x ? x.slug : c.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  const completo = Object.fromEntries((g1.classificacao || []).map((c: any) => [c.idEscola, c.nomeCompleto]));
  const ids: number[] = g1.quesitos.map((q: any) => q.idQuesito);      /* ordem de leitura */
  const quesitos = g1.quesitos.map((q: any) => nomeQ(q.nomeQuesito));
  const num = (v: any) => v == null || v === "" ? null : parseFloat(String(v).replace(",", "."));
  const escolas: Record<string, { notas: number[][] }> = {}, penalidades: Record<string, number> = {};
  let jurados = 0;
  for (const e of g1.escolas) {
    const slug = slugDe({ ...e, nomeCompleto: e.nomeCompleto || completo[e.idEscola] });
    const porId = Object.fromEntries((e.quesitos || []).map((q: any) => [q.idQuesito, q]));
    const notas = ids.map(id => { const q = porId[id] || {}; return [1, 2, 3, 4, 5, 6].map(i => num(q["nota" + i])).filter((v): v is number => v != null); });
    notas.forEach(ns => { jurados = Math.max(jurados, ns.length); });
    escolas[slug] = { notas };
    const p = num(e.penalidade); if (p) penalidades[slug] = Math.abs(p);
  }
  const a = g1.atualizacao || {};
  const sp = ano.startsWith("sp-");
  return {
    aoVivo: true, encerrado: !!a.encerrado, atualizado: a.atualizado || new Date().toISOString(), jurados: jurados || 4, regra: "descarte",
    quesitos, curtos: quesitos.map((q: string) => CURTOS[q] || q),
    desempate: quesitos.map((_: string, i: number) => quesitos.length - 1 - i), /* do último quesito lido para o primeiro */
    fonte: `leitura oficial das notas pela ${sp ? "Liga-SP" : "LIESA"}; dados do g1`,
    escolas, penalidades,
  };
}

async function servir(req: Request) {
  const ano = new URL(req.url).searchParams.get("ano") || ANO;
  const cab = { "access-control-allow-origin": "*", "cache-control": "public, max-age=10", "netlify-cdn-cache-control": "public, s-maxage=10, stale-while-revalidate=20, durable" };
  /* só o Grupo Especial do Rio e de São Paulo têm o arquivo do g1 */
  const m = /^(sp-)?(\d{4})$/.exec(ano);
  if (m) {
    const url = `https://s.glbimg.com/jo/ca/${m[2]}/apuracao/apuracao-${m[1] ? "sao-paulo" : "rio-de-janeiro"}-especial.json`;
    const [g1, idx] = await Promise.all([buscar(url).catch(() => null), buscar(`${SITE}data/${ano}/index.json`).catch(() => null)]);
    const r = g1 && await doG1(ano, g1, idx);
    if (r) return Response.json(r, { headers: cab });
  }
  const est: Estado | null = ano === ANO ? await store().get(ANO, { type: "json" }) : null;
  if (!est) return new Response("sem apuração", { status: 404, headers: cab });
  /* quesitos na ordem em que foram lidos; os que faltam vêm depois, na ordem habitual */
  const quesitos = [...est.ordem, ...QUESITOS.filter(q => !est.ordem.includes(q))];
  const escolas = Object.fromEntries(Object.values(ESCOLAS).map(s => [s, { totais: quesitos.map(q => est.totais[q]?.[s] ?? null) }]));
  return Response.json({
    aoVivo: true, encerrado: est.encerrado, atualizado: est.atualizado, jurados: 4, regra: "descarte",
    quesitos, curtos: quesitos.map(q => CURTOS[q]),
    desempate: quesitos.map((_, i) => quesitos.length - 1 - i), /* do último quesito lido para o primeiro, como na LIESA */
    fonte: "leitura oficial das notas pela LIESA, lançada pelo Acervo Carnaval",
    escolas, penalidades: est.penalidades,
  }, { headers: cab });
}

export default async (req: Request) => req.method === "POST" ? receber(req) : servir(req);
export const config: Config = { path: ["/api/tally", "/api/aovivo"] };

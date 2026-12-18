/* Apuração ao vivo do Acervo Carnaval.
   POST /api/tally  recebe cada envio do formulário do Tally (webhook assinado) e guarda as notas.
   GET  /api/aovivo?ano=2027  devolve o estado no formato que o site lê (data/<ano>/aovivo.json). */
import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";
import { createHmac, timingSafeEqual } from "node:crypto";

const ANO = "2027";
const QUESITOS = ["Comissão de Frente", "Bateria", "Mestre-sala e Porta-bandeira", "Alegorias e Adereços", "Harmonia", "Fantasias", "Enredo", "Evolução", "Samba-enredo"];
const CURTOS: Record<string, string> = { "Comissão de Frente": "Comissão", "Bateria": "Bateria", "Mestre-sala e Porta-bandeira": "MS & PB", "Alegorias e Adereços": "Alegorias", "Harmonia": "Harmonia", "Fantasias": "Fantasias", "Enredo": "Enredo", "Evolução": "Evolução", "Samba-enredo": "Samba" };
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

async function servir(req: Request) {
  const ano = new URL(req.url).searchParams.get("ano") || ANO;
  const cab = { "access-control-allow-origin": "*", "cache-control": "public, max-age=10" };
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

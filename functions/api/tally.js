/* POST /api/tally — reserva da apuração ao vivo: recebe as notas lançadas à mão no formulário do Tally (webhook assinado).
   Usada só se o arquivo do g1 não estiver disponível. Precisa, no projeto do Cloudflare Pages:
   o segredo TALLY_SECRET (o mesmo do webhook no Tally) e um KV ligado com o nome APURACAO. Sem eles, responde 503. */
import { QUESITOS, ESCOLAS, norm } from "./aovivo.js";

const ANO = "2027";
const num = v => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };

async function assinaturaOk(segredo, corpo, assinatura) {
  if (!segredo || !assinatura) return false;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(corpo)));
  const esperado = btoa(String.fromCharCode(...sig));
  if (esperado.length !== assinatura.length) return false;
  let d = 0; for (let i = 0; i < esperado.length; i++) d |= esperado.charCodeAt(i) ^ assinatura.charCodeAt(i);
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.APURACAO || !env.TALLY_SECRET) return new Response("reserva não configurada", { status: 503 });
  const corpo = await request.text();
  if (!(await assinaturaOk(env.TALLY_SECRET, corpo, request.headers.get("tally-signature")))) return new Response("assinatura inválida", { status: 401 });
  const campos = JSON.parse(corpo)?.data?.fields || [];
  const est = (await env.APURACAO.get(ANO, { type: "json" })) || { ordem: [], totais: {}, penalidades: {}, encerrado: false };
  const campoQ = campos.find(f => norm(f.label) === "quesito");
  const idQ = Array.isArray(campoQ?.value) ? campoQ.value[0] : campoQ?.value;
  const quesito = (campoQ?.options || []).find(o => o.id === idQ)?.text;
  if (quesito && QUESITOS.includes(quesito)) {
    if (!est.ordem.includes(quesito)) est.ordem.push(quesito);
    const t = (est.totais[quesito] ||= {});
    for (const f of campos) { const slug = ESCOLAS[(f.label || "").trim()], v = num(f.value); if (slug && v != null) t[slug] = v; }
  }
  const pen = campos.find(f => norm(f.label).startsWith("penalidades"));
  if (pen?.value) for (const linha of String(pen.value).split(/\n+/)) {
    const [nome, pts] = linha.split(":"); const v = num(pts); if (!nome || v == null) continue;
    const alvo = Object.entries(ESCOLAS).find(([n]) => norm(n).includes(norm(nome)));
    if (alvo) est.penalidades[alvo[1]] = v;
  }
  const fim = campos.find(f => norm(f.label).startsWith("apuracao encerrada"));
  if (fim && (Array.isArray(fim.value) ? fim.value.length : fim.value === true)) est.encerrado = true;
  est.atualizado = new Date().toISOString();
  await env.APURACAO.put(ANO, JSON.stringify(est));
  return Response.json({ ok: true, quesito: quesito || null });
}

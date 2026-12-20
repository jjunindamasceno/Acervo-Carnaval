import json
D='tools/revisao/quiz/'
d=json.load(open(D+'novas.json'))
mini=dict(f=[[f['n'],f['c'],f.get('cred','')] for f in d['fotos']],g=d['grupos'])
html='''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Escolher fotos novas – Quiz do Carnaval</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--bg:#f7f5f0;--paper:#fff;--ink:#16140f;--mut:#6f6a60;--line:#e4dfd4;--soft:#efebe3;--ok:#1f9d6b;--rj:#c2185b;--sp:#0f8fa3}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 Inter,system-ui,sans-serif}
header{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line);padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
header b{font:700 1.15rem Fraunces,Georgia,serif;margin-right:auto}#cont{color:var(--mut);font-size:.85rem}
button{font:inherit;font-weight:600;border:1px solid var(--line);border-radius:99px;padding:8px 14px;cursor:pointer;background:transparent;color:var(--ink)}
button.pri{background:var(--ink);color:#fff;border-color:var(--ink)}
.filtros{display:flex;gap:6px;flex-wrap:wrap;padding:10px 14px 0;max-width:1300px;margin:auto}.filtros button.sel{background:var(--ink);color:#fff}
main{padding:8px 14px 80px;max-width:1300px;margin:auto}
.ajuda{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0;color:var(--mut)}.ajuda b{color:var(--ink)}
h2{font:700 1.1rem Fraunces,Georgia,serif;margin:22px 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}h2 small{color:var(--mut);font:400 .8rem Inter,sans-serif}
.uf{font:600 .7rem Inter,sans-serif;color:#fff;border-radius:99px;padding:1px 8px}.uf.RJ{background:var(--rj)}.uf.SP{background:var(--sp)}
h2 button{padding:3px 10px;font-size:.75rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.f{position:relative;aspect-ratio:3/2;border-radius:10px;overflow:hidden;background:var(--soft);cursor:pointer;border:3px solid transparent;opacity:.6}
.f img{width:100%;height:100%;object-fit:cover;display:block}.f.sel{border-color:var(--ok);opacity:1}
.f.sel::after{content:"✓ entra";position:absolute;top:4px;left:4px;background:var(--ok);color:#fff;font-weight:700;font-size:12px;padding:1px 7px;border-radius:7px}
.f .z{position:absolute;right:4px;bottom:4px;background:#000a;color:#fff;border-radius:7px;padding:1px 7px;font-size:13px}
#big,#out{position:fixed;inset:0;background:#000d;display:none;z-index:9;align-items:center;justify-content:center;flex-direction:column;gap:10px;padding:12px}
#big img{max-width:100%;max-height:80vh;border-radius:8px}#big p{margin:0;color:#ddd;text-align:center;font-size:.85rem}
#out div{background:var(--paper);border-radius:14px;padding:16px;max-width:640px;width:100%}#out textarea{width:100%;height:130px;font:12px monospace;border-radius:8px;padding:8px;border:1px solid var(--line)}
</style></head><body>
<header><b>Fotos novas para o quiz</b><span id="cont"></span><button id="soSel">Só as marcadas</button><button class="pri" id="fim">Terminei: gerar código</button></header>
<div class="filtros" id="fil"><button data-f="" class="sel">Todas</button><button data-f="RJ">Rio</button><button data-f="SP">São Paulo</button></div>
<main><div class="ajuda"><b>Como usar:</b> toque numa foto para marcar <b>✓ entra</b> (toque de novo para desmarcar). A lupa 🔍 abre a foto grande. Nenhuma destas está no quiz nem estava na lista anterior. As marcações ficam salvas neste aparelho. No fim, toque em <b>Terminei</b> e me mande o código.</div><div id="lista"></div></main>
<div id="big"><img alt=""><p></p><button id="fechaBig" style="background:#fff">Fechar</button></div>
<div id="out"><div><p id="resumo"></p><textarea id="cod" readonly></textarea><p style="display:flex;gap:8px"><button class="pri" id="copia">Copiar código</button><button id="fechaOut">Fechar</button></p></div></div>
<script>
const D = '''+json.dumps(mini,ensure_ascii=False)+''';
const K = 'qc-curadoria-v2';
let sel = new Set(); try { sel = new Set(JSON.parse(localStorage.getItem(K) || '[]')); } catch {}
const salva = () => { try { localStorage.setItem(K, JSON.stringify([...sel])); } catch {} conta(); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let so = false, uf = '';
function conta() { document.getElementById('cont').textContent = `${sel.size} marcadas de ${D.f.length}`; document.querySelectorAll('h2 [data-g]').forEach(e => { const [, , a, b] = D.g[+e.dataset.g]; let n = 0; for (let i = a; i < b; i++) if (sel.has(i)) n++; e.textContent = `${n}/${b - a}`; }); }
function monta() {
  document.getElementById('lista').innerHTML = D.g.map(([u, t, a, b], g) => {
    if (uf && u !== uf) return '';
    const idx = []; for (let i = a; i < b; i++) if (!so || sel.has(i)) idx.push(i);
    if (!idx.length) return '';
    return `<h2><span class="uf ${u}">${u}</span>${esc(t)} <small data-g="${g}"></small><button data-todas="${g}">marcar todas</button></h2><div class="grid">${idx.map(i => `<div class="f ${sel.has(i) ? 'sel' : ''}" data-i="${i}"><img loading="lazy" referrerpolicy="no-referrer" src="${esc(D.f[i][0])}" alt=""><span class="z" data-z="${i}">🔍</span></div>`).join('')}</div>`;
  }).join('') || '<p>Nenhuma foto marcada ainda.</p>';
  conta();
}
document.getElementById('lista').onclick = e => {
  const t = e.target.closest('[data-todas]'); if (t) { const [, , a, b] = D.g[+t.dataset.todas]; let todas = true; for (let i = a; i < b; i++) if (!sel.has(i)) todas = false; for (let i = a; i < b; i++) todas ? sel.delete(i) : sel.add(i); salva(); monta(); return; }
  const z = e.target.closest('[data-z]'); if (z) { const f = D.f[+z.dataset.z]; const bg = document.getElementById('big'); bg.querySelector('img').src = f[1]; bg.querySelector('p').textContent = f[2] ? 'Foto: ' + f[2] : ''; bg.style.display = 'flex'; return; }
  const el = e.target.closest('.f'); if (!el) return; const i = +el.dataset.i;
  sel.has(i) ? sel.delete(i) : sel.add(i); el.classList.toggle('sel', sel.has(i)); salva();
};
document.getElementById('fil').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; uf = b.dataset.f; document.querySelectorAll('#fil button').forEach(x => x.classList.toggle('sel', x === b)); monta(); };
document.getElementById('fechaBig').onclick = () => document.getElementById('big').style.display = 'none';
document.getElementById('big').onclick = e => { if (e.target.id === 'big') e.currentTarget.style.display = 'none'; };
document.getElementById('soSel').onclick = e => { so = !so; e.target.textContent = so ? 'Mostrar todas' : 'Só as marcadas'; monta(); window.scrollTo(0, 0); };
function codigo() { const n = D.f.length, by = new Uint8Array(Math.ceil(n / 8)); sel.forEach(i => by[i >> 3] |= 1 << (i & 7)); let s = ''; by.forEach(b => s += String.fromCharCode(b)); return 'QCF2-' + n + '-' + btoa(s).replace(/=+$/, ''); }
document.getElementById('fim').onclick = () => { document.getElementById('cod').value = codigo(); document.getElementById('resumo').textContent = `${sel.size} fotos marcadas para entrar no quiz. Copie e me mande:`; document.getElementById('out').style.display = 'flex'; };
document.getElementById('fechaOut').onclick = () => document.getElementById('out').style.display = 'none';
document.getElementById('copia').onclick = async () => { const t = document.getElementById('cod'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } document.getElementById('copia').textContent = 'Copiado!'; };
monta();
</script></body></html>'''
open('./site/quiz/fotos-novas.html','w').write(html)
print(len(html))

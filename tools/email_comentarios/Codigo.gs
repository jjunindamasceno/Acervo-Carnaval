/* Acervo Carnaval: manda por e-mail os comentários novos, com links para aprovar ou recusar.
   Roda na sua conta do Google, de 10 em 10 minutos. Para ligar: escolha a função "ligar" e toque em Executar.
   Para desligar: execute a função "desligar". */
var BANCO = 'https://carnaval-quiz-default-rtdb.firebaseio.com/';
var SITE = 'https://acervo-carnaval.pages.dev/';

function ligar() {
  desligar();
  banco('get', 'fila');  // se a conta não for a dona do projeto no Firebase, para aqui com erro
  ScriptApp.newTrigger('olhar').timeBased().everyMinutes(10).create();
  MailApp.sendEmail({ to: meuEmail(), subject: 'Acervo Carnaval: avisos ligados', body: 'Pronto. Quando alguém comentar um desfile, o comentário chega aqui com os links para aprovar ou recusar.', name: 'Acervo Carnaval' });
  olhar();
}
function desligar() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'olhar') ScriptApp.deleteTrigger(t); });
}
function meuEmail() { return Session.getEffectiveUser().getEmail(); }

function banco(metodo, caminho, corpo) {
  var op = { method: metodo, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
  if (corpo !== undefined) { op.contentType = 'application/json'; op.payload = JSON.stringify(corpo); }
  var r = UrlFetchApp.fetch(BANCO + caminho + '.json', op);
  if (r.getResponseCode() !== 200) throw new Error('Firebase respondeu ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText());
}

function olhar() {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;
  try {
    decidir();
    receber();
    avisar();
  } finally { trava.releaseLock(); }
}

/* 1. aplica o que já foi decidido pelos links do e-mail */
function decidir() {
  var dec = banco('get', 'decisoes') || {}, fila = banco('get', 'fila') || {}, m = {}, n = 0;
  Object.keys(dec).forEach(function (id) {
    var x = fila[id], v = dec[id];
    m['decisoes/' + id] = null; n++;
    if (!x || v.k !== x.k) return;
    m['fila/' + id] = null;
    var onde = 'comentarios/' + x.d + '/' + x.u;
    if (x.den) { if (v.a === 'nao') m[onde] = null; }
    else if (v.a === 'sim') m[onde] = { n: x.n, t: x.t, e: x.e, q: x.q };
  });
  if (n) banco('patch', '', m);
}

/* 2. tira os novos da entrada e guarda uma cópia que o autor não consegue mais mudar */
function receber() {
  var pend = banco('get', 'pendentes') || {}, den = banco('get', 'denuncias') || {}, m = {}, n = 0;
  Object.keys(pend).forEach(function (id) {
    var c = pend[id];
    m['pendentes/' + id] = null; n++;
    m['fila/' + id] = { d: c.d, u: id.slice(c.d.length + 2), n: c.n, t: c.t, e: c.e, q: c.q, k: chave() };
  });
  Object.keys(den).forEach(function (d) {
    Object.keys(den[d]).forEach(function (u) {
      var c = banco('get', 'comentarios/' + d + '/' + u);
      m['denuncias/' + d + '/' + u] = null; n++;
      if (c) m['fila/den__' + d + '__' + u] = { den: Object.keys(den[d][u]).length, d: d, u: u, n: c.n, t: c.t, e: c.e, q: c.q, k: chave() };
    });
  });
  if (n) banco('patch', '', m);
}
function chave() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }

/* 3. um e-mail com todos os que ainda não foram avisados */
function avisar() {
  var fila = banco('get', 'fila') || {};
  var ids = Object.keys(fila).filter(function (id) { return !fila[id].avisado; }).sort(function (a, b) { return fila[a].q - fila[b].q; }).slice(0, 30);
  if (!ids.length || MailApp.getRemainingDailyQuota() < 1) return;
  var bloco = ids.map(function (id) {
    var x = fila[id], nota = '★★★★★'.slice(0, x.e) + '☆☆☆☆☆'.slice(0, 5 - x.e);
    var link = function (a) { return SITE + '#/aprovar/' + encodeURIComponent(id) + '/' + x.k + '/' + a; };
    return { html: '<div style="border:1px solid #ddd;border-radius:12px;padding:16px;margin:0 0 16px">'
      + (x.den ? '<p style="margin:0 0 8px;color:#b3261e"><b>Comentário denunciado</b> (' + x.den + ')</p>' : '')
      + '<p style="margin:0 0 4px"><b>' + limpa(x.n) + '</b> <span style="color:#c9961a">' + nota + '</span></p>'
      + '<p style="margin:0 0 12px;color:#666"><a href="' + SITE + '#/' + x.d.replace('_', '/') + '/publico">' + limpa(desfile(x.d)) + '</a></p>'
      + '<p style="margin:0 0 16px;white-space:pre-line">' + limpa(x.t) + '</p>'
      + botao(link('sim'), x.den ? 'Manter' : 'Aprovar', '#16140f', '#fff') + ' &nbsp; ' + botao(link('nao'), x.den ? 'Apagar' : 'Recusar', '#fff', '#16140f') + '</div>',
      txt: x.n + ' (' + x.e + ' de 5), ' + desfile(x.d) + (x.den ? ' [denunciado]' : '') + '\n' + x.t + '\n' + (x.den ? 'Manter: ' : 'Aprovar: ') + link('sim') + '\n' + (x.den ? 'Apagar: ' : 'Recusar: ') + link('nao') };
  });
  MailApp.sendEmail({ to: meuEmail(), name: 'Acervo Carnaval', subject: 'Acervo Carnaval: ' + ids.length + (ids.length === 1 ? ' comentário para ver' : ' comentários para ver'),
    body: bloco.map(function (b) { return b.txt; }).join('\n\n'),
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#16140f;max-width:560px">' + bloco.map(function (b) { return b.html; }).join('') + '</div>' });
  var m = {};
  ids.forEach(function (id) { m['fila/' + id + '/avisado'] = true; });
  banco('patch', '', m);
}
function botao(url, txt, fundo, cor) { return '<a href="' + url + '" style="display:inline-block;padding:11px 26px;border:1px solid #16140f;border-radius:99px;background:' + fundo + ';color:' + cor + ';text-decoration:none">' + txt + '</a>'; }
function limpa(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function desfile(d) { var p = d.split('_'); return p[1].replace(/-/g, ' ').replace(/(^| )([a-zà-ú])/g, function (_, a, b) { return a + b.toUpperCase(); }) + ' ' + p[0].replace(/^sp-a(\d)-/, 'SP Acesso $1 ').replace(/^sp-/, 'SP ').replace(/^ouro-/, 'Série Ouro ').replace(/^prata-/, 'Série Prata '); }

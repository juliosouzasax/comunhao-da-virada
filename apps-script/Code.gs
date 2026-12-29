// Comunhão da Virada — API (Google Apps Script + Google Sheet)
// O frontend fica no GitHub Pages; toda validação de cotas/vagas e o
// código do dashboard são conferidos aqui, no servidor.
globalThis.ComunhaoApp = (function () {
  var DATA_SHEET_ID = '18LhjT2hJiX0pOlLHqD0nARwB6nRdR8HWVfJsarwLFaE';
  var DASHBOARD_CODE_HASH = 'bdf27a52240a7072681bcdd3eba148b9279f5e48002684389594162f327344a0';
  var TOTAL_QUOTAS = 72;
  var STANDARD_DESSERTS = ['banoffee', 'torta-de-limao', 'pudim', 'banana-com-sorvete', 'pave'];
  var ITEMS = [
    { id: 'carne', category: 'Carnes', name: 'Carne', unit: '1 kg', slots: 15, quota: 1 },
    { id: 'linguica', category: 'Carnes', name: 'Linguiça', unit: '1 kg', slots: 6, quota: 1 },
    { id: 'coracao', category: 'Carnes', name: 'Coração temperado', unit: '1 kg', slots: 3, quota: 1 },
    { id: 'asa', category: 'Carnes', name: 'Asa temperada', unit: '1 kg', slots: 3, quota: 1 },
    { id: 'arroz', category: 'Acompanhamentos', name: 'Arroz', unit: '2 kg', slots: 3, quota: 1 },
    { id: 'farofa', category: 'Acompanhamentos', name: 'Farofa', unit: '1 kg', slots: 3, quota: 1 },
    { id: 'molho', category: 'Acompanhamentos', name: 'Molho à campanha', unit: 'pote grande', slots: 3, quota: 1 },
    { id: 'pao-de-alho', category: 'Acompanhamentos', name: 'Pão de alho', unit: '2 pacotes', slots: 6, quota: 1 },
    { id: 'queijo-coalho', category: 'Acompanhamentos', name: 'Queijo coalho', unit: '2 pacotes', slots: 3, quota: 1 },
    { id: 'carvao', category: 'Acompanhamentos', name: 'Carvão', unit: 'saco', slots: 3, quota: 1 },
    { id: 'refrigerante', category: 'Bebidas', name: 'Refrigerante', unit: '2 garrafas de 2 L', slots: 8, quota: 1 },
    { id: 'suco', category: 'Bebidas', name: 'Suco', unit: '2 garrafas de 2 L', slots: 3, quota: 1 },
    { id: 'agua', category: 'Bebidas', name: 'Água', unit: '2 packs', slots: 2, quota: 1 },
    { id: 'gelo', category: 'Bebidas', name: 'Gelo', unit: '2 sacos', slots: 1, quota: 1 },
    { id: 'banoffee', category: 'Sobremesas', name: 'Banoffee', unit: '1 unidade', slots: 2, quota: 1 },
    { id: 'torta-de-limao', category: 'Sobremesas', name: 'Torta de limão', unit: '1 unidade', slots: 2, quota: 1 },
    { id: 'pudim', category: 'Sobremesas', name: 'Pudim', unit: '1 unidade', slots: 2, quota: 1 },
    { id: 'banana-com-sorvete', category: 'Sobremesas', name: 'Banana com sorvete', unit: '1 unidade', slots: 2, quota: 1 },
    { id: 'pave', category: 'Sobremesas', name: 'Pavê', unit: '1 unidade', slots: 2, quota: 1 },
    // Vagas extras, fora das 72 cotas: só libera quando os doces padrões fecharem.
    { id: 'doce-variado', category: 'Sobremesas', name: 'Doce variado', unit: '1 unidade', slots: 8, quota: 1 }
  ];

  function itemById_(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }
  function sheet_() {
    var ss = SpreadsheetApp.openById(DATA_SHEET_ID);
    var sh = ss.getSheetByName('Confirmacoes');
    if (!sh) sh = ss.insertSheet('Confirmacoes');
    if (sh.getLastRow() === 0) {
      sh.appendRow(['id', 'criado_em', 'nome', 'adultos', 'criancas', 'cotas', 'itens_json', 'token_hash', 'cancelado_em']);
    }
    return sh;
  }
  function readSignups_() {
    var sh = sheet_();
    var last = sh.getLastRow();
    if (last < 2) return [];
    var values = sh.getRange(2, 1, last - 1, 9).getValues();
    var out = [];
    values.forEach(function (r, idx) {
      if (!r[0]) return;
      var picks = {};
      try { picks = JSON.parse(r[6] || '{}'); } catch (e) { picks = {}; }
      out.push({
        row: idx + 2, id: String(r[0]), createdAt: String(r[1]), name: String(r[2]),
        adults: Number(r[3]) || 0, children: Number(r[4]) || 0, quotas: Number(r[5]) || 0,
        picks: picks, tokenHash: String(r[7] || ''), cancelledAt: String(r[8] || '')
      });
    });
    return out;
  }
  function activeSignups_() {
    return readSignups_().filter(function (s) { return !s.cancelledAt; });
  }
  function buildState_() {
    var signups = activeSignups_();
    var taken = {}, names = {};
    ITEMS.forEach(function (it) { taken[it.id] = 0; names[it.id] = []; });
    var assumed = 0;
    signups.forEach(function (s) {
      assumed += s.quotas;
      Object.keys(s.picks).forEach(function (id) {
        var qty = Number(s.picks[id]) || 0;
        if (taken[id] === undefined || qty <= 0) return;
        taken[id] += qty;
        names[id].push(qty > 1 ? s.name + ' ×' + qty : s.name);
      });
    });
    var dessertsFull = STANDARD_DESSERTS.every(function (id) {
      var it = itemById_(id);
      return it && taken[id] >= it.slots;
    });
    return {
      ok: true, totalQuotas: TOTAL_QUOTAS, assumedQuotas: round2_(assumed),
      items: ITEMS.map(function (it) {
        return {
          id: it.id, category: it.category, name: it.name, unit: it.unit,
          slots: it.slots, quota: it.quota, taken: taken[it.id],
          remaining: Math.max(0, it.slots - taken[it.id]), names: names[it.id],
          locked: it.id === 'doce-variado' && !dessertsFull
        };
      })
    };
  }
  function round2_(n) { return Math.round(n * 100) / 100; }
  function sha256_(text) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
    return bytes.map(function (b) {
      var v = b < 0 ? b + 256 : b;
      return ('0' + v.toString(16)).slice(-2);
    }).join('');
  }
  function json_(obj) {
    return ContentService.createTextOutput(JSON.stringify(obj))
      .setMimeType(ContentService.MimeType.JSON);
  }
  function fail_(message) { return { ok: false, error: message }; }

  function confirm_(payload) {
    var name = String(payload.name || '').trim().replace(/\s+/g, ' ');
    var adults = Number(payload.adults);
    var children = Number(payload.children);
    var picks = payload.picks || {};
    if (name.length < 2 || name.length > 60) return fail_('Informe seu nome.');
    if (!Number.isInteger(adults) || adults < 1 || adults > 20) return fail_('Quantidade de adultos inválida.');
    if (!Number.isInteger(children) || children < 0 || children > 20) return fail_('Quantidade de crianças inválida.');
    var quotas = adults;
    var sum = 0, clean = {};
    var ids = Object.keys(picks);
    for (var i = 0; i < ids.length; i++) {
      var item = itemById_(ids[i]);
      var qty = Number(picks[ids[i]]);
      if (!item || !Number.isInteger(qty) || qty < 0 || qty > item.slots) return fail_('Item ou quantidade inválida.');
      if (qty > 0) { clean[item.id] = qty; sum += qty * item.quota; }
    }
    if (sum < quotas) {
      return fail_('Sua família tem ' + fmt_(quotas) + ' adulto(s), então precisa levar pelo menos ' + fmt_(quotas) + ' cota(s). Você escolheu ' + fmt_(sum) + '.');
    }
    quotas = sum; // pode levar mais cotas do que o número de adultos
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var state = buildState_();
      for (var j = 0; j < state.items.length; j++) {
        var it = state.items[j];
        if ((clean[it.id] || 0) > it.remaining) {
          return fail_('As vagas de ' + it.name + ' acabaram de completar. Atualize a lista e escolha outro item.');
        }
      }
      if (clean['doce-variado']) {
        var dessertsDone = STANDARD_DESSERTS.every(function (id) {
          var std = null;
          for (var k = 0; k < state.items.length; k++) if (state.items[k].id === id) std = state.items[k];
          return std && (std.taken + (clean[id] || 0)) >= std.slots;
        });
        if (!dessertsDone) {
          return fail_('Doce variado só libera quando os doces padrões (Banoffee, Torta de limão, Pudim, Banana com sorvete e Pavê) estiverem completos.');
        }
      }
      var token = Utilities.getUuid() + Utilities.getUuid();
      var id = Utilities.getUuid();
      sheet_().appendRow([
        id, new Date().toISOString(), name, adults, children, quotas,
        JSON.stringify(clean), sha256_(token), ''
      ]);
      return { ok: true, id: id, token: token, name: name, adults: adults, children: children, quotas: quotas, picks: clean, state: buildState_() };
    } finally {
      lock.releaseLock();
    }
  }
  function fmt_(n) { return String(round2_(n)).replace('.', ','); }

  function add_(payload) {
    var token = String(payload.token || '');
    var picks = payload.picks || {};
    if (!token) return fail_('Confirmação não encontrada neste aparelho.');
    var sum = 0, clean = {};
    var ids = Object.keys(picks);
    for (var i = 0; i < ids.length; i++) {
      var item = itemById_(ids[i]);
      var qty = Number(picks[ids[i]]);
      if (!item || !Number.isInteger(qty) || qty < 0 || qty > item.slots) return fail_('Item ou quantidade inválida.');
      if (qty > 0) { clean[item.id] = qty; sum += qty * item.quota; }
    }
    if (sum < 1) return fail_('Escolha pelo menos mais 1 cota.');
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var hash = sha256_(token);
      var signups = readSignups_();
      var found = null;
      for (var a = 0; a < signups.length; a++) {
        if (signups[a].tokenHash === hash && !signups[a].cancelledAt) found = signups[a];
      }
      if (!found) return fail_('Confirmação não encontrada ou já cancelada.');
      var state = buildState_();
      for (var j = 0; j < state.items.length; j++) {
        var it = state.items[j];
        if ((clean[it.id] || 0) > it.remaining) {
          return fail_('As vagas de ' + it.name + ' acabaram de completar. Atualize a lista e escolha outro item.');
        }
      }
      if (clean['doce-variado']) {
        var dessertsDone = STANDARD_DESSERTS.every(function (id) {
          var std = null;
          for (var k = 0; k < state.items.length; k++) if (state.items[k].id === id) std = state.items[k];
          return std && (std.taken + (clean[id] || 0)) >= std.slots;
        });
        if (!dessertsDone) {
          return fail_('Doce variado só libera quando os doces padrões (Banoffee, Torta de limão, Pudim, Banana com sorvete e Pavê) estiverem completos.');
        }
      }
      var merged = {};
      Object.keys(found.picks).forEach(function (id) { merged[id] = found.picks[id]; });
      Object.keys(clean).forEach(function (id) { merged[id] = (merged[id] || 0) + clean[id]; });
      var newQuotas = found.quotas + sum;
      var sh = sheet_();
      sh.getRange(found.row, 6).setValue(newQuotas);
      sh.getRange(found.row, 7).setValue(JSON.stringify(merged));
      return { ok: true, name: found.name, adults: found.adults, children: found.children, quotas: newQuotas, picks: merged, state: buildState_() };
    } finally {
      lock.releaseLock();
    }
  }

  function cancel_(payload) {
    var token = String(payload.token || '');
    if (!token) return fail_('Confirmação não encontrada neste aparelho.');
    var hash = sha256_(token);
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var signups = readSignups_();
      for (var i = 0; i < signups.length; i++) {
        if (signups[i].tokenHash === hash && !signups[i].cancelledAt) {
          sheet_().getRange(signups[i].row, 9).setValue(new Date().toISOString());
          return { ok: true, state: buildState_() };
        }
      }
      return fail_('Confirmação não encontrada ou já cancelada.');
    } finally {
      lock.releaseLock();
    }
  }

  function dashboard_(payload) {
    var cache = CacheService.getScriptCache();
    var attempts = Number(cache.get('dashboard_attempts') || 0);
    if (attempts >= 10) return fail_('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
    if (sha256_(String(payload.code || '')) !== DASHBOARD_CODE_HASH) {
      cache.put('dashboard_attempts', String(attempts + 1), 600);
      return fail_('Código incorreto.');
    }
    cache.remove('dashboard_attempts');
    var signups = activeSignups_();
    var totals = { families: signups.length, adults: 0, children: 0, people: 0, quotas: 0 };
    var families = signups.map(function (s) {
      totals.adults += s.adults; totals.children += s.children;
      totals.people += s.adults + s.children; totals.quotas += s.quotas;
      return {
        id: s.id, name: s.name, adults: s.adults, children: s.children, quotas: s.quotas,
        items: Object.keys(s.picks).map(function (id) {
          var it = itemById_(id);
          return { id: id, name: it ? it.name : id, unit: it ? it.unit : '', qty: s.picks[id] };
        })
      };
    });
    totals.quotas = round2_(totals.quotas);
    return { ok: true, totalQuotas: TOTAL_QUOTAS, totals: totals, families: families, state: buildState_() };
  }

  function adminRemove_(payload) {
    var cache = CacheService.getScriptCache();
    var attempts = Number(cache.get('dashboard_attempts') || 0);
    if (attempts >= 10) return fail_('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
    if (sha256_(String(payload.code || '')) !== DASHBOARD_CODE_HASH) {
      cache.put('dashboard_attempts', String(attempts + 1), 600);
      return fail_('Código incorreto.');
    }
    var id = String(payload.id || '');
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var signups = readSignups_();
      for (var i = 0; i < signups.length; i++) {
        if (signups[i].id === id && !signups[i].cancelledAt) {
          sheet_().getRange(signups[i].row, 9).setValue(new Date().toISOString());
          return dashboard_(payload);
        }
      }
      return fail_('Confirmação não encontrada ou já removida.');
    } finally {
      lock.releaseLock();
    }
  }

  function doGet(e) {
    try { return json_(buildState_()); }
    catch (err) { return json_(fail_('Erro ao carregar a lista.')); }
  }
  function doPost(e) {
    try {
      var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
      if (payload.action === 'confirm') return json_(confirm_(payload));
      if (payload.action === 'add') return json_(add_(payload));
      if (payload.action === 'cancel') return json_(cancel_(payload));
      if (payload.action === 'dashboard') return json_(dashboard_(payload));
      if (payload.action === 'adminRemove') return json_(adminRemove_(payload));
      if (payload.action === 'state') return json_(buildState_());
      return json_(fail_('Ação inválida.'));
    } catch (err) {
      return json_(fail_('Erro no servidor. Tente de novo.'));
    }
  }
  return { doGet: doGet, doPost: doPost };
})();

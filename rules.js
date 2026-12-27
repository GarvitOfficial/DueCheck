/*  Due — the rules engine
 *  ------------------------------------------------------------------
 *  This file is deliberately boring. It has no model in it, no network
 *  call, and no randomness. Given the same household profile it returns
 *  the same verdicts, every time, and it can show you the exact rule
 *  behind each one. The language model's only job is turning a person's
 *  paragraph into the profile below; everything that decides money is
 *  decided here, in the open.
 *  ------------------------------------------------------------------ */

var YOGYA = (typeof window !== 'undefined' ? (window.YOGYA = window.YOGYA || {}) : (global.YOGYA = global.YOGYA || {}));

YOGYA.RULES = (function () {
  'use strict';

  var FIELDS = {
    age: 'number', gender: 'string', marital_status: 'string', state: 'string',
    area: 'string', land_acres: 'number', income_annual: 'number', caste: 'string',
    children: 'array', expecting: 'boolean', has_lpg: 'boolean',
    house_type: 'string', has_ration_card: 'boolean', has_bank_account: 'boolean',
    has_aadhaar: 'boolean', occupation: 'string', is_taxpayer: 'boolean',
    is_govt_employee: 'boolean', is_bpl: 'boolean', disability: 'boolean'
  };

  /* Cash that arrives as money in the account, per year, for the schemes
     where the amount is fixed by the central scheme. State top-ups and
     in-kind benefits (a house, a gas connection, hospital cover) are not
     counted here and the app says so where it shows the total. */
  var CASH_PER_YEAR = { pmkisan: 6000, ignwps: 3600, ignoaps: 2400, pmmvy: 5000 };

  function derive(p) {
    var d = {};
    for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) d[k] = p[k];
    d.children = Array.isArray(p.children) ? p.children : [];

    if (d.is_bpl === undefined || d.is_bpl === null) {
      if (d.has_ration_card === true) d.is_bpl = true;               // a ration card is itself proof of a poverty listing
      else if (typeof d.income_annual === 'number') d.is_bpl = d.income_annual <= 100000;
      else d.is_bpl = null;
    }
    if (d.is_bpl !== null && d.is_bpl !== undefined) d._bplFrom = d.has_ration_card === true ? 'ration card' : 'income';

    d.girl_under_10 = d.children.some(function (c) { return c && c.gender === 'female' && typeof c.age === 'number' && c.age < 10; });
    d.child_post_matric = d.children.some(function (c) { return c && typeof c.age === 'number' && c.age >= 15; });
    d.household_size = 1 + d.children.length;
    if (d.marital_status === 'widowed' && !d.gender) d.gender = 'female';
    return d;
  }

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function known(v) { return v !== undefined && v !== null && v !== ''; }

  function test(rule, p) {
    var v = p[rule.field];
    if (rule.any) {
      var states = rule.any.map(function (r) { return test(r, p).state; });
      if (states.indexOf('pass') >= 0) return { state: 'pass', rule: rule };
      if (states.indexOf('unknown') >= 0) return { state: 'unknown', rule: rule };
      return { state: 'fail', rule: rule };
    }
    if (!known(v)) return { state: 'unknown', rule: rule };
    var ok;
    switch (rule.op) {
      case 'is':        ok = v === rule.value; break;
      case 'is_not':    ok = v !== rule.value; break;
      case 'in':        ok = rule.value.indexOf(v) >= 0; break;
      case 'not_in':    ok = rule.value.indexOf(v) < 0; break;
      case 'gte':       ok = isNum(v) && v >= rule.value; break;
      case 'lte':       ok = isNum(v) && v <= rule.value; break;
      case 'gt':        ok = isNum(v) && v > rule.value; break;
      case 'lt':        ok = isNum(v) && v < rule.value; break;
      default:          ok = false;
    }
    return { state: ok ? 'pass' : 'fail', rule: rule };
  }

  function rupees(n) {
    return 'Rs ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* Turns a failed rule into the sentence a person would say to themselves. */
  function consequence(rule, p) {
    var v = p[rule.field];
    if (rule.any) return 'One of these has to be true: ' + rule.any.map(function (r) { return r.text; }).join(' — or — ');
    if (rule.field === 'age' && isNum(v)) {
      if (rule.op === 'gte') return 'This opens when you turn ' + rule.value + ', which is ' + Math.ceil(rule.value - v) + ' year' + (Math.ceil(rule.value - v) === 1 ? '' : 's') + ' from now.';
      if (rule.op === 'lte') return 'This one closes at ' + rule.value + '. You are ' + v + '.';
    }
    if (rule.field === 'income_annual' && rule.op === 'lte') return 'Family income would need to be ' + rupees(rule.value) + ' a year or less.';
    if (rule.field === 'land_acres' && rule.op === 'lte') return 'The holding would need to be ' + rule.value + ' acres or less.';
    if (rule.field === 'land_acres' && rule.op === 'gt') return 'The family would need to hold some farm land.';
    if (rule.field === 'has_lpg' && rule.value === false) return 'This needs a household that does not already have a connection.';
    if (rule.field === 'area') return 'This one is only for rural households.';
    return 'This needs: ' + rule.text.toLowerCase() + '.';
  }

  function evaluateScheme(scheme, p) {
    if (scheme.alreadyHave && scheme.alreadyHave(p)) {
      return { id: scheme.id, scheme: scheme, status: 'have', rules: [], failed: [], unknown: [], note: scheme.haveText };
    }
    var results = scheme.rules.map(function (r) { return test(r, p); });
    var failed = results.filter(function (r) { return r.state === 'fail'; });
    var unknown = results.filter(function (r) { return r.state === 'unknown'; });

    var status = failed.length ? 'no' : (unknown.length ? 'need_more' : (scheme.confidence === 'check' ? 'likely' : 'yes'));
    return {
      id: scheme.id,
      scheme: scheme,
      status: status,
      rules: results,
      failed: failed,
      unknown: unknown,
      fixes: failed.map(function (r) { return consequence(r.rule, p); }),
      questions: unknown.map(function (r) { return { field: r.rule.field, ask: r.rule.ask || ('What is ' + r.rule.field + '?') }; })
    };
  }

  function evaluate(profile) {
    var p = derive(profile);
    var results = YOGYA.SCHEMES.map(function (s) { return evaluateScheme(s, p); });
    var rank = { yes: 0, likely: 1, have: 2, need_more: 3, no: 4 };
    results.sort(function (a, b) { return rank[a.status] - rank[b.status]; });
    return { profile: p, results: results };
  }

  /* The follow-up questions, ordered by how many verdicts they would settle. */
  function questions(evaluation) {
    var byField = {};
    evaluation.results.forEach(function (r) {
      if (r.status !== 'need_more') return;
      r.questions.forEach(function (q) {
        if (!byField[q.field]) byField[q.field] = { field: q.field, ask: q.ask, settles: [] };
        if (byField[q.field].settles.indexOf(r.scheme.name) < 0) byField[q.field].settles.push(r.scheme.name);
      });
    });
    return Object.keys(byField).map(function (k) { return byField[k]; })
      .sort(function (a, b) { return b.settles.length - a.settles.length; });
  }

  function cashTotal(evaluation) {
    var total = 0, counted = [];
    evaluation.results.forEach(function (r) {
      if (r.status !== 'yes' && r.status !== 'likely') return;
      if (CASH_PER_YEAR[r.id]) { total += CASH_PER_YEAR[r.id]; counted.push(r.scheme.name); }
    });
    return { total: total, counted: counted };
  }

  function checklist(evaluation) {
    var groups = {}, common = {}, count = 0;
    evaluation.results.forEach(function (r) {
      if (['yes', 'likely', 'need_more'].indexOf(r.status) < 0) return;
      count++;
      (r.scheme.docs || []).forEach(function (doc) { common[doc] = (common[doc] || 0) + 1; });
      groups[r.scheme.name] = r.scheme.docs || [];
    });
    var always = Object.keys(common).filter(function (d) { return common[d] >= 3; });
    return { always: always, perScheme: groups, schemeCount: count, counts: common };
  }

  return {
    FIELDS: FIELDS,
    CASH_PER_YEAR: CASH_PER_YEAR,
    derive: derive,
    evaluate: evaluate,
    evaluateScheme: evaluateScheme,
    questions: questions,
    cashTotal: cashTotal,
    checklist: checklist,
    rupees: rupees
  };
})();

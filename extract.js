/*  Due — reading the paragraph
 *  ------------------------------------------------------------------
 *  Two readers, same output shape.
 *
 *  1. `model()` sends the paragraph to a small language model and asks
 *     for a strict JSON profile. This is the reader that handles the way
 *     people actually write: "pati nahi rahe", "do bachche", "char
 *     mahine ki garbhvati", a sentence that wanders.
 *
 *  2. `offline()` is a keyword reader. It is the fallback when the model
 *     is slow, rate-limited or unreachable, and it is also the baseline
 *     the model is measured against in eval/. It never fails, because a
 *     benefits tool that dies on a bad network is not a benefits tool.
 *
 *  Both return { profile, evidence, reader }. `reader` is shown in the
 *  interface, so nobody has to guess which one answered them.
 *  ------------------------------------------------------------------ */

var YOGYA = (typeof window !== 'undefined' ? (window.YOGYA = window.YOGYA || {}) : (global.YOGYA = global.YOGYA || {}));

YOGYA.EXTRACT = (function () {
  'use strict';

  var STATES = {
    'andhra pradesh': 'Andhra Pradesh', 'arunachal pradesh': 'Arunachal Pradesh', assam: 'Assam',
    bihar: 'Bihar', chhattisgarh: 'Chhattisgarh', delhi: 'Delhi', goa: 'Goa', gujarat: 'Gujarat',
    haryana: 'Haryana', 'himachal pradesh': 'Himachal Pradesh', jharkhand: 'Jharkhand',
    karnataka: 'Karnataka', kerala: 'Kerala', 'madhya pradesh': 'Madhya Pradesh',
    maharashtra: 'Maharashtra', manipur: 'Manipur', meghalaya: 'Meghalaya', mizoram: 'Mizoram',
    nagaland: 'Nagaland', odisha: 'Odisha', orissa: 'Odisha', puducherry: 'Puducherry',
    punjab: 'Punjab', rajasthan: 'Rajasthan', sikkim: 'Sikkim', 'tamil nadu': 'Tamil Nadu',
    telangana: 'Telangana', tripura: 'Tripura', 'uttar pradesh': 'Uttar Pradesh',
    uttarakhand: 'Uttarakhand', 'west bengal': 'West Bengal',
    'बिहार': 'Bihar', 'मध्य प्रदेश': 'Madhya Pradesh', 'राजस्थान': 'Rajasthan',
    'उत्तर प्रदेश': 'Uttar Pradesh', 'झारखंड': 'Jharkhand', 'महाराष्ट्र': 'Maharashtra',
    'छत्तीसगढ़': 'Chhattisgarh', 'गुजरात': 'Gujarat', 'पंजाब': 'Punjab', 'हरियाणा': 'Haryana'
  };

  var NEG = /(?:no|not|never|without|nahi|nahin|nhi|bina|नहीं|बिना|नही)\b/i;
  var NEG_DEVA = /नहीं|बिना|नही/;

  function negated(text, index) {
    var from = Math.max(0, index - 28);
    var window = text.slice(from, index);
    return NEG.test(window) || NEG_DEVA.test(window);
  }

  function firstMatch(text, re) {
    var m = re.exec(text);
    return m ? { m: m, index: m.index } : null;
  }

  function num(s) { return parseFloat(String(s).replace(/,/g, '')); }

  var WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
                   ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chah: 6,
                   'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'सात': 7 };
  var NUM_WORD = 'one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|chaar|paanch|panch|chhe|एक|दो|तीन|चार|पांच|पाँच|छह';
  function toNum(token) {
    if (token === undefined || token === null) return NaN;
    var t = String(token).trim();
    if (/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
    return WORD_NUM[t] !== undefined ? WORD_NUM[t] : NaN;
  }

  /* ---------------- the keyword reader (fallback + baseline) --------- */
  function offline(raw) {
    var text = String(raw || '');
    var low = text.toLowerCase();
    var p = {}, ev = {};

    /* age */
    var age = firstMatch(low, /(\d{1,2})\s*(?:years?|yrs?|saal|sal|वर्ष|साल)/);
    if (!age) age = firstMatch(low, /(?:aged?|umar|umr)\D{0,12}(\d{1,2})/);
    if (!age) age = firstMatch(low, /(?:i am|i'm|main|mera naam|मैं|मेरा नाम)[^.।]{0,28}?(\d{1,2})\b/);
    if (!age) age = firstMatch(low, /\b(\d{1,2})\s*(?:वर्षीय|वर्ष की|साल की)/);
    if (age) { p.age = num(age.m[1]); ev.age = sliceAround(text, age.m.index, 26); }

    /* state */
    for (var key in STATES) {
      if (low.indexOf(key) >= 0) { p.state = STATES[key]; ev.state = key; break; }
    }

    /* widowhood before gender: it decides gender */
    var widow = firstMatch(low, /widow|widowed|vidhwa|husband (?:died|passed away|is no more|expired)|pati (?:nahi|nahin|ki maut|guzar)|पति की मृत्यु|पति नहीं रहे|विधवा|हसबैंड गुजर/);
    if (widow && !negated(low, widow.index)) { p.marital_status = 'widowed'; ev.marital_status = sliceAround(text, widow.index, 34); }
    else if (/(married|shaadi|shadi|विवाहित|शादी)/.test(low) && !/unmarried|अविवाहित/.test(low)) { p.marital_status = 'married'; }

    /* gender */
    if (p.marital_status === 'widowed') p.gender = 'female';
    else if (/(woman|women|lady|female|mother|she |her |mahila|aurat|wife|महिला|औरत|पत्नी|माँ|मां|लड़की|बेटी)/.test(low)) p.gender = 'female';
    else if (/(\bman\b|\bmale\b|father|husband|aadmi|mard|पुरुष|आदमी|पति)/.test(low)) p.gender = 'male';
    if (p.gender) ev.gender = p.gender === 'female' ? 'she / woman / mother' : 'he / man / father';

    /* area */
    if (/(village|gaon|rural|gram panchayat|गांव|गाँव|ग्राम)/.test(low)) { p.area = 'rural'; ev.area = 'village'; }
    else if (/(city|shehar|urban|slum|basti|mohalla|town|शहर|बस्ती|मोहल्ला)/.test(low)) { p.area = 'urban'; ev.area = 'city / basti'; }

    /* land */
    var land = firstMatch(low, new RegExp('(' + NUM_WORD + '|\\d+(?:\\.\\d+)?)\\s*(?:acres?|एकड़|एकड)'));
    if (land) { p.land_acres = toNum(land.m[1]); ev.land_acres = sliceAround(text, land.m.index, 24); }
    else {
      var bigha = firstMatch(low, new RegExp('(' + NUM_WORD + '|\\d+(?:\\.\\d+)?)\\s*(?:bigha|बीघा)'));
      if (bigha) { p.land_acres = +(toNum(bigha.m[1]) * 0.4).toFixed(2); ev.land_acres = sliceAround(text, bigha.m.index, 24) + ' (bigha, assumed 0.4 acre)'; }
      else {
        var hect = firstMatch(low, /(\d+(?:\.\d+)?)\s*(?:hectares?|hectare)/);
        if (hect) { p.land_acres = +(num(hect.m[1]) * 2.471).toFixed(2); ev.land_acres = sliceAround(text, hect.m.index, 24) + ' (hectares)'; }
        else if (/(landless|no land|जमीन नहीं|ज़मीन नहीं)/.test(low)) { p.land_acres = 0; ev.land_acres = 'no land'; }
      }
    }

    /* income */
    var inc = null;
    var lakh = firstMatch(low, /(\d+(?:\.\d+)?)\s*(?:lakh|lac|lakhs|लाख)/);
    if (lakh) { inc = num(lakh.m[1]) * 100000; ev.income_annual = sliceAround(text, lakh.m.index, 30); }
    if (inc === null) {
      var thousand = firstMatch(low, /(\d{1,3})\s*(?:hazaar|hazar|thousand|हज़ार|हजार)/);
      if (thousand) { inc = num(thousand.m[1]) * 1000; ev.income_annual = sliceAround(text, thousand.m.index, 30); }
    }
    if (inc === null) {
      var rupees = firstMatch(low, /(?:rs\.?|₹|inr)?\s*([\d][\d,]{2,9})\s*(?:rupees|rupaye|rs|रुपये|रुपए|\/?\s*year|per year|a year|annually)/);
      if (rupees) { inc = num(rupees.m[1]); ev.income_annual = sliceAround(text, rupees.m.index, 30); }
    }
    if (inc === null) {
      var bare = firstMatch(low, /(?:^|[^\d])([1-9][\d,]{3,8})(?!\d)/);
      if (bare) { inc = num(bare.m[1]); ev.income_annual = sliceAround(text, bare.m.index, 30); }
    }
    if (inc !== null) {
      if (/(per month|a month|monthly|mahine|महीने|माह)/.test(low) && inc < 60000) inc = inc * 12;
      p.income_annual = Math.round(inc);
    }

    /* caste */
    if (/(\bsc\b|scheduled caste|dalit|harijan|अनुसूचित जाति|दलित)/.test(low)) { p.caste = 'sc'; ev.caste = 'SC'; }
    else if (/(\bst\b|scheduled tribe|adivasi|tribal|अनुसूचित जनजाति|आदिवासी)/.test(low)) { p.caste = 'st'; ev.caste = 'ST'; }
    else if (/(\bobc\b|other backward|पिछड़ा)/.test(low)) { p.caste = 'obc'; ev.caste = 'OBC'; }

    /* children */
    var kids = [];
    var KID = 'daughter|son|girl|boy|beti|beta|ladka|ladki|बेटी|बेटा|लड़की|लड़का';
    var reA = new RegExp('(' + KID + ')[^0-9।]{0,14}?(' + NUM_WORD + '|\\d{1,2})[^0-9।]{0,10}?(?:years?|yrs?|saal|sal|साल|वर्ष|का|की|old)?', 'g');
    var reB = new RegExp('(' + NUM_WORD + '|\\d{1,2})\\s*(?:years?|yrs?|saal|sal|साल|वर्ष)[^0-9।]{0,14}?(' + KID + ')', 'g');
    var seen = {};
    function addKid(n, word) {
      if (!(n >= 1 && n <= 22)) return;
      var girl = /daughter|girl|beti|ladki|बेटी|लड़की/.test(word);
      var key = n + (girl ? 'f' : 'm');
      if (seen[key]) return;
      seen[key] = true;
      kids.push({ age: n, gender: girl ? 'female' : 'male' });
    }
    var km;
    while ((km = reA.exec(low)) !== null) addKid(toNum(km[2]), km[1].toLowerCase());
    while ((km = reB.exec(low)) !== null) addKid(toNum(km[1]), km[2].toLowerCase());
    kids.sort(function (a, b) { return a.age - b.age; });
    if (!kids.length) {
      var countWord = firstMatch(low, /(one|two|three|four|five|six|ek|do|teen|char|chaar|paanch|panch|एक|दो|तीन|चार|पांच|पाँच)\s+(?:children|kids|bachche|bachchon|बच्चे|बच्चों)/);
      if (countWord) {
        var n2 = WORD_NUM[countWord.m[1]] || 0;
        for (var i = 0; i < n2; i++) kids.push({ age: null, gender: null });
        ev.children = sliceAround(text, countWord.m.index, 26) + ' (count only, ages not given)';
      }
    } else {
      ev.children = kids.map(function (k) { return (k.gender === 'female' ? 'daughter ' : 'son ') + k.age; }).join(', ');
    }
    if (kids.length) p.children = kids;

    /* pregnancy */
    if (/(pregnan|expecting|garbhvati|गर्भवती|due (?:in|next)|गर्भ)/.test(low)) { p.expecting = true; ev.expecting = 'pregnant'; }
    else if (/(gave birth|delivered|नवजात|बच्चा हुआ)/.test(low)) { p.expecting = true; ev.expecting = 'recent birth'; }

    /* lpg */
    var lpg = firstMatch(low, /(lpg|gas connection|गैस कनेक्शन|गैस)/);
    if (lpg) {
      var forward = text.slice(lpg.index, lpg.index + 26);
      var isNeg = negated(low, lpg.index) || /नहीं|नही|nahi|nahin/.test(forward);
      p.has_lpg = !isNeg; ev.has_lpg = sliceAround(text, lpg.index, 30);
    } else if (/(chulha|चूल्हा|firewood|wood for cooking|लकड़ी)/.test(low)) {
      p.has_lpg = false; ev.has_lpg = 'cooking on a chulha / wood';
    }

    /* house */
    if (/(kutcha|kachcha|mud (?:house|floor|walls)|thatched|झोपड़ी|कच्चा|कच्चे)/.test(low)) { p.house_type = 'kutcha'; ev.house_type = 'kutcha'; }
    else if (/(pucca|pakka|brick|पक्का|पक्के)/.test(low)) { p.house_type = 'pucca'; ev.house_type = 'pucca'; }
    else if (/(homeless|no house|घर नहीं)/.test(low)) { p.house_type = 'none'; ev.house_type = 'no house'; }

    /* cards and accounts */
    var rc = firstMatch(low, /(ration card|राशन कार्ड)/);
    if (rc) { p.has_ration_card = !negated(low, rc.index); ev.has_ration_card = sliceAround(text, rc.index, 26); }
    var ba = firstMatch(low, /(bank account|jan dhan|बैंक खाता|khaata|खाता)/);
    if (ba) { p.has_bank_account = !negated(low, ba.index); ev.has_bank_account = sliceAround(text, ba.index, 26); }
    var aa = firstMatch(low, /(aadhaar|आधार)/);
    if (aa) { p.has_aadhaar = !negated(low, aa.index); ev.has_aadhaar = 'aadhaar mentioned'; }

    /* occupation */
    if (/(farmer|kisan|kheti|farming|खेती|किसान)/.test(low)) { p.occupation = 'farmer'; ev.occupation = 'farming'; }
    else if (/(mazdoor|mazdoori|labour|labourer|daily wage|मजदूर|दिहाड़ी)/.test(low)) { p.occupation = 'labourer'; ev.occupation = 'daily wage work'; }
    else if (/(salaried|naukri|govt job|government job|नौकरी)/.test(low)) { p.occupation = 'salaried'; ev.occupation = 'salaried'; }

    /* tax / government employment */
    var tax = firstMatch(low, /(income tax|आयकर)/);
    if (tax) p.is_taxpayer = !negated(low, tax.index);
    if (/(government employee|govt employee|sarkari naukri|सरकारी नौकरी)/.test(low)) p.is_govt_employee = true;

    /* benefits already in hand */
    if (/(job card|जॉब कार्ड|मनरेगा कार्ड)/.test(low)) p.has_job_card = true;
    if (/(ayushman|आयुष्मान)/.test(low)) p.has_ayushman = true;
    if (/(pension (?:mil|aa)|पेंशन मिल|getting pension|pension le)/.test(low)) p.has_pension = true;

    return { profile: clean(p), evidence: ev, reader: 'keyword' };
  }

  function sliceAround(text, index, len) {
    var s = text.slice(Math.max(0, index - 6), index + len).replace(/\s+/g, ' ').trim();
    return '…' + s + '…';
  }

  /* ---------------- the model reader -------------------------------- */
  var PROMPT = [
    'You read one paragraph written by a household in India, in English, Hindi or Hinglish, and turn it into a JSON household profile for a benefits eligibility checker.',
    '',
    'Reply with JSON only. No prose, no markdown, no code fences.',
    '',
    'Keys, and null when the paragraph does not say. Never guess a number.',
    'age: integer, age of the main adult the paragraph is about',
    'gender: "female" | "male" | null',
    'marital_status: "widowed" | "married" | "single" | null',
    'state: Indian state in English, or null',
    'area: "rural" | "urban" | null',
    'land_acres: number of acres of cultivable land the household holds, converting bigha or hectares, or null',
    'income_annual: number, household income in rupees per year, converting monthly figures and lakh, or null',
    'caste: "sc" | "st" | "obc" | "general" | null',
    'children: array of {"age": integer|null, "gender": "female"|"male"|null}, only children the paragraph mentions',
    'expecting: true if someone is pregnant or gave birth in the last six months, false only if the paragraph makes clear nobody is, else null',
    'has_lpg: boolean|null',
    'house_type: "kutcha" | "semi" | "pucca" | "none" | null',
    'has_ration_card: boolean|null',
    'has_bank_account: boolean|null',
    'has_aadhaar: boolean|null',
    'occupation: "farmer" | "labourer" | "homemaker" | "salaried" | "student" | "other" | null',
    'is_taxpayer: boolean|null',
    'is_govt_employee: boolean|null',
    'evidence: object mapping each key you filled to the exact phrase from the paragraph that supports it',
    'unclear: array of short strings, things that matter for eligibility but the paragraph does not say',
    '',
    'Conventions: "do bachche" is two children. A kutcha or mud house is "kutcha". Cooking on a chulha or firewood means no LPG. A ration card means the household is on a poverty list. If a husband has died, marital_status is "widowed" and gender is "female".'
  ].join('\n');

  function parseJson(raw) {
    if (!raw) return null;
    var s = String(raw).trim();
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    var start = s.indexOf('{'), end = s.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try { return JSON.parse(s.slice(start, end + 1)); } catch (e) { return null; }
  }

  function model(text, opts) {
    opts = opts || {};
    var endpoint = opts.endpoint || 'https://text.pollinations.ai/';
    var prompt = PROMPT + '\n\nPARAGRAPH:\n' + text;
    var url = endpoint + encodeURIComponent(prompt) + '?model=openai&temperature=0&seed=7';
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, opts.timeout || 14000);
    return fetch(url, { signal: controller.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (body) {
        clearTimeout(timer);
        var obj = parseJson(body);
        if (!obj) throw new Error('not JSON');
        return { profile: clean(obj), evidence: obj.evidence || {}, unclear: obj.unclear || [], reader: 'model' };
      })
      .catch(function (err) { clearTimeout(timer); throw err; });
  }

  /* ---------------- normalising whatever came back ------------------ */
  var ENUMS = {
    gender: ['female', 'male'],
    marital_status: ['widowed', 'married', 'single'],
    area: ['rural', 'urban'],
    caste: ['sc', 'st', 'obc', 'general'],
    house_type: ['kutcha', 'semi', 'pucca', 'none'],
    occupation: ['farmer', 'labourer', 'homemaker', 'salaried', 'student', 'other']
  };
  var NUMS = { age: [0, 110], land_acres: [0, 500], income_annual: [0, 10000000] };

  function clean(obj) {
    var out = {};
    for (var k in obj) {
      var v = obj[k];
      if (v === null || v === undefined || v === '') continue;
      if (k === 'children') {
        if (Array.isArray(v)) {
          out.children = v.map(function (c) {
            if (typeof c === 'number') return { age: c, gender: null };
            return { age: typeof c.age === 'number' ? c.age : null, gender: ENUMS.gender.indexOf(c.gender) >= 0 ? c.gender : null };
          }).slice(0, 8);
        }
        continue;
      }
      if (NUMS[k]) {
        var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.]/g, ''));
        if (isFinite(n) && n >= NUMS[k][0] && n <= NUMS[k][1]) out[k] = n;
        continue;
      }
      if (ENUMS[k]) {
        var s = String(v).toLowerCase().trim();
        if (ENUMS[k].indexOf(s) >= 0) out[k] = s;
        continue;
      }
      if (typeof v === 'boolean') { out[k] = v; continue; }
      if (k === 'state' && typeof v === 'string') { out.state = v.trim(); continue; }
      if (k === 'is_taxpayer' || k === 'is_govt_employee') out[k] = !!v;
    }
    if (out.marital_status === 'widowed') out.gender = 'female';
    return out;
  }

  /* ---------------- one call the app uses --------------------------- */
  function read(text, opts) {
    opts = opts || {};
    if (opts.forceOffline) {
      var o = offline(text);
      o.fallbackReason = 'offline mode';
      return Promise.resolve(o);
    }
    return model(text, opts).catch(function (err) {
      var o = offline(text);
      o.reader = 'keyword';
      o.fallbackReason = (err && err.name === 'AbortError') ? 'model timed out' : ('model unavailable (' + (err && err.message || 'error') + ')');
      return o;
    });
  }

  return { read: read, offline: offline, model: model, clean: clean, PROMPT: PROMPT };
})();

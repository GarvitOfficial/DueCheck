/*  DueCheck — the held-out test set
 *  ------------------------------------------------------------------
 *  Ten household paragraphs written the way people write, not the way
 *  forms are filled: paraphrase, Hinglish, Devanagari, a monthly wage, a
 *  birth year instead of an age, bigha instead of acres, and one with a
 *  deliberate negation ("we do have gas, we don't have a ration card").
 *
 *  `gold` is what a careful human reader takes from the paragraph. Where
 *  the paragraph genuinely does not say, gold is null and a reader that
 *  guesses is wrong.
 *  ------------------------------------------------------------------ */

var EVAL_SET = [
  {
    id: 'e1',
    text: "Ma is 38 and has run the house since Appa passed away in 2022. We live in a hamlet outside Gaya, in Bihar. She keeps two goats and works other people's fields, we lost our own plot years ago. My sister is in Class 4 and I am in Class 9. There is no gas at home, we cook on wood. We have a ration card.",
    gold: { age: 38, marital_status: 'widowed', area: 'rural', state: 'Bihar', land_acres: 0, income_annual: null, caste: null, has_lpg: false, children_count: 2 }
  },
  {
    id: 'e2',
    text: "Hum log UP ke ek gaon mein rehte hain. Meri umar 45 saal hai, pati ki maut 3 saal pehle ho gayi. Kheti nahi hai, hum mazdoori karte hain. Teen bachche hain, sab school jaate hain. Ghar kachcha hai, gas nahi hai, ration card hai.",
    gold: { age: 45, marital_status: 'widowed', area: 'rural', state: 'Uttar Pradesh', land_acres: 0, income_annual: null, caste: null, has_lpg: false, children_count: 3 }
  },
  {
    id: 'e3',
    text: "मैं 33 वर्ष की हूँ, शहर में किराए के कमरे में रहती हूँ, दो बच्चे हैं। मेरे पति मजदूरी करते हैं। कोई गैस कनेक्शन नहीं है।",
    gold: { age: 33, marital_status: 'married', area: 'urban', state: null, land_acres: null, income_annual: null, caste: null, has_lpg: false, children_count: 2 }
  },
  {
    id: 'e4',
    text: "I look after four people on about 1.5 lakh a year. We rent a room in Pune and my husband drives an auto. We are OBC. No ration card yet.",
    gold: { age: null, marital_status: 'married', area: 'urban', state: 'Maharashtra', land_acres: null, income_annual: 150000, caste: 'obc', has_lpg: null, children_count: null }
  },
  {
    id: 'e5',
    text: "We get by on 8,000 a month. My wife is expecting our second child. We live in a village near Ranchi, in Jharkhand.",
    gold: { age: null, marital_status: 'married', area: 'rural', state: 'Jharkhand', land_acres: null, income_annual: 96000, caste: null, has_lpg: null, children_count: null }
  },
  {
    id: 'e6',
    text: "We are Adivasi, living in a village in Odisha. I am 29, married, and we have one daughter who is 4. We farm about 1.5 acres. No gas connection.",
    gold: { age: 29, marital_status: 'married', area: 'rural', state: 'Odisha', land_acres: 1.5, income_annual: null, caste: 'st', has_lpg: false, children_count: 1 }
  },
  {
    id: 'e7',
    text: "I was born in 1990. Widow since 2019. I live in a slum in Mumbai with my two sons, 12 and 9. I do domestic work and earn roughly 90 thousand a year. There is no LPG at home.",
    gold: { age: 36, marital_status: 'widowed', area: 'urban', state: 'Maharashtra', land_acres: null, income_annual: 90000, caste: null, has_lpg: false, children_count: 2 }
  },
  {
    id: 'e8',
    text: "Humare paas do bigha zameen hai, Bihar mein, gaon mein rehte hain. Umar 50 saal hai. SC hain. Gas connection hai.",
    gold: { age: 50, marital_status: null, area: 'rural', state: 'Bihar', land_acres: 0.8, income_annual: null, caste: 'sc', has_lpg: true, children_count: null }
  },
  {
    id: 'e9',
    text: "My mother is old, a widow, and gets nothing from anyone. We live in a village in Rajasthan. We have a small plot, maybe an acre. No gas, and we do not have a ration card.",
    gold: { age: null, marital_status: 'widowed', area: 'rural', state: 'Rajasthan', land_acres: 1, income_annual: null, caste: null, has_lpg: false, children_count: null }
  },
  {
    id: 'e10',
    text: "We do have a gas connection, and we do not have a ration card. Two children, 6 and 8. A village in Assam. I am 30, married.",
    gold: { age: 30, marital_status: 'married', area: 'rural', state: 'Assam', land_acres: null, income_annual: null, caste: null, has_lpg: true, children_count: 2 }
  }
];

if (typeof module !== 'undefined') module.exports = EVAL_SET;

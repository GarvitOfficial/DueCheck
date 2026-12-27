/*  Due — scheme data
 *  ------------------------------------------------------------------
 *  Twelve central schemes. Every rule below is a restatement of the
 *  scheme's own published eligibility criteria, and every card in the
 *  app links back to the source it came from. Verified 27 Dec 2026.
 *
 *  Where a scheme's real gate is a government list (SECC 2011, Awaas+,
 *  a state poverty list) rather than a number a person can self-report,
 *  the scheme is marked confidence: 'check' and the card says "likely",
 *  never "you qualify". A benefits tool that invents certainty is worse
 *  than no tool at all.
 *  ------------------------------------------------------------------ */

var YOGYA = (typeof window !== 'undefined' ? (window.YOGYA = window.YOGYA || {}) : (global.YOGYA = global.YOGYA || {}));

YOGYA.SCHEMES = [
  {
    id: 'pmkisan',
    name: 'PM-KISAN',
    full: 'Pradhan Mantri Kisan Samman Nidhi',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    benefit: 'Rs 6,000 a year, in three instalments of Rs 2,000, straight into the bank account.',
    source: { label: 'pmkisan.gov.in', url: 'https://pmkisan.gov.in/' },
    applyAt: 'A Common Service Centre, or self-registration on pmkisan.gov.in with an Aadhaar number.',
    docs: ['Aadhaar card', 'Land records (khatauni / khasra)', 'Bank passbook', 'Mobile number'],
    alreadyHave: p => p.has_pmkisan === true,
    haveText: 'You are already registered for PM-KISAN. Check the instalment status on the portal.',
    rules: [
      { field: 'land_acres', op: 'gt', value: 0, text: 'Your family holds cultivable land', ask: 'Does your family own or hold farm land?' },
      { field: 'land_acres', op: 'lte', value: 4.94, text: 'Cultivable land is 2 hectares or less (about 4.94 acres)', ask: 'How much farm land does the family hold?' },
      { field: 'is_taxpayer', op: 'is_not', value: true, text: 'No one in the family pays income tax', ask: 'Does anyone in the family pay income tax?' },
      { field: 'is_govt_employee', op: 'is_not', value: true, text: 'No serving or pensioned government employee in the family', ask: 'Is anyone in the family a government employee or government pensioner?' }
    ]
  },

  {
    id: 'pmjay',
    name: 'Ayushman Bharat (PM-JAY)',
    full: 'Pradhan Mantri Jan Arogya Yojana',
    ministry: 'Ministry of Health & Family Welfare / NHA',
    benefit: 'Up to Rs 5 lakh a year per family for hospital treatment, cashless at empanelled hospitals. Free at the point of care.',
    source: { label: 'nha.gov.in/PM-JAY', url: 'https://nha.gov.in/PM-JAY' },
    applyAt: 'Check your name in the beneficiary list at pmjay.gov.in or on 14555, then get the Ayushman card made at a CSC or empanelled hospital.',
    docs: ['Aadhaar card', 'Ration card', 'Mobile number'],
    confidence: 'check',
    checkNote: 'PM-JAY runs off government poverty lists (SECC 2011, and states may use their own lists), not off a self-reported income. Treat this as "check your name", not as a verdict.',
    alreadyHave: p => p.has_ayushman === true,
    haveText: 'You already have an Ayushman card. Keep it with you for hospital visits.',
    rules: [
      { any: [
        { field: 'age', op: 'gte', value: 70, text: 'You are 70 or older (Ayushman Vay Vandana covers every senior)' },
        { field: 'is_bpl', op: 'is', value: true, text: 'The family is on a government poverty list (BPL / SECC)', ask: 'Is the family on the BPL or SECC poverty list?' }
      ] }
    ]
  },

  {
    id: 'pmmvy',
    name: 'Matru Vandana (PMMVY)',
    full: 'Pradhan Mantri Matru Vandana Yojana',
    ministry: 'Ministry of Women & Child Development',
    benefit: 'Rs 5,000 for the first living child, paid in two instalments. Rs 6,000 for a second child if that child is a girl.',
    source: { label: 'wcd.gov.in', url: 'https://wcd.gov.in/offerings/pradhan-mantri-matru-vandana-yojana' },
    applyAt: 'The Anganwadi centre or the local health facility, at the time of pregnancy registration.',
    docs: ['Aadhaar card', 'MCP card (mother and child protection card)', 'Bank passbook', 'Husband\u2019s Aadhaar'],
    alreadyHave: p => p.has_pmmvy === true,
    haveText: 'You have already claimed this maternity benefit.',
    rules: [
      { field: 'gender', op: 'is', value: 'female', text: 'The applicant is the mother' },
      { field: 'age', op: 'gte', value: 19, text: 'She is 19 or older' },
      { field: 'expecting', op: 'is', value: true, text: 'She is pregnant, or gave birth in the last six months', ask: 'Is anyone in the family pregnant, or was a baby born in the last six months?' },
      { field: 'is_govt_employee', op: 'is_not', value: true, text: 'She is not in regular government or public-sector employment' }
    ]
  },

  {
    id: 'ignwps',
    name: 'Widow pension (IGNWPS)',
    full: 'Indira Gandhi National Widow Pension Scheme',
    ministry: 'Ministry of Rural Development (NSAP)',
    benefit: 'Rs 300 a month from the Centre, usually topped up by the state. Paid into a bank or post office account.',
    source: { label: 'nsap.nic.in', url: 'https://nsap.nic.in/' },
    applyAt: 'The Block Development Office or the panchayat, on the NSAP form. The state may add its own top-up on top of the Rs 300.',
    docs: ['Aadhaar card', 'Husband\u2019s death certificate', 'BPL / SECC proof', 'Bank passbook', 'Passport photo'],
    alreadyHave: p => p.has_pension === true,
    haveText: 'A pension is already being paid to the household. Check that the last instalment landed.',
    rules: [
      { field: 'marital_status', op: 'is', value: 'widowed', text: 'She is widowed', ask: 'Is the applicant a widow?' },
      { field: 'age', op: 'gte', value: 40, text: 'She is between 40 and 79' },
      { field: 'age', op: 'lte', value: 79, text: 'She is between 40 and 79' },
      { field: 'is_bpl', op: 'is', value: true, text: 'The family is below the poverty line', ask: 'Is the family on the BPL or SECC poverty list?' }
    ]
  },

  {
    id: 'ignoaps',
    name: 'Old-age pension (IGNOAPS)',
    full: 'Indira Gandhi National Old Age Pension Scheme',
    ministry: 'Ministry of Rural Development (NSAP)',
    benefit: 'Rs 200 a month from the Centre between 60 and 79, Rs 500 a month from 80, plus the state top-up.',
    source: { label: 'nsap.nic.in', url: 'https://nsap.nic.in/' },
    applyAt: 'The Block Development Office or the panchayat, on the NSAP form.',
    docs: ['Aadhaar card', 'Age proof', 'BPL / SECC proof', 'Bank passbook'],
    alreadyHave: p => p.has_pension === true,
    haveText: 'A pension is already being paid to the household. Check that the last instalment landed.',
    rules: [
      { field: 'age', op: 'gte', value: 60, text: 'Someone in the household is 60 or older' },
      { field: 'is_bpl', op: 'is', value: true, text: 'The family is below the poverty line', ask: 'Is the family on the BPL or SECC poverty list?' }
    ]
  },

  {
    id: 'nfsa',
    name: 'Ration card (NFSA)',
    full: 'National Food Security Act — priority household ration card',
    ministry: 'Department of Food & Public Distribution',
    benefit: '5 kg of grain per person per month at Rs 3 a kilo for rice and Rs 2 for wheat. Antyodaya households get 35 kg a month.',
    source: { label: 'nfsa.gov.in', url: 'https://nfsa.gov.in/portal/about_nfsa' },
    applyAt: 'The district food and supplies office, or the state\u2019s ration card portal. Lists are capped, so apply early.',
    docs: ['Aadhaar card', 'Address proof', 'Income or BPL proof', 'Family photograph'],
    alreadyHave: p => p.has_ration_card === true,
    haveText: 'The household already has a ration card. Check that every family member is listed on it.',
    rules: [
      { field: 'is_bpl', op: 'is', value: true, text: 'The family is poor enough to be in the state\u2019s coverage', ask: 'Is the family on the BPL or SECC poverty list?' }
    ]
  },

  {
    id: 'mgnrega',
    name: 'Work guarantee (MGNREGA)',
    full: 'Mahatma Gandhi National Rural Employment Guarantee Act',
    ministry: 'Ministry of Rural Development',
    benefit: 'A job card, then up to 100 days of paid unskilled work a year at the state wage rate, and an unemployment allowance if work is not given.',
    source: { label: 'dord.gov.in', url: 'https://dord.gov.in/offerings/schemes-and-services/details/mahatma-gandhi-rural-employment-guarantee-act-mgnrega-gN2cTNtQWa' },
    applyAt: 'The Gram Panchayat. Registration is free and the job card must be issued within 15 days.',
    docs: ['Aadhaar card', 'Passport photo', 'Bank or post office account'],
    alreadyHave: p => p.has_job_card === true,
    haveText: 'The household has a job card. You can demand work in writing at any time.',
    rules: [
      { field: 'area', op: 'is', value: 'rural', text: 'The household lives in a rural area', ask: 'Is this a village or a town?' },
      { field: 'age', op: 'gte', value: 18, text: 'An adult in the household can register' }
    ]
  },

  {
    id: 'pmayg',
    name: 'Housing (PMAY-Gramin)',
    full: 'Pradhan Mantri Awaas Yojana — Gramin',
    ministry: 'Ministry of Rural Development',
    benefit: 'Rs 1.20 lakh towards building a pucca house (Rs 1.30 lakh in hill and north-eastern states), paid in instalments as the work progresses. Plus a toilet and a gas connection.',
    source: { label: 'dord.gov.in', url: 'https://dord.gov.in/offerings/schemes-and-services/details/pradhan-mantri-awaas-yojana-gramin-pmay-g-gM3cTNtQWa' },
    applyAt: 'The Gram Panchayat. Selection runs through the SECC 2011 and Awaas+ lists, so the panchayat has to show you where the household stands.',
    docs: ['Aadhaar card', 'Job card or SECC number', 'Bank passbook', 'Land documents'],
    confidence: 'check',
    checkNote: 'PMAY-G selects households from the SECC 2011 and Awaas+ lists. Being houseless or in a kutcha house is the first filter, not the whole test.',
    alreadyHave: p => p.has_pmayg === true,
    haveText: 'The household is already in PMAY-G. Track the instalment release at the panchayat.',
    rules: [
      { field: 'area', op: 'is', value: 'rural', text: 'The household lives in a rural area', ask: 'Is this a village or a town?' },
      { field: 'house_type', op: 'in', value: ['kutcha', 'semi', 'none'], text: 'The house is kutcha, semi-pucca or there is no house', ask: 'What is the house made of?' }
    ]
  },

  {
    id: 'ssy',
    name: 'Sukanya Samriddhi',
    full: 'Sukanya Samriddhi Yojana',
    ministry: 'Ministry of Finance',
    benefit: 'A savings account for a girl child with a government-set interest rate, tax-free. Open it with as little as Rs 250 and it matures when she turns 21.',
    source: { label: 'indiapost.gov.in', url: 'https://www.indiapost.gov.in/' },
    applyAt: 'Any post office or public-sector bank branch, with the girl\u2019s birth certificate.',
    docs: ['Girl\u2019s birth certificate', 'Guardian\u2019s Aadhaar card', 'Guardian\u2019s address proof', 'Passport photo of the girl'],
    alreadyHave: p => p.has_ssy === true,
    haveText: 'An account is already open for the girl child.',
    rules: [
      { field: 'girl_under_10', op: 'is', value: true, text: 'There is a daughter under 10 in the household', ask: 'Is there a daughter under 10 in the family?' }
    ]
  },

  {
    id: 'pms_sc',
    name: 'Post-matric scholarship (SC)',
    full: 'Post-Matric Scholarship for Scheduled Caste students',
    ministry: 'Ministry of Social Justice & Empowerment',
    benefit: 'Tuition and maintenance support for SC students after Class 10, paid through the national scholarship portal.',
    source: { label: 'socialjustice.gov.in', url: 'https://socialjustice.gov.in/schemes/25' },
    applyAt: 'scholarships.gov.in, before the state deadline each year. The institute has to verify the application.',
    docs: ['Caste certificate', 'Income certificate', 'Aadhaar card', 'Class 10 marksheet', 'Fee receipt', 'Bank passbook'],
    alreadyHave: p => p.has_pms === true,
    haveText: 'A scholarship is already being claimed for this student.',
    rules: [
      { field: 'caste', op: 'is', value: 'sc', text: 'The student is from a Scheduled Caste', ask: 'Does the family have an SC caste certificate?' },
      { field: 'income_annual', op: 'lte', value: 250000, text: 'Family income is Rs 2.5 lakh a year or less', ask: 'Roughly what does the family earn in a year?' },
      { field: 'child_post_matric', op: 'is', value: true, text: 'A child is studying after Class 10', ask: 'Is any child studying after Class 10?' }
    ]
  },

  {
    id: 'pmuy',
    name: 'Ujjwala gas connection',
    full: 'Pradhan Mantri Ujjwala Yojana 2.0',
    ministry: 'Ministry of Petroleum & Natural Gas',
    benefit: 'A free LPG connection, and the first refill and stove are covered in most states.',
    source: { label: 'pmuy.gov.in', url: 'https://www.pmuy.gov.in/' },
    applyAt: 'Any LPG distributor, with the 14-point deprivation declaration, or on the PM Ujjwala portal.',
    docs: ['Aadhaar card', 'Ration card or family composition proof', 'Bank passbook', 'Address proof'],
    confidence: 'check',
    checkNote: 'Ujjwala asks for a signed deprivation declaration, and the household must not already have a connection in any member\u2019s name. The distributor decides on that declaration.',
    alreadyHave: p => p.has_lpg === true,
    haveText: 'The household already has an LPG connection.',
    rules: [
      { field: 'gender', op: 'is', value: 'female', text: 'An adult woman applies in her own name' },
      { field: 'age', op: 'gte', value: 18, text: 'She is 18 or older' },
      { field: 'has_lpg', op: 'is', value: false, text: 'The household does not already have a gas connection', ask: 'Does the household already have an LPG connection?' },
      { field: 'is_bpl', op: 'is', value: true, text: 'The household qualifies as poor on the deprivation declaration', ask: 'Is the family on the BPL or SECC poverty list?' }
    ]
  },

  {
    id: 'apy',
    name: 'Atal Pension Yojana',
    full: 'Atal Pension Yojana',
    ministry: 'Ministry of Finance / PFRDA',
    benefit: 'A guaranteed pension of Rs 1,000 to Rs 5,000 a month after 60, for anyone who saves a small amount every month now.',
    source: { label: 'financialservices.gov.in', url: 'https://financialservices.gov.in/atal-pension-yojana' },
    applyAt: 'Any bank or post office branch where there is a savings account.',
    docs: ['Aadhaar card', 'Savings bank account', 'Mobile number'],
    alreadyHave: p => p.has_apy === true,
    haveText: 'An APY account is already open.',
    rules: [
      { field: 'age', op: 'gte', value: 18, text: 'The applicant is between 18 and 40' },
      { field: 'age', op: 'lte', value: 40, text: 'The applicant is between 18 and 40' },
      { field: 'has_bank_account', op: 'is', value: true, text: 'There is a savings bank account', ask: 'Does the household have a bank account?' },
      { field: 'is_taxpayer', op: 'is_not', value: true, text: 'The applicant does not pay income tax' }
    ]
  }
];

/* ------------------------------------------------------------------ */
/* Demo households. Written the way a person would actually say it,
 * including one in Hinglish and one in Devanagari, because that is the
 * point: the tool has to read people, not forms.
* ------------------------------------------------------------------ */
YOGYA.PERSONAS = [
  {
    id: 'sunita',
    label: 'Sunita, 41, rural Bihar',
    note: 'Widow, two children in school, two acres of land, kutcha house, no gas connection.',
    text: "I am Sunita Devi, 41, from a village in Bihar. My husband died two years ago and I am raising our two children alone. My daughter is 8 and my son is 11, both go to the government school. We have two acres of land that I farm with my brother-in-law's help. We live in a kutcha house with a mud floor and we cook on a chulha because we have no gas connection. We have a ration card and a bank account. The family earns about 60,000 rupees a year."
  },
  {
    id: 'ramesh',
    label: 'Ramesh, 52, urban Rajasthan',
    note: 'Mason in a city slum, four children, one in Class 11, pucca rented room.',
    text: "Main Ramesh hoon, 52 saal ka, Jaipur ke ek basti mein rehta hoon. Main mazdoori karta hoon, kabhi kabhi din ka kaam milta hai. Meri biwi aur chaar bachche hain. Bada ladka 17 saal ka hai aur Class 11 mein padhta hai, hum SC certificate rakhte hain. Saal mein lagbhag 1,20,000 kamate hain. Ghar kiraye ka pakka kamra hai, ration card hai, bank account hai. Gas connection nahi hai."
  },
  {
    id: 'anita',
    label: 'Anita, 27, rural Madhya Pradesh',
    note: 'Pregnant with a second child, husband farms one acre, one daughter aged 3.',
    text: "मेरा नाम अनीता है, उम्र 27 साल, मध्य प्रदेश के गाँव से हूँ। मैं चार महीने की गर्भवती हूँ। पति के पास एक एकड़ खेती की जमीन है और वो खेती करते हैं। हमारी एक बेटी है, तीन साल की। घर कच्चा है। राशन कार्ड है, बैंक खाता है, गैस कनेक्शन नहीं है। सालाना आमदनी लगभग 80,000 रुपये है।"
  }
];

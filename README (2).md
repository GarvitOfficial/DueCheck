# DueCheck

Type one paragraph about your household and it names the welfare schemes you are owed among twelve Indian programmes, the exact rule behind each verdict, and the papers to carry, with every verdict decided by a rules engine rather than a model. **[Live demo →](https://garvitbhardwaj.dev/DueCheck/)** · [Devpost](https://devpost.com/software/duecheck)

Built for AI for Humanity, submitted 27 December 2026.

[![live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://garvitbhardwaj.dev/DueCheck/)
![dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![build](https://img.shields.io/badge/build-none-brightgreen)
![licence](https://img.shields.io/badge/licence-MIT-blue)

![A household paragraph, the facts read out of it, and the six schemes it should claim](demo.png)

Every country runs dozens of support programmes: pensions, food, housing, health cover, school support. The rules are scattered across departments, written in policy language, and revised without anyone telling the people they were written for. The households that qualify for the most are usually the least equipped to find out. A widow in rural India with two children in school and no gas connection is entitled to six separate things and typically claims one, because no office ever tells her the other five exist.

DueCheck reads one paragraph, written the way a person speaks, and returns a verdict for each programme, the exact rule behind that verdict, and a printable list of the papers to carry.

The reference implementation covers **twelve Indian central schemes**, because that is where every rule could be verified against the scheme's own published criteria. **The rule set is data.** Schemes, conditions, documents and sources live in [`data.js`](data.js); the engine in [`rules.js`](rules.js) reads them and knows nothing about India. Another country's programmes are a data file and a source list, not a rewrite.

---

## The problem, precisely

Eligibility is a matching problem between a household and a rule book, and both sides are badly encoded.

- The rule book is fragmented. Twelve programmes sit under eight ministries. Each has its own thresholds, its own list of accepted proof, and its own office.
- The household cannot self-describe in the shape the rule book wants. It knows "my husband died two years ago, we farm two acres, my daughter is 8". It does not know that this means *widowed, 41, rural, 2.0 acres, one female child under 10*.
- The consequence is not neutral. Missing a widow pension is ₹3,600 a year. Missing PM-JAY is ₹5 lakh of hospital cover. Missing PMAY-G is a house.

A person who fills in forms for a living can bridge that gap. A person who has never seen the form cannot. That is the whole product.

## What it does

1. **Reads.** One paragraph, in English, Hindi or Hinglish, is turned into a structured household profile: age, marital status, state, rural or urban, land, income, caste category, children and their ages, pregnancy, gas connection, house type, cards and accounts.
2. **Shows its reading.** Every extracted fact is displayed with the phrase it came from. Nothing is hidden inside a model.
3. **Applies the rules.** 32 conditions across 12 schemes, each traced to the scheme's published criteria, each with its source link on the card.
4. **Says what would change it.** "This opens when you turn 60, which is 19 years from now." "Family income would need to be ₹2,50,000 a year or less."
5. **Asks only the questions that matter.** Fields that are genuinely unknown become two or three follow-up questions, ordered by how many verdicts they would settle. Answer one and the page recomputes.
6. **Produces the checklist.** Documents deduplicated across every scheme that applies, split into "carry these everywhere" and per-scheme extras, printable.

## How it works

```mermaid
flowchart LR
  A["A paragraph<br/>English · Hindi · Hinglish"] --> B{"Reader"}
  B -->|endpoint available| C["Language model<br/>strict JSON profile"]
  B -->|slow, rate-limited or offline| D["Keyword reader<br/>same output shape"]
  C --> E["Profile + evidence<br/>every fact traceable to a phrase"]
  D --> E
  E --> F["Rules engine<br/>32 conditions · 12 schemes"]
  F --> G["Verdict per scheme<br/>qualify · likely · not yet · already have"]
  F --> H["Follow-up questions<br/>only those that change a verdict"]
  H --> F
  G --> I["Document checklist<br/>printable"]
```

The split is deliberate. **The model only does language. It never decides money.** Everything that determines a verdict runs in `rules.js`, with no network, no randomness and no model, so the same profile always produces the same answer and any answer can be explained line by line.

```mermaid
flowchart TB
  subgraph one["One scheme, traced"]
    R1["widow = yes"] --> V
    R2["40 ≤ age ≤ 79"] --> V
    R3["below poverty line = yes"] --> V
    V["IGNWPS: qualify<br/>₹300/month from the Centre, plus the state top-up"] --> D1["Aadhaar"]
    V --> D2["Husband's death certificate"]
    V --> D3["BPL / SECC proof"]
    V --> D4["Bank passbook"]
  end
```

If the model endpoint is slow, rate-limited or unreachable, the keyword reader takes over inside the same page and the interface says which reader answered. The verdicts do not change, because they were never the model's to make. The flow cannot break in front of a judge, and it works with no network at all.

## Evidence

The reader is measured against a held-out set of ten household paragraphs written the way people write: paraphrase, Hinglish, Devanagari, a monthly wage, a birth year instead of an age, bigha instead of acres, and one deliberate negation ("we do have gas, we don't have a ration card"). The set and its gold answers are in [`eval-set.js`](eval-set.js).

The baseline is the keyword reader, which is also the offline fallback, so this is a fair comparison against a real component rather than a straw man.

| Field | Keyword reader (baseline) | Language model |
| --- | --- | --- |
| Age | 5/6 | **6/6** |
| Marital status | 5/6 | **6/6** |
| Rural or urban | 6/6 | 6/6 |
| State | 5/6 | **6/6** |
| Land (acres) | **5/6** | 4/6 |
| Income | 6/6 | 6/6 |
| Caste category | 6/6 | 6/6 |
| Gas connection | 6/6 | 6/6 |
| Children (count) | 4/6 | **5/6** |
| **All fields** | **48/54 (88.9%)** | **51/54 (94.4%)** |

Six of the ten paragraphs are scored. The free model endpoint answered with an HTTP error on every one of five retries for the other four, and a number that could not be measured is not reported here.

Two things about this table are worth saying plainly, because the numbers are easy to over-read.

**The model column is a recorded run, not a live one.** `node eval.mjs` recomputes the keyword column from `eval-set.js` on every run and prints the model column from `model-results.json`, which holds the model's output for each paragraph from the run on 27 December 2026. Each row can be audited against its paragraph, but running the script does not call the model again.

**The live reader depends on a free public endpoint.** The page sends the paragraph to `text.pollinations.ai`, which needs no key and no account, and which returned an HTTP error on four of these ten paragraphs while the table above was being measured. When it is slow, rate-limited or down, the page falls back to the keyword reader and says so on screen, and the reader answering is the 88.9% one rather than the 94.4% one.

The model fixed four of the six errors the keyword reader made on these paragraphs (an age written as "I am Sunita Devi, 41", a nine-year-old's class number read as an age, a widow whose husband "passed away", a village written as a "hamlet", a state written as "UP", two children introduced as "my sister" and "I") and introduced one of its own: it left land empty where the paragraph said the family had lost its plot. That is the safer error for a benefits tool, and it is still an error, which is why land has a follow-up question rather than a guess.

Ten paragraphs is a small set and it is not a benchmark. It is there so the claim "the model reads people better than keywords do" is measured rather than asserted, and so its failure modes are visible.

## The rule set, as data

```js
{
  id: 'ignwps',
  name: 'Widow pension (IGNWPS)',
  ministry: 'Ministry of Rural Development (NSAP)',
  benefit: 'Rs 300 a month from the Centre, usually topped up by the state.',
  source: { label: 'nsap.nic.in', url: 'https://nsap.nic.in/' },
  docs: ['Aadhaar card', 'Husband\u2019s death certificate', 'BPL / SECC proof', 'Bank passbook', 'Passport photo'],
  rules: [
    { field: 'marital_status', op: 'is', value: 'widowed', ask: 'Is the applicant a widow?' },
    { field: 'age', op: 'gte', value: 40 },
    { field: 'age', op: 'lte', value: 79 },
    { field: 'is_bpl', op: 'is', value: true, ask: 'Is the family on the BPL or SECC poverty list?' }
  ]
}
```

Seven operators (`is`, `is_not`, `in`, `not_in`, `gte`, `lte`, `gt`, `lt`), one `any` group for OR conditions, and a derived layer for facts nobody states directly (a girl under 10, a child past Class 10, household size, poverty status from a ration card). That is the whole engine.

## The twelve schemes

| Scheme | Ministry | Verdict style | Source |
| --- | --- | --- | --- |
| PM-KISAN | Agriculture | qualify / not | [pmkisan.gov.in](https://pmkisan.gov.in/) |
| Ayushman Bharat (PM-JAY) | Health / NHA | likely, check the list | [nha.gov.in/PM-JAY](https://nha.gov.in/PM-JAY) |
| Matru Vandana (PMMVY) | Women & Child Development | qualify / not | [wcd.gov.in](https://wcd.gov.in/offerings/pradhan-mantri-matru-vandana-yojana) |
| Widow pension (IGNWPS) | Rural Development | qualify / not | [nsap.nic.in](https://nsap.nic.in/) |
| Old-age pension (IGNOAPS) | Rural Development | qualify / not | [nsap.nic.in](https://nsap.nic.in/) |
| Ration card (NFSA) | Food & Public Distribution | qualify / not | [nfsa.gov.in](https://nfsa.gov.in/portal/about_nfsa) |
| Work guarantee (MGNREGA) | Rural Development | qualify / not | [dord.gov.in](https://dord.gov.in/offerings/schemes-and-services/details/mahatma-gandhi-rural-employment-guarantee-act-mgnrega-gN2cTNtQWa) |
| Housing (PMAY-G) | Rural Development | likely, check the list | [dord.gov.in](https://dord.gov.in/offerings/schemes-and-services/details/pradhan-mantri-awaas-yojana-gramin-pmay-g-gM3cTNtQWa) |
| Sukanya Samriddhi | Finance | qualify / not | [indiapost.gov.in](https://www.indiapost.gov.in/) |
| Post-matric scholarship (SC) | Social Justice | qualify / not | [socialjustice.gov.in](https://socialjustice.gov.in/schemes/25) |
| Ujjwala connection | Petroleum & Natural Gas | likely, check the list | [pmuy.gov.in](https://www.pmuy.gov.in/) |
| Atal Pension Yojana | Finance / PFRDA | qualify / not | [financialservices.gov.in](https://financialservices.gov.in/atal-pension-yojana) |

Three schemes are marked **likely** rather than **qualify** on purpose. Their real gate is a government list (SECC 2011, Awaas+, the state's own poverty list) rather than a number a person can self-report. The card says so, and tells the person where to check their name. A benefits tool that invents certainty is worse than no tool.

## Limits, and what a person should still do

- **This is a reading of published criteria, not an approval.** Every verdict is decided by an office against a list. DueCheck tells you where to go and what to bring; it cannot enrol you.
- **Poverty status is inferred, not proven.** A ration card, or an income under ₹1,00,000, is treated as a sign of BPL. That is a proxy. The official test is the SECC list, and the app says so on the card.
- **State top-ups are not counted.** Pensions are topped up by states by wildly different amounts. The ₹3,600 total for a widow pension is the central share only.
- **Land in bigha is converted at 0.4 acre.** Right for Bihar, wrong elsewhere. The conversion is labelled as an assumption wherever it is used.
- **The model can misread.** It can take "we farm a little" for land you do not own, or miss a child mentioned in a subordinate clause. That is why every extracted fact is shown with its source phrase and can be edited before the rules run.
- **Who this could fail.** People writing in a language or dialect the model handles poorly, households that do not fit one profile (migrants, split families, someone caring for a parent in another state), and anyone without a phone or a way to reach a panchayat office or Common Service Centre.
- **Privacy.** No accounts, no analytics, no storage. The paragraph goes to a free public model endpoint to be read and comes back as a profile; if that endpoint is unavailable, it is read in the browser and never leaves the device.

## Run it

No build step, no dependencies, no server.

```bash
git clone https://github.com/GarvitOfficial/DueCheck
cd DueCheck
open index.html        # or: python3 -m http.server 8000
```

## Tech stack

Static HTML, CSS and ES modules: no framework, no build step, no server, no dependencies. The rule engine in `rules.js` is pure functions over the data in `data.js`. The reader has two paths, a language model endpoint called from the page and a keyword reader that runs in the browser when the endpoint is slow or offline.

## Repository map

| File | What it holds |
| --- | --- |
| `index.html` | The page: problem, the working tool, how it works, evidence, limits |
| `styles.css` | The printed-form design system, including a print stylesheet for the checklist |
| `data.js` | The twelve schemes as data: conditions, documents, sources, demo households |
| `rules.js` | The engine: derive, test, evaluate, question, checklist. No model, no network |
| `extract.js` | The two readers: model (strict JSON) and keyword (offline fallback) |
| `app.js` | The interface: reading, verdicts, follow-up questions, editing, printing |
| `eval-set.js` | Ten held-out paragraphs with gold profiles |
| `eval.mjs` | The comparison script that produces the table above |

## License

MIT.

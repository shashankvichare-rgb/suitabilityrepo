/* SymboShop catalogue, prefilled customer, pricing and cross-sell rules.
   All customers, vehicles, devices and policy numbers are fictional. */
(function () {
  const DAY = 864e5;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const plus = d => new Date(today.getTime() + d * DAY);

  const INSURERS = {
    care:        { name: 'Care Health Insurance', short: 'Care', logo: 'assets/insurers/care.png' },
    nivabupa:    { name: 'Niva Bupa Health Insurance', short: 'Niva Bupa', logo: 'assets/insurers/nivabupa.png' },
    manipalcigna:{ name: 'ManipalCigna Health Insurance', short: 'ManipalCigna', logo: 'assets/insurers/manipalcigna.png' },
    icicilombard:{ name: 'ICICI Lombard General Insurance', short: 'ICICI Lombard', logo: 'assets/insurers/icicilombard.png' },
    tataaig:     { name: 'Tata AIG General Insurance', short: 'Tata AIG', logo: 'assets/insurers/tataaig.png' },
    digit:       { name: 'Go Digit General Insurance', short: 'Digit', logo: 'assets/insurers/digit.png' },
    bajaj:       { name: 'Bajaj Allianz General Insurance', short: 'Bajaj Allianz', logo: 'assets/insurers/bajaj.png' },
    zuno:        { name: 'Zuno General Insurance', short: 'Zuno', logo: 'assets/insurers/zuno.png' },
    iffcotokio:  { name: 'IFFCO Tokio General Insurance', short: 'IFFCO Tokio', logo: 'assets/insurers/iffcotokio.png' },
    adityabirla: { name: 'Aditya Birla Health Insurance', short: 'Aditya Birla', logo: 'assets/insurers/adityabirla.png' }
  };

  /* The signed-in customer. Everything is prefilled so the journey runs end to end. */
  const PROFILE = {
    first: 'Arjun', last: 'Mehta', gender: 'Male', dob: '1994-05-12', mobile: '98765 43210',
    email: 'arjun.mehta@example.com', defaultEmail: 'arjun.mehta@example.com',
    address: 'B-704, Lakeview Residency, Hiranandani Gardens, Powai', city: 'Mumbai', pin: '400076', state: 'Maharashtra',
    pan: 'ABCPM1234K', occupation: 'Salaried, desk job', income: '₹12 to 18 lakh a year',
    spouse: { name: 'Priya Mehta', dob: '1996-09-03', gender: 'Female' },
    kids: [{ name: 'Kiaan Mehta', dob: '2022-02-18', gender: 'Male' }],
    nominee: { name: 'Priya Mehta', rel: 'Spouse' },
    employerCover: 300000, upiPerMonth: 46,
    car: { reg: 'MH 02 FK 4417', make: 'Maruti Suzuki', model: 'Baleno', variant: 'Delta 1.2 Petrol', cc: 1197, regDate: '2021-08-14', fuel: 'Petrol', exShowroom: 742000, expiry: plus(18), ncb: 35, prev: 'tataaig', engine: '…48213', chassis: '…71905' },
    bike: { reg: 'MH 02 GJ 7731', make: 'Honda', model: 'Activa 6G', variant: 'Standard', cc: 109, regDate: '2022-03-22', fuel: 'Petrol', exShowroom: 76400, expiry: plus(41), ncb: 20, prev: 'bajaj', engine: '…30577', chassis: '…12840' },
    phone: { model: 'Nova X5 Pro 5G, 256 GB', value: 68999, bought: plus(-38), imei: '35 884210 553901 7' }
  };

  const age = (dob, at = today) => { const d = new Date(dob); let a = at.getFullYear() - d.getFullYear(); const m = at.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && at.getDate() < d.getDate())) a--; return a; };
  const monthsSince = d => { const s = new Date(d); return (today.getFullYear() - s.getFullYear()) * 12 + (today.getMonth() - s.getMonth()); };
  const r10 = n => Math.round(n / 10) * 10;
  const r1 = n => Math.round(n);

  /* IRDAI depreciation schedule for IDV */
  function idvFor(v) {
    const m = monthsSince(v.regDate);
    const dep = m < 6 ? .05 : m < 12 ? .15 : m < 24 ? .2 : m < 36 ? .3 : m < 48 ? .4 : m < 60 ? .5 : .52;
    return Math.round(v.exShowroom * (1 - dep) / 100) * 100;
  }
  const carTP = cc => cc < 1000 ? 2094 : cc <= 1500 ? 3416 : 7897;
  const bikeTP = cc => cc < 75 ? 538 : cc <= 150 ? 714 : cc <= 350 ? 1366 : 2804;

  const CATS = [
    { id: 'health', name: 'Health & family', icon: 'heartbeat', blurb: 'Hospital bills, top-ups, accidents and monsoon illness', tint: '#e8f8f1', ink: '#006d41' },
    { id: 'vehicle', name: 'Vehicle', icon: 'car-profile', blurb: 'Car and bike cover with add-ons you choose', tint: '#e7f0f4', ink: '#013a51' },
    { id: 'money', name: 'Money & devices', icon: 'shield-check', blurb: 'UPI and card fraud, phone damage and theft', tint: '#fff5d6', ink: '#715b00' },
    { id: 'soon', name: 'Coming soon', icon: 'sparkle', blurb: 'Women\'s health and pet cover', tint: '#f6f3f2', ink: '#3c4a40' }
  ];

  /* ── Products ───────────────────────────────────────────── */
  const P = {};

  P.health = {
    id: 'health', cat: 'health', name: 'Health Insurance', short: 'Health', icon: 'first-aid-kit', from: 7200, unit: 'year', gst: 0,
    tagline: 'Cashless hospital care for you and your family',
    hero: 'One plan for the whole family, cashless at network hospitals, with no limit on room category in most plans.',
    highlights: [['hospital', 'Cashless at network hospitals'], ['arrows-clockwise', 'Sum insured restored once a year'], ['trend-up', 'Bonus cover for every claim-free year'], ['stethoscope', 'Free annual health check-up']],
    covered: ['In-patient hospitalisation, including ICU', 'Pre-hospital (60 days) and post-hospital (180 days) expenses', 'Day-care procedures that need under 24 hours', 'Ambulance charges', 'Organ donor expenses', 'AYUSH treatment at registered hospitals', 'Home treatment when a doctor advises it'],
    notCovered: ['Conditions you had before buying, until the waiting period ends', 'Cosmetic or weight-loss treatment', 'Self-inflicted injury or substance abuse', 'Maternity, unless the plan includes it', 'Treatment outside India, unless the plan includes it'],
    waiting: [['30 days', 'for any illness except accidents'], ['24 months', 'for listed illnesses such as cataract and hernia'], ['36 months', 'for conditions you already have (diabetes, BP, thyroid)']],
    claim: [['Go to a network hospital', 'Show your e-card at the insurance desk. The hospital asks the insurer for cashless approval.'], ['Approval in hours', 'Planned admissions are approved before you check in. Emergencies within a few hours.'], ['Discharge', 'The insurer settles the bill with the hospital. You pay only what the policy does not cover.'], ['Not a network hospital?', 'Pay, keep the bills, and claim back within 30 days of discharge.']],
    faqs: [['Can I add my parents?', 'Yes, but parents above 60 usually push a family floater premium up sharply. A separate plan for them often costs less overall, and their claims do not eat into your family\'s cover.'], ['I have cover from my employer. Do I still need this?', 'Employer cover ends when you leave the job and is often small for a family. A personal plan keeps you covered between jobs and builds waiting-period credit from day one.'], ['What if I already have diabetes or BP?', 'You can still buy. Tell us during the questions; hiding it can lead to a rejected claim. Cover for it starts after the waiting period, and some plans reduce that with an add-on.'], ['Is there GST on this?', 'No. Individual and family health policies are exempt from GST.']],
    insurers: [
      { id: 'care', plan: 'Care Supreme', f: .94, feats: ['No room rent limit', 'Cover goes up 50% a year, to 100%', 'Unlimited restore'], tag: 'Lowest price' },
      { id: 'adityabirla', plan: 'Activ One', f: .97, feats: ['Up to 100% HealthReturns on premium', 'Chronic care from day 1 (add-on)', 'Unlimited restore'] },
      { id: 'icicilombard', plan: 'Elevate', f: 1.0, feats: ['Any room', 'Power booster up to 100%', 'Reset benefit'] },
      { id: 'tataaig', plan: 'Medicare Premier', f: 1.03, feats: ['Any room', 'Global cover option', 'Restore benefit'] },
      { id: 'nivabupa', plan: 'ReAssure 2.0', f: 1.06, feats: ['Premium locked at entry age', 'Booster up to 10x', 'ReAssure forever'], tag: 'Most chosen' },
      { id: 'manipalcigna', plan: 'ProHealth Prime', f: 1.1, feats: ['No room rent limit', 'Cumulative bonus up to 200%', 'Restore benefit'] }
    ],
    options: { si: [500000, 1000000, 1500000, 2500000], siDefault: 1000000 },
    price(o, ins) {
      const t = { 500000: 7400, 1000000: 9900, 1500000: 11700, 2500000: 14600 }[o.si] || 9900;
      const a = o.eldest; const af = a <= 35 ? 1 : a <= 45 ? 1.32 : a <= 55 ? 2.05 : 3.1;
      const mf = 1 + (o.spouse ? .72 : 0) + .33 * (o.kids || 0);
      return r10(t * af * mf * ins.f * (o.ped ? 1.08 : 1));
    }
  };

  P.topup = {
    id: 'topup', cat: 'health', name: 'Super Top-up', short: 'Super Top-up', icon: 'stack-plus', from: 714, unit: 'year', gst: 0,
    tagline: 'Turn a small base cover into a big one, for a small premium',
    hero: 'Pays once your hospital bills in a year cross the deductible. Pair it with your employer or base cover to go from ₹3 lakh to ₹20 lakh or more.',
    highlights: [['stack-plus', 'Big cover for a small premium'], ['calendar-check', 'Deductible counted across the year'], ['hospital', 'Cashless at network hospitals'], ['users-three', 'Family floater option']],
    covered: ['Hospital bills above the deductible, added up across the policy year', 'ICU, day-care and pre and post-hospital expenses', 'Ambulance charges', 'Organ donor expenses'],
    notCovered: ['The deductible amount itself (your base cover pays that)', 'Conditions you had before buying, until the waiting period ends', 'Cosmetic treatment', 'OPD and consultations'],
    waiting: [['30 days', 'for any illness except accidents'], ['24 months', 'for listed illnesses'], ['36 months', 'for conditions you already have']],
    claim: [['Use your base cover first', 'Your employer or base plan pays up to its limit.'], ['Share the settlement letter', 'Send the base cover\'s settlement letter and bills to the top-up insurer.'], ['Top-up pays the rest', 'Everything above the deductible, up to the top-up sum insured.']],
    faqs: [['What is a deductible?', 'The amount of hospital bills in a year that you or your base cover pay before the top-up starts paying. Set it equal to your base cover.'], ['What if I leave my job?', 'Your employer cover ends, but the top-up stays. You would then pay bills up to the deductible yourself, so add a base plan when you switch jobs.'], ['Top-up or super top-up?', 'A top-up looks at one bill at a time. A super top-up adds up all bills in the year, which is what this plan does.']],
    insurers: [
      { id: 'care', plan: 'Care Enhance', f: .94, feats: ['Annual aggregate deductible', 'No claim-based loading'], tag: 'Lowest price' },
      { id: 'nivabupa', plan: 'Health Recharge', f: 1.0, feats: ['Aggregate deductible', 'Day-care covered'], tag: 'Most chosen' },
      { id: 'icicilombard', plan: 'Health Booster', f: 1.04, feats: ['Aggregate deductible', 'Restore benefit'] },
      { id: 'manipalcigna', plan: 'Super Top Up', f: 1.08, feats: ['Aggregate deductible', 'Cumulative bonus'] }
    ],
    options: { si: [500000, 1000000, 2000000, 5000000], siDefault: 2000000, ded: [300000, 500000, 1000000], dedDefault: 300000 },
    price(o, ins) {
      const t = { 500000: 760, 1000000: 1150, 2000000: 1560, 5000000: 2250 }[o.si] || 1560;
      const df = { 300000: 1, 500000: .78, 1000000: .55 }[o.ded] || 1;
      const a = o.eldest; const af = a <= 35 ? 1 : a <= 45 ? 1.4 : a <= 55 ? 2.2 : 3.4;
      const mf = 1 + (o.spouse ? .7 : 0) + .3 * (o.kids || 0);
      return Math.max(r1(t * df * af * mf * ins.f), 199);
    }
  };

  P.vector = {
    id: 'vector', cat: 'health', name: 'Vector Borne Cover', short: 'Vector Borne', icon: 'bug-beetle', from: 129, unit: 'year', gst: 0,
    tagline: 'Dengue, malaria, chikungunya and more, from ₹129 a year',
    hero: 'A fixed payout when you are diagnosed and admitted for a mosquito-borne illness. Good on its own, or alongside a small base cover.',
    highlights: [['bug-beetle', '8 vector-borne illnesses'], ['money', 'Lump-sum payout'], ['clock', 'Cover starts after 15 days'], ['receipt', 'No bills needed for payout']],
    covered: ['Dengue, malaria, chikungunya, filariasis, kala-azar, Japanese encephalitis, Zika and yellow fever', 'Payout on hospitalisation of 24 hours or more', 'Diagnostic tests linked to the admission'],
    notCovered: ['Illness diagnosed in the first 15 days', 'OPD treatment without hospitalisation', 'Any other illness'],
    waiting: [['15 days', 'from the policy start date']],
    claim: [['Share the diagnosis', 'Upload the positive test report and the discharge summary.'], ['Verification', 'The insurer checks the documents, usually within 3 working days.'], ['Payout', 'The sum insured is paid to your bank account.']],
    faqs: [['I already have health insurance. Do I need this?', 'Usually not. Your health plan already pays for hospitalisation from these illnesses. This plan suits people with no health cover, or those who want a cash payout on top.'], ['Does it cover my family?', 'Each member needs their own cover. You can add family members on the next step.']],
    insurers: [
      { id: 'digit', plan: 'Vector Borne Disease Cover', f: 1.0, feats: ['8 illnesses', 'Payout on 24-hour admission'], tag: 'Lowest price' },
      { id: 'care', plan: 'Vector Care', f: 1.08, feats: ['8 illnesses', 'Covers diagnostics'] },
      { id: 'icicilombard', plan: 'Dengue Care', f: 1.15, feats: ['Dengue, malaria and chikungunya', 'OPD sub-limit'] }
    ],
    options: { si: [25000, 50000, 100000], siDefault: 25000 },
    price(o, ins) { const t = { 25000: 129, 50000: 199, 100000: 349 }[o.si] || 129; return r1(t * ins.f * (1 + .8 * ((o.members || 1) - 1))); }
  };

  P.pa = {
    id: 'pa', cat: 'health', name: 'Personal Accident Cover', short: 'Personal Accident', icon: 'person-simple-run', from: 249, unit: 'year', gst: .18,
    tagline: 'A lump sum if an accident causes death or disability',
    hero: 'Pays your family a lump sum on accidental death or permanent disability, and a weekly amount while you are off work. Works anywhere in the world, round the clock.',
    highlights: [['person-simple-run', 'Accidental death and disability'], ['calendar', 'Weekly pay while you recover'], ['globe-hemisphere-east', 'Worldwide, 24x7'], ['student', 'Children\'s education benefit']],
    covered: ['Accidental death: 100% of sum insured', 'Permanent total disability: 100%', 'Permanent partial disability: as per the table in the policy', 'Temporary total disability: 1% a week, up to 52 weeks', 'Children\'s education benefit on death or total disability'],
    notCovered: ['Illness or disease', 'Injury under the influence of alcohol or drugs', 'Adventure sports, unless declared', 'War and nuclear risks'],
    waiting: [['None', 'cover starts the day the policy begins']],
    claim: [['Inform within 30 days', 'Call 1800 267 9990 or the insurer.'], ['Send documents', 'Claim form, FIR or police report where applicable, medical records, and death or disability certificate.'], ['Payout', 'Lump sum to you or your nominee.']],
    faqs: [['My car policy has ₹15 lakh owner-driver cover. Is that enough?', 'That cover pays only for accidents while driving your own car. This plan covers you everywhere: walking, riding, at work, on holiday.'], ['Does my job matter?', 'Yes. Field and manual jobs carry more risk, so the premium is higher. Choose the right class; a wrong one can affect a claim.']],
    insurers: [
      { id: 'tataaig', plan: 'Accident Guard', f: 1.0, feats: ['Temporary disability cover', 'Education benefit'], tag: 'Most chosen' },
      { id: 'digit', plan: 'Personal Accident', f: .96, feats: ['Worldwide cover', 'Simple claims'], tag: 'Lowest price' },
      { id: 'icicilombard', plan: 'Personal Protect', f: 1.05, feats: ['Ambulance and transport', 'Broken bones cover'] }
    ],
    options: { si: [200000, 500000, 1000000, 2500000], siDefault: 1000000, occ: [['desk', 'Desk job', 1], ['field', 'Field or sales job', 1.4], ['manual', 'Manual or heavy work', 2]] },
    price(o, ins) { const t = { 200000: 249, 500000: 549, 1000000: 999, 2500000: 2290 }[o.si] || 999; const of = (this.options.occ.find(x => x[0] === o.occ) || [0, 0, 1])[2]; return r1(t * of * ins.f); }
  };

  const motorCommon = {
    unit: 'year', gst: .18,
    waiting: [['None', 'cover starts when your current policy ends']],
    notCovered: ['Normal wear and tear, and mechanical or electrical breakdown', 'Driving without a valid licence, or under the influence', 'Damage to tyres unless the vehicle is also damaged (unless you add tyre cover)', 'Use for hire or reward on a private policy', 'Depreciation on parts, unless you add zero depreciation']
  };

  P.car = Object.assign({}, motorCommon, {
    id: 'car', cat: 'vehicle', name: 'Car Insurance', short: 'Car', icon: 'car-profile', from: 2094,
    tagline: 'Comprehensive or third-party cover, with add-ons you choose',
    hero: 'Compare 6 insurers on the same IDV and add-ons. Keep your no-claim bonus when you switch.',
    highlights: [['car-profile', 'Own damage and third party'], ['wrench', 'Cashless at network garages'], ['percent', 'Keep your no-claim bonus'], ['road-horizon', '24x7 roadside assistance add-on']],
    covered: ['Damage to your car from accident, fire, flood, theft and riots', 'Third-party injury, death and property damage (required by law)', 'Owner-driver personal accident cover of ₹15 lakh', 'Towing to the nearest garage after an accident'],
    claim: [['Report the claim', 'Call 1800 267 9990 or the insurer. Share photos of the damage.'], ['Survey', 'A surveyor inspects the car at the garage or by video, usually within 24 hours.'], ['Cashless repair', 'At a network garage the insurer pays the garage directly. You pay deductibles and anything not covered.'], ['Get your car back', 'Most claims close within 7 days of the survey.']],
    faqs: [['What is IDV?', 'Insured Declared Value: what you get if the car is stolen or written off. A higher IDV raises the premium a little and the payout a lot.'], ['What is a no-claim bonus?', 'A discount on own-damage premium for every claim-free year, from 20% up to 50%. It belongs to you, not the insurer, so you keep it when you switch.'], ['My policy has expired. Can I still buy?', 'Yes. Within 90 days you keep your no-claim bonus. After 90 days it resets to zero, and the insurer will inspect the car before cover starts.'], ['Is third-party price the same everywhere?', 'Yes. IRDAI sets it by engine size. Insurers compete on the own-damage part and add-ons.']],
    insurers: [
      { id: 'digit', plan: 'Comprehensive', f: .92, zd: 7, feats: ['Zero dep up to 7-year-old cars', 'Smartphone self-inspection'], tag: 'Lowest price' },
      { id: 'zuno', plan: 'Comprehensive', f: .9, zd: 5, feats: ['Pay as you drive option', 'Instant claim survey'] },
      { id: 'icicilombard', plan: 'Comprehensive', f: 1.0, zd: 7, feats: ['Large garage network', 'Claims on app'], tag: 'Most chosen' },
      { id: 'bajaj', plan: 'Drive Smart', f: .97, zd: 7, feats: ['Zero dep up to 7 years', 'Spot claim settlement'] },
      { id: 'iffcotokio', plan: 'Comprehensive', f: .95, zd: 5, feats: ['Wide rural network', 'Free towing 50 km'] },
      { id: 'tataaig', plan: 'Auto Secure', f: 1.04, zd: 5, feats: ['Your current insurer', 'Renewal without inspection'] }
    ],
    addons: [
      { id: 'zd', name: 'Zero depreciation', p: 1950, d: 'Full value of replaced parts, no deduction for age. Up to 2 claims a year.', maxAge: 7 },
      { id: 'eng', name: 'Engine protection', p: 690, d: 'Engine and gearbox damage from water or oil leak.' },
      { id: 'rsa', name: 'Roadside assistance', p: 199, d: 'Towing, flat tyre, battery jump-start and fuel delivery, 24x7.' },
      { id: 'cons', name: 'Consumables', p: 420, d: 'Nuts, bolts, oil, coolant and other items used in repair.' },
      { id: 'key', name: 'Key replacement', p: 250, d: 'Lost or stolen keys, including lock change.' },
      { id: 'rti', name: 'Return to invoice', p: 1650, d: 'Full invoice value if the car is stolen or written off.', maxAge: 3 }
    ],
    pa: 331,
    price(o, ins) {
      const v = PROFILE.car; const ageY = monthsSince(v.regDate) / 12;
      const idv = o.idv || idvFor(v);
      const ncb = o.claimed ? 0 : (o.expiredLong ? 0 : v.ncb);
      if (o.plan === 'tp') return { od: 0, ncbAmt: 0, tp: carTP(v.cc), pa: (o.paOut || o.plan === 'od') ? 0 : this.pa, addons: [], idv: 0, ncb: 0 };
      const odRaw = idv * .0142 * ins.f;
      const ncbAmt = odRaw * ncb / 100;
      const addons = (o.addons || []).map(id => this.addons.find(a => a.id === id)).filter(Boolean).map(a => {
        const lim = a.id === 'zd' ? (ins.zd || 7) : a.maxAge; const ok = !lim || ageY < lim;
        return { id: a.id, name: a.name, p: ok ? r1(a.p * (ins.f * .6 + .4)) : 0, na: !ok, why: ok ? '' : `Not offered for a ${Math.floor(ageY)}-year-old car` };
      });
      return { od: r1(odRaw), ncbAmt: r1(ncbAmt), ncb, tp: o.plan === 'od' ? 0 : carTP(v.cc), pa: (o.paOut || o.plan === 'od') ? 0 : this.pa, addons, idv };
    }
  });

  P.bike = Object.assign({}, motorCommon, {
    id: 'bike', cat: 'vehicle', name: 'Bike Insurance', short: 'Bike', icon: 'moped', from: 714,
    tagline: 'Two-wheeler cover in 2 minutes, from ₹714 a year',
    hero: 'Third-party cover is required by law. Comprehensive adds theft, fire, flood and accident damage to your own bike.',
    highlights: [['moped', 'Own damage and third party'], ['wrench', 'Cashless at network garages'], ['percent', 'Keep your no-claim bonus'], ['lightning', 'Policy in 2 minutes']],
    covered: ['Damage to your bike from accident, fire, flood, theft and riots', 'Third-party injury, death and property damage (required by law)', 'Owner-driver personal accident cover of ₹15 lakh'],
    claim: [['Report the claim', 'Call 1800 267 9990 or the insurer and share photos.'], ['Survey', 'Video or garage survey, usually the same day.'], ['Repair', 'Cashless at a network garage, or claim back the bill.']],
    faqs: [['Third-party or comprehensive?', 'Third-party only covers damage you cause to others. If your bike is stolen or damaged, only comprehensive pays.'], ['Can I skip the ₹15 lakh owner-driver cover?', 'Only if you already have a personal accident policy of ₹15 lakh or more. You will be asked to confirm it.']],
    insurers: [
      { id: 'digit', plan: 'Two-wheeler Comprehensive', f: .94, zd: 5, feats: ['Self-inspection on phone', 'Zero dep up to 5 years'], tag: 'Lowest price' },
      { id: 'bajaj', plan: 'Two-wheeler Package', f: 1.0, zd: 5, feats: ['Your current insurer', 'Renewal without inspection'], tag: 'Most chosen' },
      { id: 'icicilombard', plan: 'Two-wheeler Comprehensive', f: 1.03, zd: 5, feats: ['Claims on app', 'Large garage network'] },
      { id: 'iffcotokio', plan: 'Two-wheeler Package', f: .97, zd: 3, feats: ['Free towing', 'Wide network'] }
    ],
    addons: [
      { id: 'zd', name: 'Zero depreciation', p: 296, d: 'Full value of replaced parts, no deduction for age.', maxAge: 5 },
      { id: 'rsa', name: 'Roadside assistance', p: 99, d: 'Towing, puncture help and fuel delivery.' },
      { id: 'eng', name: 'Engine protection', p: 149, d: 'Engine damage from water or oil leak.' },
      { id: 'cons', name: 'Consumables', p: 79, d: 'Oil, nuts, bolts and other repair items.' },
      { id: 'rti', name: 'Return to invoice', p: 210, d: 'Invoice value if the bike is stolen or written off.', maxAge: 3 }
    ],
    pa: 375,
    price(o, ins) {
      const v = PROFILE.bike; const ageY = monthsSince(v.regDate) / 12;
      const idv = o.idv || idvFor(v);
      const ncb = o.claimed ? 0 : (o.expiredLong ? 0 : v.ncb);
      if (o.plan === 'tp') return { od: 0, ncbAmt: 0, tp: bikeTP(v.cc), pa: (o.paOut || o.plan === 'od') ? 0 : this.pa, addons: [], idv: 0, ncb: 0 };
      const odRaw = idv * .0176 * ins.f; const ncbAmt = odRaw * ncb / 100;
      const addons = (o.addons || []).map(id => this.addons.find(a => a.id === id)).filter(Boolean).map(a => {
        const lim = a.id === 'zd' ? (ins.zd || 5) : a.maxAge; const ok = !lim || ageY < lim;
        return { id: a.id, name: a.name, p: ok ? r1(a.p * (ins.f * .6 + .4)) : 0, na: !ok, why: ok ? '' : `Not offered for a ${Math.floor(ageY)}-year-old bike` };
      });
      return { od: r1(odRaw), ncbAmt: r1(ncbAmt), ncb, tp: o.plan === 'od' ? 0 : bikeTP(v.cc), pa: (o.paOut || o.plan === 'od') ? 0 : this.pa, addons, idv };
    }
  });

  P.fraud = {
    id: 'fraud', cat: 'money', name: 'Digital Fraud Protection', short: 'Digital Fraud', icon: 'shield-warning', from: 149, unit: 'year', gst: .18,
    tagline: 'UPI, card and bank fraud, phishing and identity theft',
    hero: 'Get your money back when someone steals it online: UPI fraud, card skimming, phishing links, SIM swap and fake calls.',
    highlights: [['qr-code', 'UPI fraud'], ['credit-card', 'Credit and debit card fraud'], ['identification-card', 'Aadhaar and PAN misuse'], ['phone-x', 'SIM swap and fake calls']],
    covered: ['Unauthorised UPI, wallet and net-banking transactions', 'Card skimming, cloning and online card fraud', 'Phishing and spoofed links, SMS and email', 'Identity theft, including legal costs to clear your name', 'SIM swap fraud', 'Counselling after a fraud'],
    notCovered: ['Money sent where you knowingly approved the payment for a deal that turned out false', 'Losses before the policy started', 'Losses not reported to your bank and the cyber-crime helpline (1930) within 72 hours', 'Fraud by a family member'],
    waiting: [['None', 'cover starts the next day']],
    claim: [['Block and report', 'Call your bank to block the card or account, and report on 1930 or cybercrime.gov.in within 72 hours.'], ['Reach out to us', 'Call 1800 267 9990 or email support@symboinsurance.com. The sooner, the better.'], ['Share documents', 'Bank statement, complaint number, and FIR where needed.'], ['Payout', 'Approved amount to your bank account.']],
    faqs: [['Do I lose cover if I shared my OTP?', 'If a fraudster tricked you into sharing it, most plans still pay. If you willingly approved a payment for something that turned out fake, that is not covered.'], ['Why must I report within 72 hours?', 'Banks can often freeze the money if told quickly. Late reporting is the most common reason fraud claims are refused.']],
    insurers: [
      { id: 'icicilombard', plan: 'Cyber Suraksha', f: 1.0, feats: ['UPI, card and bank fraud', 'Identity theft legal cover'], tag: 'Most chosen' },
      { id: 'bajaj', plan: 'Individual Cyber Safe', f: .97, feats: ['SIM swap cover', 'Counselling cover'], tag: 'Lowest price' },
      { id: 'tataaig', plan: 'Cyber Shield', f: 1.07, feats: ['Social media and email cover', 'Malware cover'] }
    ],
    options: { si: [50000, 100000, 200000], siDefault: 50000 },
    price(o, ins) { const t = { 50000: 149, 100000: 249, 200000: 449 }[o.si] || 149; return r1(t * ins.f); }
  };

  P.valuables = {
    id: 'valuables', cat: 'money', name: 'Valuables Protect', short: 'Valuables', icon: 'device-mobile', from: 1299, unit: 'year', gst: .18,
    tagline: 'Screen, liquid and accidental damage, and theft, for your phone',
    hero: 'Repairs or replacement for your phone. Doorstep pickup in 50+ cities.',
    highlights: [['device-mobile', 'Screen and accidental damage'], ['drop', 'Liquid damage'], ['hand-grabbing', 'Theft cover option'], ['truck', 'Doorstep pickup']],
    covered: ['Cracked screen and accidental damage', 'Liquid damage', 'Theft and robbery (with the theft option)', 'Repair at authorised centres, or replacement if not repairable'],
    notCovered: ['Phones bought more than 180 days ago', 'Damage that existed before the policy', 'Loss (left behind) without theft', 'Cosmetic scratches that do not affect use', 'Manufacturing defects under warranty'],
    waiting: [['None', 'for accidental damage'], ['7 days', 'before a theft claim can be made']],
    claim: [['Report the claim', 'Within 48 hours, in the app or on 1800 267 9990.'], ['Pickup', 'Courier picks up the phone. For theft, share the FIR.'], ['Repair or replace', 'Usually 7 working days. An excess of ₹500 applies per claim.']],
    faqs: [['Why the 180-day limit?', 'Insurers cover phones only while they are newly bought and checked. Your phone is 38 days old, so it qualifies.'], ['How many claims can I make?', 'One claim a year for damage, one for theft.']],
    insurers: [
      { id: 'digit', plan: 'Mobile Protect', f: 1.0, feats: ['Doorstep pickup', 'Authorised service centres'], tag: 'Most chosen' },
      { id: 'zuno', plan: 'Gadget Cover', f: .97, feats: ['Instant claim in app', 'Repair in 7 days'], tag: 'Lowest price' },
      { id: 'bajaj', plan: 'Gadget Secure', f: 1.05, feats: ['Theft and burglary', 'Liquid damage'] }
    ],
    options: { plans: [['screen', 'Screen protect', 1299], ['damage', 'Complete damage', 2999], ['theft', 'Complete damage and theft', 4499]], planDefault: 'damage' },
    price(o, ins) { const t = (this.options.plans.find(p => p[0] === o.tier) || this.options.plans[1])[2]; return r1(t * ins.f); }
  };

  const SOON = [
    { id: 'women', name: 'Women Care', icon: 'gender-female', tagline: 'Cover built around women\'s health, including critical illness and maternity add-ons' },
    { id: 'pet', name: 'Pet Care', icon: 'paw-print', tagline: 'Vet bills, surgery and third-party liability for your dog or cat' }
  ];

  /* ── Suitability fit for the signed-in customer ───────────── */
  function fitFor(id, owned) {
    const pr = PROFILE; const has = k => owned.some(o => o.product === k);
    const health = owned.find(o => o.product === 'health');
    const m = {
      car: { score: 96, why: `Your ${pr.car.model} policy ends on ${fmtDate(pr.car.expiry)}. Renew before then to keep your ${pr.car.ncb}% no-claim bonus.` },
      health: { score: 92, why: `Your employer cover of ${inr(pr.employerCover)} is shared by 3 of you and ends if you change jobs.` },
      fraud: { score: 88, why: `You make about ${pr.upiPerMonth} UPI payments a month. This pays you back for UPI and card fraud.` },
      topup: { score: health ? 86 : 84, why: health ? `Takes your new ${inr(health.si)} family cover to ${inr(health.si * 5)} for a few rupees a day.` : `Raises your ${inr(pr.employerCover)} employer cover to ₹20 lakh. Note: it relies on that cover staying in place.` },
      pa: { score: 80, why: 'Pays a lump sum and weekly income if an accident stops you working. Health cover does not do this.' },
      bike: { score: 78, why: `Your ${pr.bike.model} policy ends on ${fmtDate(pr.bike.expiry)}.` },
      valuables: { score: 74, why: `Your phone is ${Math.round((today - pr.phone.bought) / DAY)} days old, so it can still be covered (limit: 180 days).` },
      vector: { score: health ? 0 : 60, why: health ? '' : 'Mumbai sees the most dengue and malaria cases between June and November.' }
    }[id];
    if (!m) return null;
    if (has(id)) return null;
    return m;
  }
  /* Covers we deliberately leave out, with the reason shown to the customer. */
  function leftOut(owned) {
    const out = [];
    if (owned.some(o => o.product === 'health')) out.push({ id: 'vector', why: 'Vector Borne Cover: your new health plan already pays for dengue and malaria hospital stays.' });
    if (owned.some(o => o.product === 'pa' && o.si >= 1500000)) out.push({ id: 'paod', why: 'Owner-driver accident cover on your vehicle: your accident plan already gives ₹15 lakh or more, so you can opt out of it on motor renewals.' });
    return out;
  }

  /* ── Formatting ───────────────────────────────────────────── */
  function inr(n) {
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(n % 10000000 ? 1 : 0) + ' crore';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(n % 100000 ? 1 : 0).replace(/\.0$/, '') + ' lakh';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }
  const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
  function fmtDate(d) { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }

  window.SS = { INSURERS, PROFILE, CATS, P, SOON, fitFor, leftOut, inr, rs, fmtDate, age, idvFor, monthsSince, today, plus, DAY, carTP, bikeTP };
})();

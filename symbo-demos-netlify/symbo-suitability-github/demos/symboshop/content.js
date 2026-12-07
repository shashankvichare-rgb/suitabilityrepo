/* SymboShop landing-page content: headlines, facts, icons, testimonials, image slots.
   Testimonials are illustrative and the people are fictional. Replace with real ones before any public use. */
(function () {
  const SS = window.SS;
  /* Image slots. A missing file falls back to the illustrated art. */
  /* Add more as photos arrive: topup, vector, pa, car, bike, fraud, valuables (same folder). */
  SS.IMG = { home: 'assets/img/hero-family.jpg', health: 'assets/img/health.jpg', topup: 'assets/img/topup.jpg', vector: 'assets/img/vector.jpg', pa: 'assets/img/accident.jpg', bike: 'assets/img/bike.jpg', fraud: 'assets/img/fraud.jpg', valuables: 'assets/img/phone.jpg', expert: 'assets/img/expert.jpg', claim: 'assets/img/claim.jpg' };
  /* Set this to the retail motor journey URL to send Car and Bike there instead of the built-in quotes. */
  SS.MOTOR_URL = '';
  SS.LABEL = { car: 'Car', bike: 'Bike', health: 'Family health', topup: 'Top-up', pa: 'Accident', vector: 'Dengue & malaria', fraud: 'UPI & card fraud', valuables: 'Phone' };
  SS.GROUPS = [['Your vehicles', ['car', 'bike']], ['Your health', ['health', 'topup', 'pa', 'vector']], ['Your money and devices', ['fraud', 'valuables']]];
  SS.HEAD = {
    health: ['One hospital bill shouldn\'t undo years of saving.', 'A ₹10 lakh family plan, cashless at network hospitals, from about ₹52 a day for 3 of you.'],
    topup: ['Turn ₹3 lakh of cover into ₹20 lakh for the price of a pizza a month.', 'Your employer cover pays first. This pays everything above it.'],
    vector: ['Dengue doesn\'t wait for payday.', 'A fixed cash payout if a mosquito-borne illness puts you in hospital. From ₹129 a year.'],
    pa: ['If an accident stops your income, this keeps it coming.', 'A lump sum for your family and a weekly payout while you recover.'],
    car: ['Renew your Baleno in 2 minutes. Keep your 35% bonus.', 'Same IDV and add-ons across 6 insurers, so the only thing that changes is the price.'],
    bike: ['Your Activa, covered before your coffee gets cold.', 'Third-party cover is the law. Comprehensive also pays when your own bike is stolen or damaged.'],
    fraud: ['One wrong tap can empty an account. Get it back.', 'Cover for UPI, card and bank fraud, fake links and SIM swap. From ₹149 a year.'],
    valuables: ['A cracked screen costs more than a year of cover.', 'Screen, liquid and accidental damage for your phone, with doorstep pickup.']
  };
  SS.FACTS = {
    home: [['39%', 'of India\'s health spending is paid out of people\'s own pockets', 'National Health Accounts 2021-22'], ['1.72 lakh', 'people died on Indian roads in 2023', 'MoRTH, Road Accidents in India 2023'], ['₹22,845 cr', 'lost to cyber fraud in India in 2024', 'Ministry of Home Affairs'], ['2.3 lakh', 'dengue cases reported in India in 2024', 'NCVBDC']],
    health: [['39%', 'of India\'s health spending is paid out of people\'s own pockets', 'National Health Accounts 2021-22'], ['36 months', 'is the longest wait allowed for existing conditions, so the clock is worth starting early', 'IRDAI health regulations, 2024'], ['Your last day', 'at work is also the last day of your employer cover', 'Group policy terms']],
    topup: [['₹3 lakh', 'is your employer cover, shared by 3 of you', 'Your account'], ['All year', 'bills add up towards the deductible, not one bill at a time', 'Super top-up policy wording'], ['36 months', 'longest wait for existing conditions', 'IRDAI health regulations, 2024']],
    vector: [['2.3 lakh', 'dengue cases reported in India in 2024', 'NCVBDC'], ['June to November', 'is when most dengue and malaria cases are reported', 'NCVBDC seasonal data'], ['15 days', 'wait before cover starts, so buy before the rains', 'Policy wording']],
    pa: [['1.72 lakh', 'people died on Indian roads in 2023', 'MoRTH, Road Accidents in India 2023'], ['4.6 lakh', 'people were injured in road accidents in 2023', 'MoRTH, Road Accidents in India 2023'], ['₹0', 'is what health insurance pays for income you lose while recovering', 'Policy wording']],
    car: [['₹2,000', 'fine for driving without insurance, first offence', 'Motor Vehicles Act, section 196'], ['50%', 'is the most no-claim bonus you can build, after 5 claim-free years', 'IRDAI motor tariff'], ['90 days', 'after expiry, your no-claim bonus is gone', 'IRDAI motor tariff']],
    bike: [['₹2,000', 'fine for riding without insurance, first offence', 'Motor Vehicles Act, section 196'], ['₹714', 'third-party rate for a 75 to 150 cc two-wheeler, the same at every insurer', 'IRDAI third-party rates'], ['90 days', 'after expiry, your no-claim bonus is gone', 'IRDAI motor tariff']],
    fraud: [['₹22,845 cr', 'lost to cyber fraud in India in 2024', 'Ministry of Home Affairs'], ['1930', 'is the national cyber-crime helpline. Call it first', 'I4C, Ministry of Home Affairs'], ['72 hours', 'to report a fraud for most policies to pay', 'Policy wording']],
    valuables: [['180 days', 'from purchase is the last day a phone can be insured', 'Policy wording'], ['1 claim', 'a year for damage, 1 for theft', 'Policy wording'], ['₹500', 'is what you pay per claim. The plan pays the rest', 'Policy wording']]
  };
  /* Icons for the "covered" list, in the same order as P[id].covered */
  SS.CI = {
    health: ['bed', 'calendar-plus', 'clock-countdown', 'ambulance', 'heart', 'leaf', 'house-line'], topup: ['stack-plus', 'heartbeat', 'ambulance', 'heart'],
    vector: ['bug-beetle', 'bed', 'test-tube'], pa: ['shield-warning', 'wheelchair', 'hand', 'calendar', 'student'],
    car: ['car-profile', 'users', 'person-simple-run', 'truck'], bike: ['moped', 'users', 'person-simple-run'],
    fraud: ['qr-code', 'credit-card', 'link-break', 'identification-card', 'sim-card', 'chats-circle'], valuables: ['device-mobile', 'drop', 'hand-grabbing', 'wrench']
  };
  SS.CLAIMI = ['megaphone', 'magnifying-glass', 'wrench', 'check-circle'];
  SS.TESTI = [
    { n: 'Meera S.', c: 'Pune', p: 'health', t: 'My father\'s surgery bill was ₹4.6 lakh. The hospital desk dealt with the insurer and I paid ₹11,000 at discharge.' },
    { n: 'Rohit K.', c: 'Bengaluru', p: 'car', t: 'Switched insurers at renewal and kept my 45% bonus. The call with the expert took 6 minutes.' },
    { n: 'Farah A.', c: 'Mumbai', p: 'fraud', t: 'A fake KYC link took ₹38,000 from my account. I reported it the same night and the claim was paid in 9 days.' },
    { n: 'Sandeep T.', c: 'Indore', p: 'topup', t: 'I didn\'t know my office cover would end with my job. The top-up costs less than my phone bill.' },
    { n: 'Anjali P.', c: 'Chennai', p: 'valuables', t: 'Dropped my phone in week 3. Pickup the next morning, back in 5 days with a new screen.' },
    { n: 'Vikram D.', c: 'Jaipur', p: 'pa', t: 'Broke my leg in a bike accident. The weekly payout covered my EMI for the 2 months I was off work.' },
    { n: 'Neha G.', c: 'Thane', p: 'vector', t: 'Dengue put my son in hospital for 4 days in August. The payout came without my sending a single bill.' },
    { n: 'Arun M.', c: 'Kochi', p: 'bike', t: 'Renewed my scooter in 2 minutes on my phone. No inspection, policy on WhatsApp.' }
  ];
  SS.FRAUDS = [
    ['phone-call', 'Fake KYC or bank call', 'A caller says your account will be blocked and asks you to install an app or share an OTP.', 'Banks never ask for an OTP or a screen-share app.'],
    ['link', 'Phishing link', 'An SMS about a parcel, a power bill or a refund leads to a page that copies your bank\'s login.', 'Check the web address before you type a password.'],
    ['qr-code', 'QR and collect request', 'A "buyer" sends a QR code or UPI request and says you must scan it to receive money.', 'You never need to scan or enter a PIN to receive money.'],
    ['credit-card', 'Card skimming', 'A device on an ATM or card machine copies your card. Money leaves days later.', 'Cover the keypad and turn on transaction alerts.'],
    ['sim-card', 'SIM swap', 'A fraudster gets a duplicate SIM in your name and receives your OTPs.', 'If your phone loses signal for hours, call your operator.'],
    ['headset', 'Fake customer care', 'A search result shows a fake helpline number. The "agent" asks for card details to process a refund.', 'Use the number on the back of your card or in the app.']
  ];
})();

/* Packages. Health and motor are retail policies. The rest are group plans: Vivant holds the master
   policy with the insurer, the customer joins as a member and gets a Certificate of Insurance.
   Symbo is the insurance broker. Each plan bundles value-added services from Vivant. */
(function () {
  const SS = window.SS, P = SS.P;
  const doc = ['stethoscope', 'Doctor on call', 'Unlimited tele-consults with a GP, 24x7'];
  const G = {
    topup: { name: 'Super Top-up Plan', short: 'Super Top-up', ins: 'care', f: .94, tiers: [1000000, 2000000, 5000000], vas: [doc, ['pill', 'Pharmacy savings', 'Up to 15% off at partner pharmacies'], ['flask', 'Lab tests at home', 'Discounted tests with home collection']] },
    vector: { name: 'Vector Care Plan', short: 'Vector Care', ins: 'digit', f: 1, tiers: [25000, 50000, 100000], vas: [doc, ['flask', 'Tests at home', 'Dengue and malaria tests with home collection']] },
    pa: { name: 'Accident Shield Plan', short: 'Accident Shield', ins: 'tataaig', f: 1, tiers: [500000, 1000000, 2500000], vas: [doc, ['ambulance', 'Ambulance assist', 'We book the nearest ambulance for you']] },
    fraud: { name: 'Fraud Shield Plan', short: 'Fraud Shield', ins: 'icicilombard', f: 1, tiers: [50000, 100000, 200000], vas: [['headset', 'Fraud response desk', 'Help blocking cards and filing on 1930'], ['fingerprint', 'ID theft assist', 'Help restoring documents and accounts']] },
    valuables: { name: 'Phone Protect Plan', short: 'Phone Protect', ins: 'digit', f: 1, tiers: ['screen', 'damage', 'theft'], vas: [['truck', 'Doorstep pickup and drop', 'Free in 50+ cities'], ['cloud-arrow-up', 'Data backup help', 'Guided backup before repair']] }
  };
  Object.keys(G).forEach(id => { const g = G[id], p = P[id]; p.group = true; p.name = g.name; p.short = g.short; p.gst = .18; p.tiers = g.tiers; p.vas = g.vas; p.insurers = [{ id: g.ins, plan: g.name, f: g.f, feats: [] }]; });
  SS.MPH = 'Vivant';
  SS.FLOAT = {
    home: [['shield-check', 'Covers picked for you'], ['clock-countdown', 'Policy in 2 minutes']], health: [['hospital', 'Cashless hospitals'], ['users-three', '₹10 lakh for 3']],
    topup: [['stack-plus', '₹3 lakh to ₹20 lakh'], ['stethoscope', 'Doctor on call included']], vector: [['bug-beetle', '8 illnesses covered'], ['money', 'Up to ₹1 lakh payout']],
    pa: [['shield-check', 'Up to ₹25 lakh cover'], ['calendar', 'Weekly income payout']], car: [['percent', '35% bonus kept'], ['wrench', 'Cashless garages']], bike: [['lightning', '2-minute renewal'], ['percent', '20% bonus kept']],
    fraud: [['qr-code', 'UPI fraud covered'], ['headset', 'Fraud response desk']], valuables: [['device-mobile', 'Screen and liquid damage'], ['truck', 'Doorstep pickup']]
  };
})();
/* BluSmart ride booking with Ride Protect placed in the journey. All riders, drivers, rides and policy numbers are fictional. */
(function () {
  const app = document.getElementById('app'), rail = document.getElementById('rail');
  const PHONE = '1800 267 9990';
  const RIDER = { name: 'Arjun', full: 'Arjun Mehta', mobile: '98765 43210', email: 'arjun.mehta@example.com' };
  const TRIP = { from: 'Sarojini Nagar Market', fromSub: 'Sarojini Nagar, New Delhi', to: 'IGI Airport T3, Departures', toSub: 'Gate 4, Terminal 3', km: 14.9, min: 32, flight: 'AI 865 · DEL to BOM · 6:10 PM', coupon: 'DELAIRPORT150' };
  const CARS = [{ id: 'sedan', name: 'Electric Sedan', sub: 'Tata Xpres-T EV · 4 seats', img: 'assets/car-sedan.png', fare: 368, was: 517 }, { id: 'suv', name: 'Premium SUV', sub: 'MG ZS EV · 4 seats, extra boot', img: 'assets/car-suv.png', fare: 512, was: 689 }];
  const DRIVER = { name: 'Rakesh Kumar', rating: 4.9, rides: '2,310 rides', car: 'Tata Xpres-T EV · White', plate: 'DL 1R AE 4417', pin: '4821' };
  const PLANS = {
    airport: { name: 'Airport Ride Protect', tag: 'Letting you focus on the journey ahead', price: 29, unit: 'per ride', window: 'From pickup until your flight departs, same day',
      covers: [['person-simple-throw', 'Accidental death', '₹5,00,000'], ['wheelchair', 'Accidental disability (permanent or partial)', 'Up to ₹5,00,000'], ['first-aid-kit', 'Emergency in-patient medical expense', '₹50,000'], ['bed', 'Daily hospital cash allowance', '₹1,000 a day']],
      trip: [['airplane-takeoff', 'Flight missed (domestic)', 'Up to ₹5,000'], ['suitcase-rolling', 'Baggage loss in the cab', 'Up to ₹10,000'], ['clock-countdown', 'Flight delay over 4 hours', '₹1,000'], ['airplane-tilt', 'Flight cancellation', 'Up to ₹3,000'], ['hand-coins', 'Emergency allowance', '₹2,000']] },
    daily: { name: 'Daily Ride Protect', tag: 'Keeps your travels safe and secure', price: 15, unit: 'per ride', window: 'From pickup to drop',
      covers: [['person-simple-throw', 'Accidental death', '₹2,00,000'], ['wheelchair', 'Accidental disability (permanent or partial)', 'Up to ₹2,00,000'], ['first-aid-kit', 'Emergency in-patient medical expense', '₹25,000'], ['bed', 'Daily hospital cash allowance', '₹500 a day'], ['stethoscope', 'OPD treatment after an accident', '₹2,000']], trip: [] }
  };
  const FAQ = [['When does the cover start and end?', 'It starts when the driver starts your ride with your PIN. Daily Ride Protect ends at drop; Airport Ride Protect stays on until your flight departs the same day.'], ['Do I need to fill any forms?', 'No. Your name and mobile from your BluSmart account are used. Add a nominee any time from the certificate.'], ['How do I claim?', 'Tap Report an incident on the ride, or call ' + PHONE + '. Share your ride ID and documents; the insurer settles the claim to your bank account.'], ['Can I cancel it?', 'Yes, before the ride starts, for a full refund. If the ride is cancelled, the amount is refunded automatically.'], ['Who is the insurer?', 'Go Digit General Insurance. BluSmart riders join a group policy; Symbo is the insurance broker.']];

  /* ── state ── */
  const LS = { get(k, d) { try { const v = sessionStorage.getItem('blu.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { sessionStorage.setItem('blu.' + k, JSON.stringify(v)); } catch (e) { } } };
  const S = Object.assign({ car: 'sedan', protect: null, consent: false, rides: [], step: 0, claim: null, rating: 0 }, LS.get('s', {}));
  const save = () => LS.set('s', S);
  const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* The story runs at 3:40 PM for a 6:10 PM flight, whatever the real clock says. */
  const now = new Date(); now.setHours(15, 40, 0, 0);
  const hm = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const car = () => CARS.find(c => c.id === S.car);
  const plan = () => S.protect ? PLANS[S.protect] : null;

  /* ── shared bits ── */
  const sb = (w) => `<div class="sb ${w ? 'w' : ''}"><span>${hm(now)}</span><span class="ic"><i class="ph-fill ph-cell-signal-full"></i><i class="ph-bold ph-wifi-high"></i><i class="ph-fill ph-battery-high"></i></span></div>`;
  const top = (t, back) => `<div class="top"><button class="back" data-go="${back || 'back'}" aria-label="Back"><i class="ph-bold ph-arrow-left"></i></button><h2>${t}</h2></div>`;
  const bnav = on => `<nav class="bn">${[['home', 'house', 'Home'], ['rides', 'car-profile', 'My Rides'], ['recurring', 'calendar-check', 'Recurring'], ['co2', 'leaf', 'CO₂ Tracker']].map(b => `<button class="${on === b[0] ? 'on' : ''}" data-go="${b[0] === 'home' ? 'home' : b[0] === 'rides' ? 'rides' : 'none'}"><i class="ph${on === b[0] ? '-fill' : ''} ph-${b[1]}"></i>${b[2]}</button>`).join('')}</nav>`;

  function mapSvg(moving) {
    const roads = ['M-20 60 C 80 70 160 40 420 90', 'M-20 190 C 120 170 240 210 420 180', 'M60 -10 C 70 100 40 220 90 360', 'M250 -10 C 230 120 290 230 260 360', 'M-20 300 C 140 280 260 310 420 270', 'M140 -10 C 170 140 150 250 200 360', 'M330 -10 C 350 100 320 200 360 360'];
    const minor = ['M-20 120 L 420 140', 'M-20 245 L 420 230', 'M30 -10 L 20 360', 'M190 -10 L 210 360', 'M300 -10 L 290 360', 'M-20 30 L 420 20'];
    const route = 'M108 262 C 140 220 170 214 200 190 S 250 120 300 92';
    return `<svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="390" height="330" fill="#eef0f3"/>
      <path d="M-10 320 C 60 280 90 300 120 340" fill="#cfe8d4"/><ellipse cx="330" cy="250" rx="46" ry="30" fill="#d6ecd9"/><ellipse cx="70" cy="110" rx="34" ry="22" fill="#d6ecd9"/>
      <path d="M380 -10 C 360 80 390 160 370 340" stroke="#bfdcf2" stroke-width="12" fill="none"/>
      ${minor.map(d => `<path d="${d}" stroke="#fff" stroke-width="4" fill="none"/>`).join('')}
      ${roads.map(d => `<path d="${d}" stroke="#fff" stroke-width="9" fill="none"/><path d="${d}" stroke="#e3e6ec" stroke-width="1" fill="none"/>`).join('')}
      <g font-family="Poppins" font-size="10" fill="#7d8597"><text x="44" y="40">Naraina</text><text x="290" y="48">Delhi</text><text x="210" y="300">Mahipalpur</text><text x="20" y="214">Palam</text></g>
      <g font-family="Poppins" font-size="9" font-weight="600"><rect x="226" y="148" width="34" height="15" rx="3" fill="#f6d35b"/><text x="232" y="159" fill="#5b4a00">148A</text><rect x="74" y="160" width="22" height="15" rx="3" fill="#f6d35b"/><text x="81" y="171" fill="#5b4a00">48</text></g>
      <path d="${route}" stroke="#0a46fa" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="300" cy="92" r="9" fill="#1fae8f" stroke="#fff" stroke-width="3"/>
      <g transform="translate(96 236)"><path d="M12 0 C 5 0 0 5 0 12 C 0 21 12 32 12 32 C 12 32 24 21 24 12 C 24 5 19 0 12 0Z" fill="#e5383b"/><circle cx="12" cy="12" r="5" fill="#fff"/></g>
      ${moving ? `<g><circle r="13" fill="#0a46fa" opacity=".18"><animateMotion dur="14s" repeatCount="indefinite" path="M300 92 C 250 120 250 160 200 190 S 140 220 108 262"/></circle><circle r="7" fill="#0a46fa" stroke="#fff" stroke-width="2.5"><animateMotion dur="14s" repeatCount="indefinite" path="M300 92 C 250 120 250 160 200 190 S 140 220 108 262"/></circle></g>` : ''}
    </svg>`;
  }
  const mapBlock = (o) => `<div class="map" style="height:${o.h || 330}px">${mapSvg(o.moving)}${o.back ? `<button class="back" data-go="${o.back}" aria-label="Back"><i class="ph-bold ph-arrow-left"></i></button>` : ''}
    <span class="pin" style="left:196px;top:${(o.h || 330) * .2}px"><i class="ph-fill ph-circle" style="color:#1fae8f;font-size:9px"></i>${TRIP.from.split(' Market')[0]}</span>
    <span class="pin" style="left:34px;top:${(o.h || 330) * .6}px"><i class="ph-fill ph-airplane" style="color:#e5383b"></i>T3: Departures</span>${o.extra || ''}</div>`;

  /* ── screens ── */
  const V = {};
  V.splash = () => { setTimeout(() => { if (cur() === 'splash') go('login'); }, 1600); return `<div class="view"><div class="splash"><img src="assets/logo-word.png" alt="BluSmart"><p>India's all-electric ride-hailing</p><div class="dots"><i></i><i></i><i></i></div></div></div>`; };
  V.login = () => `<div class="view">${sb()}<div class="scroll lg pad">
      <div class="co2"><b>33000+ tonnes CO₂</b><span>Saved till May'24</span></div>
      <h1>Join The<em>Electric Revolution!</em></h1>
      <p class="usp">Zero Cancellation | Transparent Fare | <b>Ride Protection</b></p>
      <div class="promo"><img class="car" src="assets/cars.png" alt=""><div class="ticket"><small>Get Exclusive</small><b>30% OFF</b><span>Valid for first 15 days</span></div></div>
      <div class="phone"><div class="f"><span>🇮🇳</span><b style="font-weight:500">+91</b><input value="${RIDER.mobile}" inputmode="numeric" aria-label="Mobile number"></div><button class="go" data-go="otp" aria-label="Continue"><i class="ph-bold ph-arrow-right"></i></button></div>
      <p class="fine">By continuing, you agree that you have read and accepted our <a>Terms of Use</a> and <a>Privacy Policy</a></p>
    </div></div>`;
  V.otp = () => `<div class="view">${sb()}${top('Verify your number', 'login')}<div class="scroll pad">
      <p style="color:var(--mut);font-size:13.5px">Enter the 6-digit code sent to +91 ${RIDER.mobile}</p>
      <div class="otp">${'123456'.split('').map(d => `<input value="${d}" maxlength="1" inputmode="numeric" aria-label="OTP digit">`).join('')}</div>
      <p class="fine" style="margin-bottom:24px">Didn't get it? <a>Resend in 0:24</a></p>
      <button class="btn" data-go="onboard">Verify and continue</button></div></div>`;
  const OB = [
    { icon: ['lightning', 'leaf', 'car-profile'], h: 'All-electric rides, zero cancellations', li: [['check-circle', 'Every ride is 100% electric.'], ['check-circle', 'Your driver never cancels on you.'], ['check-circle', 'Transparent fares, no surge.']] },
    { icon: ['calendar-check', 'clock', 'airplane'], h: 'Schedule ahead, never miss a flight', li: [['check-circle', 'Book city, rental and airport rides up to 7 days ahead.'], ['check-circle', 'Live tracking for you and your family.'], ['check-circle', 'Dedicated pickup zones at IGI T1, T2 and T3.']] },
    { icon: ['steering-wheel', 'hand-heart', 'users'], h: 'We go the extra mile for your Safety', li: [['check-circle', 'Dependable drivers who open the door for you.'], ['check-circle', 'Industry-leading sanitization and hygiene procedures.'], ['check-circle', 'SOS and live trip sharing on every ride.'], ['shield-check', 'Get <b>Ride Protection</b> for every ride you book.', 1]] }
  ];
  V.onboard = () => { const i = S.ob || 0, o = OB[i]; return `<div class="view">${sb()}<div class="ob"><div class="art"><img class="cars" src="assets/cars.png" alt="">${o.icon.map((ic, k) => `<span class="bub" style="left:${[34, 158, 282][k]}px;top:${[44, 14, 56][k]}px"><i class="ph-duotone ph-${ic}"></i></span>`).join('')}</div>
      <div class="tx"><h2>${o.h}</h2><ul>${o.li.map(l => `<li class="${l[2] ? 'hl' : ''}"><i class="ph-fill ph-${l[0]}"></i><span>${l[1]}</span></li>`).join('')}</ul>${i === 2 ? '<p style="margin-top:16px"><a class="lnk" data-go="protect/daily">See what Ride Protection covers</a></p>' : ''}</div>
      <div class="nav"><div class="pg">${OB.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="lnk" data-act="obnext">${i < 2 ? 'Next' : 'Get started'}</button></div></div></div>`; };
  V.home = () => `<div class="view">${sb(1).replace('class="sb w"', 'class="sb w" style="background:#0a46fa"')}<div class="scroll">
      <div class="hh"><small>Good Afternoon <i class="ph-fill ph-sun" style="color:#ffd54a"></i></small><h1>${RIDER.name}</h1></div>
      <div class="svc"><button data-go="where/city"><img src="assets/car-sedan.png" alt=""><span>City Rides</span></button><button data-go="where/city"><img src="assets/car-sedan.png" alt=""><span>Rentals</span></button><button class="air" data-go="where/airport"><span class="tag">Protected</span><img src="assets/car-suv.png" alt=""><span>Airport Rides</span></button></div>
      <button class="elite" data-go="elite"><span class="b">B</span><span>Blu Elite · Monthly Ride Protect included</span><i class="ph-bold ph-caret-double-right"></i></button>
      <button class="rp" data-go="protect/daily"><div class="t"><small>New on BluSmart</small><b>BluSmart Ride Protect<br>from ₹15 a ride</b><span class="k">Know More</span></div><img src="assets/car-suv.png" alt=""></button>
      <button class="welcome" data-go="where/airport" style="width:calc(100% - 36px)"><b>Flying out today?</b><span>Airport Ride Protect covers a missed flight if your ride runs late, plus baggage and accidents.</span><span class="chip b" style="margin-top:8px">Book an airport ride <i class="ph-bold ph-arrow-right"></i></span></button>
      <h3 class="sec">Travel Smart with BluSmart!</h3>
      <div class="hrow"><button class="tile" data-go="where/city" style="background:linear-gradient(135deg,#123a8f,#2f6bff)"><b>Schedule<br>City Rides</b><small>Up to 7 days ahead</small><img src="assets/car-sedan.png" alt=""></button><button class="tile" data-go="where/airport" style="background:linear-gradient(135deg,#0b1f6b,#1d47b8)"><b>Airport<br>Rides</b><small>With Airport Ride Protect</small><img src="assets/car-suv.png" alt=""></button><button class="tile" data-go="where/city" style="background:linear-gradient(135deg,#1c6b5d,#1fae8f)"><b>Schedule<br>Rentals</b><small>2 to 12 hours</small><img src="assets/car-sedan.png" alt=""></button></div>
      <div style="height:16px"></div></div>${bnav('home')}</div>`;

  V.protect = (kind) => { const p = PLANS[kind] || PLANS.daily; const air = kind === 'airport';
    return `<div class="view">${sb(1).replace('class="sb w"', 'class="sb w" style="background:#0a46fa"')}<div class="scroll">
      <div class="ph-hero"><button class="x" data-go="back" aria-label="Back"><i class="ph-bold ph-arrow-left"></i></button><img class="wm" src="assets/logo-word.png" alt="BluSmart"><img class="cars" src="assets/cars.png" alt=""><h1>${p.name}</h1><p>${p.tag}</p></div>
      <div class="pp-price"><div><b>${rs(p.price)} <small>${p.unit}</small></b><div style="font-size:11.5px;color:var(--mut)">${p.window}</div></div><div class="by">Insured by<img src="assets/digit.png" alt="Go Digit General Insurance"></div></div>
      <h3 class="ph-sec">Covers Unforeseen Accidents</h3>
      <div class="covg">${p.covers.map(c => `<div class="cov"><span class="i"><i class="ph-fill ph-${c[0]}"></i></span><span>${c[1]}</span><b>${c[2]}</b></div>`).join('')}</div>
      ${air ? `<h3 class="air-h">Covers your Airport Trip from:</h3><div class="air-l">${p.trip.map(t => `<div><i class="ph-fill ph-${t[0]}"></i><span>${t[1]}<br><b style="color:var(--blu);font-size:12px">${t[2]}</b></span></div>`).join('')}</div>` : `<div style="text-align:center;margin-top:18px"><button class="chip b" data-go="protect/airport">Flying? See Airport Ride Protect <i class="ph-bold ph-arrow-right"></i></button></div>`}
      <h3 class="ph-sec">How it works</h3>
      <div class="how">${[['Add it while booking', 'One tap on the fare screen. Nothing is added unless you choose it.'], ['Protected from pickup', 'Cover starts when your ride starts with your PIN.'], ['Claim from the ride', 'Report an incident in the app or call ' + PHONE + '.']].map((h, i) => `<div><span class="n">${i + 1}</span><span><b style="color:var(--ink)">${h[0]}.</b> ${h[1]}</span></div>`).join('')}</div>
      <details class="faq"><summary>Read FAQs <i class="ph-bold ph-caret-down"></i></summary>${FAQ.map(f => `<div class="q"><b>${f[0]}</b><p>${f[1]}</p></div>`).join('')}</details>
      <p class="legal">Insurance is the subject matter of solicitation. ${p.name} is a group insurance cover underwritten by Go Digit General Insurance Ltd for BluSmart riders. Symbo is the insurance broker. Read the policy wording before you buy.</p>
    </div><div class="bar"><button class="btn" data-go="where/${air ? 'airport' : 'city'}">Book a ride with ${p.name}</button></div></div>`; };

  V.where = (mode) => { S.mode = mode || 'airport'; save(); const air = S.mode === 'airport';
    return `<div class="view">${sb()}${top(air ? 'Airport ride' : 'City ride', 'home')}<div class="scroll wt">
      <div class="tabs">${[['city', 'City'], ['airport', 'Airport'], ['rental', 'Rental']].map(t => `<button class="${(S.mode === t[0]) ? 'on' : ''}" data-go="where/${t[0] === 'rental' ? 'city' : t[0]}">${t[1]}</button>`).join('')}</div>
      <div class="bx"><div class="vl"></div><div class="ln"><span class="d" style="background:#1fae8f"></span><div><b>${TRIP.from}</b><span>${TRIP.fromSub}</span></div></div><div class="ln"><span class="d" style="background:#e5383b"></span><div><b>${air ? TRIP.to : 'Cyber Hub, DLF Phase 2'}</b><span>${air ? TRIP.toSub : 'Gurugram, Haryana'}</span></div><i class="ph-bold ph-arrows-down-up" style="margin-left:auto;color:var(--mut)"></i></div></div>
      <div class="when"><button class="on"><b>Now</b>Pickup in 6 min</button><button><b>Schedule</b>Up to 7 days ahead</button></div>
      ${air ? `<div class="flight"><i class="ph-duotone ph-airplane-takeoff"></i><span><b>${TRIP.flight}</b><br>Added from your trips. Reach T3 by 4:40 PM.</span></div>` : ''}
      <h3 style="font-size:13px;color:var(--mut);margin:18px 0 4px;font-weight:600">SAVED PLACES</h3>
      ${[['house', 'Home', 'Sarojini Nagar, New Delhi'], ['briefcase', 'Work', 'Cyber Hub, Gurugram'], ['airplane', 'IGI Airport T3', 'Departures, Gate 4']].map(p => `<button class="pl" data-go="ride"><span class="ic"><i class="ph ph-${p[0]}"></i></span><span><b>${p[1]}</b><span>${p[2]}</span></span></button>`).join('')}
    </div><div class="bar"><button class="btn" data-go="ride">Find rides</button></div></div>`; };

  V.ride = () => { const air = S.mode !== 'city';
    return `<div class="view">${sb()}${mapBlock({ h: 280, back: 'back' })}<div class="scroll">
      <div class="veh">${CARS.map(c => `<button class="vc ${S.car === c.id ? 'on' : ''}" data-act="car" data-v="${c.id}"><img src="${c.img}" alt=""><span class="t"><b>${c.name}</b><span>${c.sub}</span></span><span class="p"><b>${rs(c.fare)}</b><s>${rs(c.was)}</s></span></button>`).join('')}</div>
      <div class="hint" style="margin:2px 18px 0"><i class="ph-fill ph-shield-check" style="font-size:18px"></i><span>${air ? 'Airport Ride Protect available on this ride from ₹29' : 'Daily Ride Protect available on this ride from ₹15'}</span></div>
    </div><div class="bar"><button class="btn" data-go="confirm">Continue with ${car().name}</button></div></div>`; };

  V.confirm = () => { const c = car(), air = S.mode !== 'city', p = plan(), on = !!p; const k = air ? 'airport' : 'daily'; const P0 = PLANS[k];
    const total = c.fare + (on ? p.price : 0);
    return `<div class="view">${sb()}${mapBlock({ h: 300, back: 'ride', extra: on ? '' : `<button class="nudge" data-act="sheet"><span class="ic"><i class="ph-fill ph-shield-check"></i></span><span>Worry-free ride with ${P0.name}</span><i class="ph-bold ph-caret-right"></i></button>` })}
      <div class="info"><span>${air ? 'Your driver drops you at Gate 4, T3 Departures. Reach the airport by 4:40 PM for your 6:10 PM flight.' : 'A PIN is generated on ride confirmation. Share it with your driver to start the ride.'}</span><i class="ph ph-arrow-circle-right"></i></div>
      <div class="scroll">
        <div class="fare"><b>${rs(c.fare)}.0</b><s>${rs(c.was)}.0</s> <i class="ph ph-info" style="color:var(--blu)"></i><div class="km"><i class="ph-fill ph-map-pin"></i>${TRIP.km} km · ${TRIP.min} min</div></div>
        <div class="opts">
          <button class="opt"><i class="ph ph-calendar-blank"></i><span class="t"><b>Now</b></span><i class="ph ph-caret-down cv"></i></button>
          <button class="opt"><i class="ph ph-tag"></i><span class="t"><b style="color:var(--blu);font-weight:600">${TRIP.coupon}</b></span><i class="ph ph-caret-down cv"></i></button>
          <button class="opt wide"><img src="assets/logo-icon.png" alt="" style="width:22px;border-radius:5px"><span class="t"><b>Blu Wallet ₹0.0</b></span><i class="ph ph-caret-down cv"></i></button>
          <button class="opt pr ${on ? 'on' : ''}" data-act="sheet">${on ? '<i class="ph-fill ph-shield-check" style="color:var(--blu)"></i>' : '<span class="rd"></span>'}<span class="t"><b>${P0.name}</b><span>${on ? 'Activated · ' + rs(p.price) : 'At just ' + rs(P0.price) + ' only'}</span></span><i class="ph ph-caret-down cv"></i></button>
        </div>
        <p class="charge">Your wallet will be charged after completing the ride</p>
        ${on ? `<div class="hint"><i class="ph-fill ph-check-circle" style="font-size:18px"></i><span>Protected from pickup${air ? ' until your flight departs' : ' to drop'}. Total ${rs(total)}.</span></div>` : ''}
      </div>
      <div class="bar"><button class="btn" data-act="book">Confirm${on ? ' · ' + rs(total) : ''}</button></div>
      ${S.sheet ? sheet() : ''}</div>`; };

  function sheet() { const air = S.mode !== 'city'; const k = air ? 'airport' : 'daily'; const p = PLANS[k]; const added = S.protect === k;
    return `<div class="scrim" data-act="close-sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-label="${p.name}">
      <div class="hd"><div class="sh-top"><span class="ic"><i class="ph-fill ph-shield-check"></i></span><div><b>${p.name}</b><span>For this ride · ${p.window.toLowerCase()}</span></div><button class="x" data-act="close-sheet" aria-label="Close"><i class="ph-bold ph-x"></i></button></div>
      <div class="sh-price"><b>${rs(p.price)}</b><span>${p.unit}, incl. GST · added to your ride fare</span></div></div>
      <div class="bd"><div class="covl">${p.covers.concat(p.trip.slice(0, 3)).map(c => `<div><i class="ph-duotone ph-${c[0]}"></i><span>${c[1]}</span><b>${c[2]}</b></div>`).join('')}</div>
        <div class="mini"><button data-go="protect/${k}"><i class="ph-bold ph-info"></i>Full details and FAQs</button><button data-act="notcov"><i class="ph-bold ph-prohibit"></i>What's not covered</button></div>
        <div class="ins"><img src="assets/digit.png" alt="Go Digit General Insurance"><span>Group cover for BluSmart riders, insured by Go Digit General Insurance. Broker: Symbo.</span></div>
        ${S.nc ? `<div style="margin-top:10px;font-size:12px;color:var(--ink-2);background:var(--bg);border-radius:10px;padding:10px 12px"><b>Not covered:</b> injuries outside the ride window, self-inflicted injury, riding under the influence, pre-existing illness, war and nuclear risks${air ? ', a flight missed for reasons other than a delay or breakdown of this ride' : ''}.</div>` : ''}
      </div>
      <div class="ft">${added ? `<button class="btn gh" data-act="remove">Remove ${p.name}</button>` : `<label class="cons ${S.consent ? 'on' : ''}"><input type="checkbox" data-act="consent" ${S.consent ? 'checked' : ''}><span>I want ${p.name} for this ride. I have read what is covered and not covered, and agree to share my name and mobile with the insurer.</span></label>
        <div class="row2"><button class="btn lt" data-act="close-sheet">Not now</button><button class="btn" data-act="add" ${S.consent ? '' : 'disabled'}>Add for ${rs(p.price)}</button></div>`}</div>
    </div></div>`; }

  V.search = () => { setTimeout(() => { if (cur() === 'search') go('trip'); }, 2600); const p = plan();
    return `<div class="view">${sb()}<div class="srch"><div class="pulse"><i class="ph-duotone ph-car-profile"></i></div><h2 style="font-size:19px">Finding your BluSmart</h2><p style="color:var(--mut);font-size:13px">Matching you with the nearest ${car().name.toLowerCase()}. Zero cancellations, guaranteed.</p>${p ? `<span class="protb"><i class="ph-fill ph-shield-check"></i>${p.name} added</span>` : ''}</div></div>`; };

  V.trip = () => { const p = plan(); const st = S.tripState || 'arriving';
    const prog = st === 'arriving' ? 12 : st === 'ontrip' ? 55 : 100;
    return `<div class="view">${sb()}${mapBlock({ h: 300, moving: true, back: 'home' })}
      <div class="scroll">
        <div class="drv"><div class="r1"><span class="av"><i class="ph-fill ph-user"></i></span><div><b>${DRIVER.name}</b><span><i class="ph-fill ph-star" style="color:#f5b400"></i> ${DRIVER.rating} · ${DRIVER.rides}</span></div><div class="plate"><b>${DRIVER.plate}</b><span>${DRIVER.car}</span></div></div>
          ${st === 'arriving' ? `<div class="pinbox"><span>Arriving in <b style="font-size:14px;letter-spacing:0">6 min</b>. Share PIN to start</span><b>${DRIVER.pin}</b></div>` : `<div class="pinbox" style="background:var(--teal-soft)"><span style="color:#0d7a62"><b style="font-size:14px;letter-spacing:0;color:#0d7a62">On the way to T3</b> · reach by 4:18 PM</span><i class="ph-fill ph-navigation-arrow" style="color:#0d7a62;font-size:22px"></i></div>`}
          <div class="acts"><button><i class="ph ph-phone"></i>Call</button><button><i class="ph ph-share-network"></i>Share trip</button><button data-go="claim"><i class="ph ph-first-aid"></i>Report</button><button class="sos"><i class="ph-fill ph-siren"></i>SOS</button></div></div>
        <div class="prog"><i style="width:${prog}%"></i></div><div class="eta"><span>${TRIP.from.split(' Market')[0]}</span><span>T3 Departures</span></div>
        ${p ? `<div class="pcard"><div class="h"><i class="ph-fill ph-shield-check"></i><div><b>${p.name} ${st === 'arriving' ? 'starts at pickup' : 'is active'}</b><span>${st === 'arriving' ? 'Cover begins when the driver starts your ride.' : 'Since ' + hm(new Date(now.getTime() + 6 * 6e4)) + ' · ' + p.window.toLowerCase()}</span></div><em class="chip ${st === 'arriving' ? 'a' : 'g'}">${st === 'arriving' ? 'Ready' : 'Active'}</em></div>
          <div class="ln"><button class="lnk" data-go="cert">View certificate</button><button class="lnk" data-go="claim">Report an incident</button></div></div>` : `<div class="pcard" style="border-color:var(--line)"><div class="h"><i class="ph-duotone ph-shield" style="color:var(--mut)"></i><div><b>This ride isn't protected</b><span>${st === 'arriving' ? 'You can still add it before the ride starts.' : 'Protection can only be added before the ride starts.'}</span></div>${st === 'arriving' ? `<button class="chip b" data-act="addlate" style="margin-left:auto">Add ₹${PLANS[S.mode !== 'city' ? 'airport' : 'daily'].price}</button>` : ''}</div></div>`}
        <div style="height:12px"></div>
      </div>
      <div class="bar">${st === 'arriving' ? `<button class="btn" data-act="start">Driver has started the ride</button>` : `<button class="btn" data-act="arrive">Arrive at T3 Departures</button>`}</div></div>`; };

  V.done = () => { const c = car(), p = plan(); const r = S.rides[0];
    return `<div class="view">${sb()}<div class="scroll dn">
      <div class="tk"><i class="ph-bold ph-check"></i></div><h2>You've reached T3 Departures</h2><p class="sub">${TRIP.km} km · 29 min · ${DRIVER.car.split(' · ')[0]}</p>
      <div class="bill"><div><span>Ride fare</span><span>${rs(c.was)}</span></div><div><span>${TRIP.coupon}</span><span class="g">− ${rs(c.was - c.fare)}</span></div>${p ? `<div><span>${p.name} (incl. GST)</span><span>${rs(p.price)}</span></div>` : ''}<div><span>Paid from Blu Wallet</span><span>${rs(c.fare + (p ? p.price : 0))}</span></div></div>
      ${p ? `<div class="pcard" style="margin:14px 0 0"><div class="h"><i class="ph-fill ph-shield-check"></i><div><b>${p.name} stays on till your flight</b><span>Certificate ${r ? r.cert : ''} sent to ${RIDER.email}</span></div></div><div class="ln"><button class="lnk" data-go="cert">View certificate</button><button class="lnk" data-go="claim">Missed your flight? Claim</button></div></div>` : ''}
      <p style="text-align:center;font-weight:600;margin-top:18px">Rate ${DRIVER.name.split(' ')[0]}</p>
      <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-act="rate" data-v="${n}" aria-label="${n} stars"><i class="ph${n <= (S.rating || 0) ? '-fill' : ''} ph-star"></i></button>`).join('')}</div>
      <button class="up" data-go="elite"><span class="b">B</span><span><b>Ride daily? Get Monthly Ride Protect free</b><span>Included with Blu Elite. Every ride protected for 30 days.</span></span><i class="ph-bold ph-caret-right"></i></button>
      <div style="height:16px"></div></div>
      <div class="bar"><div class="row2"><button class="btn lt" data-go="rides">My Rides</button><button class="btn" data-act="newride">Book another ride</button></div></div></div>`; };

  V.cert = () => { const p = plan() || PLANS.airport; const r = S.rides[0] || { cert: 'BLU/ARP/26/0048213', id: 'BLU2612170417' };
    const start = new Date(now.getTime() + 6 * 6e4);
    return `<div class="view">${sb()}${top('Certificate of Insurance', 'back')}<div class="scroll">
      <div class="cert"><div class="ch"><small>Group personal accident and trip cover</small><b>${p.name}</b><span class="st">Active</span></div>
        <div class="cb">${[['Certificate no.', r.cert], ['Insured', RIDER.full + ' · +91 ' + RIDER.mobile], ['Ride ID', r.id + ' · ' + DRIVER.plate], ['Trip', TRIP.from.split(' Market')[0] + ' to IGI T3'], ['Cover from', hm(start) + ', ' + start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })], ['Cover till', p === PLANS.airport ? 'Flight departure, 6:10 PM same day' : 'Drop'], ['Premium paid', rs(p.price) + ' (incl. GST)'], ['Nominee', 'Legal heir · add nominee']].map(k => `<div class="kv"><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}
          <h4>Sum insured</h4>${p.covers.concat(p.trip).map(c => `<div class="kv"><span>${c[1]}</span><b>${c[2]}</b></div>`).join('')}
          <h4>Policy</h4>${[['Insurer', 'Go Digit General Insurance Ltd'], ['Master policyholder', 'BluSmart Mobility Pvt Ltd'], ['Master policy no.', 'D' + '1092847-26-GPA'], ['Insurance broker', 'Symbo India Insurance Broking Pvt Ltd'], ['Claims', PHONE + ' · in-app Report']].map(k => `<div class="kv"><span>${k[0]}</span><b>${k[1]}</b></div>`).join('')}
          <p style="font-size:10.5px;color:var(--mut);margin-top:12px">This certificate confirms your membership of the group policy for the ride above. Read it with the policy wording. Insurance is the subject matter of solicitation.</p></div>
        <div class="lg2"><span>Insured by</span><img src="assets/digit.png" alt="Go Digit"><span>Broker: Symbo</span></div></div>
      <div class="pad" style="margin-bottom:18px"><button class="btn gh" data-act="toast" data-v="Certificate saved to your phone"><i class="ph-bold ph-download-simple"></i>Download PDF</button></div>
    </div></div>`; };

  V.claim = () => { const p = plan() || PLANS.airport; const done = S.claim;
    if (done) return `<div class="view">${sb()}${top('Claim reported', 'back')}<div class="scroll dn"><div class="tk"><i class="ph-bold ph-check"></i></div><h2>We've got it, ${RIDER.name}</h2><p class="sub">Claim ref ${done.ref} · ${done.type}</p>
      <div class="bill">${[['Ride', (S.rides[0] || {}).id || 'BLU2612170417'], ['Cover', p.name], ['Insurer', 'Go Digit General Insurance'], ['Next step', 'A claims executive calls you within 4 hours']].map(k => `<div><span>${k[0]}</span><span style="font-weight:600">${k[1]}</span></div>`).join('')}</div>
      <div class="callbx"><i class="ph-fill ph-headset"></i><span>Need help now? Call <b>${PHONE}</b>, 24x7 claims support.</span></div>
      <div style="height:16px"></div></div><div class="bar"><button class="btn" data-go="home">Back to home</button></div></div>`;
    const types = ['Missed flight', 'Accident or injury', 'Baggage lost in cab', 'Flight delayed'];
    return `<div class="view">${sb()}${top('Report an incident', 'back')}<div class="scroll pad">
      <div class="pcard" style="margin:0"><div class="h"><i class="ph-fill ph-shield-check"></i><div><b>${p.name}</b><span>Ride ${(S.rides[0] || {}).id || 'BLU2612170417'} · ${DRIVER.plate}</span></div></div></div>
      <div class="field"><label>What happened?</label><div class="seg">${types.map(t => `<button class="${(S.ctype || types[0]) === t ? 'on' : ''}" data-act="ctype" data-v="${t}">${t}</button>`).join('')}</div></div>
      <div class="field"><label>Tell us briefly</label><textarea>Heavy traffic at Mahipalpur flyover after a breakdown ahead; reached T3 at 5:52 PM and check-in had closed.</textarea></div>
      <div class="upl"><i class="ph-duotone ph-upload-simple"></i><span><b>Add documents</b><br><span style="font-size:12px;color:var(--mut)">Boarding pass, airline no-show letter, new ticket</span></span></div>
      <div class="callbx"><i class="ph-fill ph-headset"></i><span>Prefer to talk? Call <b>${PHONE}</b>, 24x7.</span></div><div style="height:12px"></div>
    </div><div class="bar"><button class="btn" data-act="claim">Submit claim</button></div></div>`; };

  V.rides = () => `<div class="view">${sb()}<div class="top"><h2 style="font-size:20px">My Rides</h2></div><div class="scroll">
      ${S.rides.length ? S.rides.map(r => `<div class="rd"><div class="a"><span>${r.when}</span><span>${r.id}</span></div><div class="b">${r.route}</div><div class="c"><span class="chip ${r.protect ? 'g' : 'a'}">${r.protect ? '<i class="ph-fill ph-shield-check"></i>' + r.protect : 'Not protected'}</span><span style="font-size:13px;font-weight:600;margin-left:auto">${rs(r.total)}</span></div>${r.protect ? '<div style="margin-top:8px;display:flex;gap:14px"><button class="lnk" data-go="cert">Certificate</button><button class="lnk" data-go="claim">Report an incident</button></div>' : ''}</div>`).join('') : `<p style="text-align:center;color:var(--mut);margin-top:40px">No rides yet</p>`}
      <div class="rd" style="opacity:.75"><div class="a"><span>12 Dec, 9:10 AM</span><span>BLU2612120931</span></div><div class="b">Home to Cyber Hub, Gurugram</div><div class="c"><span class="chip a">Not protected</span><span style="font-size:13px;font-weight:600;margin-left:auto">₹412</span></div></div>
    </div>${bnav('rides')}</div>`;

  V.elite = () => `<div class="view el">${sb(1)}<div class="scroll"><div class="top" style="padding-top:0"><button class="back" data-go="back" style="background:rgba(255,255,255,.1);color:#fff;box-shadow:none" aria-label="Back"><i class="ph-bold ph-arrow-left"></i></button></div>
      <div class="lgo">B</div><h1>Blu Elite</h1>
      <div class="tri"><div><i class="ph-duotone ph-arrows-clockwise"></i>Recurring Rides</div><div><i class="ph-duotone ph-clock"></i>Extra Waiting Time</div><div><i class="ph-duotone ph-suitcase"></i>Intercity Rides</div></div>
      <h3>Extra benefits you'll love</h3>
      <div class="bf"><i class="ph-duotone ph-receipt"></i><div><b>Manage your invoices</b><span>Filter, sort and download your invoices with ease</span></div></div>
      <div class="bf"><i class="ph-duotone ph-currency-inr"></i><div><b>On Time Guarantee</b><span>If we arrive 10 mins later than the scheduled time, we gratify you for the delay</span></div></div>
      <div class="bf hl"><i class="ph-fill ph-shield-check" style="color:var(--gold)"></i><div><b>Monthly Ride Protect, complimentary</b><span>Every BluSmart ride protected for 30 days: accidental death and disability ₹2 lakh, hospital expenses ₹25,000, OPD ₹2,000. Insured by Go Digit.</span></div></div>
      <div style="height:14px"></div></div>
    <div class="bar"><button class="btn gold" data-act="toast" data-v="Blu Elite added. Monthly Ride Protect starts today.">Buy Blu Elite · ₹299/month</button></div></div>`;

  /* ── router ── */
  const cur = () => (location.hash.replace(/^#\/?/, '') || 'splash').split('/')[0];
  function go(r) { if (r === 'back') { history.back(); return; } if (r === 'none') { toast('Coming soon'); return; } location.hash = '#/' + r; }
  function render() {
    const parts = (location.hash.replace(/^#\/?/, '') || 'splash').split('/');
    const fn = V[parts[0]] || V.home;
    app.innerHTML = fn(parts[1]); drawRail(parts[0], parts[1]);
    const sc = app.querySelector('.scroll'); if (sc) sc.scrollTop = 0;
  }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `<i class="ph-fill ph-check-circle"></i>${esc(t)}`; app.appendChild(d); setTimeout(() => d.remove(), 2600); }

  const STEPS = [['Sign in', [['splash', 'device-mobile', 'App open'], ['login', 'sign-in', 'Sign in'], ['onboard', 'cards', 'Onboarding']]], ['Awareness', [['home', 'house', 'Home'], ['protect/daily', 'shield-check', 'Daily Ride Protect'], ['protect/airport', 'airplane-tilt', 'Airport Ride Protect']]], ['Book with protection', [['where/airport', 'map-pin', 'Where to'], ['ride', 'car-profile', 'Choose ride'], ['confirm', 'shield-plus', 'Fare and protection']]], ['Ride', [['trip', 'navigation-arrow', 'Driver and trip'], ['done', 'flag-checkered', 'Arrival']]], ['After the ride', [['cert', 'certificate', 'Certificate'], ['claim', 'first-aid', 'Report and claim'], ['rides', 'list', 'My Rides'], ['elite', 'crown-simple', 'Blu Elite: monthly cover']]]];
  function drawRail(r, a) { const k = a ? r + '/' + a : r; rail.innerHTML = `<div class="rl"><img src="assets/logo-word.png" alt="BluSmart"><span>Ride Protect</span></div>` + STEPS.map(s => `<div class="rh">${s[0]}</div>` + s[1].map(x => `<button class="${(x[0] === k || x[0] === r) ? 'on' : ''}" data-go="${x[0]}"><i class="ph-duotone ph-${x[1]}"></i>${x[2]}</button>`).join('')).join(''); }

  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); let a = e.target.closest('[data-act]');
    if (a && a.dataset.act === 'close-sheet-bg' && e.target !== a) a = null;
    if (a && a.dataset.act === 'consent') { S.consent = a.checked; save(); render(); return; }
    if (a) {
      const k = a.dataset.act; e.preventDefault();
      if (k === 'obnext') { S.ob = (S.ob || 0) + 1; if (S.ob > 2) { S.ob = 0; save(); go('home'); return; } save(); render(); return; }
      if (k === 'car') { S.car = a.dataset.v; save(); render(); return; }
      if (k === 'sheet') { S.sheet = true; S.nc = false; save(); render(); return; }
      if (k === 'close-sheet' || k === 'close-sheet-bg') { S.sheet = false; save(); render(); return; }
      if (k === 'notcov') { S.nc = !S.nc; save(); render(); return; }
      if (k === 'add') { S.protect = S.mode !== 'city' ? 'airport' : 'daily'; S.sheet = false;
        if (S.tripState === 'arriving' && S.rides[0]) { const r = S.rides[0], p = PLANS[S.protect]; r.protect = p.name; r.total = car().fare + p.price; r.cert = 'BLU/' + (S.protect === 'airport' ? 'ARP' : 'DRP') + '/26/' + String(Math.floor(Math.random() * 9e6 + 1e6)); save(); go('trip'); setTimeout(() => toast(p.name + ' added to this ride'), 50); return; }
        save(); render(); toast(PLANS[S.protect].name + ' added to this ride'); return; }
      if (k === 'remove') { S.protect = null; S.consent = false; S.sheet = false; save(); render(); return; }
      if (k === 'book') { S.tripState = 'arriving'; S.sheet = false; const p = plan(); S.rides.unshift({ id: 'BLU2612' + String(Math.floor(Math.random() * 9e5 + 1e5)), when: 'Today, ' + hm(now), route: TRIP.from.split(' Market')[0] + ' to IGI T3', protect: p ? p.name : null, total: car().fare + (p ? p.price : 0), cert: p ? 'BLU/' + (S.protect === 'airport' ? 'ARP' : 'DRP') + '/26/' + String(Math.floor(Math.random() * 9e6 + 1e6)) : null }); save(); go('search'); return; }
      if (k === 'addlate') { S.sheet = true; save(); go('confirm'); return; }
      if (k === 'start') { S.tripState = 'ontrip'; save(); render(); toast(plan() ? plan().name + ' is now active' : 'Ride started'); return; }
      if (k === 'arrive') { S.tripState = 'done'; save(); go('done'); return; }
      if (k === 'rate') { S.rating = Number(a.dataset.v); save(); render(); return; }
      if (k === 'ctype') { S.ctype = a.dataset.v; save(); render(); return; }
      if (k === 'claim') { S.claim = { ref: 'CLM' + String(Math.floor(Math.random() * 9e6 + 1e6)), type: S.ctype || 'Missed flight' }; save(); render(); return; }
      if (k === 'newride') { S.protect = null; S.consent = false; S.claim = null; S.tripState = null; S.rating = 0; save(); go('where/airport'); return; }
      if (k === 'toast') { toast(a.dataset.v); return; }
    }
    if (g) { e.preventDefault(); if (g.dataset.go === 'onboard') S.ob = 0; go(g.dataset.go); }
  });
  addEventListener('hashchange', () => { if (cur() !== 'confirm') { S.sheet = false; save(); } render(); });
  render();
})();

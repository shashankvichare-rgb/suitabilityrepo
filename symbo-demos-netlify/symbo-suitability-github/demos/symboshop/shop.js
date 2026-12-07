/* SymboShop: storefront, quotes, checkout, payment, policy copy and cross-sell. */
(function () {
  const { INSURERS, PROFILE, CATS, P, SOON, fitFor, leftOut, inr, rs, fmtDate, age, idvFor, monthsSince, today, plus, DAY } = window.SS;
  const PHONE = '1800 267 9990', TEL = 'tel:18002679990';
  const app = document.getElementById('app');
  const ORDER = ['car', 'health', 'fraud', 'topup', 'pa', 'bike', 'valuables', 'vector'];
  const T1 = ['linear-gradient(135deg,#e3f8ee,#c9f1dd)', '#006d41'], T2 = ['linear-gradient(135deg,#f1f2ee,#e1e4dd)', '#141414'], T3 = ['linear-gradient(135deg,#fff6d6,#ffeda9)', '#715b00'];
  const ART = { health: T1, topup: T1, vector: T1, pa: T1, car: T2, bike: T2, fraud: T3, valuables: T3 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const coarse = matchMedia('(pointer:coarse)').matches;

  /* ── State ─────────────────────────────── */
  const LS = { get(k, d) { try { const v = localStorage.getItem('symboshop.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('symboshop.' + k, JSON.stringify(v)); } catch (e) { } } };
  const SSn = { get(k, d) { try { const v = sessionStorage.getItem('symboshop.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { sessionStorage.setItem('symboshop.' + k, JSON.stringify(v)); } catch (e) { } } };
  const S = { kyc: LS.get('kyc', false), policies: LS.get('policies', []), email: LS.get('email', PROFILE.email), opts: SSn.get('opts', {}), co: SSn.get('co', null), sort: 'price', cmp: [], open: {}, cat: 'all', ui: {} };
  const save = () => { LS.set('policies', S.policies); LS.set('email', S.email); SSn.set('opts', S.opts); SSn.set('co', S.co); };

  /* ── Pricing helpers ───────────────────── */
  const myAge = age(PROFILE.dob);
  function defaults(pid) {
    const p = P[pid];
    switch (pid) {
      case 'health': return { spouse: true, kids: 1, si: p.options.siDefault, ped: false };
      case 'topup': return { spouse: true, kids: 1, si: p.options.siDefault, ded: p.options.dedDefault, ped: false };
      case 'vector': return { si: 25000, members: 1 };
      case 'pa': return { si: 1000000, occ: 'desk' };
      case 'fraud': return { si: 50000 };
      case 'valuables': return { tier: 'damage' };
      case 'car': return { plan: 'comp', idv: idvFor(PROFILE.car), addons: ['zd', 'rsa'], claimed: false, status: 'active', paOut: false };
      case 'bike': return { plan: 'comp', idv: idvFor(PROFILE.bike), addons: ['rsa'], claimed: false, status: 'active', paOut: false };
    }
    return {};
  }
  const opts = pid => S.opts[pid] || (S.opts[pid] = defaults(pid));
  const veh = pid => pid === 'car' ? PROFILE.car : PROFILE.bike;
  const vAge = pid => monthsSince(veh(pid).regDate) / 12;
  const tpActive = pid => vAge(pid) < (pid === 'car' ? 3 : 5);
  const ownsPA15 = () => S.policies.some(x => x.product === 'pa' && x.si >= 1500000);

  function quote(pid, insId, o) {
    const p = P[pid]; const ins = p.insurers.find(i => i.id === insId); o = o || opts(pid);
    if (p.cat === 'vehicle') {
      const r = p.price(Object.assign({}, o, { expiredLong: o.status === 'lapsed90' }), ins);
      const ad = r.addons.reduce((s, a) => s + a.p, 0);
      const base = r.od - r.ncbAmt + ad + r.tp + r.pa; const gst = Math.round(base * .18);
      const lines = [];
      if (o.plan !== 'tp') { lines.push(['Own damage (IDV ' + rs(r.idv) + ')', r.od]); if (r.ncbAmt) lines.push(['No-claim bonus (' + r.ncb + '%)', -r.ncbAmt, 'neg']); }
      r.addons.forEach(a => lines.push([a.name + (a.na ? ' · ' + a.why : ''), a.p, a.na ? 'na' : '']));
      if (o.plan !== 'od') lines.push(['Third-party (rate set by IRDAI)', r.tp]);
      if (r.pa) lines.push(['Owner-driver accident cover, ₹15 lakh', r.pa]);
      lines.push(['GST (18%)', gst]);
      const na = r.addons.filter(a => a.na);
      return { total: base + gst, base, gst, lines, idv: r.idv, ncb: r.ncb, na };
    }
    const total = p.price(Object.assign({}, o, { eldest: myAge }), ins);
    const base = p.gst ? Math.round(total / (1 + p.gst)) : total; const gst = total - base;
    const vas = p.group ? Math.round(base * .2) : 0;
    return { total, base, gst, lines: (p.group ? [['Insurance premium', base - vas], ['Value-added services', vas]] : [['Premium', base]]).concat([p.gst ? ['GST (18%)', gst] : ['GST', 'Nil · exempt']]), na: [] };
  }
  /* Plans that include everything the customer picked rank first; a cheaper plan that drops an add-on never sits on top. */
  function quotes(pid) {
    const l = P[pid].insurers.map(i => ({ ins: i, q: quote(pid, i.id), tag: i.tag === 'Most chosen' ? 'Most chosen' : '' }));
    const gap = x => x.q.na.length > 0 ? 1 : 0;
    const best = l.filter(x => !gap(x)).sort((a, b) => a.q.total - b.q.total)[0];
    if (best) best.tag = l.some(gap) ? 'Best price with your add-ons' : 'Lowest price';
    return l.sort((a, b) => S.sort === 'price' ? gap(a) - gap(b) || a.q.total - b.q.total : (b.ins.tag === 'Most chosen') - (a.ins.tag === 'Most chosen') || a.q.total - b.q.total);
  }
  const cheapest = pid => Math.min.apply(null, P[pid].insurers.map(i => quote(pid, i.id, defaults(pid)).total));
  const MINO = { health: { spouse: false, kids: 0, si: 500000 }, topup: { spouse: false, kids: 0, si: 500000, ded: 300000 }, vector: { si: 25000, members: 1 }, pa: { si: 200000, occ: 'desk' }, fraud: { si: 50000 }, valuables: { tier: 'screen' } };
  const fromPrice = pid => P[pid].cat === 'vehicle' ? P[pid].from : Math.min.apply(null, P[pid].insurers.map(i => quote(pid, i.id, MINO[pid]).total));
  const recIns = pid => P[pid].insurers.find(i => i.tag === 'Most chosen') || P[pid].insurers[0];

  function membersLabel(o) { const a = ['You']; if (o.spouse) a.push('spouse'); if (o.kids) a.push(o.kids + (o.kids > 1 ? ' children' : ' child')); return a.join(', ').replace(/, ([^,]*)$/, ' and $1'); }
  function summaryKV(pid, o, q) {
    const p = P[pid];
    switch (pid) {
      case 'health': return [['Members', membersLabel(o)], ['Sum insured', inr(o.si) + ' (floater)'], ['Eldest member', myAge + ' years'], ['Policy period', '1 year']];
      case 'topup': return [['Members', membersLabel(o)], ['Sum insured', inr(o.si)], ['Deductible', inr(o.ded) + ' a year'], ['Policy period', '1 year']];
      case 'vector': return [['Members', o.members + (o.members > 1 ? ' people' : ' person')], ['Payout', inr(o.si)], ['Policy period', '1 year']];
      case 'pa': return [['Insured', PROFILE.first + ' ' + PROFILE.last], ['Sum insured', inr(o.si)], ['Occupation', p.options.occ.find(x => x[0] === o.occ)[1]], ['Policy period', '1 year']];
      case 'fraud': return [['Insured', PROFILE.first + ' ' + PROFILE.last], ['Cover', inr(o.si) + ' a year'], ['Policy period', '1 year']];
      case 'valuables': return [['Device', PROFILE.phone.model], ['Device value', rs(PROFILE.phone.value)], ['Plan', p.options.plans.find(x => x[0] === o.tier)[1]], ['Policy period', '1 year']];
      default: {
        const v = veh(pid); const kv = [['Vehicle', v.make + ' ' + v.model + ' · ' + v.reg], ['Plan', { comp: 'Comprehensive', tp: 'Third-party only', od: 'Own damage only' }[o.plan]]];
        if (o.plan !== 'tp') { kv.push(['IDV', rs(q ? q.idv : o.idv)]); kv.push(['No-claim bonus', (q ? q.ncb : 0) + '%']); }
        const ad = (o.addons || []).map(id => p.addons.find(a => a.id === id)).filter(Boolean).map(a => a.name);
        if (o.plan !== 'tp') kv.push(['Add-ons', ad.length ? ad.join(', ') : 'None']);
        return kv;
      }
    }
  }
  function startDate(pid, o) {
    if (P[pid].cat === 'vehicle') { if (o.status === 'active') return new Date(veh(pid).expiry.getTime() + DAY); return plus(1); }
    return plus(1);
  }
  const siOf = (pid, o) => pid === 'car' || pid === 'bike' ? (o.plan === 'tp' ? 0 : o.idv) : pid === 'valuables' ? PROFILE.phone.value : o.si;

  if (S.co && (S.co.payState === 'wait' || S.co.payState === 'proc')) S.co.payState = null;

  /* ── Shell ─────────────────────────────── */
  const X = window.SS;
  function logos(p, n) {
    const l = p.insurers.slice(0, n || 3).map(i => `<span class="lg"><img src="${INSURERS[i.id].logo}" alt="${esc(INSURERS[i.id].short)}"></span>`).join('');
    const more = p.insurers.length - (n || 3); return `<div class="logos">${l}${more > 0 ? `<span class="more">+${more}</span>` : ''}</div>`;
  }
  const art = (pid, size) => `<i class="ph-duotone ph-${P[pid].icon}" style="color:${ART[pid][1]}${size ? ';font-size:' + size : ''}"></i>`;
  const callBtn = (cls, label, ctx) => `<button class="btn ${cls || 'btn-call'}" data-act="call" data-ctx="${esc(ctx || '')}"><i class="ph-bold ph-phone-call"></i><span>${label || 'Talk to an expert'}</span></button>`;
  const cbBtn = (cls, ctx) => `<button class="btn ${cls || 'btn-s'}" data-act="callback" data-ctx="${esc(ctx || '')}"><i class="ph-bold ph-clock-countdown"></i><span>Request a callback</span></button>`;
  const quoteHref = pid => (P[pid].cat === 'vehicle' && X.MOTOR_URL) ? X.MOTOR_URL : '#/q/' + pid;
  /* photo slot: shows the photo if the file exists, else the illustrated art */
  const photo = (key, pid, cls) => `<div class="photo ${cls || ''} ${X.IMG[key] ? '' : 'noimg'}">${X.IMG[key] ? `<img src="${X.IMG[key]}" alt="" onerror="this.parentNode.classList.add('noimg');this.remove()">` : ''}${pid ? `<span class="fallback" style="background:${ART[pid][0]}">${art(pid)}</span>` : ''}</div>`;

  function header(active) {
    const n = S.policies.length;
    return `<div class="topbar"><div class="wrap"><div class="tb-l"><i class="ph-fill ph-headset"></i>Questions? Talk to a Symbo expert on <a href="${TEL}" data-act="call" data-ctx="Top bar">${PHONE}</a> · Mon to Sat, 9 AM to 6 PM</div><div class="tb-r"><a href="#/account">Track a claim</a><a href="#/account">Renewals</a></div></div></div>
    <header class="hdr"><div class="wrap">
      <a class="brand" href="#/"><img src="/access/symbo-mark.png" alt=""><span>Symbo<b>Shop</b></span></a>
      <nav class="nav">${CATS.slice(0, 3).map(c => `<a href="#/c/${c.id}" class="${active === c.id ? 'on' : ''}">${c.name}</a>`).join('')}<a href="#/c/all" class="${active === 'all' ? 'on' : ''}">All covers</a></nav>
      <div class="hdr-r">${callBtn('btn-call btn-sm', 'Talk to an expert', 'Header')}
        <a class="icon-btn" href="#/account" title="My policies"><i class="ph ph-shield-check"></i>${n ? `<span class="dot">${n}</span>` : ''}</a>
        <a class="who" href="#/account"><span class="av">${PROFILE.first[0]}${PROFILE.last[0]}</span><span class="nm">${PROFILE.first}</span></a></div>
    </div></header>`;
  }
  function footer() {
    return `<footer class="foot"><div class="bar"></div><div class="wrap"><div class="cols">
      <div><a class="brand" href="#/"><img src="/access/symbo-mark.png" alt=""><span>Symbo<b>Shop</b></span></a><p style="margin:12px 0 0;max-width:320px">Insurance from leading insurers, matched to what you already have. Bought in minutes, supported for the life of the policy.</p><p style="margin:14px 0 0;color:#fff;font-family:var(--fd);font-size:18px">${PHONE}</p><p style="margin:2px 0 0">support@symboinsurance.com</p></div>
      <div><h5>Health</h5>${['health', 'topup', 'pa', 'vector'].map(id => `<a href="#/p/${id}">${P[id].name}</a>`).join('')}</div>
      <div><h5>Vehicles</h5><a href="#/p/car">Car Insurance</a><a href="#/p/bike">Bike Insurance</a><h5 style="margin-top:18px">Money and devices</h5><a href="#/p/fraud">Digital Fraud Protection</a><a href="#/p/valuables">Valuables Protect</a></div>
      <div><h5>Help</h5><a href="#/account">My policies</a><a href="#/account">File a claim</a><a href="#" data-act="callback" data-ctx="Footer">Request a callback</a><a href="https://bimabharosa.irdai.gov.in" target="_blank" rel="noopener">Grievances: Bima Bharosa</a></div>
    </div><div class="legal">${LEGAL}</div></div></footer>
    <button class="fab noprint" data-act="call" data-ctx="Floating button"><span class="ring"><i class="ph-fill ph-phone-call"></i></span><span class="lbl">Talk to an expert<small>${PHONE}</small></span></button>`;
  }
  const LEGAL = 'Insurance is the subject matter of solicitation. Products are offered and underwritten by the insurers named on each plan; Symbo is the distribution and technology partner. Read the policy wording and the list of what is not covered before you buy. Premiums shown include applicable taxes unless stated. Your data is used only to quote, issue and service your policy, with your consent.';
  function tabbar(tab) {
    const n = S.policies.length;
    const t = (id, href, icon, label, extra) => `<a href="${href}" class="${tab === id ? 'on' : ''}" ${extra || ''}><i class="ph${tab === id ? '-fill' : ''} ph-${icon}"></i>${label}</a>`;
    return `<nav class="tabbar noprint">${t('home', '#/', 'house', 'Home')}${t('explore', '#/c/all', 'squares-four', 'Covers')}<a href="${TEL}" data-act="call" data-ctx="Tab bar" class="mid"><span><i class="ph-fill ph-phone-call"></i></span>Expert</a>${t('pol', '#/account', 'shield-check', 'Policies' + (n ? `<em>${n}</em>` : ''))}${t('help', '#/help', 'lifebuoy', 'Help')}</nav>`;
  }
  function page(active, body, opt) {
    opt = opt || {};
    const h = location.hash.replace(/^#\/?/, '').split('/'); const r = h[0], a = h[1];
    const title = r === 'p' && P[a] ? P[a].name : r === 'q' && P[a] ? P[a].short + (P[a].group ? ' plans' : ' quotes') : r === 'buy' ? 'Checkout' : '';
    const tab = !r || r === 'recs' ? 'home' : r === 'c' ? 'explore' : r === 'account' || r === 'done' ? 'pol' : r === 'help' ? 'help' : '';
    app.className = title ? 'has-mbar' : '';
    document.body.classList.toggle('has-cta', !!(title && opt.cta));
    document.body.classList.toggle('has-tabs', !title);
    const mbar = title ? `<div class="mbar noprint"><button class="icon-btn" data-x="back" aria-label="Back"><i class="ph-bold ph-arrow-left"></i></button><b>${title}</b><button class="icon-btn" data-act="call" data-ctx="App bar · ${esc(title)}" aria-label="Call an expert"><i class="ph-fill ph-phone-call" style="color:var(--g-dark)"></i></button></div>` : '';
    app.innerHTML = header(active) + mbar + `<main>${body}</main>` + footer() + (title ? (opt.cta || '') : tabbar(tab));
  }

  /* ── Home ──────────────────────────────── */
  function recList(n, owned) {
    return ORDER.map(id => ({ id, f: fitFor(id, owned || S.policies) })).filter(x => x.f && x.f.score).sort((a, b) => b.f.score - a.f.score).slice(0, n);
  }
  const daysTo = d => Math.round((new Date(d) - today) / DAY);
  function tile(pid) {
    const own = S.policies.find(x => x.product === pid);
    const tag = own ? ['Active', ''] : pid === 'car' ? ['Due in ' + daysTo(PROFILE.car.expiry) + 'd', 'c'] : pid === 'health' ? ['Popular', 'y'] : pid === 'bike' ? ['Due in ' + daysTo(PROFILE.bike.expiry) + 'd', 'b'] : null;
    return `<a class="tile" href="#/p/${pid}">${tag ? `<span class="tg chip ${tag[1]}">${tag[0]}</span>` : ''}<span class="ti" style="background:${ART[pid][0]}">${art(pid)}</span><span>${X.LABEL[pid]}</span><small>from ${rs(fromPrice(pid))}</small></a>`;
  }
  function pcard(pid, badge) {
    const p = P[pid];
    return `<a class="pcard fade" href="#/p/${pid}"><div class="art" style="background:${ART[pid][0]}">${badge ? `<span class="badge chip w">${badge}</span>` : ''}${art(pid)}</div>
      <div class="body"><h3>${p.name}</h3><p class="tl">${p.tagline}</p><ul>${p.highlights.slice(0, 3).map(h => `<li><i class="ph-duotone ph-${h[0]}"></i>${h[1]}</li>`).join('')}</ul>
      <div class="pf"><div class="from">From<b>${rs(fromPrice(pid))}<small>/${p.unit}</small></b></div>${logos(p, 3)}</div></div></a>`;
  }
  const facts = key => `<div class="rail c${Math.min(4, X.FACTS[key].length)}">${X.FACTS[key].map(f => `<div class="fact"><b>${f[0]}</b><p>${f[1]}</p><span class="src">${f[2]}</span></div>`).join('')}</div>`;
  function testis(pid) {
    const l = pid ? X.TESTI.filter(t => t.p === pid).concat(X.TESTI.filter(t => t.p !== pid && P[t.p].cat === P[pid].cat)).slice(0, 3) : X.TESTI.slice(0, 6);
    return `<div class="rail c3">${l.map(t => `<div class="testi"><div class="stars">${'<i class="ph-fill ph-star"></i>'.repeat(5)}</div><p>“${t.t}”</p><div class="who2"><span class="av">${t.n[0]}</span><div><b>${t.n}</b><span>${t.c} · ${P[t.p].name}</span></div></div></div>`).join('')}</div>`;
  }
  function faq(items) { return `<div class="faq">${items.map(f => `<details><summary>${f[0]}<i class="ph-bold ph-plus"></i></summary><p>${f[1]}</p></details>`).join('')}</div>`; }
  function attention() {
    const a = []; const own = k => S.policies.some(x => x.product === k); const pr = PROFILE;
    if (!own('car')) a.push(['car', 'c', pr.car.model + ' policy ends in ' + daysTo(pr.car.expiry) + ' days', 'Renew now and keep your ' + pr.car.ncb + '% bonus', 'Renew', quoteHref('car')]);
    if (!own('health')) a.push(['health', 'y', 'Your family shares ' + inr(pr.employerCover) + ' of cover', 'It ends if you change jobs', 'See plans', '#/p/health']);
    if (!own('valuables')) a.push(['valuables', 'b', (180 - Math.round((today - pr.phone.bought) / DAY)) + ' days left to insure your phone', 'Phones can be covered for 180 days after purchase', 'Cover it', '#/p/valuables']);
    if (!own('bike')) a.push(['bike', 'b', pr.bike.model + ' policy ends in ' + daysTo(pr.bike.expiry) + ' days', 'Renew in 2 minutes', 'Renew', quoteHref('bike')]);
    return a.length ? `<div class="rail sm c${Math.min(4, a.length)}">${a.map(x => `<a class="act" href="${x[5]}"><span class="ic" style="background:${ART[x[0]][0]}">${art(x[0])}</span><span class="tx"><b>${x[2]}</b><span>${x[3]}</span></span><span class="chip ${x[1]}">${x[4]}</span></a>`).join('')}</div>` : '';
  }
  function shot(key, pid, cls) {
    const src = X.IMG[key]; const fl = X.FLOAT[key] || [];
    return `<div class="shot ${cls || ''} ${src ? '' : 'noimg'}">${src ? `<img src="${src}" alt="">` : `<span class="fb">${pid ? art(pid) : ''}</span>`}${fl.map((f, i) => `<span class="fl f${i}"><i class="ph-fill ph-${f[0]}"></i>${f[1]}</span>`).join('')}</div>`;
  }
  function expertBand(h, sub, ctx, first) {
    return `<div class="expert"><img class="xp" src="${X.IMG.expert}" alt=""><div><h3>${h}</h3><p>${sub}</p><span class="num">${PHONE}</span></div><div class="acts">${first || ''}${callBtn(first ? 'btn-s btn-lg' : 'btn-p btn-lg', 'Call now', ctx)}${first ? '' : cbBtn('btn-s btn-lg', ctx)}</div></div>`;
  }
  function home() {
    const recs = recList(4); const att = attention();
    page('', `
    <section class="dhero"><div class="wrap">
      <div><span class="hi">Hi ${PROFILE.first} <i class="ph-fill ph-hand-waving" style="color:#fdd340"></i></span>
        <h1>Cover for what <em>you can't replace.</em></h1>
        <p class="sub">Leading insurers, side by side. You only pay for what adds protection.</p>
        <div class="hero-cta"><a class="btn btn-p btn-lg" href="#recs">See covers picked for you</a>${callBtn('btn-s btn-lg', 'Talk to an expert', 'Home hero')}</div>
        <div class="trust2"><span><i class="ph-fill ph-seal-check"></i><b>7M+</b> policies a month</span><span><i class="ph-fill ph-buildings"></i><b>20+</b> insurers</span><span><i class="ph-fill ph-lifebuoy"></i><b>30K+</b> claims a month</span></div>
      </div>${shot('home')}
    </div><div class="gbar"></div></section>

    <section class="sec tight"><div class="wrap">
      <div class="sec-h sm"><h2>What do you want to protect?</h2><a class="more" href="#/c/all">All covers <i class="ph-bold ph-arrow-right"></i></a></div>
      <div class="groups">${X.GROUPS.map(g => `<div class="grp"><span class="gl">${g[0]}</span><div class="tiles">${g[1].map(tile).join('')}</div></div>`).join('')}</div>
      <div class="soonrow">${SOON.map(s => `<button data-act="notify" data-name="${esc(s.name)}"><i class="ph-duotone ph-${s.icon}"></i>${s.name}<span class="chip y">Soon</span></button>`).join('')}</div>
    </div></section>

    ${att ? `<section class="sec tight"><div class="wrap"><div class="sec-h sm"><h2>Needs your attention</h2></div>${att}</div></section>` : ''}

    <section class="sec sec-alt" id="recs"><div class="wrap">
      <div class="sec-h sm"><h2>Picked for you</h2><button class="ibtn" data-x="whyrec" aria-label="How we pick"><i class="ph-bold ph-info"></i></button></div>
      <div class="rail c2">${recs.map(r => `<div class="rec"><span class="ic" style="background:${ART[r.id][0]}">${art(r.id)}</span><div class="tx"><h4>${P[r.id].name}</h4><p>${r.f.why}</p><div class="row"><span class="pr">${rs(cheapest(r.id))}/${P[r.id].unit}</span><a class="btn btn-p btn-sm" href="${quoteHref(r.id)}">${P[r.id].group ? 'See plans' : 'Compare quotes'}</a><a class="btn btn-ghost btn-sm" href="#/p/${r.id}">Details</a></div></div></div>`).join('')}</div>
    </div></section>

    <section class="sec"><div class="wrap"><div class="sec-h sm"><h2>Why it matters</h2></div>${facts('home')}</div></section>
    <section class="sec sec-alt"><div class="wrap"><div class="sec-h sm"><h2>When it mattered</h2></div>${testis()}</div></section>
    <section class="sec"><div class="wrap">${expertBand('Not sure what you need?', 'A licensed advisor compares plans with you. Free, no obligation.', 'Home band')}</div></section>
    <section class="sec" style="padding-top:0"><div class="wrap" style="max-width:860px"><div class="sec-h sm"><h2>Before you buy</h2></div>${faq(HOMEFAQ)}<p class="legal-m">${LEGAL}</p></div></section>`);
  }
  const HOMEFAQ = [['Who issues my policy?', 'The insurer you choose. Your policy, its terms and its claims sit with them. We help you choose, buy and claim, and stay your point of contact.'], ['Why do you ask about cover I already have?', 'So we do not sell you the same protection twice. If your health plan already pays for dengue, we will not push a separate dengue plan.'], ['Can I cancel?', 'Health and accident policies have a 30-day free-look period: cancel for a refund, less a small charge for the days covered. Motor and other covers refund the unused part as per the policy wording.'], ['How do claims work?', 'Call ' + PHONE + ' or the insurer. Each cover\'s page explains the steps and the documents needed.'], ['Is my data safe?', 'We use your details only to quote, issue and service your policy, and share them only with the insurer you choose, with your consent.']];

  function help() {
    page('', `<div class="wrap" style="max-width:860px"><div class="phead"><h1>Help</h1><p>Talk to a person, start a claim, or find an answer.</p></div>
      <div class="expert" style="margin-bottom:20px"><div><h3>Talk to a Symbo expert</h3><p>Mon to Sat, 9 AM to 6 PM. Claims intimation 24x7.</p><span class="num">${PHONE}</span></div><div class="acts">${callBtn('btn-p btn-lg', 'Call now', 'Help')}${cbBtn('btn-s btn-lg', 'Help')}</div></div>
      <div class="cgrid" style="margin-bottom:24px">${[['lifebuoy', 'Start a claim', '#/account'], ['arrows-clockwise', 'Renew a policy', '#/account'], ['file-text', 'Get my policy copy', '#/account'], ['envelope-simple', 'support@symboinsurance.com', 'mailto:support@symboinsurance.com']].map(x => `<a class="cg" href="${x[2]}"><i class="ph-duotone ph-${x[0]}"></i><span>${x[1]}</span></a>`).join('')}</div>
      ${faq(HOMEFAQ)}</div>`);
  }

  /* ── Category ──────────────────────────── */
  function category(cat) {
    const c = CATS.find(x => x.id === cat);
    const ids = cat === 'all' || !c ? ORDER : ORDER.filter(id => P[id].cat === cat);
    const soon = cat === 'soon' || cat === 'all';
    page(cat, `<div class="wrap"><div class="crumb"><a href="#/">Home</a><i class="ph-bold ph-caret-right"></i><span>${c ? c.name : 'All covers'}</span></div>
      <div class="phead"><h1>${c ? c.name : 'All covers'}</h1><p>${c ? c.blurb + '. Quotes from several insurers, side by side.' : 'Every cover on SymboShop, with quotes from several insurers for each.'}</p></div>
      <div class="filters">${[['all', 'All']].concat(CATS.map(x => [x.id, x.name])).map(f => `<a href="#/c/${f[0]}" class="${(cat || 'all') === f[0] ? 'on' : ''}">${f[1]}</a>`).join('')}</div>
      ${cat !== 'soon' ? `<div class="grid g4 plist2">${ids.map(id => { const f = fitFor(id, S.policies); const own = S.policies.find(x => x.product === id); return pcard(id, own ? 'You have this' : f && f.score >= 85 ? 'Picked for you' : ''); }).join('')}</div>` : ''}
      ${soon ? `<h3 style="margin:${cat === 'soon' ? '0' : '32px'} 0 14px;font-size:20px">Coming soon</h3><div class="grid g4 plist2">${SOON.map(s => `<div class="pcard"><div class="art" style="background:linear-gradient(135deg,#f6f3f2,#e8e3e1)"><span class="badge chip y">Coming soon</span><i class="ph-duotone ph-${s.icon}" style="color:#3c4a40"></i></div><div class="body"><h3>${s.name}</h3><p class="tl">${s.tagline}</p><div class="pf"><span class="tiny">We'll tell you when it launches</span><button class="btn btn-s btn-sm" data-act="notify" data-name="${esc(s.name)}"><i class="ph-bold ph-bell"></i>Notify me</button></div></div></div>`).join('')}</div>` : ''}
      <div style="margin:32px 0"><div class="expert"><div><h3>Can't find what you need?</h3><p>Home, travel, term life and more are available through our experts.</p><span class="num">${PHONE}</span></div><div class="acts">${callBtn('btn-p', 'Call now', 'Category ' + cat)}${cbBtn('btn-s', 'Category ' + cat)}</div></div></div>
    </div>`);
  }

  /* ── Explainers ────────────────────────── */
  const L = n => n >= 100000 ? '₹' + (n / 100000).toFixed(n % 100000 ? 1 : 0) + ' lakh' : rs(n);
  function tuBars(bill) {
    const ded = 300000, si = 2000000; const base = Math.min(bill, ded), top = Math.min(Math.max(bill - ded, 0), si), you = Math.max(bill - ded - si, 0);
    const w = v => bill ? (v / bill * 100) : 0;
    return `<div class="bar3">${base ? `<div style="width:${w(base)}%;background:#141414">${w(base) > 14 ? 'Base' : ''}</div>` : ''}${top ? `<div style="width:${w(top)}%;background:#00c98f">${w(top) > 14 ? 'Top-up' : ''}</div>` : ''}${you ? `<div style="width:${w(you)}%;background:#ff7c7c">You</div>` : ''}</div>
      <div class="legend"><span><i style="background:#141414"></i>Employer cover pays <b>${L(base)}</b></span><span><i style="background:#00c98f"></i>Super top-up pays <b>${L(top)}</b></span><span><i style="background:#ff7c7c"></i>You pay <b>${L(you)}</b></span></div>`;
  }
  function explainer(pid) {
    const wrap = (eyebrow, h, body) => `<div class="explain"><span class="eyebrow">${eyebrow}</span><h3>${h}</h3>${body}</div>`;
    if (pid === 'topup') return wrap('See it work', 'How a super top-up is calculated', `<p class="ex-p">Move the slider to a year's total hospital bills. Your employer cover of ₹3 lakh pays first. The super top-up pays everything above that, up to ₹20 lakh.</p>
      <div class="rng-v" style="margin-top:14px"><span>Hospital bills this year</span><b id="tuv">₹8 lakh</b></div><input class="rng" type="range" min="0" max="2500000" step="50000" value="800000" data-xon="tu"><div id="tub">${tuBars(800000)}</div>
      <div class="ex-eg"><b>Why "super"?</b> It adds up every bill in the year. Two stays of ₹2 lakh and ₹4 lakh make ₹6 lakh: your base pays ₹3 lakh and the super top-up pays ₹3 lakh. A plain top-up looks at one bill at a time, so it would pay only ₹1 lakh.</div>`);
    if (pid === 'health') return wrap('See it work', 'One cover, shared by the family', `<p class="ex-p">A floater is a single pool that any member can draw from. If one claim uses it up, the plan refills it for the next illness.</p>
      <div class="pool"><div class="pool-b"><span>₹10 lakh</span><small>family cover</small></div><i class="ph-bold ph-arrows-left-right"></i><div class="pool-m">${[['user', 'You'], ['user', 'Priya'], ['baby', 'Kiaan']].map(m => `<span><i class="ph-duotone ph-${m[0]}"></i>${m[1]}</span>`).join('')}</div></div>
      <div class="ex-steps"><div><b>March</b>Priya's surgery costs ₹4 lakh. Plan pays. ₹6 lakh left.</div><div><b>August</b>Kiaan is admitted for dengue, ₹1 lakh. Plan pays. ₹5 lakh left.</div><div><b>Refill</b>If the pool runs out, restore tops it back up to ₹10 lakh for a different illness.</div></div>`);
    if (pid === 'fraud') { const i = S.ui.ft || 0; const f = X.FRAUDS[i];
      return wrap('Know the tricks', '6 frauds people fall for most', `<div class="ftabs">${X.FRAUDS.map((x, k) => `<button class="${k === i ? 'on' : ''}" data-x="ft" data-i="${k}"><i class="ph-duotone ph-${x[0]}"></i>${x[1]}</button>`).join('')}</div>
      <div class="fcard"><div class="fi"><i class="ph-duotone ph-${f[0]}"></i></div><div><h4>${f[1]}</h4><p><b>How it happens.</b> ${f[2]}</p><p><b>How to spot it.</b> ${f[3]}</p><span class="chip"><i class="ph-fill ph-check-circle"></i>Covered by this plan</span></div></div>`); }
    if (pid === 'pa') return wrap('See it work', 'What a ₹10 lakh accident plan pays', `<div class="pay-rows">${[['Accidental death', 100, '₹10 lakh to your nominee'], ['Permanent total disability', 100, '₹10 lakh to you'], ['Loss of one hand, foot or eye', 50, '₹5 lakh to you'], ['Off work while you recover', 12, '₹10,000 a week, up to 52 weeks']].map(r => `<div><span>${r[0]}</span><div class="pb"><i style="width:${r[1]}%"></i></div><b>${r[2]}</b></div>`).join('')}</div>
      <div class="ex-eg"><b>Health insurance vs this.</b> Health insurance pays the hospital. This pays you or your family, to replace income, repay EMIs or pay school fees.</div>`);
    if (pid === 'vector') return wrap('What it covers', '8 mosquito-borne illnesses, one payout', `<div class="cgrid c4">${['Dengue', 'Malaria', 'Chikungunya', 'Zika', 'Filariasis', 'Kala-azar', 'Japanese encephalitis', 'Yellow fever'].map(n => `<div class="cg"><i class="ph-duotone ph-bug-beetle"></i><span>${n}</span></div>`).join('')}</div>
      <div class="ex-steps"><div><b>Diagnosed</b>A positive test and a hospital stay of 24 hours or more.</div><div><b>Upload</b>Test report and discharge summary. No bills needed.</div><div><b>Paid</b>The full payout you chose, ₹25,000 to ₹1 lakh, to your bank.</div></div>`);
    if (pid === 'valuables') return wrap('Do the maths', 'One repair vs a year of cover', `<div class="vs"><div><span>Screen replacement on a ₹68,999 phone, about</span><b>₹13,800</b></div><i class="ph-bold ph-arrows-left-right"></i><div class="g"><span>Complete damage cover for a year</span><b>${rs(cheapest('valuables'))}</b><small>plus ₹500 per claim</small></div></div>
      <div class="ex-steps"><div><b>Report</b>In 48 hours, on the app or by phone.</div><div><b>Pickup</b>A courier collects the phone from your door.</div><div><b>Back</b>Repaired at an authorised centre, usually in 7 working days.</div></div>`);
    const v = veh(pid); const rows = [['Injury or damage you cause to others', 1, 1], ['Accident damage to your ' + pid, 0, 1], ['Theft', 0, 1], ['Fire, flood, storm', 0, 1], ['Owner-driver accident cover, ₹15 lakh', 1, 1]];
    const yn = b => b ? '<i class="ph-fill ph-check-circle" style="color:var(--g)"></i>' : '<i class="ph-fill ph-x-circle" style="color:var(--coral)"></i>';
    const dep = [[0, 5], [1, 20], [2, 30], [3, 40], [4, 50]]; const ageY = Math.floor(vAge(pid));
    return wrap('Choose with eyes open', 'Third-party vs comprehensive', `<table class="cmpT"><tr><th></th><th>Third-party</th><th>Comprehensive</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${yn(r[1])}</td><td>${yn(r[2])}</td></tr>`).join('')}<tr><td>Price for your ${v.model}</td><td><b>${rs(quote(pid, P[pid].insurers[0].id, Object.assign({}, defaults(pid), { plan: 'tp' })).total)}</b></td><td><b>from ${rs(cheapest(pid))}</b></td></tr></table>
      <h4 style="margin:22px 0 4px;font-size:16px">What your ${v.model} is insured for (IDV)</h4><p class="ex-p">IDV is what you get if it is stolen or written off. It falls each year on a fixed scale.</p>
      <div class="depc">${dep.map(d => `<div class="${ageY === d[0] || (ageY > 4 && d[0] === 4) ? 'on' : ''}"><i style="height:${100 - d[1]}%"></i><b>${100 - d[1]}%</b><span>${d[0] === 0 ? 'New' : d[0] === 4 ? '4 yrs+' : d[0] + ' yr' + (d[0] > 1 ? 's' : '')}</span></div>`).join('')}</div><p class="tiny" style="margin-top:8px">Your ${v.model} is ${ageY} years old. IDV today: <b>${rs(idvFor(v))}</b>.</p>`);
  }

  /* ── Product landing page ──────────────── */
  function product(pid) {
    const p = P[pid]; if (!p) return home();
    const f = fitFor(pid, S.policies); const own = S.policies.find(x => x.product === pid);
    const health = S.policies.find(x => x.product === 'health');
    const hd = X.HEAD[pid]; const href = quoteHref(pid); const g = p.group;
    const ctaL = p.cat === 'vehicle' ? 'Get quotes' : g ? 'See plans' : 'Compare ' + p.insurers.length + ' quotes';
    let fit = '';
    if (own) fit = `<div class="notice ok"><i class="ph-fill ph-check-circle"></i><div>You have this (${esc(own.policyNo)}). <a href="#/policy/${own.id}" style="font-weight:600;text-decoration:underline">View</a></div></div>`;
    else if (pid === 'vector' && health) fit = `<div class="notice warn"><i class="ph-fill ph-warning"></i><div><b>You may not need this.</b> Your health plan already pays for dengue and malaria hospital stays.</div></div>`;
    else if (pid === 'topup' && !health) fit = `<div class="notice info"><i class="ph-fill ph-info"></i><div>Works with your employer cover of ${inr(PROFILE.employerCover)}. If you leave that job, add a base plan.</div></div>`;
    else if (f) fit = `<div class="notice ok"><i class="ph-fill ph-user-focus"></i><div><b>For you:</b> ${f.why}</div></div>`;
    const cta = `<div class="sticky-cta noprint"><div class="sp"><small>${own ? 'Active' : 'From'}</small><b>${rs(g ? fromPrice(pid) : cheapest(pid))}<span>/yr</span></b></div><a class="btn btn-p btn-lg" href="${href}" style="flex:1">${ctaL}</a></div>`;
    const sec = (h, body, alt, right) => `<section class="pl-sec ${alt ? 'alt' : ''}"><div class="wrap">${h ? `<div class="sec-h sm"><h2>${h}</h2>${right || ''}</div>` : ''}${body}</div></section>`;
    page(p.cat, `
      <section class="dhero"><div class="wrap">
        <div><span class="eyebrow">${p.name}</span>${g ? '<span class="chip pw">Powered by Symbo</span>' : ''}
          <h1>${hd[0]}</h1><p class="sub">${hd[1]}</p>
          <div class="pl-price"><div><small>${g ? 'Plans from' : 'Your price from'}</small><b>${rs(g ? fromPrice(pid) : cheapest(pid))}<span>/year</span></b></div><div class="div"></div><div><small>${g ? 'Includes' : 'Compare'}</small><b>${g ? p.vas.length : p.insurers.length}<span> ${g ? 'services' : 'insurers'}</span></b></div></div>
          <div class="pl-cta"><a class="btn btn-p btn-lg" href="${href}">${ctaL} <i class="ph-bold ph-arrow-right"></i></a>${callBtn('btn-s btn-lg', 'Ask an expert', p.name + ' page')}</div>
          ${g ? `<div class="insby">Insured by <img src="${INSURERS[p.insurers[0].id].logo}" alt="${esc(INSURERS[p.insurers[0].id].name)}"><button class="ibtn d" data-x="how" data-pid="${pid}" aria-label="How this plan works"><i class="ph-bold ph-info"></i></button></div>` : ''}</div>
        ${shot(pid, pid)}
      </div><div class="gbar"></div></section>
      ${fit ? `<div class="wrap" style="margin-top:14px">${fit}</div>` : ''}
      ${sec('Why you need it', facts(pid))}
      ${sec('', explainer(pid), true)}
      ${sec('What you get', `<div class="cgrid">${p.covered.slice(0, 6).map((x, i) => `<div class="cg"><i class="ph-duotone ph-${(X.CI[pid] || [])[i] || 'check-circle'}"></i><span>${x}</span></div>`).join('')}</div>
        ${g ? `<div class="vas">${p.vas.map(v => `<div class="va"><i class="ph-duotone ph-${v[0]}"></i><div><b>${v[1]}</b><span>${v[2]}</span></div><em>Included</em></div>`).join('')}</div>` : ''}
        <div class="lnks"><button class="lnk" data-x="notc" data-pid="${pid}"><i class="ph-bold ph-prohibit"></i>What's not covered</button><button class="lnk" data-x="claimi" data-pid="${pid}"><i class="ph-bold ph-lifebuoy"></i>How claims work</button>${g ? `<button class="lnk" data-x="how" data-pid="${pid}"><i class="ph-bold ph-info"></i>How this plan works</button>` : ''}</div>`)}
      ${sec('When it mattered', testis(pid), true)}
      ${sec('People also ask', `<div style="max-width:860px">${faq(p.faqs.slice(0, 3))}</div>`)}
      <section class="pl-sec" style="padding-top:0"><div class="wrap">${expertBand('Still deciding?', 'An expert checks this against the cover you already have.', p.name + ' page end', `<a class="btn btn-p btn-lg" href="${href}">${ctaL}</a>`)}</div></section>`, { cta });
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-x]'); if (!el) return; const k = el.dataset.x;
    if (k === 'back') { if (history.length > 1) history.back(); else location.hash = '#/'; }
    if (k === 'ft') { S.ui.ft = Number(el.dataset.i); render(true); }
    if (k === 'qf') { S.ui.qf = !S.ui.qf; render(true); }
  });
  document.addEventListener('input', e => { if (e.target.dataset.xon === 'tu') { const v = Number(e.target.value); document.getElementById('tuv').textContent = L(v); document.getElementById('tub').innerHTML = tuBars(v); } });

  /* ── Quotes ────────────────────────────── */
  function seg(key, list, cur, fmt, dis) { return `<div class="seg">${list.map(v => `<button class="${v === cur ? 'on' : ''}" data-act="opt" data-k="${key}" data-v="${v}" ${dis && dis(v) ? 'disabled' : ''}>${fmt ? fmt(v) : v}</button>`).join('')}</div>`; }
  function qform(pid) {
    const p = P[pid], o = opts(pid);
    const mem = `<div class="fld"><span class="lab">Who's covered</span><div class="mem"><label><input type="checkbox" checked disabled>You<span>${myAge} yrs</span></label><label><input type="checkbox" data-on="spouse" ${o.spouse ? 'checked' : ''}>${PROFILE.spouse.name.split(' ')[0]} (spouse)<span>${age(PROFILE.spouse.dob)} yrs</span></label></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px"><span class="small">Children</span><div class="counter"><button data-act="kids" data-d="-1">−</button><b>${o.kids}</b><button data-act="kids" data-d="1">+</button></div></div>
      <div class="notice info" style="margin-top:10px"><i class="ph-fill ph-info"></i><div>Parents above 60? A separate plan usually costs less than adding them here.</div></div></div>`;
    let f = '';
    if (pid === 'health') f = mem + `<div class="fld"><span class="lab">Sum insured</span>${seg('si', p.options.si, o.si, inr)}</div>`;
    if (pid === 'topup') f = mem + `<div class="fld"><span class="lab">Top-up cover</span>${seg('si', p.options.si, o.si, inr)}</div><div class="fld"><span class="lab">Deductible (match your base cover)</span>${seg('ded', p.options.ded, o.ded, inr)}</div>`;
    if (pid === 'vector') f = `<div class="fld"><span class="lab">Payout</span>${seg('si', p.options.si, o.si, inr)}</div><div class="fld"><span class="lab">People covered</span><div class="counter"><button data-act="mem" data-d="-1">−</button><b>${o.members}</b><button data-act="mem" data-d="1">+</button></div></div>`;
    if (pid === 'pa') f = `<div class="fld"><span class="lab">Sum insured</span>${seg('si', p.options.si, o.si, inr)}</div><div class="fld"><span class="lab">Your work</span><div class="seg" style="flex-direction:column">${p.options.occ.map(x => `<button class="${x[0] === o.occ ? 'on' : ''}" data-act="opt" data-k="occ" data-v="${x[0]}" style="text-align:left">${x[1]}</button>`).join('')}</div></div>`;
    if (pid === 'fraud') f = `<div class="fld"><span class="lab">Cover a year</span>${seg('si', p.options.si, o.si, inr)}</div>`;
    if (pid === 'valuables') f = `<div class="fld"><span class="lab">Device</span><div class="person" style="padding:10px 12px"><span class="av"><i class="ph-duotone ph-device-mobile"></i></span><div><b style="font-size:14px">${PROFILE.phone.model}</b><span>${rs(PROFILE.phone.value)} · bought ${fmtDate(PROFILE.phone.bought)}</span></div></div></div><div class="fld"><span class="lab">Plan</span><div class="seg" style="flex-direction:column">${p.options.plans.map(x => `<button class="${x[0] === o.tier ? 'on' : ''}" data-act="opt" data-k="tier" data-v="${x[0]}" style="text-align:left">${x[1]}</button>`).join('')}</div></div>`;
    if (p.cat === 'vehicle') {
      const v = veh(pid), base = idvFor(v), lo = Math.round(base * .9 / 100) * 100, hi = Math.round(base * 1.1 / 100) * 100;
      const tpa = tpActive(pid);
      f = `<div class="fld"><span class="lab">Your vehicle</span><div class="person" style="padding:10px 12px"><span class="av"><i class="ph-duotone ph-${p.icon}"></i></span><div><b style="font-size:14px">${v.make} ${v.model}</b><span>${v.reg} · ${v.variant} · ${new Date(v.regDate).getFullYear()}</span></div></div><span class="tiny" style="display:block;margin-top:6px">Current policy ends ${fmtDate(v.expiry)} · ${INSURERS[v.prev].short}</span></div>
      <div class="fld"><span class="lab">Plan type</span>${seg('plan', ['comp', 'tp', 'od'], o.plan, x => ({ comp: 'Comprehensive', tp: 'Third-party', od: 'Own damage' })[x], x => x === 'od' && !tpa)}
        ${!tpa ? `<span class="tiny" style="display:block;margin-top:6px">Own damage only needs an active long-term third-party policy. Yours ended in ${new Date(v.regDate).getFullYear() + 3}.</span>` : `<span class="tiny" style="display:block;margin-top:6px">Your 5-year third-party cover runs till ${new Date(new Date(v.regDate).getTime() + 5 * 365.25 * DAY).getFullYear()}, so own damage only is an option.</span>`}</div>
      ${o.plan !== 'tp' ? `<div class="fld"><span class="lab">IDV (what you get if it's stolen or written off)</span><input class="rng" type="range" min="${lo}" max="${hi}" step="500" value="${o.idv}" data-on="idv"><div class="rng-v"><span>${rs(lo)}</span><b id="idvv">${rs(o.idv)}</b><span>${rs(hi)}</span></div></div>` : ''}
      <div class="fld"><span class="lab">Current policy</span>${seg('status', ['active', 'lapsed', 'lapsed90'], o.status, x => ({ active: 'Active', lapsed: 'Expired < 90 days', lapsed90: 'Expired > 90 days' })[x])}</div>
      <div class="fld"><span class="lab">Claim in the current policy year?</span>${seg('claimed', ['no', 'yes'], o.claimed ? 'yes' : 'no', x => x === 'no' ? 'No claim' : 'Made a claim')}</div>
      ${o.plan !== 'tp' ? `<div class="fld"><span class="lab">Add-ons</span><div class="mem">${p.addons.map(a => { const ok = !a.maxAge || vAge(pid) < a.maxAge; return `<label title="${esc(a.d)}" style="${ok ? '' : 'opacity:.55'}"><input type="checkbox" data-on="addon" data-id="${a.id}" ${(o.addons || []).includes(a.id) ? 'checked' : ''} ${ok ? '' : 'disabled'}>${a.name}<span>${ok ? '+' + rs(a.p) : 'Not for ' + Math.floor(vAge(pid)) + '-yr-old'}</span></label>`; }).join('')}</div></div>` : ''}
      <div class="fld"><span class="lab">Owner-driver accident cover (₹15 lakh)</span>${seg('paOut', ['in', 'out'], o.paOut ? 'out' : 'in', x => x === 'in' ? 'Include' : 'I have ₹15L+ cover')}${o.paOut ? `<span class="tiny" style="display:block;margin-top:6px">${ownsPA15() ? 'Your SymboShop accident policy counts.' : 'You will be asked to confirm your existing accident policy.'}</span>` : ''}</div>`;
    }
    return `<div class="q-form ${S.ui.qf ? '' : 'shut'}"><button class="qf-head" data-x="qf"><span><b>Your cover</b><small>${esc(summaryKV(pid, opts(pid), null).slice(0, 2).map(k => k[1]).join(' · '))}</small></span><span class="chip b">${S.ui.qf ? 'Done' : 'Edit'}</span></button><h4>Your cover</h4>${f}<button class="btn btn-ghost btn-sm" data-act="reset" data-pid="${pid}" style="align-self:flex-start"><i class="ph-bold ph-arrow-counter-clockwise"></i>Reset</button></div>`;
  }
  function qcard(pid, x, i) {
    const { ins, q, tag } = x; const I = INSURERS[ins.id]; const key = pid + ins.id; const open = S.open[key];
    const chk = S.cmp.includes(ins.id);
    return `<div class="qcard ${open ? 'open' : ''} fade" style="animation-delay:${i * .04}s">${tag ? `<span class="tagl chip ${tag === 'Most chosen' ? 'y' : ''}">${tag}</span>` : ''}
      <div class="lgw"><img src="${I.logo}" alt="${esc(I.name)}"></div>
      <div><h4>${ins.plan}</h4><span class="ins">${I.name}</span><div class="fe">${ins.feats.map(f => `<span><i class="ph-fill ph-check-circle"></i>${f}</span>`).join('')}</div>
        ${q.na.length ? `<div class="warn"><i class="ph-fill ph-warning"></i>${q.na.map(a => a.name + ': ' + a.why.toLowerCase()).join('. ')}. Price shown without it.</div>` : ''}
        ${P[pid].cat === 'vehicle' && ins.id === veh(pid).prev ? `<div class="warn" style="color:var(--g-deep)"><i class="ph-fill ph-arrows-clockwise"></i>Your current insurer: renewal needs no inspection.</div>` : ''}</div>
      <div class="pr"><div><b>${rs(q.total)}</b><small>a year · ${P[pid].gst ? 'incl. GST' : 'no GST'}</small></div><div><button class="btn btn-p" data-act="buy" data-pid="${pid}" data-ins="${ins.id}">Buy now</button><div class="cmp" data-act="cmp" data-ins="${ins.id}"><input type="checkbox" ${chk ? 'checked' : ''} tabindex="-1">Compare</div></div></div>
      <div class="det"><div style="display:grid;grid-template-columns:1fr 1fr;gap:24px" class="detg"><div><b style="font-family:var(--fd)">Premium breakup</b>${brk(q)}</div><div><b style="font-family:var(--fd)">Your cover</b><table class="brk">${summaryKV(pid, opts(pid), q).map(k => `<tr><td>${k[0]}</td><td>${esc(k[1])}</td></tr>`).join('')}</table></div></div></div>
      <button class="btn btn-ghost btn-sm" data-act="det" data-k="${key}" style="grid-column:1/-1;justify-self:start;margin:-6px 0 -8px -8px">${open ? 'Hide' : 'Premium breakup and details'} <i class="ph-bold ph-caret-${open ? 'up' : 'down'}"></i></button></div>`;
  }
  function brk(q) { return `<table class="brk">${q.lines.map(l => `<tr class="${l[2] || ''}"><td>${l[0]}</td><td>${typeof l[1] === 'number' ? (l[1] < 0 ? '− ' + rs(-l[1]) : rs(l[1])) : l[1]}</td></tr>`).join('')}<tr class="t"><td>Total a year</td><td>${rs(q.total)}</td></tr></table>`; }
  function quotesPage(pid) {
    const p = P[pid]; if (!p) return home();
    if (p.group) return plansPage(pid);
    const o = opts(pid); const list = quotes(pid);
    let note = '';
    if (p.cat === 'vehicle') {
      if (o.status === 'lapsed90') note = `<div class="notice err"><i class="ph-fill ph-warning-octagon"></i><div><b>Your no-claim bonus resets to 0 and the insurer must inspect the ${pid} before cover starts.</b> Driving without third-party cover is an offence, so let's get this sorted today.<div class="na">${callBtn('btn-p btn-sm', 'Book inspection with an expert', p.name + ' lapsed > 90 days')}</div></div></div>`;
      else if (o.status === 'lapsed') note = `<div class="notice warn"><i class="ph-fill ph-warning"></i><div>Your bonus is safe within 90 days of expiry. Some insurers ask for a self-inspection video on your phone before cover starts.</div></div>`;
      if (o.claimed) note += `<div class="notice warn" style="margin-top:8px"><i class="ph-fill ph-info"></i><div>A claim this year resets your no-claim bonus to 0%. Prices below reflect that.</div></div>`;
      if (o.plan === 'tp') note += `<div class="notice info" style="margin-top:8px"><i class="ph-fill ph-info"></i><div>Third-party price is fixed by IRDAI, so it is the same at every insurer. It does not pay for damage to your own ${pid}.</div></div>`;
    }
    if (pid === 'topup' && !S.policies.some(x => x.product === 'health')) note = `<div class="notice info"><i class="ph-fill ph-info"></i><div>Set the deductible to your base cover. You have ${inr(PROFILE.employerCover)} from your employer, so ${inr(300000)} fits.</div></div>`;
    if (pid === 'vector' && S.policies.some(x => x.product === 'health')) note = `<div class="notice warn"><i class="ph-fill ph-warning"></i><div>Your health plan already pays for these illnesses in hospital. This adds a cash payout on top.</div></div>`;
    const cards = list.map((x, i) => qcard(pid, x, i) + (i === 1 ? `<div class="q-expert"><i class="ph-fill ph-headset big"></i><div><b>Can't decide between these?</b><span>An expert compares them with you in about 5 minutes. Free.</span></div>${callBtn('btn-p btn-sm', 'Call ' + PHONE, p.name + ' quotes')}</div>` : '')).join('');
    page(p.cat, `<div class="wrap"><div class="crumb"><a href="#/">Home</a><i class="ph-bold ph-caret-right"></i><a href="#/p/${pid}">${p.name}</a><i class="ph-bold ph-caret-right"></i><span>Quotes</span></div>
      <div class="phead" style="padding-bottom:18px"><h1>${p.insurers.length} quotes for ${p.name}</h1><p>Same cover at every insurer, sorted by price. Change your cover and prices update.</p></div>
      <div class="q-layout">${qform(pid)}<div>
        <div class="q-top"><span class="small muted"><b style="color:var(--ink)">${list.length}</b> plans · prices for 1 year</span><span class="sort">Sort by <select data-on="sort"><option value="price" ${S.sort === 'price' ? 'selected' : ''}>Lowest price</option><option value="pop" ${S.sort === 'pop' ? 'selected' : ''}>Most chosen</option></select></span></div>
        ${note ? `<div style="margin-bottom:14px">${note}</div>` : ''}${cards}
        <p class="tiny" style="margin-top:16px">Ranked by price or popularity only. We earn the same type of fee from each insurer and it never changes the order.</p>
      </div></div></div>
      ${S.cmp.length ? `<div class="cmpbar noprint"><span>${S.cmp.length} selected</span><span class="lgs">${S.cmp.map(id => `<span><img src="${INSURERS[id].logo}" alt=""></span>`).join('')}</span><button class="btn btn-p btn-sm" data-act="compare" data-pid="${pid}" ${S.cmp.length < 2 ? 'disabled' : ''}>Compare</button><button class="x" data-act="cmpclear" style="color:#fff"><i class="ph-bold ph-x"></i></button></div>` : ''}`);
  }
  function compareModal(pid) {
    const p = P[pid]; const cols = S.cmp.map(id => ({ ins: p.insurers.find(i => i.id === id), q: quote(pid, id) }));
    const rows = [['Insurer', c => `<img src="${INSURERS[c.ins.id].logo}" alt=""><div class="tiny" style="margin-top:6px">${INSURERS[c.ins.id].name}</div>`], ['Plan', c => c.ins.plan], ['Price a year', c => `<span class="p">${rs(c.q.total)}</span>`]];
    const maxF = Math.max.apply(null, cols.map(c => c.ins.feats.length));
    for (let i = 0; i < maxF; i++) rows.push([i ? '' : 'Key features', c => c.ins.feats[i] ? `<i class="ph-fill ph-check-circle" style="color:var(--g)"></i> ${c.ins.feats[i]}` : '']);
    if (p.cat === 'vehicle') rows.push(['Not available', c => c.q.na.length ? c.q.na.map(a => a.name).join(', ') : '<span class="tiny">Everything you picked</span>']);
    rows.push(['', c => `<button class="btn btn-p btn-sm" data-act="buy" data-pid="${pid}" data-ins="${c.ins.id}">Buy now</button>`]);
    modal(`<div class="mh"><h3>Compare ${cols.length} plans</h3><button class="x" data-act="close"><i class="ph-bold ph-x"></i></button></div><div class="mb" style="overflow:auto"><table class="ctable">${rows.map(r => `<tr><th>${r[0]}</th>${cols.map(c => `<td>${r[1](c)}</td>`).join('')}</tr>`).join('')}</table></div>`, 'wide');
  }

  /* ── Checkout ──────────────────────────── */
  const STEPS = [['details', 'Your details'], ['questions', 'A few questions'], ['review', 'Review'], ['pay', 'Pay']];
  const QS = {
    health: [
      { id: 'ped', q: 'Does anyone to be covered have an ongoing condition or take regular medicine?', sub: 'For example diabetes, blood pressure, thyroid, asthma or a heart condition.', def: 'no', yes: { chips: ['Diabetes', 'Blood pressure', 'Thyroid', 'Asthma', 'Heart condition', 'Something else'] } },
      { id: 'hosp', q: 'Has anyone been admitted to hospital in the last 4 years?', def: 'no', yes: { type: 'warn', text: 'That does not stop you buying. Keep the discharge summary handy; the insurer may ask for it.' } },
      { id: 'tob', q: 'Does anyone smoke or use tobacco?', def: 'no', yes: { type: 'info', text: 'The insurer may adjust the premium after reviewing this. You will see any change before paying.' } },
      { id: 'other', q: 'Is anyone covered by another health policy, including from an employer?', def: 'yes', yes: { type: 'ok', text: 'Good to know. You can claim from either policy, and use the second if the first runs out.' } }
    ],
    topup: [
      { id: 'base', q: 'Do you have a base health cover at least as large as the deductible?', sub: () => 'Your deductible is ' + inr(opts('topup').ded) + '. Your employer cover is ' + inr(PROFILE.employerCover) + '.', def: 'yes', yes: { type: 'ok', text: 'That base cover pays first; this plan pays the rest.' }, no: { type: 'warn', text: 'Without a base cover you pay the first part of every year\'s bills yourself. Consider a base health plan first.', link: ['#/q/health', 'See health plans'] } },
      { id: 'ped', q: 'Does anyone have an ongoing condition or take regular medicine?', def: 'no', yes: { chips: ['Diabetes', 'Blood pressure', 'Thyroid', 'Asthma', 'Heart condition', 'Something else'] } }
    ],
    vector: [
      { id: 'hc', q: 'Do you already have health insurance?', def: 'yes', yes: { type: 'info', text: 'Your health cover already pays for these illnesses in hospital. This plan adds a fixed cash payout on top. Continue only if you want that.' } },
      { id: 'ill', q: 'Has anyone had dengue, malaria or chikungunya in the last 30 days?', def: 'no', yes: { type: 'warn', text: 'An illness already diagnosed is not covered. You can still buy for the future; the 15-day wait applies.' } }
    ],
    pa: [
      { id: 'adv', q: 'Do you take part in adventure sports, or ride for deliveries or rides?', def: 'no', yes: { type: 'warn', text: 'Thanks for telling us. The insurer may add a small loading or exclude that activity. Our expert can find a plan that covers it.', cta: true } },
      { id: 'oth', q: 'Do you have any other accident cover?', def: 'no', yes: { type: 'info', text: 'Accident cover pays in full from every policy you hold, so more than one is fine.' } }
    ],
    fraud: [
      { id: 'loss', q: 'Have you lost money to an online fraud in the last 30 days?', def: 'no', yes: { type: 'err', text: 'Losses before the policy starts cannot be covered. Report it now on 1930 or cybercrime.gov.in; our expert can help you file it.', cta: true } },
      { id: 'mob', q: 'Is ' + PROFILE.mobile + ' the number linked to your bank accounts?', def: 'yes', yes: { type: 'ok', text: 'Bank alerts on this number help you report within 72 hours, which claims need.' }, no: { type: 'warn', text: 'Link your bank alerts to a number you check. Claims need the fraud reported within 72 hours.' } }
    ],
    valuables: [
      { id: 'dmg', q: 'Is the phone working today, with no cracks or damage?', def: 'yes', no: { type: 'err', text: 'Damage that already exists cannot be covered. Get it repaired, then buy within 180 days of purchase.', block: true, cta: true } },
      { id: 'inv', q: 'Do you have the purchase invoice?', def: 'yes', no: { type: 'warn', text: 'You will need it for any claim. Most stores let you download it from your order page.' } }
    ],
    car: [
      { id: 'use', q: 'Is the car used for taxi, delivery or any paid rides?', def: 'no', yes: { type: 'err', text: 'A private car policy does not pay for commercial use. You need a commercial vehicle policy, which our expert can arrange.', block: true, cta: true } },
      { id: 'mod', q: 'Does the car have a CNG kit or any change not shown on the RC?', def: 'no', yes: { type: 'warn', text: 'It must be on the RC and the policy, or claims linked to it can be refused. The insurer adds a small premium for a CNG kit.' } },
      { id: 'loan', q: 'Is there a loan on the car?', def: 'no', yes: { type: 'info', text: 'We will add the lender to the policy (hypothecation). Claim payouts for total loss go to the lender first.' } }
    ],
    bike: [
      { id: 'use', q: 'Is the bike used for deliveries or paid rides?', def: 'no', yes: { type: 'err', text: 'A private bike policy does not pay for commercial use. You need a commercial policy, which our expert can arrange.', block: true, cta: true } },
      { id: 'loan', q: 'Is there a loan on the bike?', def: 'no', yes: { type: 'info', text: 'We will add the lender to the policy (hypothecation).' } }
    ]
  };
  const PED_SERIOUS = ['Heart condition', 'Something else'];
  /* Covers that need medical declarations always go through the full checkout, never one tap. */
  const FULL = ['health', 'topup'];

  function startCheckout(pid, insId) {
    S.co = { pid, ins: insId, o: JSON.parse(JSON.stringify(opts(pid))), a: {}, chips: {}, c: {}, nominee: PROFILE.nominee.name, email: S.email, pay: 'upi', upiApp: 0 };
    (QS[pid] || []).forEach(q => S.co.a[q.id] = q.def);
    save(); closeModal(); go('#/buy/' + pid + '/details');
  }
  function coQuote() { const c = S.co; const o = Object.assign({}, c.o); if (c.a.ped === 'yes' && (c.chips.ped || []).length) o.ped = true; return quote(c.pid, c.ins, o); }
  function coSummary(step) {
    const c = S.co, p = P[c.pid], I = INSURERS[c.ins], ins = p.insurers.find(i => i.id === c.ins), q = coQuote();
    return `<aside class="side"><div class="summary"><div class="top"><span class="lgw"><img src="${I.logo}" alt=""></span><div><b>${ins.plan}</b><span>${I.name}</span></div></div>
      ${summaryKV(c.pid, c.o, q).map(k => `<div class="kv"><span>${k[0]}</span><span>${esc(k[1])}</span></div>`).join('')}
      <div class="kv"><span>Starts</span><span>${fmtDate(startDate(c.pid, c.o))}</span></div>
      <details style="margin-top:8px"><summary class="tiny" style="cursor:pointer">Premium breakup</summary>${brk(q)}</details>
      <div class="tot"><span class="small muted">Total a year</span><b>${rs(q.total)}</b></div></div>
      <div class="helpcard"><h4><i class="ph-fill ph-headset" style="color:var(--g-dark)"></i>Stuck on a step?</h4><p>Our expert can finish this with you on the phone.</p><div class="num"><i class="ph-fill ph-phone-call"></i>${PHONE}</div><div class="acts">${callBtn('btn-p btn-sm', 'Call now', p.name + ' checkout · ' + step)}${cbBtn('btn-s btn-sm', p.name + ' checkout · ' + step)}</div></div></aside>`;
  }
  function stepper(cur) { const i = STEPS.findIndex(s => s[0] === cur); return `<div class="stepper">${STEPS.map((s, j) => `<div class="${j < i ? 'done' : j === i ? 'cur' : ''}">${s[1]}</div>`).join('')}</div>`; }

  function checkout(pid, step) {
    const c = S.co; if (!c || c.pid !== pid) { if (P[pid]) return startCheckout(pid, recIns(pid).id); return home(); }
    const p = P[pid]; let body = '';
    if (step === 'details') {
      const people = [];
      const pr = PROFILE;
      if (pid === 'health' || pid === 'topup') { people.push([pr.first + ' ' + pr.last, 'You · ' + myAge + ' yrs · ' + pr.gender, 'user']); if (c.o.spouse) people.push([pr.spouse.name, 'Spouse · ' + age(pr.spouse.dob) + ' yrs · ' + pr.spouse.gender, 'user']); for (let k = 0; k < (c.o.kids || 0); k++) { const kid = pr.kids[k] || { name: 'Child ' + (k + 1), dob: '2020-01-01', gender: '' }; people.push([kid.name, 'Child · ' + age(kid.dob) + ' yrs', 'baby']); } }
      else if (pid === 'vector') { people.push([pr.first + ' ' + pr.last, 'You · ' + myAge + ' yrs', 'user']); if (c.o.members > 1) people.push([pr.spouse.name, 'Spouse · ' + age(pr.spouse.dob) + ' yrs', 'user']); if (c.o.members > 2) people.push([pr.kids[0].name, 'Child · ' + age(pr.kids[0].dob) + ' yrs', 'baby']); for (let k = 3; k < c.o.members; k++) people.push(['Member ' + (k + 1), 'Add details after purchase', 'user-plus']); }
      else people.push([pr.first + ' ' + pr.last, (p.cat === 'vehicle' ? 'Registered owner' : 'Policyholder') + ' · ' + myAge + ' yrs · PAN ' + pr.pan.slice(0, 2) + '•••••' + pr.pan.slice(-3), 'user']);
      const v = p.cat === 'vehicle' ? veh(pid) : null;
      const isDef = (c.email || '').trim().toLowerCase() === PROFILE.defaultEmail;
      body = `${stepper('details')}
        <div class="panel"><h3><i class="ph-fill ph-users"></i>${p.cat === 'vehicle' ? 'Owner' : 'Who is covered'}</h3>${people.map(x => `<div class="person"><span class="av"><i class="ph-duotone ph-${x[2]}"></i></span><div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div></div>`).join('')}
          ${kycBox()}</div>
        ${v ? `<div class="panel"><h3><i class="ph-fill ph-${p.icon}"></i>Vehicle</h3><div class="form"><div class="inp"><label>Registration</label><input value="${v.reg}" disabled></div><div class="inp"><label>Make and model</label><input value="${v.make} ${v.model} ${v.variant}" disabled></div><div class="inp"><label>Engine number</label><input value="${v.engine}" disabled></div><div class="inp"><label>Chassis number</label><input value="${v.chassis}" disabled></div></div><p class="tiny" style="margin:10px 0 0">Fetched from the RC on VAHAN. Check these match your RC.</p></div>` : ''}
        ${pid === 'valuables' ? `<div class="panel"><h3><i class="ph-fill ph-device-mobile"></i>Device</h3><div class="form"><div class="inp"><label>Model</label><input value="${PROFILE.phone.model}" disabled></div><div class="inp"><label>IMEI</label><input value="${PROFILE.phone.imei}" disabled></div><div class="inp"><label>Invoice value</label><input value="${rs(PROFILE.phone.value)}" disabled></div><div class="inp"><label>Bought on</label><input value="${fmtDate(PROFILE.phone.bought)}" disabled></div></div></div>` : ''}
        <div class="panel"><h3><i class="ph-fill ph-address-book"></i>Contact</h3><div class="form">
          <div class="inp"><label>Mobile</label><input value="+91 ${PROFILE.mobile}" disabled><i class="ph-fill ph-seal-check ok"></i></div>
          <div class="inp em"><label>Email for your policy copy</label><input type="email" id="em" value="${esc(c.email)}" data-on="email" autocomplete="email"><div class="hint g"><i class="ph-fill ph-envelope-simple"></i><span>${isDef ? '<b>Put your own email here to receive a policy copy.</b>' : 'We will send your policy copy here.'}</span></div></div>
          <div class="inp full"><label>Address</label><input value="${PROFILE.address}, ${PROFILE.city} ${PROFILE.pin}" disabled></div>
          ${p.cat !== 'vehicle' || !c.o.paOut ? `<div class="inp"><label>Nominee</label><select data-on="nominee">${[PROFILE.spouse.name + '|Spouse'].concat(PROFILE.kids.map(k => k.name + '|Son')).concat(['Sunita Mehta|Mother']).map(n => { const [nm, rel] = n.split('|'); return `<option ${c.nominee === nm ? 'selected' : ''} value="${nm}">${nm} (${rel})</option>`; }).join('')}</select></div>` : ''}
        </div></div>
        <div class="co-actions"><a class="btn btn-s" href="#/q/${pid}"><i class="ph-bold ph-arrow-left"></i>Back</a><button class="btn btn-p btn-lg" data-act="next" data-to="questions">Continue <i class="ph-bold ph-arrow-right"></i></button></div>`;
    }
    if (step === 'questions') {
      let blocked = false; let serious = false;
      const qs = (QS[pid] || []).map(q => {
        const ans = c.a[q.id]; const r = q[ans]; let extra = '';
        if (r && r.chips) {
          const sel = c.chips[q.id] || [];
          extra = `<div class="conds">${r.chips.map(ch => `<button class="${sel.includes(ch) ? 'on' : ''}" data-act="chip" data-q="${q.id}" data-v="${esc(ch)}">${ch}</button>`).join('')}</div>`;
          if (sel.some(s => PED_SERIOUS.includes(s))) { serious = true; blocked = true; extra += `<div class="notice err"><i class="ph-fill ph-stethoscope"></i><div><b>This needs a short medical review before the insurer can confirm.</b> Our expert sets it up, usually a 15-minute tele-call, and finds the plan most likely to accept it.<div class="na">${callBtn('btn-p btn-sm', 'Call ' + PHONE, p.name + ' medical review')}${cbBtn('btn-s btn-sm', p.name + ' medical review')}</div></div></div>`; }
          else if (sel.length) extra += `<div class="notice warn"><i class="ph-fill ph-info"></i><div>Covered after a 36-month waiting period. The premium goes up by about 8%, shown on the right. Declaring it now protects your future claims.</div></div>`;
          else extra += `<div class="notice info"><i class="ph-fill ph-hand-pointing"></i><div>Pick the condition so we can show the right waiting period.</div></div>`;
        } else if (r) {
          if (r.block) blocked = true;
          extra = `<div class="notice ${r.type}"><i class="ph-fill ph-${{ ok: 'check-circle', warn: 'warning', info: 'info', err: 'warning-octagon' }[r.type]}"></i><div>${r.text}${r.cta || r.link ? `<div class="na">${r.cta ? callBtn('btn-p btn-sm', 'Talk to an expert', p.name + ' · ' + q.id) : ''}${r.link ? `<a class="btn btn-s btn-sm" href="${r.link[0]}">${r.link[1]}</a>` : ''}</div>` : ''}</div></div>`;
        }
        const sub = typeof q.sub === 'function' ? q.sub() : q.sub;
        return `<div class="qn"><p>${q.q}</p>${sub ? `<div class="sub">${sub}</div>` : ''}<div class="yn"><button class="${ans === 'yes' ? 'on' : ''}" data-act="ans" data-q="${q.id}" data-v="yes">Yes</button><button class="${ans === 'no' ? 'on' : ''}" data-act="ans" data-q="${q.id}" data-v="no">No</button></div>${extra}</div>`;
      }).join('');
      body = `${stepper('questions')}<div class="panel"><h3><i class="ph-fill ph-chat-circle-text"></i>A few questions</h3><p class="small muted" style="margin:-6px 0 16px">These decide whether the policy pays when you claim. If you are unsure about one, answer yes and we will explain.</p>${qs}</div>
        <div class="co-actions"><a class="btn btn-s" href="#/buy/${pid}/details"><i class="ph-bold ph-arrow-left"></i>Back</a>${blocked ? `<button class="btn btn-p btn-lg" disabled>Continue</button><span class="tiny">${serious ? 'An expert needs to review this first.' : 'This cover can\'t be bought online with these answers.'}</span>` : `<button class="btn btn-p btn-lg" data-act="next" data-to="review">Continue <i class="ph-bold ph-arrow-right"></i></button>`}</div>`;
    }
    if (step === 'review') {
      const q = coQuote(); const ins = p.insurers.find(i => i.id === c.ins);
      const free = (p.cat === 'health') ? 'You have a 30-day free-look period: cancel for a refund, less a small charge for the days covered and any medical tests.' : p.cat === 'vehicle' ? 'You can cancel any time; the unused premium is refunded as per the insurer\'s short-period scale. Third-party cover cannot be cancelled while the vehicle is registered without proof of another policy.' : 'You can cancel within 15 days for a full refund if no claim is made.';
      const cs = [['excl', 'I have read what is not covered and the waiting periods.'], ['true', 'My answers are true and complete. I understand a wrong answer can lead to a claim being refused.'], ['share', `I agree to share my details and KYC with ${INSURERS[c.ins].name} to issue and service this policy.`]].concat(p.group ? [['grp', `I agree to join the group policy held by ${X.MPH} (master policyholder) and insured by ${INSURERS[c.ins].name}.`]] : []);
      const all = cs.every(x => c.c[x[0]]);
      body = `${stepper('review')}
        <div class="panel"><h3><i class="ph-fill ph-file-text"></i>Your plan</h3><table class="brk">${summaryKV(pid, c.o, q).map(k => `<tr><td>${k[0]}</td><td>${esc(k[1])}</td></tr>`).join('')}<tr><td>Insurer</td><td>${INSURERS[c.ins].name}</td></tr>${summaryKV(pid, c.o, q).some(k => k[1] === ins.plan) ? '' : `<tr><td>Insurer's plan</td><td>${ins.plan}</td></tr>`}<tr><td>Policy starts</td><td>${fmtDate(startDate(pid, c.o))}</td></tr><tr><td>Policy copy to</td><td>${esc(c.email)}</td></tr><tr><td>Nominee</td><td>${esc(c.nominee)}</td></tr></table></div>
        <div class="panel"><h3><i class="ph-fill ph-warning-circle"></i>Read before you pay</h3><div class="excl" tabindex="0"><b>Not covered</b><ul>${p.notCovered.map(x => `<li>${x}</li>`).join('')}</ul><b>Waiting periods</b><ul>${p.waiting.map(w => `<li>${w[0]}: ${w[1]}</li>`).join('')}</ul>${(c.chips.ped || []).length ? `<b>Declared conditions</b><ul><li>${c.chips.ped.join(', ')}: covered after 36 months.</li></ul>` : ''}<b>Cancellation</b><ul><li>${free}</li></ul></div>
          <div class="notice info" style="margin-top:12px"><i class="ph-fill ph-seal-check"></i><div>KYC completed through CKYC.</div></div></div>
        <div class="panel"><h3><i class="ph-fill ph-check-square"></i>Your consent</h3>${cs.map(x => `<label class="consent ${c.c[x[0]] ? 'on' : ''}"><input type="checkbox" data-on="consent" data-k="${x[0]}" ${c.c[x[0]] ? 'checked' : ''}><span>${x[1]}</span></label>`).join('')}</div>
        <div class="co-actions"><a class="btn btn-s" href="#/buy/${pid}/questions"><i class="ph-bold ph-arrow-left"></i>Back</a><button class="btn btn-p btn-lg" data-act="next" data-to="pay" ${all ? '' : 'disabled'}>Pay ${rs(q.total)} <i class="ph-bold ph-lock-simple"></i></button>${all ? '' : '<span class="tiny">Tick all to continue.</span>'}</div>`;
    }
    if (step === 'pay') body = payPane();
    page(p.cat, `<div class="wrap"><div class="crumb"><a href="#/">Home</a><i class="ph-bold ph-caret-right"></i><a href="#/q/${pid}">${p.name} quotes</a><i class="ph-bold ph-caret-right"></i><span>Checkout</span></div><div class="co"><div class="fade">${body}</div>${coSummary(step)}</div></div>`);
  }

  function payPane() {
    const c = S.co; const q = coQuote(); const m = c.pay;
    const apps = [['qr-code', 'Any UPI app'], ['scan', 'Scan QR'], ['at', 'UPI ID'], ['wallet', 'Saved UPI']];
    let pane = '';
    if (c.payState === 'otp') pane = `<h4 style="font-size:18px">Enter the OTP</h4><p class="small muted" style="margin:6px 0 0">Sent by your bank to +91 ${PROFILE.mobile.slice(0, 2)}•••• ••${PROFILE.mobile.slice(-3)} for ${rs(q.total)}.</p><div class="otp">${'123456'.split('').map((d, i) => `<input maxlength="1" inputmode="numeric" value="${d}" data-otp="${i}">`).join('')}</div>${c.payErr ? `<div class="notice err" style="margin-bottom:12px"><i class="ph-fill ph-x-circle"></i><div><b>Payment failed. Nothing was charged.</b> Check the OTP and try again, or pay another way.<div class="na">${callBtn('btn-s btn-sm', 'Get help', 'Payment failed')}</div></div></div>` : ''}<button class="btn btn-p btn-lg btn-block" data-act="otp">Verify and pay ${rs(q.total)}</button><p class="tiny" style="margin-top:10px">Didn't get it? <a href="#" data-act="resend" style="color:var(--g-dark);font-weight:600">Resend in 0:24</a></p>`;
    else if (c.payState === 'wait') pane = `<div class="processing"><div class="spin"></div><h4 style="font-size:19px">Approve ${rs(q.total)} on your UPI app</h4><p class="small muted" style="margin:0">A request has been sent to <b>arjunmehta@upi</b>. This page updates on its own.</p><div class="tiny" id="cd">Expires in 4:59</div></div>`;
    else if (c.payState === 'proc') pane = `<div class="processing"><div class="spin"></div><h4 style="font-size:19px">Issuing your policy</h4><div class="plist" id="plist">${['Payment received', 'KYC confirmed', 'Details sent to ' + INSURERS[c.ins].short, 'Policy issued'].map((t, i) => `<div data-i="${i}"><i class="ph ph-circle"></i>${t}</div>`).join('')}</div></div>`;
    else {
      if (m === 'upi') pane = `<div class="upi-apps">${apps.map((a, i) => `<button class="${c.upiApp === i ? 'on' : ''}" data-act="upiapp" data-i="${i}"><i class="ph-duotone ph-${a[0]}"></i>${a[1]}</button>`).join('')}</div><div class="inp"><label>UPI ID</label><input value="arjunmehta@upi"><i class="ph-fill ph-seal-check ok"></i></div><button class="btn btn-p btn-lg btn-block" style="margin-top:16px" data-act="pay">Pay ${rs(q.total)}</button>`;
      if (m === 'card') pane = `<div class="form"><div class="inp full"><label>Card number</label><input value="4111 1111 1111 1111" inputmode="numeric"></div><div class="inp"><label>Expiry</label><input value="12 / 29"></div><div class="inp"><label>CVV</label><input value="•••"></div><div class="inp full"><label>Name on card</label><input value="ARJUN MEHTA"></div></div><button class="btn btn-p btn-lg btn-block" style="margin-top:16px" data-act="card">Pay ${rs(q.total)}</button>`;
      if (m === 'nb') pane = `<div class="seg" style="margin-bottom:16px">${['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Bank', 'Other banks'].map((b, i) => `<button class="${(c.bank || 0) === i ? 'on' : ''}" data-act="bank" data-i="${i}" style="flex:1 1 45%">${b}</button>`).join('')}</div><button class="btn btn-p btn-lg btn-block" data-act="card">Pay ${rs(q.total)}</button>`;
    }
    const lock = c.payState === 'wait' || c.payState === 'proc';
    return `${stepper('pay')}<div class="pay"><div class="tabs">${[['upi', 'UPI', 'qr-code'], ['card', 'Debit or credit card', 'credit-card'], ['nb', 'Net banking', 'bank']].map(t => `<button class="${m === t[0] ? 'on' : ''}" data-act="paym" data-m="${t[0]}" ${lock ? 'disabled' : ''}><i class="ph-duotone ph-${t[2]}"></i>${t[1]}</button>`).join('')}</div>
      <div class="pane">${pane}<div class="secure"><i class="ph-fill ph-lock-simple"></i>256-bit encrypted. Premium is paid to ${INSURERS[c.ins].name}.</div></div></div>
      ${lock ? '' : `<div class="co-actions"><a class="btn btn-s" href="#/buy/${c.pid}/review"><i class="ph-bold ph-arrow-left"></i>Back</a></div>`}`;
  }

  function runPayment() {
    const c = S.co; c.payState = 'proc'; c.payErr = false; render(true);
    const items = () => document.querySelectorAll('#plist div');
    let i = 0;
    const tick = () => {
      const el = items()[i]; if (el) { el.classList.add('on'); el.querySelector('i').className = 'ph-fill ph-check-circle'; }
      i++; if (i < 4) setTimeout(tick, 650); else setTimeout(() => { const pol = issue(c.pid, c.ins, c.o, c); S.co = null; save(); go('#/done/' + pol.id); }, 500);
    };
    setTimeout(tick, 600);
  }
  function rnd(n) { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; }
  function issue(pid, insId, o, c) {
    const p = P[pid]; const q = quote(pid, insId, Object.assign({}, o, c && c.a && c.a.ped === 'yes' && (c.chips.ped || []).length ? { ped: true } : {}));
    const pre = { health: 'HLT', topup: 'STU', vector: 'VBD', pa: 'PAC', car: 'PCV', bike: 'TWV', fraud: 'CYB', valuables: 'GAD' }[pid];
    const start = startDate(pid, o); const end = new Date(start.getTime() + 364 * DAY);
    const pol = {
      id: 'p' + Date.now().toString(36), product: pid, ins: insId, plan: p.insurers.find(i => i.id === insId).plan,
      policyNo: pre + '/' + insId.slice(0, 3).toUpperCase() + '/' + String(today.getFullYear()).slice(2) + '/' + rnd(7), payRef: 'SYM' + rnd(10),
      issued: new Date().toISOString(), start: start.toISOString(), end: end.toISOString(), total: q.total, base: q.base, gst: q.gst, lines: q.lines,
      kv: summaryKV(pid, o, q), si: siOf(pid, o), o: JSON.parse(JSON.stringify(o)), email: (c && c.email) || S.email, nominee: (c && c.nominee) || PROFILE.nominee.name,
      declared: c && c.chips && c.chips.ped || []
    };
    S.policies.unshift(pol); if (c && c.email) S.email = c.email; save(); return pol;
  }

  /* ── Confirmation & cross-sell ─────────── */
  function done(id) {
    const pol = S.policies.find(x => x.id === id); if (!pol) return account();
    const p = P[pol.product], I = INSURERS[pol.ins];
    const isDef = (pol.email || '').toLowerCase() === PROFILE.defaultEmail;
    S.ui.recs = S.ui.recs || {};
    if (!S.ui.recs[id]) S.ui.recs[id] = recList(3, S.policies).filter(r => r.id !== pol.product);
    const recs = S.ui.recs[id];
    const out = leftOut(S.policies);
    const xs = recs.map(r => { const ri = recIns(r.id); const pr = quote(r.id, ri.id, defaults(r.id)).total; const bought = S.ui['xs_' + r.id];
      return `<div class="xs-item ${bought ? 'bought' : ''}"><span class="ic" style="background:${ART[r.id][0]}">${art(r.id)}</span><div><h4>${P[r.id].name}</h4><p>${r.f.why}</p>${bought ? `<p style="color:var(--g-deep);font-weight:600"><i class="ph-fill ph-check-circle"></i> Added · ${esc(bought)}</p>` : ''}</div>
        <div class="r">${bought ? `<a class="btn btn-s btn-sm" href="#/policy/${S.policies.find(x => x.policyNo === bought).id}">View policy</a>` : `<div><b>${rs(pr)}</b><small>a year · ${INSURERS[ri.id].short}</small></div><div style="display:flex;gap:6px;margin-top:8px;justify-content:flex-end;flex-wrap:wrap"><a class="btn btn-ghost btn-sm" href="#/q/${r.id}">Compare</a>${FULL.includes(r.id) ? `<button class="btn btn-p btn-sm" data-act="buy" data-pid="${r.id}" data-ins="${ri.id}">Continue</button>` : `<button class="btn btn-p btn-sm" data-act="quick" data-pid="${r.id}">Add</button>`}</div>${FULL.includes(r.id) ? '<small style="display:block;margin-top:6px">Needs a few health questions</small>' : ''}`}</div></div>`; }).join('');
    page('', `<div class="wrap" style="max-width:1080px">
      <div class="done-hero fade"><div class="tick"><i class="ph-bold ph-check"></i></div><span class="eyebrow" style="color:var(--g-bright)">${p.group ? 'Plan active' : 'Policy issued'}</span><h1>Your ${p.name.toLowerCase()} is ${new Date(pol.start) > plus(1) ? 'confirmed' : 'active'}, ${PROFILE.first}.</h1><p>${p.group ? I.name + ' has issued your Certificate of Insurance under the ' + X.MPH + ' group policy. ' : I.name + ' has issued your policy. '}${pol.product === 'car' || pol.product === 'bike' ? 'Cover starts ' + fmtDate(pol.start) + ', the day after your current policy ends, so there is no gap.' : 'Cover starts ' + fmtDate(pol.start) + '.'}</p>
        <div class="done-grid"><div><span>${p.group ? 'Certificate no.' : 'Policy number'}</span><b>${pol.policyNo}</b></div><div><span>Insurer</span><b>${I.short} · ${pol.plan}</b></div><div><span>${p.group ? 'Amount paid' : 'Premium paid'}</span><b>${rs(pol.total)}</b></div><div><span>Valid till</span><b>${fmtDate(pol.end)}</b></div></div>
        <div style="display:flex;gap:10px;margin-top:22px;flex-wrap:wrap"><a class="btn btn-p" href="#/policy/${pol.id}"><i class="ph-bold ph-file-text"></i>${p.group ? 'View certificate' : 'View policy copy'}</a><button class="btn btn-s" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" data-act="download" data-id="${pol.id}"><i class="ph-bold ph-download-simple"></i>Download PDF</button></div></div>

      <div class="grid" style="grid-template-columns:1.1fr .9fr;margin-top:24px;align-items:start" id="dgrid">
        <div class="xsell fade"><span class="eyebrow">Complete your protection</span><h2 style="margin-top:6px">Picked for you, now that you have ${p.short.toLowerCase()} cover</h2><p class="small muted" style="margin:8px 0 0">Your details and KYC are already verified, so each takes one tap and a separate payment. Every cover has its own policy and its own consent; nothing is pre-selected.</p>
          ${xs || '<p class="muted">You have every cover we would suggest right now.</p>'}
          ${out.length ? `<div class="leftout"><b style="color:var(--ink);font-size:13.5px">Left out on purpose</b>${out.map(o => `<div><i class="ph-fill ph-minus-circle"></i><span>${o.why}</span></div>`).join('')}</div>` : ''}</div>
        <div>
          <div class="panel" style="margin-bottom:16px" id="mailcard">${mailCard(pol, isDef)}</div>
          <div class="panel"><h3><i class="ph-fill ph-list-numbers"></i>What happens next</h3><div class="wait" style="gap:10px">${(p.cat === 'vehicle' ? [['Now', 'Policy copy sent. Keep it on your phone; it is valid proof of insurance.'], [fmtDate(pol.start), 'Cover starts.'], ['Claims', 'Call ' + PHONE + ', any time.'], [fmtDate(new Date(new Date(pol.end).getTime() - 30 * DAY)), 'We remind you to renew.']] : p.cat === 'health' && pol.product !== 'vector' ? [['Now', 'Policy copy and e-card sent.'], ['In 30 days', 'Waiting period for illness ends.'], ['Claims', 'Show the e-card at any network hospital, or call ' + PHONE + '.'], ['Free look', 'Cancel within 30 days for a refund.']] : [['Now', 'Policy copy sent.'], [fmtDate(pol.start), 'Cover starts.'], ['Claims', 'Call ' + PHONE + ' or email support@symboinsurance.com.']]).map(w => `<div style="background:var(--surface-2)"><b style="color:var(--blue)">${w[0]}</b><span>${w[1]}</span></div>`).join('')}</div>
            <div class="helpcard" style="margin-top:14px"><h4><i class="ph-fill ph-headset" style="color:var(--g-dark)"></i>Claims and questions</h4><div class="num" style="margin-top:6px"><i class="ph-fill ph-phone-call"></i>${PHONE}</div><div class="acts">${callBtn('btn-p btn-sm', 'Call now', 'After purchase')}<a class="btn btn-s btn-sm" href="#/account">My policies</a></div></div></div>
        </div></div></div>`);
    if (innerWidth < 900) { const g = document.getElementById('dgrid'); if (g) g.style.gridTemplateColumns = '1fr'; }
    mountMail(pol);
  }
  function mailCard(pol, isDef) {
    if (isDef) return `<h3><i class="ph-fill ph-envelope-simple"></i>Get your policy copy by email</h3><p class="small muted" style="margin:-6px 0 12px">Your policy copy is ready. Add your email and we will send it with your e-card.</p><div class="inp em"><label>Your email</label><input type="email" id="em2" placeholder="you@example.com" autocomplete="email"></div><button class="btn btn-p btn-block" style="margin-top:12px" data-act="sendmail" data-id="${pol.id}"><i class="ph-bold ph-paper-plane-tilt"></i>Send policy copy</button>`;
    return `<h3><i class="ph-fill ph-envelope-simple-open"></i>Policy copy sent</h3><div class="notice ok"><i class="ph-fill ph-check-circle"></i><div>Sent to <b>${esc(pol.email)}</b> with your policy PDF and e-card. Not in your inbox? Check spam, or <a href="#" data-act="changemail" data-id="${pol.id}" style="font-weight:600;text-decoration:underline">use another email</a>.</div></div><div class="mailbox" style="margin-top:14px"><div class="mh"><span class="av"><img src="/access/symbo-mark.png" alt=""></span><div><b>Team Symbo</b><span>to ${esc(pol.email)}</span></div><span class="tm">just now</span></div><div class="mb"><iframe id="mailframe" title="Policy email" loading="lazy"></iframe></div></div>`;
  }
  function mountMail(pol) { const f = document.getElementById('mailframe'); if (f) f.srcdoc = emailHTML(pol); }

  function quickAdd(pid) {
    const p = P[pid], ri = recIns(pid), o = defaults(pid), q = quote(pid, ri.id, o), I = INSURERS[ri.id];
    S.ui.qa = { pid, ins: ri.id, c1: false, c2: false, a: {} };
    (QS[pid] || []).forEach(x => S.ui.qa.a[x.id] = x.def);
    const draw = () => {
      const st = S.ui.qa;
      modal(`<div class="mh"><h3>Add ${p.name}</h3><button class="x" data-act="close"><i class="ph-bold ph-x"></i></button></div><div class="mb">
        <div class="summary" style="box-shadow:none"><div class="top"><span class="lgw"><img src="${I.logo}" alt=""></span><div><b>${ri.plan}</b><span>${I.name}</span></div></div>${summaryKV(pid, o, q).map(k => `<div class="kv"><span>${k[0]}</span><span>${esc(k[1])}</span></div>`).join('')}<div class="tot"><span class="small muted">Total a year</span><b>${rs(q.total)}</b></div></div>
        <div class="excl" style="margin-top:14px;max-height:130px"><b>Not covered</b><ul>${p.notCovered.slice(0, 4).map(x => `<li>${x}</li>`).join('')}</ul><b>Waiting period</b><ul>${p.waiting.map(w => `<li>${w[0]}: ${w[1]}</li>`).join('')}</ul></div>
        ${(QS[pid] || []).map(x => { const r = x[st.a[x.id]]; const sub = typeof x.sub === 'function' ? x.sub() : x.sub; return `<div class="qn" style="margin-top:12px;padding:12px 14px"><p style="font-size:14px;margin-bottom:8px">${x.q}</p>${sub ? `<div class="sub">${sub}</div>` : ''}<div class="yn"><button class="${st.a[x.id] === 'yes' ? 'on' : ''}" data-act="qaans" data-q="${x.id}" data-v="yes">Yes</button><button class="${st.a[x.id] === 'no' ? 'on' : ''}" data-act="qaans" data-q="${x.id}" data-v="no">No</button></div>${r && r.text ? `<div class="notice ${r.type}"><i class="ph-fill ph-info"></i><div>${r.text}${r.cta ? `<div class="na">${callBtn('btn-p btn-sm', 'Talk to an expert', p.name + ' cross-sell · ' + x.id)}</div>` : ''}</div></div>` : ''}</div>`; }).join('')}
        <label class="consent ${st.c1 ? 'on' : ''}" style="margin-top:14px"><input type="checkbox" data-on="qa" data-k="c1" ${st.c1 ? 'checked' : ''}><span>I have read what is not covered and want to buy this cover.</span></label>
        <label class="consent ${st.c2 ? 'on' : ''}"><input type="checkbox" data-on="qa" data-k="c2" ${st.c2 ? 'checked' : ''}><span>Use my details and KYC on file, and share them with ${I.short} for this policy.</span></label>
        ${st.busy ? `<div class="processing" style="padding:20px"><div class="spin"></div><b>Approve ${rs(q.total)} on your UPI app</b></div>` : `<button class="btn btn-p btn-lg btn-block" style="margin-top:14px" data-act="qapay" ${st.c1 && st.c2 && !(QS[pid] || []).some(x => (x[st.a[x.id]] || {}).block) ? '' : 'disabled'}><i class="ph-bold ph-lightning"></i>Pay ${rs(q.total)} with arjunmehta@upi</button><p class="tiny" style="text-align:center;margin:10px 0 0">Want a different insurer or cover? <a href="#/q/${pid}" style="color:var(--g-dark);font-weight:600">Compare all quotes</a></p>`}
      </div>`);
    };
    S.ui.qaDraw = draw; draw();
  }

  /* ── Policy copy (printable) ───────────── */
  function policyDoc(id, autoprint) {
    const pol = S.policies.find(x => x.id === id); if (!pol) return account();
    const p = P[pol.product], I = INSURERS[pol.ins];
    const pr = PROFILE; const v = p.cat === 'vehicle' ? veh(pol.product) : null;
    const insured = pol.product === 'health' || pol.product === 'topup' ? [[pr.first + ' ' + pr.last, 'Self', pr.dob, pr.gender]].concat(pol.o.spouse ? [[pr.spouse.name, 'Spouse', pr.spouse.dob, pr.spouse.gender]] : []).concat(pr.kids.slice(0, pol.o.kids || 0).map(k => [k.name, 'Son', k.dob, k.gender])) : [[pr.first + ' ' + pr.last, 'Self', pr.dob, pr.gender]];
    app.innerHTML = `<style>
      .docbar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line-2)}.docbar .wrap{display:flex;align-items:center;gap:10px;height:62px}
      .docw{background:#eceae8;padding:28px 12px 60px}.doc{max-width:820px;margin:0 auto;background:#fff;box-shadow:0 10px 40px -10px rgba(0,0,0,.25);position:relative;overflow:hidden}
      .doc .wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}.doc .wm span{font-family:var(--fd);font-size:120px;font-weight:700;letter-spacing:.1em;color:rgba(1,58,81,.045);transform:rotate(-30deg)}
      .doc>*{position:relative;z-index:1}
      .dstrip{display:flex;align-items:center;justify-content:space-between;padding:22px 32px;border-bottom:3px solid var(--g)}
      .dstrip .r{text-align:right}.dstrip .r b{display:block;font-family:var(--fd);font-size:15px;color:var(--blue)}.dstrip .r span{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted-2);font-weight:600}
      .dhero{background-color:var(--dark);background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1px);background-size:16px 16px;color:#fff;padding:26px 32px;display:flex;justify-content:space-between;gap:20px;align-items:center}
      .dhero h2{color:#fff;font-size:26px}.dhero p{margin:6px 0 0;color:rgba(255,255,255,.7);font-size:13px}.dhero .ilg{background:#fff;border-radius:10px;padding:8px 12px;height:58px;display:flex;align-items:center}.dhero .ilg img{max-height:42px;max-width:150px}
      .dsec{padding:20px 32px;border-bottom:1px solid var(--line-2)}.dsec h4{font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--g-dark);margin-bottom:12px;display:flex;justify-content:space-between}
      .dgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 20px}.dgrid div span{display:block;font-size:11px;color:var(--muted-2);text-transform:uppercase;letter-spacing:.06em;font-weight:600}.dgrid div b{font-family:var(--fd);font-size:14px;font-weight:600}
      .dt{width:100%;border-collapse:collapse;font-size:13px}.dt th{text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted-2);padding:8px 10px;background:var(--surface-2);border-bottom:1px solid var(--line-2)}.dt td{padding:8px 10px;border-bottom:1px solid #f1efee}.dt td.r,.dt th.r{text-align:right}
      .dcols{display:grid;grid-template-columns:1fr 1fr;gap:24px}.dcols ul{margin:0;padding-left:18px;font-size:13px;line-height:1.6}
      .dfoot{padding:16px 32px;font-size:11px;color:var(--muted-2);display:flex;justify-content:space-between;gap:16px;background:var(--surface-2)}
      @media (max-width:720px){.dgrid{grid-template-columns:1fr 1fr}.dcols{grid-template-columns:1fr}.dhero{flex-direction:column;align-items:flex-start}.dsec,.dstrip,.dhero,.dfoot{padding-left:18px;padding-right:18px}}
      @media print{.docbar,.fab{display:none!important}.docw{background:#fff;padding:0}.doc{box-shadow:none;max-width:none}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      </style>
      <div class="docbar noprint"><div class="wrap"><a class="btn btn-s btn-sm" href="#/done/${pol.id}"><i class="ph-bold ph-arrow-left"></i>Back</a><b style="font-family:var(--fd);flex:1">Policy copy · ${pol.policyNo}</b><button class="btn btn-p btn-sm" data-act="print"><i class="ph-bold ph-download-simple"></i>Download PDF</button></div></div>
      <div class="docw"><div class="doc"><div class="wm"><span>SPECIMEN</span></div>
        <div class="dstrip"><a class="brand" href="#/"><img src="/access/symbo-mark.png" alt=""><span>Symbo<b>Shop</b></span></a><div class="r"><span>${p.cat === 'vehicle' ? 'Certificate of Insurance and Policy Schedule' : p.group ? 'Certificate of Insurance · Group policy' : 'Policy Schedule'}</span><b>${pol.policyNo}</b></div></div>
        <div class="dhero"><div><span class="eyebrow" style="color:var(--g-bright)">${p.name}</span><h2 style="margin-top:6px">${pol.plan}</h2><p>Issued ${fmtDate(pol.issued)} · Payment ref ${pol.payRef}</p></div><div class="ilg"><img src="${I.logo}" alt="${esc(I.name)}"></div></div>
        <div class="dsec"><h4>${p.group ? 'Member' : 'Policyholder'} <span style="color:var(--g)">● Active</span></h4><div class="dgrid">
          <div><span>Name</span><b>${pr.first} ${pr.last}</b></div><div><span>Mobile</span><b>+91 ${pr.mobile}</b></div><div><span>Email</span><b style="word-break:break-all">${esc(pol.email)}</b></div>
          <div><span>Address</span><b>${pr.address}, ${pr.city} ${pr.pin}</b></div><div><span>Period of insurance</span><b>${fmtDate(pol.start)} to ${fmtDate(pol.end)}</b></div><div><span>Insurer</span><b>${I.name}</b></div>
          ${pol.nominee && !(p.cat === 'vehicle' && pol.o.paOut) ? `<div><span>Nominee</span><b>${esc(pol.nominee)}</b></div>` : ''}<div><span>${p.cat === 'vehicle' ? 'IDV' : 'Sum insured'}</span><b>${pol.si ? rs(pol.si) : 'Third-party only'}</b></div><div><span>Insurance broker</span><b>Symbo</b></div>${p.group ? `<div><span>Master policyholder</span><b>${X.MPH}</b></div><div><span>Master policy no.</span><b>MP/${pol.ins.slice(0, 3).toUpperCase()}/VIV/26/00417</b></div>` : ''}</div></div>
        ${v ? `<div class="dsec"><h4>Vehicle</h4><div class="dgrid"><div><span>Registration</span><b>${v.reg}</b></div><div><span>Make and model</span><b>${v.make} ${v.model} ${v.variant}</b></div><div><span>Year · cc · fuel</span><b>${new Date(v.regDate).getFullYear()} · ${v.cc} cc · ${v.fuel}</b></div><div><span>Engine no.</span><b>${v.engine}</b></div><div><span>Chassis no.</span><b>${v.chassis}</b></div><div><span>No-claim bonus</span><b>${pol.o.plan === 'tp' ? 'n/a' : (pol.kv.find(k => k[0] === 'No-claim bonus') || ['', '0%'])[1]}</b></div></div></div>` : ''}
        ${pol.product === 'valuables' ? `<div class="dsec"><h4>Device</h4><div class="dgrid"><div><span>Model</span><b>${pr.phone.model}</b></div><div><span>IMEI</span><b>${pr.phone.imei}</b></div><div><span>Invoice value</span><b>${rs(pr.phone.value)}</b></div></div></div>` : ''}
        <div class="dsec"><h4>Insured ${insured.length > 1 ? 'members' : 'person'}</h4><table class="dt"><tr><th>Name</th><th>Relation</th><th>Date of birth</th><th>Gender</th></tr>${insured.map(m => `<tr><td>${m[0]}</td><td>${m[1]}</td><td>${fmtDate(m[2])}</td><td>${m[3]}</td></tr>`).join('')}</table>${pol.declared && pol.declared.length ? `<p style="font-size:12.5px;margin:10px 0 0;color:var(--amber)">Declared conditions: ${pol.declared.join(', ')}. Covered after 36 months of continuous cover.</p>` : ''}</div>
        <div class="dsec"><h4>Cover and premium</h4><div class="dcols"><table class="dt">${pol.kv.map(k => `<tr><td>${k[0]}</td><td class="r">${esc(k[1])}</td></tr>`).join('')}</table>
          <table class="dt">${pol.lines.map(l => `<tr><td>${l[0]}</td><td class="r">${typeof l[1] === 'number' ? (l[1] < 0 ? '− ' + rs(-l[1]) : rs(l[1])) : l[1]}</td></tr>`).join('')}<tr><td><b>${p.group ? 'Total paid' : 'Total premium paid'}</b></td><td class="r"><b>${rs(pol.total)}</b></td></tr></table></div></div>
        <div class="dsec"><h4>What's covered and what's not</h4><div class="dcols"><ul>${p.covered.map(x => `<li>${x}</li>`).join('')}</ul><ul style="color:var(--muted)">${p.notCovered.map(x => `<li>${x}</li>`).join('')}</ul></div>
          <p style="font-size:12.5px;margin:12px 0 0"><b>Waiting periods:</b> ${p.waiting.map(w => w[0] + ': ' + w[1]).join('; ')}.</p></div>
        ${p.group ? `<div class="dsec"><h4>Services included (provided by ${X.MPH})</h4><table class="dt">${p.vas.map(v => `<tr><td>${v[1]}</td><td class="r">${v[2]}</td></tr>`).join('')}</table></div>` : ''}<div class="dsec"><h4>Claims</h4><div class="dcols"><div style="font-size:13px"><b style="font-family:var(--fd)">Through Symbo</b><br>Call ${PHONE}<br>support@symboinsurance.com<br>Mon to Sat, 9 AM to 6 PM; claims intimation 24x7</div><div style="font-size:13px"><b style="font-family:var(--fd)">Steps</b><ol style="margin:4px 0 0;padding-left:18px">${p.claim.map(c => `<li>${c[0]}</li>`).join('')}</ol></div></div></div>
        <div class="dsec" style="font-size:12px;color:var(--muted)"><b style="color:var(--ink)">Important.</b> This schedule must be read with the policy wording of ${I.name}, which forms part of the contract. ${p.cat === 'health' ? 'You have a free-look period of 30 days from receipt of this policy.' : ''} If the information given in the proposal is untrue or incomplete, the insurer may refuse a claim. For grievances, write to support@symboinsurance.com; if not resolved in 14 days, use Bima Bharosa (bimabharosa.irdai.gov.in) or the Insurance Ombudsman.</div>
        <div class="dfoot"><span>Insurance is the subject matter of solicitation.</span><span>Generated ${fmtDate(new Date())} · Page 1 of 1</span></div>
      </div></div>`;
    if (autoprint) setTimeout(() => window.print(), 500);
  }

  /* ── Email (policy copy) ───────────────── */
  function emailHTML(pol) {
    const p = P[pol.product], I = INSURERS[pol.ins]; const base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const abs = u => /^https?:/.test(u) ? u : (u[0] === '/' ? location.origin + u : base + u);
    const row = (k, v) => `<tr><td style="padding:8px 0;font-size:14px;color:#666;border-bottom:1px solid #EAEAEA">${k}</td><td align="right" style="padding:8px 0;font-size:14px;color:#1A1A1A;font-weight:600;border-bottom:1px solid #EAEAEA">${v}</td></tr>`;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><style>body{margin:0;font-family:Inter,Arial,sans-serif}a{text-decoration:none}</style></head><body style="background:#fff">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="600" style="max-width:600px;width:100%" cellpadding="0" cellspacing="0">
      <tr><td style="height:4px;background:#00C46A"></td></tr>
      <tr><td align="center" style="padding:24px"><img src="${abs('/access/symbo-logo.png')}" width="110" alt="SYMBO" style="display:block"></td></tr>
      <tr><td style="padding:0 24px"><table width="100%" style="background:#111;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 24px">
        <img src="${abs('assets/shield-green.png')}" width="52" height="52" alt="" style="display:block;margin:0 auto 14px">
        <p style="margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#00C46A">Policy confirmation</p>
        <h1 style="margin:0 0 8px;font-size:27px;line-height:34px;font-weight:700;color:#fff">Your ${p.name} is ${new Date(pol.start) > plus(1) ? 'confirmed' : 'now active'}</h1>
        <p style="margin:0 0 18px;font-size:15px;color:#B8BCC0">Policy ${pol.policyNo} · ${I.short}</p>
        <span style="display:inline-block;background:#00C46A;border-radius:24px;padding:9px 18px;font-size:14px;font-weight:600;color:#fff">&#10003;&nbsp; Policy issued successfully</span>
        <div style="height:1px;background:#2A2A2A;margin:24px 0 18px"></div>
        <p style="margin:0 0 10px;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#7A7E82">Insured by</p>
        <span style="display:inline-block;background:#fff;border-radius:10px;padding:8px 12px"><img src="${abs(I.logo)}" height="36" alt="${esc(I.name)}" style="display:block;height:36px"></span>
      </td></tr></table></td></tr>
      <tr><td style="padding:28px 24px 8px"><p style="margin:0 0 14px;font-size:16px;font-weight:600;color:#1A1A1A">Hi ${PROFILE.first},</p>
        <p style="margin:0 0 14px;font-size:15px;line-height:25px;color:#444">Your ${p.name.toLowerCase()} from ${I.name} is issued. Your policy copy is attached and linked below. Keep it handy; you will need the policy number for any claim.</p>
        <p style="margin:0;font-size:15px;line-height:24px;color:#444">Best regards,<br><b style="color:#1A1A1A">Team Symbo</b></p></td></tr>
      <tr><td style="padding:18px 24px 0"><table width="100%" style="background:#F8F9FA;border:1px solid #EAEAEA;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:20px">
        <p style="margin:0 0 10px;font-size:18px;font-weight:600;color:#1A1A1A">Policy summary</p><table width="100%" cellpadding="0" cellspacing="0">
        ${row('Plan', pol.plan)}${row('Cover', pol.si ? rs(pol.si) : 'Third-party')}${row('Period', fmtDate(pol.start) + ' to ' + fmtDate(pol.end))}${row('Premium paid', rs(pol.total))}</table>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr><td width="50%" style="padding-right:6px"><a href="${location.origin + location.pathname}#/policy/${pol.id}" target="_blank" style="display:block;background:#00C46A;color:#fff;border-radius:8px;text-align:center;font-size:15px;font-weight:600;line-height:46px">View policy</a></td><td width="50%" style="padding-left:6px"><a href="${location.origin + location.pathname}#/print/${pol.id}" target="_blank" style="display:block;background:#fff;color:#111;border:1px solid #D5D7DA;border-radius:8px;text-align:center;font-size:15px;font-weight:600;line-height:44px">Download PDF</a></td></tr></table>
      </td></tr></table></td></tr>
      <tr><td style="padding:14px 24px 0"><table width="100%" style="border:1px solid #EAEAEA;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:18px 20px">
        <p style="margin:0;font-size:18px;font-weight:600;color:#1A1A1A">Need help or want to claim?</p>
        <p style="margin:8px 0 0;font-size:14px;line-height:22px;color:#666">Call <b style="color:#00A85A">${PHONE}</b> or write to <a href="mailto:support@symboinsurance.com" style="color:#00A85A;font-weight:600">support@symboinsurance.com</a>.</p></td></tr></table></td></tr>
      <tr><td style="padding:22px 24px 30px;font-size:11px;line-height:17px;color:#999">You received this because you bought a policy on SymboShop. Insurance is the subject matter of solicitation. Read the policy wording for full terms.</td></tr>
      </table></td></tr></table></body></html>`;
  }

  /* ── Account ───────────────────────────── */
  function account() {
    const list = S.policies;
    page('', `<div class="wrap" style="max-width:980px"><div class="crumb"><a href="#/">Home</a><i class="ph-bold ph-caret-right"></i><span>My policies</span></div>
      <div class="phead"><h1>My policies</h1><p>Every policy you bought on SymboShop, with documents, renewals and claims.</p></div>
      ${list.length ? list.map(pol => { const I = INSURERS[pol.ins]; return `<div class="pol fade"><span class="lgw"><img src="${I.logo}" alt=""></span><div><h4>${P[pol.product].name} · ${pol.plan}</h4><p>${pol.policyNo} · ${fmtDate(pol.start)} to ${fmtDate(pol.end)} · ${rs(pol.total)}</p></div><div class="acts"><a class="btn btn-s btn-sm" href="#/policy/${pol.id}"><i class="ph-bold ph-file-text"></i>Policy</a><button class="btn btn-s btn-sm" data-act="claim" data-id="${pol.id}"><i class="ph-bold ph-lifebuoy"></i>Claim</button></div></div>`; }).join('') :
        `<div class="empty"><i class="ph-duotone ph-shield"></i><h3 style="margin-top:12px">No policies yet</h3><p class="muted">Covers you buy appear here with their documents.</p><a class="btn btn-p" href="#recs">See covers picked for you</a></div>`}
      <div class="panel" style="margin-top:24px"><h3><i class="ph-fill ph-car-profile"></i>Renewals coming up</h3>${[['car', PROFILE.car], ['bike', PROFILE.bike]].map(([id, v]) => { const own = list.find(x => x.product === id); return `<div class="person"><span class="av"><i class="ph-duotone ph-${P[id].icon}"></i></span><div><b>${v.make} ${v.model} · ${v.reg}</b><span>${own ? 'Renewed · ' + own.policyNo : 'Policy with ' + INSURERS[v.prev].short + ' ends ' + fmtDate(v.expiry) + ' (' + Math.round((v.expiry - today) / DAY) + ' days)'}</span></div>${own ? '<span class="chip"><i class="ph-fill ph-check-circle"></i>Done</span>' : `<a class="btn btn-p btn-sm" style="margin-left:auto" href="#/q/${id}">Renew</a>`}</div>`; }).join('')}</div>
      ${list.length ? `<p class="tiny" style="margin-top:18px"><a href="#" data-act="clear" style="text-decoration:underline">Start over</a> (clears policies on this device)</p>` : ''}
    </div>`);
  }
  function claimModal(id) {
    const pol = S.policies.find(x => x.id === id); const p = P[pol.product];
    modal(`<div class="mh"><h3>Start a claim</h3><button class="x" data-act="close"><i class="ph-bold ph-x"></i></button></div><div class="mb"><p class="small muted" style="margin:0 0 14px">${p.name} · ${pol.policyNo}</p><div class="wait">${p.claim.map((c, i) => `<div style="background:var(--surface-2)"><b style="color:var(--blue);min-width:24px">${i + 1}</b><span><b style="color:var(--ink);min-width:0;font-family:var(--fd)">${c[0]}.</b> ${c[1]}</span></div>`).join('')}</div>
      <div class="exit" style="max-width:none;margin-top:16px"><div class="num">${PHONE}</div><div class="pts"><span><i class="ph-fill ph-check-circle"></i>Claims intimation 24x7</span><span><i class="ph-fill ph-check-circle"></i>One person till it's settled</span></div></div></div>
      <div class="mf"><a class="btn btn-p btn-block" href="${TEL}"><i class="ph-bold ph-phone-call"></i>Call now</a><button class="btn btn-s btn-block" data-act="callback" data-ctx="Claim ${pol.policyNo}">Request a callback</button></div>`);
  }

  /* ── Modals: call, callback, exit intent ─ */
  function modal(html, cls) { closeModal(); const d = document.createElement('div'); d.className = 'scrim'; d.id = 'scrim'; d.innerHTML = `<div class="modal ${cls || ''}" role="dialog" aria-modal="true">${html}</div>`; d.addEventListener('click', e => { if (e.target === d) closeModal(); }); document.body.appendChild(d); }
  function closeModal() { const d = document.getElementById('scrim'); if (d) d.remove(); }
  function expertModal(kind, ctx) {
    const exit = kind === 'exit';
    modal(`<div class="top"><button class="x" data-act="close" aria-label="Close"><i class="ph-bold ph-x"></i></button><div class="agent"><span class="av"><i class="ph-fill ph-headset"></i></span><div><b>Symbo insurance experts</b><span>Licensed advisors for every insurer we offer</span></div></div>
      <h3>${exit ? 'Need help? Talk to a Symbo expert.' : 'Talk to a Symbo expert'}</h3><p>${exit ? 'Stuck on a choice or a question? An expert can compare plans with you and finish this in about 5 minutes. Free, no obligation.' : 'Compare plans, check what is not covered, or get help with a claim. Free, no obligation.'}</p></div>
      <div class="bd"><div class="num">${PHONE}</div><div class="pts"><span><i class="ph-fill ph-check-circle"></i>Toll-free</span><span><i class="ph-fill ph-check-circle"></i>Mon to Sat, 9 AM to 6 PM</span><span><i class="ph-fill ph-check-circle"></i>All insurers</span></div>
        <a class="btn btn-p btn-lg btn-block" href="${TEL}" data-act="dial"><i class="ph-bold ph-phone-call"></i>Call now</a><button class="btn btn-s btn-lg btn-block" data-act="callback" data-ctx="${esc(ctx || (exit ? 'Exit intent' : ''))}"><i class="ph-bold ph-clock-countdown"></i>Request a callback</button>
        ${exit ? '<button class="btn btn-ghost btn-sm" data-act="close" style="align-self:center">Continue on my own</button>' : ''}</div>`, 'exit');
  }
  function callbackModal(ctx) {
    const slots = ['In 10 minutes', 'In 1 hour', 'This evening', 'Tomorrow morning'];
    S.ui.slot = S.ui.slot || slots[0];
    const topic = /claim/i.test(ctx) ? 'A claim' : /review|medical/i.test(ctx) ? 'Medical review' : (Object.values(P).find(p => (ctx || '').indexOf(p.name) === 0) || {}).name || 'Choosing a cover';
    modal(`<div class="mh"><h3>Request a callback</h3><button class="x" data-act="close"><i class="ph-bold ph-x"></i></button></div><div class="mb"><div class="form" style="grid-template-columns:1fr">
      <div class="inp"><label>Name</label><input value="${PROFILE.first} ${PROFILE.last}"></div><div class="inp"><label>Mobile</label><input value="+91 ${PROFILE.mobile}"></div>
      <div class="inp"><label>About</label><select id="cbt">${['Choosing a cover', 'Medical review', 'A claim', 'Renewal'].concat(Object.values(P).map(p => p.name)).filter((v, i, a) => a.indexOf(v) === i).map(t => `<option ${t === topic ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="inp"><label>When</label><div class="seg">${slots.map(s => `<button class="${S.ui.slot === s ? 'on' : ''}" data-act="slot" data-v="${s}" data-ctx="${esc(ctx || '')}">${s}</button>`).join('')}</div></div></div>
      <p class="tiny" style="margin:14px 0 0">A Symbo expert will call from ${PHONE}. We use your number only for this call.</p></div>
      <div class="mf"><button class="btn btn-p btn-block btn-lg" data-act="cbsend"><i class="ph-bold ph-phone-incoming"></i>Call me back</button></div>`);
  }
  function toast(msg, icon) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<i class="ph-fill ph-${icon || 'check-circle'}"></i>${msg}`; document.body.appendChild(t); setTimeout(() => t.remove(), 3600); }

  /* exit intent: leaving the window on desktop, or idling on quotes and checkout */
  const t0 = Date.now(); let idleT;
  const exitDone = () => SSn.get('exit', false);
  function maybeExit(why) {
    if (exitDone() || Date.now() - t0 < 6000 || document.getElementById('scrim')) return;
    if (S.co && (S.co.payState === 'proc' || S.co.payState === 'wait')) return;
    if (/^#\/(policy|print)/.test(location.hash)) return;
    SSn.set('exit', true); expertModal('exit', 'Exit intent · ' + why + ' · ' + (location.hash || '#/'));
  }
  document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 0) maybeExit('leaving'); });
  function armIdle() { clearTimeout(idleT); if (/^#\/(q|buy)\//.test(location.hash)) idleT = setTimeout(() => maybeExit('idle'), 40000); }
  ['click', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, armIdle, { passive: true }));
  /* mobile: a fast scroll back to the top on quotes or checkout reads as "about to leave" */
  let lastY = 0, lastT = 0;
  addEventListener('scroll', () => { const y = scrollY, n = Date.now(); if (coarse && /^#\/(q|buy)\//.test(location.hash) && lastY - y > 900 && n - lastT < 400 && y < 200) maybeExit('scroll-up'); if (n - lastT > 400) { lastY = y; lastT = n; } }, { passive: true });

  /* ── Events ────────────────────────────── */
  const ACT = {
    call(d) { if (coarse) { location.href = TEL; return; } expertModal('call', d.ctx); },
    dial() { setTimeout(() => toast('Calling ' + PHONE, 'phone-call'), 50); },
    callback(d) { callbackModal(d.ctx || ''); },
    slot(d) { S.ui.slot = d.v; callbackModal(d.ctx); },
    cbsend() { const s = S.ui.slot; closeModal(); toast('Done. A Symbo expert will call +91 ' + PROFILE.mobile + ' ' + s.toLowerCase() + '.', 'phone-incoming'); },
    close() { closeModal(); },
    notify(d) { toast('We will tell you when ' + d.name + ' launches.', 'bell'); },
    opt(d, el) { const o = opts(curPid()); let v = d.v; if (d.k === 'si' || d.k === 'ded') v = Number(v); if (d.k === 'claimed') v = v === 'yes'; if (d.k === 'paOut') v = v === 'out'; o[d.k] = v; S.cmp = S.cmp.filter(Boolean); save(); render(true); },
    kids(d) { const o = opts(curPid()); o.kids = Math.max(0, Math.min(3, o.kids + Number(d.d))); save(); render(true); },
    mem(d) { const o = opts(curPid()); o.members = Math.max(1, Math.min(6, o.members + Number(d.d))); save(); render(true); },
    reset(d) { S.opts[d.pid] = defaults(d.pid); save(); render(true); },
    det(d) { S.open[d.k] = !S.open[d.k]; render(true); },
    cmp(d) { const i = S.cmp.indexOf(d.ins); if (i >= 0) S.cmp.splice(i, 1); else if (S.cmp.length < 3) S.cmp.push(d.ins); else toast('Compare up to 3 plans at a time.', 'info'); render(true); },
    cmpclear() { S.cmp = []; render(true); },
    compare(d) { compareModal(d.pid); },
    buy(d) { startCheckout(d.pid, d.ins); },
    next(d) { if (d.to === 'questions' && !S.kyc) { toast('Complete your KYC to continue.', 'identification-card'); kycSheet(); return; } if (d.to === 'questions') { const e = document.getElementById('em'); if (e && !/^\S+@\S+\.\S+$/.test(e.value.trim())) { e.focus(); toast('Enter a valid email for your policy copy.', 'warning'); return; } } go('#/buy/' + S.co.pid + '/' + d.to); },
    ans(d) { S.co.a[d.q] = d.v; if (d.v === 'no') delete S.co.chips[d.q]; save(); render(true); },
    chip(d) { const a = S.co.chips[d.q] = S.co.chips[d.q] || []; const i = a.indexOf(d.v); if (i >= 0) a.splice(i, 1); else a.push(d.v); save(); render(true); },
    paym(d) { S.co.pay = d.m; S.co.payState = null; S.co.payErr = false; save(); render(true); },
    upiapp(d) { S.co.upiApp = Number(d.i); render(true); },
    bank(d) { S.co.bank = Number(d.i); render(true); },
    pay() { S.co.payState = 'wait'; save(); render(true); let s = 299; const iv = setInterval(() => { s--; const el = document.getElementById('cd'); if (el) el.textContent = 'Expires in ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 1000); setTimeout(() => { clearInterval(iv); runPayment(); }, 3200); },
    card() { S.co.payState = 'otp'; S.co.payErr = false; save(); render(true); },
    otp() { const v = [...document.querySelectorAll('[data-otp]')].map(i => i.value).join(''); if (v !== '123456') { S.co.payErr = true; render(true); return; } runPayment(); },
    resend() { toast('A new OTP has been sent.', 'chat-text'); },
    quick(d) { quickAdd(d.pid); },
    qaans(d) { S.ui.qa.a[d.q] = d.v; S.ui.qaDraw(); },
    qapay() { const st = S.ui.qa; st.busy = true; S.ui.qaDraw(); setTimeout(() => { const pol = issue(st.pid, st.ins, defaults(st.pid), { email: S.email, nominee: PROFILE.nominee.name }); S.ui['xs_' + st.pid] = pol.policyNo; closeModal(); toast(P[st.pid].name + ' added · ' + pol.policyNo); render(true); }, 2200); },
    download(d) { go('#/print/' + d.id); },
    print() { window.print(); },
    sendmail(d) { const e = document.getElementById('em2'); const v = (e && e.value || '').trim(); if (!/^\S+@\S+\.\S+$/.test(v) || v.toLowerCase() === PROFILE.defaultEmail) { if (e) e.focus(); toast('Enter your own email address.', 'warning'); return; } const pol = S.policies.find(x => x.id === d.id); pol.email = v; S.email = v; save(); const card = document.getElementById('mailcard'); card.innerHTML = mailCard(pol, false); mountMail(pol); toast('Policy copy sent to ' + v, 'paper-plane-tilt'); },
    changemail(d) { const pol = S.policies.find(x => x.id === d.id); const card = document.getElementById('mailcard'); card.innerHTML = mailCard(Object.assign({}, pol), true); },
    claim(d) { claimModal(d.id); },
    clear() { S.kyc = false; LS.set('kyc', false); S.policies = []; S.ui = {}; S.opts = {}; save(); try { sessionStorage.removeItem('symboshop.exit'); } catch (e) { } toast('Cleared.', 'trash'); render(true); }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.tagName === 'A' && el.dataset.act === 'dial') { ACT.dial(); return; }
    const fn = ACT[el.dataset.act]; if (!fn) return;
    if (el.dataset.act === 'cmp' && e.target.tagName === 'INPUT') e.preventDefault();
    e.preventDefault(); fn(el.dataset, el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target; const k = el.dataset.on; if (!k) return;
    const pid = curPid();
    if (k === 'spouse') { opts(pid).spouse = el.checked; save(); render(true); }
    if (k === 'addon') { const o = opts(pid); o.addons = o.addons || []; const i = o.addons.indexOf(el.dataset.id); if (el.checked && i < 0) o.addons.push(el.dataset.id); if (!el.checked && i >= 0) o.addons.splice(i, 1); save(); render(true); }
    if (k === 'idv') { opts(pid).idv = Number(el.value); save(); render(true); }
    if (k === 'sort') { S.sort = el.value; render(true); }
    if (k === 'nominee') { S.co.nominee = el.value; save(); }
    if (k === 'consent') { S.co.c[el.dataset.k] = el.checked; save(); render(true); }
    if (k === 'qa') { S.ui.qa[el.dataset.k] = el.checked; S.ui.qaDraw(); }
  });
  document.addEventListener('input', e => {
    const el = e.target; if (el.dataset.on === 'email' && S.co) { S.co.email = el.value.trim(); save(); const h = el.parentNode.querySelector('.hint span'); if (h) h.innerHTML = el.value.trim().toLowerCase() === PROFILE.defaultEmail ? '<b>Put your own email here to receive a policy copy.</b>' : 'We will send your policy copy here.'; }
    if (el.dataset.on === 'idv') { const b = document.getElementById('idvv'); if (b) b.textContent = rs(el.value); }
    if (el.dataset.otp != null && el.value) { const n = el.parentNode.querySelector(`[data-otp="${Number(el.dataset.otp) + 1}"]`); if (n) n.focus(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* ── Group plans: tiers instead of insurer quotes ── */
  function plansPage(pid) {
    const p = P[pid], o = opts(pid), ins = p.insurers[0], I = INSURERS[ins.id]; const names = ['Lite', 'Plus', 'Max'];
    const lab = { topup: 'top-up cover', vector: 'payout', pa: 'sum insured', fraud: 'cover a year', valuables: '' }[pid];
    const form = pid === 'fraud' ? '' : qform(pid).replace(/<div class="fld"><span class="lab">(Top-up cover|Payout|Sum insured|Cover a year|Plan)<\/span><div class="seg"[^>]*>[\s\S]*?<\/div><\/div>/, '');
    const cards = p.tiers.map((t, i) => {
      const q = quote(pid, ins.id, Object.assign({}, o, pid === 'valuables' ? { tier: t } : { si: t }));
      const cover = pid === 'valuables' ? p.options.plans.find(x => x[0] === t)[1] : inr(t);
      return `<div class="tier ${i === 1 ? 'pop' : ''}">${i === 1 ? '<span class="chip y tg">Most chosen</span>' : ''}<span class="tn">${names[i]}</span><b class="tc">${cover}</b>${lab ? `<span class="tl">${lab}</span>` : ''}<div class="tp">${rs(q.total)}<small>/year</small></div><ul>${p.vas.map(v => `<li><i class="ph-fill ph-plus-circle"></i>${v[1]}</li>`).join('')}</ul><button class="btn ${i === 1 ? 'btn-p' : 'btn-d'} btn-block" data-x="tier" data-pid="${pid}" data-v="${t}">Choose ${names[i]}</button></div>`;
    }).join('');
    page(p.cat, `<div class="wrap"><div class="phead" style="padding-bottom:14px"><h1>Choose your ${p.short} plan</h1><p>Price includes GST and every service listed. <button class="lnk" style="padding:0" data-x="how" data-pid="${pid}">How this plan works</button></p></div>
      ${form ? `<div style="margin-bottom:16px;max-width:520px" class="pform">${form}</div>` : ''}
      <div class="tiers">${cards}</div>
      <div class="insby l">Insured by <img src="${I.logo}" alt="${esc(I.name)}"><span>Group plan for ${X.MPH} members · Broker: Symbo</span><button class="ibtn" data-x="how" data-pid="${pid}" aria-label="How this plan works"><i class="ph-bold ph-info"></i></button></div>
      <div class="lnks"><button class="lnk" data-x="notc" data-pid="${pid}"><i class="ph-bold ph-prohibit"></i>What's not covered</button><button class="lnk" data-x="claimi" data-pid="${pid}"><i class="ph-bold ph-lifebuoy"></i>How claims work</button></div>
      <div class="q-expert" style="margin:18px 0 40px"><i class="ph-fill ph-headset big"></i><div><b>Not sure which plan?</b><span>An expert helps you pick in about 5 minutes. Free.</span></div>${callBtn('btn-p btn-sm', 'Call ' + PHONE, p.name + ' plans')}</div></div>`);
  }
  const sheetHead = t => `<div class="mh"><h3>${t}</h3><button class="x" data-act="close"><i class="ph-bold ph-x"></i></button></div>`;
  function notSheet(pid) { const p = P[pid]; modal(`${sheetHead('What\'s not covered')}<div class="mb"><div class="notc" style="margin:0"><ul style="grid-template-columns:1fr">${p.notCovered.map(x => `<li><i class="ph-fill ph-x-circle"></i>${x}</li>`).join('')}</ul></div><h4 style="margin:18px 0 8px;font-size:15px">Waiting periods</h4><div class="waitc">${p.waiting.map(w => `<span><i class="ph-fill ph-hourglass-medium"></i><b>${w[0]}</b> ${w[1]}</span>`).join('')}</div></div>`); }
  function claimSheet(pid) { const p = P[pid]; modal(`${sheetHead('How claims work')}<div class="mb"><div class="wait">${p.claim.map((c, i) => `<div style="background:var(--surface-2)"><b style="color:var(--ink);min-width:24px">${i + 1}</b><span><b style="min-width:0;color:var(--ink);font-family:var(--fd)">${c[0]}.</b> ${c[1]}</span></div>`).join('')}</div><div class="notice info" style="margin-top:14px"><i class="ph-fill ph-headset"></i><div>Claims help: <b>${PHONE}</b></div></div></div><div class="mf">${callBtn('btn-p btn-block', 'Call now', p.name + ' claims sheet')}</div>`); }
  function howSheet(pid) { const p = P[pid], I = INSURERS[p.insurers[0].id];
    modal(`${sheetHead('How this plan works')}<div class="mb"><div class="howl">
      <div><i class="ph-duotone ph-users-three"></i><span><b>It's a group plan.</b> ${X.MPH} holds the master policy with ${I.name}. You join as a member.</span></div>
      <div><i class="ph-duotone ph-certificate"></i><span><b>You get a Certificate of Insurance</b> in your name, with your cover and dates.</span></div>
      <div><i class="ph-duotone ph-hand-coins"></i><span><b>Claims are paid by ${I.short}</b>, directly to you or your nominee.</span></div>
      <div><i class="ph-duotone ph-sparkle"></i><span><b>Services</b> such as ${p.vas[0][1].toLowerCase()} are provided by ${X.MPH} and shown separately from the premium.</span></div>
      <div><i class="ph-duotone ph-handshake"></i><span><b>Symbo is the insurance broker</b> and your contact for help and claims.</span></div></div></div>`); }
  function kycBox() {
    return S.kyc ? `<div class="kycbox ok"><i class="ph-fill ph-seal-check"></i><div><b>KYC complete</b><span>CKYC record matched to PAN ${PROFILE.pan.slice(0, 2)}•••••${PROFILE.pan.slice(-3)}</span></div></div>`
      : `<div class="kycbox"><i class="ph-duotone ph-identification-card"></i><div><b>Complete your KYC</b><span>PAN and date of birth. Under a minute.</span></div><button class="btn btn-d btn-sm" data-x="kyc">Complete KYC</button></div>`;
  }
  function kycSheet(busy) {
    modal(`${sheetHead('Complete your KYC')}<div class="mb">${busy ? `<div class="processing" style="padding:26px 0"><div class="spin"></div><b>Fetching your record from CKYC</b></div>` : `<div class="form" style="grid-template-columns:1fr"><div class="inp"><label>PAN</label><input value="${PROFILE.pan}" style="text-transform:uppercase"></div><div class="inp"><label>Date of birth</label><input value="${fmtDate(PROFILE.dob)}"></div></div><p class="tiny" style="margin:12px 0 0">We fetch your KYC record from CKYC using your PAN. It is shared only with the insurer you buy from.</p>`}</div>${busy ? '' : `<div class="mf"><button class="btn btn-p btn-block btn-lg" data-x="kycgo">Verify and continue</button></div>`}`);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-x]'); if (!el) return; const k = el.dataset.x; const pid = el.dataset.pid || curPid();
    if (k === 'notc') notSheet(pid);
    if (k === 'claimi') claimSheet(pid);
    if (k === 'how') howSheet(pid);
    if (k === 'whyrec') modal(`${sheetHead('How we pick')}<div class="mb"><p style="margin:0;color:var(--muted)">We look at your vehicles' renewal dates, the cover you already hold, your family and how you pay. Covers you already have are left out, and so is anything that would overlap.</p></div>`);
    if (k === 'tier') { const o = opts(pid); if (pid === 'valuables') o.tier = el.dataset.v; else o.si = Number(el.dataset.v); save(); startCheckout(pid, P[pid].insurers[0].id); }
    if (k === 'kyc') kycSheet();
    if (k === 'kycgo') { kycSheet(true); setTimeout(() => { S.kyc = true; LS.set('kyc', true); closeModal(); toast('KYC complete.'); render(true); }, 1600); }
  });

  /* ── Router ────────────────────────────── */
  function curPid() { const m = location.hash.match(/^#\/(?:q|p|buy)\/(\w+)/); return m ? m[1] : (S.co && S.co.pid); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  let lastRoute = '';
  function render(keep) {
    const h = location.hash.replace(/^#\/?/, ''); const [r, a, b] = h.split('/');
    const y = scrollY;
    if (r === '' || r === undefined) home();
    else if (r === 'c') category(a || 'all');
    else if (r === 'p') product(a);
    else if (r === 'q') { if (lastRoute.split('/')[1] !== a) S.cmp = []; quotesPage(a); }
    else if (r === 'buy') checkout(a, b || 'details');
    else if (r === 'done') done(a);
    else if (r === 'policy') policyDoc(a);
    else if (r === 'print') policyDoc(a, true);
    else if (r === 'account') account();
    else if (r === 'help') help();
    else if (r === 'recs' || h === '#recs') home();
    else home();
    if (keep) scrollTo(0, y); else if (location.hash.indexOf('recs') > -1) { const el = document.getElementById('recs'); if (el) el.scrollIntoView(); } else scrollTo(0, 0);
    lastRoute = h; armIdle();
    document.title = 'SymboShop' + (P[a] ? ' · ' + P[a].name : '');
  }
  addEventListener('hashchange', () => { closeModal(); if (location.hash === '#recs') { history.replaceState(null, '', '#/'); render(); const el = document.getElementById('recs'); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; } render(); });
  render();
})();

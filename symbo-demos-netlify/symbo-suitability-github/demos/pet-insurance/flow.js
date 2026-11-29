/* Pet insurance v4: purchase flow after the quote (your details → KYC → payment → thank you).
   Needs icons.js, hospitals.js and pet.js first. Everything here is a demo: sample values are
   pre-filled, nothing is sent anywhere, and the OTP / payment are simulated.

   INTEGRATION POINTS (search for "TODO:")
   1. PED matching   : replace PED_RULES with the insurer's condition list (group 1 / 2 / 3)
   2. submitProposal : send the proposal + vaccination card files to the Symbo backend
   3. KYC            : Aadhaar OTP send / verify through the cKYC provider
   4. Payment        : hand off to the payment gateway, then fetch the policy from Bajaj      */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var P = window.Pet, lead = P.lead(), esc = P.esc, inr = P.inr, ic = P.ic;
  var KEY = 'petins:prop:v4';

  /* ---------- sample proposal (TODO: comes from the lead API + what the customer types) ---------- */
  var DEMO = {
    dob: '1990-06-12', gender: '', email: 'aarav.mehta@example.com',
    addr1: '12, Sea Breeze Apartments, 13th Road', addr2: 'Khar West, near Beacon High School',
    nomName: 'Riya Mehta', nomRel: '',
    petName: 'Bruno', petDob: '2023-08-20', petGender: '', breed: '',
    tag: '985 112 004 567 321', petDesc: 'Golden coat, white patch on chest, black collar',
    vacFront: { name: 'vaccination-card-front.jpg', size: '1.2 MB', sample: true },
    vacBack: { name: 'vaccination-card-back.jpg', size: '1.1 MB', sample: true },
    ped: '', pedText: '', pedGroup: '', pedValue: '', declare: false,
    kyc: false, aadhaarLast4: '', paid: false, policyNo: '', paidAmount: 0, method: ''
  };
  function load() { try { var s = JSON.parse(sessionStorage.getItem(KEY)); if (s) { for (var k in DEMO) if (!(k in s)) s[k] = DEMO[k]; return s; } } catch (e) {} return JSON.parse(JSON.stringify(DEMO)); }
  var S = load();
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} P.save(); }

  var BREEDS = {
    dog: ['Indie / Mixed', 'Labrador Retriever', 'Golden Retriever', 'German Shepherd', 'Beagle', 'Shih Tzu', 'Pug', 'Rottweiler', 'Siberian Husky', 'Pomeranian', 'Other'],
    cat: ['Indie / Mixed', 'Persian', 'Siamese', 'Maine Coon', 'Bengal', 'British Shorthair', 'Other']
  };
  var RELATIONS = ['Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];
  var STATES = { '400': 'Maharashtra', '401': 'Maharashtra', '411': 'Maharashtra', '412': 'Maharashtra', '110': 'Delhi', '122': 'Haryana', '201': 'Uttar Pradesh', '560': 'Karnataka', '562': 'Karnataka', '500': 'Telangana', '600': 'Tamil Nadu', '380': 'Gujarat', '382': 'Gujarat', '302': 'Rajasthan', '226': 'Uttar Pradesh', '682': 'Kerala', '160': 'Chandigarh' };

  /* ---------- existing-condition rules (TODO: replace with the insurer's list) ---------- */
  var PED_RULES = {
    g1: ['ear infection', 'tick', 'fever', 'diarrh', 'vomit', 'skin allerg', 'allergy', 'cold', 'cough', 'wound', 'cut', 'injur', 'fracture', 'worm', 'flea', 'conjunctiv', 'eye infection', 'urinary infection', 'uti', 'hot spot'],
    g3: ['cancer', 'tumour', 'tumor', 'lymphoma', 'carcinoma', 'kidney failure', 'renal failure', 'heart failure', 'cardiomyopathy', 'liver failure', 'cirrhosis', 'paraly', 'terminal', 'fip', 'fiv', 'felv', 'leukemia', 'leukaemia'],
    g2: [
      { k: ['diabet', 'sugar'], label: 'Diabetes', ask: 'Latest fasting blood glucose', unit: 'mg/dL', normal: [70, 140], refer: 300 },
      { k: ['thyroid'], label: 'Thyroid', ask: 'Latest total T4 level', unit: 'µg/dL', normal: [1, 4], refer: 8 },
      { k: ['obes', 'overweight', 'weight'], label: 'Obesity', ask: 'Body condition score from your vet', unit: 'on a 1–9 scale', normal: [4, 6], refer: 9 },
      { k: ['cholesterol'], label: 'Cholesterol', ask: 'Latest total serum cholesterol', unit: 'mg/dL', normal: [110, 320], refer: 600 },
      { k: ['triglycer'], label: 'Triglycerides', ask: 'Latest fasting triglycerides', unit: 'mg/dL', normal: [25, 150], refer: 500 }
    ]
  };
  function pedMatch(text) {
    var t = String(text || '').toLowerCase().trim(); if (!t) return null;
    var has = function (w) { return t.indexOf(w) >= 0; };
    if (PED_RULES.g3.some(has)) return { group: 'g3' };
    for (var i = 0; i < PED_RULES.g2.length; i++) if (PED_RULES.g2[i].k.some(has)) return { group: 'g2', rule: PED_RULES.g2[i] };
    if (PED_RULES.g1.some(has)) return { group: 'g1' };
    return { group: 'unknown' };
  }

  /* ---------- shared bits ---------- */
  function fmtDate(d) { return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  function period() { var s = new Date(); s.setDate(s.getDate() + 1); var e = new Date(s); e.setFullYear(e.getFullYear() + 3); e.setDate(e.getDate() - 1); return { s: fmtDate(s), e: fmtDate(e) }; }
  function fillSummary() {
    var p = P.price(lead), per = period();
    var v = {
      sTotal: inr(p.total), sDay: '₹' + p.perDay, sNet: inr(p.net), sDisc: '− ' + inr(p.disc), sGst: inr(p.gst), sWaiver: '+ ' + inr(p.waiver),
      petName: S.petName || ('your ' + lead.petType), petNameCap: S.petName || 'Your pet', email: S.email, period: per.s + ' – ' + per.e, until: per.e,
      policyNo: S.policyNo, paid: inr(S.paidAmount || p.total), aadhaar: 'XXXX XXXX ' + (S.aadhaarLast4 || '0123'), method: S.method
    };
    $$('[data-s]').forEach(function (el) { var k = el.getAttribute('data-s'); if (k in v && v[k] != null) el.textContent = v[k]; });
    $$('[data-if-waiver]').forEach(function (el) { el.hidden = !p.waiver; });
    P.fill();
  }
  function setErr(box, msg) {
    if (!box) return; var sm = $('small', box);
    if (sm && !sm.hasAttribute('data-h')) sm.setAttribute('data-h', sm.textContent);
    box.classList.toggle('err', !!msg); if (sm) sm.textContent = msg || sm.getAttribute('data-h');
  }
  function go(url) { save(); location.href = url; }

  /* ================= quote ================= */
  function initQuote() {
    fillSummary();
    $$('[data-next]').forEach(function (b) { b.addEventListener('click', function () { go('proposal.html'); }); });
  }

  /* ================= your details (proposal) ================= */
  function initProposal() {
    var f = function (id) { return $('#p_' + id); };
    /* options */
    f('breed').innerHTML = '<option value="" disabled>Select breed / species</option>' + BREEDS[lead.petType === 'cat' ? 'cat' : 'dog'].map(function (b) { return '<option>' + esc(b) + '</option>'; }).join('');
    f('nomRel').innerHTML = '<option value="" disabled>Select relationship</option>' + RELATIONS.map(function (b) { return '<option>' + b + '</option>'; }).join('');
    /* prefill */
    f('first').value = lead.first; f('last').value = lead.last; f('mobile').value = lead.mobile;
    f('pincode').value = lead.pincode; f('city').value = (P.cityOfPin(lead.pincode) || lead.city || '').toUpperCase(); f('state').value = (STATES[String(lead.pincode).slice(0, 3)] || lead.state || '').toUpperCase();
    ['dob', 'gender', 'email', 'addr1', 'addr2', 'nomName', 'nomRel', 'petName', 'petDob', 'petGender', 'breed', 'tag', 'petDesc', 'pedText', 'pedValue'].forEach(function (k) { if (f(k)) f(k).value = S[k] || ''; });
    $$('select.inp').forEach(function (s) { var up = function () { s.classList.toggle('empty', !s.value); }; s.addEventListener('change', up); up(); });
    f('declare').checked = !!S.declare;
    $$('input[name="ped"]').forEach(function (r) { r.checked = r.value === S.ped; });
    /* uploads */
    $$('[data-upload]').forEach(function (box) {
      var key = box.getAttribute('data-upload'), side = key === 'vacFront' ? 'front' : 'back';
      function draw() {
        var fl = S[key];
        box.classList.toggle('has', !!fl);
        box.innerHTML = (fl ? '<span class="thumb">' + ic('file-text') + '</span><span class="meta"><b>' + esc(fl.name) + '</b><span>' + esc(fl.size) + (fl.sample ? ' · sample for the demo' : '') + '</span></span><span class="swap">Replace</span>'
          : ic('upload') + '<b>Tap to upload the ' + side + ' side</b><span>JPG, PNG or PDF · Max 5 MB</span>') +
          '<input type="file" accept="image/*,application/pdf" aria-label="Upload vaccination card ' + side + ' side">';
        P.icons(box);
        $('input', box).addEventListener('change', function () {
          var file = this.files && this.files[0]; if (!file) return;
          if (file.size > 5 * 1024 * 1024) { setErr(box.closest('.field'), 'This file is over 5 MB. Choose a smaller one.'); return; }
          S[key] = { name: file.name, size: (file.size / 1048576).toFixed(1) + ' MB' }; setErr(box.closest('.field'), ''); draw(); save();
        });
      }
      draw();
    });
    /* existing condition */
    var pedBox = $('#pedBox'), res = $('#pedRes'), valWrap = $('#pedValWrap'), cont = $('#btnNext');
    function pedRender() {
      var yes = S.ped === 'yes';
      pedBox.hidden = !yes;
      $('#pedNo').hidden = S.ped !== 'no';
      var m = yes ? pedMatch(S.pedText) : null, block = false, html = '';
      valWrap.hidden = !(m && m.group === 'g2');
      lead.pedWaiver = false;
      if (m && m.group === 'g2') {
        $('#pedValLbl').textContent = m.rule.ask + ' (' + m.rule.unit + ')';
        f('pedValue').placeholder = 'Usual range ' + m.rule.normal[0] + '–' + m.rule.normal[1];
      }
      if (!yes || !S.pedChecked || !m) html = '';
      else if (m.group === 'g1') html = '<div class="res res--ok">' + ic('circle-check-filled') + '<div><b>This does not count as a serious existing condition.</b>You can carry on with the proposal. Thank you for telling us.</div></div>';
      else if (m.group === 'g3') { block = true; html = '<div class="res res--stop">' + ic('circle-x-filled') + '<div><b>Thank you for being honest about this condition.</b>Sorry, this pre-existing condition cannot be insured, so we have to end the journey here. Thank you for your time.</div></div>'; }
      else if (m.group === 'unknown') { block = true; html = '<div class="res res--wait">' + ic('clock') + '<div><b>Let us check this and get back to you.</b>We have shared your answer with Symbo and Bajaj General. You will hear from us on +91 ' + esc(lead.mobile) + ' before you can continue.<br><button type="button" class="textlink" id="pedDemoSkip">Continue anyway (demo only)' + ic('arrow-right') + '</button></div></div>'; }
      else {
        var v = parseFloat(S.pedValue);
        if (isNaN(v)) { block = true; html = ''; }
        else if (v >= m.rule.refer) { block = true; html = '<div class="res res--stop">' + ic('circle-x-filled') + '<div><b>Thank you for being honest about this condition.</b>Sorry, at this level ' + esc(m.rule.label.toLowerCase()) + ' cannot be insured, so we have to end the journey here.</div></div>'; }
        else {
          var base = P.price({ age: lead.age, petType: lead.petType }), withW = P.price({ age: lead.age, petType: lead.petType, pedWaiver: true });
          lead.pedWaiver = !!S.pedWaiver;
          html = '<div class="res res--warn">' + ic('hourglass') + '<div><b>' + esc(m.rule.label) + ' is covered after a 36-month waiting period.</b>Everything else is covered as usual.' +
            '<label class="pedopt"><input type="checkbox" id="pedWaiver"' + (S.pedWaiver ? ' checked' : '') + '><span><b>Cut the wait to 12 months</b>Adds ' + inr(withW.total - base.total) + ' to your 3-year premium.</span></label></div></div>';
        }
      }
      if (S.pedSkip && m && m.group === 'unknown') block = false;
      res.innerHTML = html; P.icons(res);
      var w = $('#pedWaiver'); if (w) w.addEventListener('change', function () { S.pedWaiver = this.checked; lead.pedWaiver = this.checked; save(); fillSummary(); });
      var sk = $('#pedDemoSkip'); if (sk) sk.addEventListener('click', function () { S.pedSkip = true; pedRender(); });
      cont.disabled = block; S.pedBlocked = block;
      fillSummary();
    }
    $$('input[name="ped"]').forEach(function (r) { r.addEventListener('change', function () { S.ped = r.value; setErr($('[data-f="ped"]'), ''); pedRender(); save(); }); });
    $('#pedCheck').addEventListener('click', function () {
      S.pedText = f('pedText').value.trim(); S.pedValue = f('pedValue').value; S.pedSkip = false;
      if (!S.pedText) { setErr($('[data-f="pedText"]'), 'Tell us the condition'); return; }
      setErr($('[data-f="pedText"]'), ''); S.pedChecked = true; pedRender(); save();
    });
    f('pedText').addEventListener('input', function () { S.pedChecked = false; S.pedWaiver = false; res.innerHTML = ''; S.pedText = this.value; valWrap.hidden = !(pedMatch(this.value) || {}).rule; var m = pedMatch(this.value); if (m && m.rule) { $('#pedValLbl').textContent = m.rule.ask + ' (' + m.rule.unit + ')'; } cont.disabled = false; });
    f('pedValue').addEventListener('input', function () { S.pedValue = this.value; if (S.pedChecked) pedRender(); });
    pedRender();
    /* continue */
    $('#btnNext').addEventListener('click', function () {
      ['dob', 'gender', 'email', 'addr1', 'addr2', 'nomName', 'nomRel', 'petName', 'petDob', 'petGender', 'breed', 'tag', 'petDesc'].forEach(function (k) { S[k] = f(k).value.trim(); });
      S.declare = f('declare').checked;
      var age = S.dob ? (Date.now() - new Date(S.dob)) / 31557600000 : null, petAge = S.petDob ? (Date.now() - new Date(S.petDob)) / 31557600000 : null;
      var errs = {
        dob: !S.dob ? 'Enter your date of birth' : age < 18 ? 'You must be 18 or older' : '',
        gender: S.gender ? '' : 'Select your gender', email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(S.email) ? '' : 'Enter a valid email',
        addr1: S.addr1 ? '' : 'Enter your address', nomName: S.nomName ? '' : 'Enter the nominee’s name', nomRel: S.nomRel ? '' : 'Select the relationship',
        petName: S.petName ? '' : 'Enter your pet’s name', petDob: !S.petDob ? 'Enter your pet’s date of birth' : petAge < 0.25 ? 'Pets can join from 3 months old' : '',
        petGender: S.petGender ? '' : 'Select your pet’s gender', breed: S.breed ? '' : 'Select the breed', tag: S.tag ? '' : 'Enter the tag or microchip number',
        petDesc: S.petDesc ? '' : 'Describe how to identify your pet', vacFront: S.vacFront ? '' : 'Upload the front side', vacBack: S.vacBack ? '' : 'Upload the back side',
        ped: S.ped ? '' : 'Choose yes or no', pedText: S.ped === 'yes' && !S.pedChecked ? 'Tell us the condition and tap Check' : ''
      };
      var first = null;
      Object.keys(errs).forEach(function (k) { setErr($('[data-f="' + k + '"]'), errs[k]); if (errs[k] && !first) first = k; });
      $('#declareRow').classList.toggle('err', !S.declare);
      var eb = $('#errBanner'), msg = first ? 'Please complete the highlighted details' : !S.declare ? 'Please confirm the declaration at the end' : '';
      eb.classList.toggle('on', !!msg); $('span', eb).textContent = msg;
      save();
      if (msg) { var t = first ? $('[data-f="' + first + '"]') : $('#declareRow'); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      /* TODO: submitProposal(S, lead) — send to the Symbo backend, store the vaccination card files */
      go('kyc.html');
    });
  }

  /* ================= KYC ================= */
  function initKyc() {
    fillSummary();
    var step = function (n) { $$('[data-step]').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-step') === n); }); window.scrollTo(0, 0); };
    var aad = $('#k_aadhaar'), otp = $('#k_otp');
    aad.value = '2345 6789 0123';
    aad.addEventListener('input', function () { var d = this.value.replace(/\D/g, '').slice(0, 12); this.value = d.replace(/(\d{4})(?=\d)/g, '$1 '); });
    otp.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); });
    if (S.kyc) step('done');
    $('#k_send').addEventListener('click', function () {
      var d = aad.value.replace(/\D/g, ''), box = $('[data-f="aadhaar"]');
      if (!/^[2-9]\d{11}$/.test(d)) { setErr(box, 'Enter your 12-digit Aadhaar number'); return; }
      setErr(box, '');
      if (!$('#k_consent').checked) { $('#k_consentRow').classList.add('err'); return; }
      $('#k_consentRow').classList.remove('err');
      S.aadhaarLast4 = d.slice(-4); save(); fillSummary();
      /* TODO: request the Aadhaar OTP from the cKYC provider */
      otp.value = '123456'; step('otp');
    });
    $('#k_change').addEventListener('click', function () { step('aadhaar'); });
    $('#k_verify').addEventListener('click', function () {
      var box = $('[data-f="otp"]');
      if (otp.value !== '123456') { setErr(box, 'That OTP is not right. The demo OTP is 123456.'); return; }
      setErr(box, '');
      if (S.aadhaarLast4 === '0000') { step('fail'); return; }
      S.kyc = true; save(); step('done');
    });
    var up = $('#k_upload');
    if (up) up.addEventListener('change', function () { if (this.files && this.files[0]) { S.kyc = true; save(); step('done'); } });
    $$('[data-pay]').forEach(function (b) { b.addEventListener('click', function () { go('payment.html'); }); });
  }

  /* ================= payment ================= */
  function initPayment() {
    if (!S.kyc) { S.kyc = true; save(); }
    fillSummary();
    var p = P.price(lead);
    $$('[data-paybtn]').forEach(function (b) { b.textContent = 'Pay ' + inr(p.total); });
    function sync() { $$('input[name="pm"]').forEach(function (r) { var d = $('[data-pd="' + r.value + '"]'); if (d) d.classList.toggle('on', r.checked); }); }
    $$('input[name="pm"]').forEach(function (r) { r.addEventListener('change', sync); }); sync();
    $('#payGo').addEventListener('click', function () {
      var m = ($('input[name="pm"]:checked') || {}).value;
      if (m === 'upi' && !/^[\w.\-]{2,}@[a-z]{2,}$/i.test($('#upiId').value.trim())) { setErr($('[data-f="upi"]'), 'Enter a UPI ID like name@bank'); return; }
      setErr($('[data-f="upi"]'), '');
      S.method = { upi: 'UPI', card: 'Card', nb: 'Net banking' }[m] || 'UPI';
      $('#processing').classList.add('on');
      /* TODO: open the payment gateway; on success fetch the policy from Bajaj */
      setTimeout(function () {
        S.paid = true; S.paidAmount = p.total; S.policyNo = 'OG-' + String(new Date().getFullYear()).slice(2) + '-1901-8466-' + String(Date.now() % 1e7).padStart(7, '0');
        go('thanks.html');
      }, 1800);
    });
  }

  /* ================= thank you ================= */
  function initThanks() {
    if (!S.policyNo) { S.policyNo = 'OG-26-1901-8466-0004521'; S.paidAmount = P.price(lead).total; S.method = S.method || 'UPI'; save(); }
    fillSummary();
  }

  function init() {
    var page = document.body.getAttribute('data-page');
    lead.pedWaiver = !!S.pedWaiver && S.ped === 'yes';
    ({ quote: initQuote, proposal: initProposal, kyc: initKyc, payment: initPayment, thanks: initThanks }[page] || fillSummary)();
    P.icons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

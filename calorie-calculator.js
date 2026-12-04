(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('cForm'), hUnit = 'cm', wUnit = 'kg', last = null, preset = 'bal';
  var LB = 2.20462;
  var ACT = { '1.2': 'Sedentary', '1.375': 'Lightly Active', '1.55': 'Moderately Active', '1.725': 'Very Active', '1.9': 'Extra Active' };
  var GOAL = { '0': 'Maintain Weight', '-500': 'Weight Loss', '300': 'Weight Gain' };
  var PRESETS = { bal: [30, 40, 30], pro: [35, 35, 30], carb: [25, 50, 25] };

  function fmt(n, d) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: d || 0 }); }
  function num(id) { var v = $(id).value.trim(); return v === '' ? NaN : Number(v); }
  function clearErrors() {
    document.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
    document.querySelectorAll('.field.bad').forEach(function (f) { f.classList.remove('bad'); });
  }
  function fail(id, ref, msg) { $('e-' + id).textContent = msg; var f = $(ref).closest('.field'); if (f) f.classList.add('bad'); return false; }
  function showEmpty() { $('out').hidden = true; $('empty').hidden = false; }
  function checked(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }

  // Unit toggles (macro presets handled separately)
  document.querySelectorAll('.seg.sm:not(.mseg)').forEach(function (seg) {
    seg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        if (seg.dataset.for === 'h') { hUnit = b.dataset.u; $('hCm').hidden = hUnit !== 'cm'; $('hFt').hidden = hUnit === 'cm'; }
        else { wUnit = b.dataset.u; $('wt').placeholder = 'e.g. ' + (wUnit === 'kg' ? '75' : '165'); }
        clearErrors(); showEmpty();
      });
    });
  });

  function macros() {
    if (!last || last.flag) return;
    var p = PRESETS[preset], t = last.target, g = [t * p[0] / 100 / 4, t * p[1] / 100 / 4, t * p[2] / 100 / 9];
    var names = ['Protein', 'Carbs', 'Fat'], cls = ['m1', 'm2', 'm3'], html = '';
    for (var i = 0; i < 3; i++) html += '<div class="' + cls[i] + '"><b>' + fmt(g[i]) + ' g</b><small>' + names[i] + ' · ' + p[i] + '%</small><small>' + fmt(t * p[i] / 100) + ' kcal</small></div>';
    $('mgrid').innerHTML = html;
  }
  document.querySelectorAll('.mseg button').forEach(function (b) {
    b.addEventListener('click', function () {
      preset = b.dataset.m;
      document.querySelectorAll('.mseg button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      macros();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); clearErrors();
    var ok = true, sex = checked('sex'), act = checked('act'), goal = checked('goal');
    if (!sex) ok = fail('sex', 'age', 'Please choose male or female.') && ok;
    var age = num('age');
    if (isNaN(age) || age <= 0 || age % 1 !== 0 || age > 120) ok = fail('age', 'age', 'Enter a whole age in years.') && ok;

    var w = num('wt'), kg = wUnit === 'kg' ? w : w / LB;
    if (isNaN(w) || w <= 0) ok = fail('wt', 'wt', 'Enter a weight greater than zero.') && ok;
    else if (kg < 30 || kg > 300) ok = fail('wt', 'wt', 'Enter a realistic weight (30–300 kg or 66–660 lbs).') && ok;

    var cm;
    if (hUnit === 'cm') cm = num('cm');
    else { var ft = num('ft'), inch = $('inch').value.trim() === '' ? 0 : num('inch'); cm = (isNaN(ft) || isNaN(inch) || ft < 0 || inch < 0 || inch >= 12) ? NaN : (ft * 12 + inch) * 2.54; }
    if (isNaN(cm) || cm <= 0) ok = fail('h', hUnit === 'cm' ? 'cm' : 'ft', 'Enter a height greater than zero.') && ok;
    else if (cm < 100 || cm > 250) ok = fail('h', hUnit === 'cm' ? 'cm' : 'ft', 'Enter a realistic height (100–250 cm, about 3 ft 4 in to 8 ft 2 in).') && ok;

    if (!act) ok = fail('act', 'age', 'Please choose an activity level.') && ok;
    if (goal === null) ok = fail('goal', 'age', 'Please choose a goal.') && ok;
    if (!ok) return;

    $('empty').hidden = true; $('out').hidden = false;
    var out = $('out'); out.style.animation = 'none'; void out.offsetWidth; out.style.animation = '';

    if (age < 18) {
      $('noticeCard').hidden = false; $('resBody').hidden = true; last = null;
      $('noticeMsg').textContent = 'This calculator is for adults aged 18 and over. Children and teenagers have different energy needs, so please ask a doctor or paediatrician. It is also not suitable during pregnancy or breastfeeding.';
      return;
    }
    if (age > 100) { $('noticeCard').hidden = false; $('resBody').hidden = true; last = null; $('noticeMsg').textContent = 'Please enter an age of 100 or under, or ask a healthcare professional for personalised guidance.'; return; }
    $('noticeCard').hidden = true; $('resBody').hidden = false;

    var bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
    var tdee = bmr * Number(act), delta = Number(goal), target = tdee + delta;
    var floor = sex === 'male' ? 1500 : 1200, flag = !(target >= floor);
    last = { target: target, flag: flag };

    $('bmrV').textContent = fmt(bmr); $('tdeeV').textContent = fmt(tdee);
    $('sAct').textContent = ACT[act] + ' (× ' + act + ')'; $('sGoal').textContent = GOAL[goal];
    $('sMaint').textContent = fmt(tdee) + ' kcal/day';

    var card = $('targetCard'), warn = $('tWarn');
    card.classList.toggle('flag', flag);
    if (flag) {
      $('tNum').hidden = true; warn.hidden = false; $('tChip').hidden = true;
      warn.textContent = 'This estimate falls below ' + fmt(floor) + ' kcal/day, a conservative threshold for ' + (sex === 'male' ? 'men' : 'women') + '. It is not presented as a recommended target. Please get individualised review from a doctor or registered dietitian.';
      $('sGoalCal').textContent = 'Needs professional review'; $('sDiff').textContent = 'Not shown';
      $('macros').hidden = true; $('macroOff').hidden = false;
    } else {
      $('tNum').hidden = false; warn.hidden = true; $('tChip').hidden = false;
      $('tVal').textContent = fmt(target); $('tChip').textContent = GOAL[goal] + (delta === 0 ? ' · TDEE' : ' · TDEE ' + (delta > 0 ? '+' : '−') + Math.abs(delta) + ' kcal');
      $('sGoalCal').textContent = fmt(target) + ' kcal/day';
      $('sDiff').textContent = delta === 0 ? '0 kcal (same as maintenance)' : (delta > 0 ? '+' : '−') + Math.abs(delta) + ' kcal/day ' + (delta > 0 ? 'above' : 'below') + ' maintenance';
      $('macros').hidden = false; $('macroOff').hidden = true; macros();
    }
    $('how').textContent = 'BMR (Mifflin-St Jeor, ' + (sex === 'male' ? 'male' : 'female') + ' equation) = (10 × ' + fmt(kg, 1) + ' kg) + (6.25 × ' + fmt(cm, 1) + ' cm) − (5 × ' + age + ') ' + (sex === 'male' ? '+ 5' : '− 161') + ' = ' + fmt(bmr) + ' kcal. TDEE = BMR × ' + act + ' = ' + fmt(tdee) + ' kcal. BMR is your resting burn, while TDEE includes activity. Targets are approximate starting estimates; real results vary.';
    if (window.innerWidth <= 900) $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function reset() {
    form.reset(); clearErrors(); showEmpty(); last = null;
    document.querySelectorAll('.seg.sm:not(.mseg)').forEach(function (s) { s.querySelector('button').click(); });
    preset = 'bal'; document.querySelectorAll('.mseg button').forEach(function (x, i) { x.classList.toggle('on', i === 0); });
    if (window.innerWidth <= 900) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('resetBtn').addEventListener('click', reset);
  $('resetBtn2').addEventListener('click', reset);
  $('recalc').addEventListener('click', function () { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('age').focus({ preventScroll: true }); });

  var sel = '.btn-ghost, .seg button, .pills span, .opt span';
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest(sel); if (el) el.classList.add('press'); });
  ['pointerup', 'pointercancel'].forEach(function (t) {
    document.addEventListener(t, function () {
      document.querySelectorAll('.btn-ghost.press, .seg .press, .pills .press, .opt .press').forEach(function (n) {
        n.classList.remove('press'); n.classList.add('pop'); setTimeout(function () { n.classList.remove('pop'); }, 260);
      });
    }, true);
  });
})();

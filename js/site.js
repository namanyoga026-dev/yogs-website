(function () {
  var WHATSAPP = '918126012198';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* हेडर: नीचे जाने पर कांच की पट्टी बनता है */
  var top = document.querySelector('.top');
  var bar = document.querySelector('.bar');
  var stage = document.querySelector('.story, .page-top');
  function onScroll(fn) {
    var waiting = false;
    var run = function () { waiting = false; fn(); };
    var ask = function () { if (!waiting) { waiting = true; requestAnimationFrame(run); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    fn();
  }
  onScroll(function () {
    var end = stage ? stage.getBoundingClientRect().bottom : 0;
    top.classList.toggle('is-stuck', end < 90);
    if (bar) bar.classList.toggle('is-away', end > window.innerHeight * .6);
  });

  /* मोबाइल मेन्यू */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    top.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'बंद करें' : 'मेन्यू';
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('is-open') && !e.target.closest('.top')) setMenu(false);
    });
  }

  /* अगला बैच और बचा हुआ समय, भारतीय समय के अनुसार */
  function istNow() {
    var d = new Date(Date.now() + 330 * 60000);
    return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  function runsOn(el, day) {
    return !el.dataset.days || el.dataset.days.split(',').indexOf(String(day)) > -1;
  }
  function minutesLeft(el, now) {
    for (var d = 0; d < 8; d++) {
      var left = d * 1440 + Number(el.dataset.min) - now.min;
      if (left > 0 && runsOn(el, (now.day + d) % 7)) return left;
    }
    return Infinity;
  }
  function inWords(left) {
    var h = Math.floor(left / 60);
    var m = left % 60;
    return (h ? h + ' घंटे ' : '') + (m ? m + ' मिनट ' : '') + 'में';
  }
  function markNext(list, label) {
    var now = istNow();
    var next = list.reduce(function (a, b) { return minutesLeft(b, now) < minutesLeft(a, now) ? b : a; });
    list.forEach(function (el) { el.classList.toggle('is-next', el === next); });
    label(next).textContent = 'अगला बैच, ' + inWords(minutesLeft(next, now));
  }
  function keepFresh(fn) {
    fn();
    setInterval(fn, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) fn(); });
  }
  var slots = Array.prototype.slice.call(document.querySelectorAll('.slot[data-min]'));
  if (slots.length) {
    var line = document.getElementById('next');
    keepFresh(function () {
      markNext(slots, function (el) { return el.querySelector('.slot__next'); });
      var next = document.querySelector('.slot.is-next');
      line.hidden = false;
      line.querySelector('span').textContent = next.querySelector('strong').textContent + ' का बैच, ' + inWords(minutesLeft(next, istNow()));
    });
  }

  /* चिप दबाने पर सिर्फ़ चुनी हुई चीज़ें दिखाएं */
  function pressChip(group, chip) {
    group.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
  }

  /* समय सारणी */
  var batches = document.getElementById('batches');
  if (batches) {
    var rows = Array.prototype.slice.call(batches.querySelectorAll('tr[data-min]'));
    var badge = document.createElement('span');
    badge.className = 'badge';
    keepFresh(function () {
      markNext(rows, function (row) {
        if (badge.parentNode !== row.cells[1]) row.cells[1].appendChild(badge);
        return badge;
      });
    });
    var batchFilter = document.getElementById('batch-filter');
    batchFilter.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      pressChip(batchFilter, chip);
      var show = chip.dataset.show;
      var today = istNow().day;
      rows.forEach(function (row) {
        var min = Number(row.dataset.min);
        row.hidden = !(show === 'all' || (show === 'today' && runsOn(row, today)) || (show === 'am' && min < 720) || (show === 'pm' && min >= 720));
      });
    });
  }

  /* योग थेरेपी: अपनी समस्या चुनें */
  var careFilter = document.getElementById('care-filter');
  if (careFilter) {
    var cares = Array.prototype.slice.call(document.querySelectorAll('.care > section'));
    var addChip = function (text, id) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = text;
      chip.dataset.id = id;
      careFilter.appendChild(chip);
    };
    addChip('सभी', '');
    cares.forEach(function (c) { addChip(c.querySelector('h3').textContent, c.id); });
    var showCare = function (id) {
      pressChip(careFilter, careFilter.querySelector('[data-id="' + id + '"]'));
      cares.forEach(function (c) { c.hidden = Boolean(id) && c.id !== id; });
    };
    var fromHash = function () {
      var id = location.hash.slice(1);
      var known = cares.some(function (c) { return c.id === id; });
      showCare(known ? id : '');
      if (known) careFilter.scrollIntoView({ block: 'start' });
    };
    careFilter.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      showCare(chip.dataset.id);
      history.replaceState(null, '', chip.dataset.id ? '#' + chip.dataset.id : location.pathname + location.search);
    });
    window.addEventListener('hashchange', fromHash);
    /* ब्राउज़र लोड के बाद खुद भी स्क्रॉल करता है, इसलिए उसके बाद दोबारा */
    window.addEventListener('load', function () { if (location.hash) requestAnimationFrame(fromHash); });
    fromHash();
  }

  /* सही बैच खोजें */
  var finder = document.getElementById('finder');
  if (finder) {
    var pick = function () {
      var goal = finder.querySelector('input:checked').value;
      finder.querySelectorAll('.answer').forEach(function (a) { a.classList.toggle('is-on', a.dataset.goal === goal); });
    };
    finder.addEventListener('change', pick);
    pick();
  }

  /* एक मिनट का सांस अभ्यास: 4 सेकंड अंदर, 6 सेकंड बाहर, 6 बार */
  var lotus = document.getElementById('lotus');
  var breathing = false;
  var figures = null;
  if (lotus) {
    var button = document.getElementById('breath-btn');
    var say = document.getElementById('breath-say');
    var count = document.getElementById('breath-count');
    var timer = null;
    var second = 0;
    var awake = null;
    var buzz = function (pattern) { if (navigator.vibrate) navigator.vibrate(pattern); };
    var stayAwake = function () {
      if (!navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then(function (lock) {
        if (timer) awake = lock; else lock.release();
      }, function () {});
    };
    var stop = function (text) {
      clearInterval(timer);
      timer = null;
      breathing = false;
      lotus.classList.remove('is-on');
      if (awake) { awake.release(); awake = null; }
      say.textContent = text;
      count.textContent = '';
      button.textContent = 'फिर से शुरू करें';
    };
    var tick = function () {
      if (second >= 60) { buzz(200); return stop('बहुत बढ़िया'); }
      var at = second % 10;
      if (at === 0 || at === 4) {
        say.textContent = at === 0 ? 'सांस लें' : 'सांस छोड़ें';
        buzz(at === 0 ? 60 : [30, 70, 30]);
      }
      count.textContent = at < 4 ? 4 - at : 10 - at;
      second++;
    };
    button.addEventListener('click', function () {
      if (timer) return stop('रुक गए');
      second = 0;
      button.textContent = 'रोकें';
      timer = setInterval(tick, 1000);
      lotus.classList.add('is-on', 'is-used');
      breathing = true;
      var began = performance.now();
      var flow = function (now) {
        if (!breathing) return;
        var at = Math.max(0, now - began) / 1000 % 10;
        var x = at < 4 ? at / 4 : 1 - (at - 4) / 6;
        if (figures) figures.breathe(x * x * (3 - 2 * x));
        requestAnimationFrame(flow);
      };
      requestAnimationFrame(flow);
      stayAwake();
      tick();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && timer) stop('रुक गए'); });
  }

  /* फ़ोटो बड़ी करके देखें: बटन, कीबोर्ड या स्वाइप */
  var photos = Array.prototype.slice.call(document.querySelectorAll('.zoom'));
  if (photos.length && window.HTMLDialogElement) {
    var viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', 'आसन की बड़ी फ़ोटो');
    viewer.innerHTML = '<div class="viewer__pic"><img alt=""></div><div class="viewer__bar"><p aria-live="polite"></p>' +
      '<button class="btn" type="button" data-go="-1">पिछली</button><button class="btn" type="button" data-go="1">अगली</button>' +
      '<button class="btn" type="button" data-close>बंद करें</button></div>';
    document.body.appendChild(viewer);
    var big = viewer.querySelector('img');
    var at = 0;
    var show = function (i, dir) {
      at = (i + photos.length) % photos.length;
      big.src = photos[at].href;
      big.alt = photos[at].querySelector('img').alt;
      viewer.querySelector('p').textContent = photos[at].dataset.name;
      if (calm || !big.animate) return;
      big.animate([{ opacity: 0, transform: 'translateX(' + (dir || 0) * 2.5 + 'rem)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
    };
    photos.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        show(i);
        viewer.showModal();
        document.documentElement.style.overflow = 'hidden';
      });
    });
    viewer.addEventListener('close', function () { document.documentElement.style.overflow = ''; photos[at].focus(); });
    viewer.addEventListener('click', function (e) {
      if (e.target.dataset.go) show(at + Number(e.target.dataset.go), Number(e.target.dataset.go));
      else if ('close' in e.target.dataset) viewer.close();
    });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(at + 1, 1);
      if (e.key === 'ArrowLeft') show(at - 1, -1);
    });
    var startX = null;
    big.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    big.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var moved = e.changedTouches[0].clientX - startX;
      if (Math.abs(moved) > 50) show(at + (moved < 0 ? 1 : -1), moved < 0 ? 1 : -1);
      startX = null;
    });
  }

  /* आसनों की पट्टी: बटन, या माउस से खींचकर */
  var strip = document.querySelector('.poses--strip');
  if (strip) {
    var arrows = document.querySelectorAll('[data-strip]');
    var ends = function () {
      var x = strip.scrollLeft;
      arrows[0].disabled = x < 8;
      arrows[1].disabled = x > strip.scrollWidth - strip.clientWidth - 8;
    };
    if (!calm) {
      var bend = function () {
        var box = strip.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) return;
        var half = box.width / 2;
        var turn = box.width < 700 ? 12 : 22;
        Array.prototype.forEach.call(strip.children, function (card) {
          var d = (card.offsetLeft + card.offsetWidth / 2 - strip.scrollLeft - half) / half;
          d = Math.max(-1.4, Math.min(1.4, d));
          card.style.transform = 'perspective(1100px) translateZ(' + (-Math.abs(d) * 45).toFixed(1) + 'px) rotateY(' + (-d * turn).toFixed(2) + 'deg)';
        });
      };
      onScroll(bend);
      strip.addEventListener('scroll', function () { requestAnimationFrame(bend); }, { passive: true });
    }
    arrows.forEach(function (b) {
      b.addEventListener('click', function () {
        var step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
        var many = Math.max(1, Math.floor(strip.clientWidth / step) - 1);
        strip.scrollBy({ left: Number(b.dataset.strip) * step * many, behavior: calm ? 'auto' : 'smooth' });
      });
    });
    strip.addEventListener('scroll', ends, { passive: true });
    window.addEventListener('resize', ends);
    ends();

    var fromX = null;
    var fromLeft = 0;
    var dragged = false;
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    strip.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      fromX = e.clientX;
      fromLeft = strip.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (fromX === null) return;
      if (Math.abs(e.clientX - fromX) > 6) { dragged = true; strip.classList.add('is-drag'); }
      if (dragged) strip.scrollLeft = fromLeft - (e.clientX - fromX);
    });
    var drop = function () { fromX = null; strip.classList.remove('is-drag'); };
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    strip.addEventListener('click', function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
    }, true);
  }

  /* मंच: स्क्रॉल के साथ एक आकृति बिखरकर दूसरी बनती है */
  var clamp01 = function (x) { return Math.max(0, Math.min(1, x)); };
  var story = document.getElementById('story');
  if (story) {
    var scenes = Array.prototype.slice.call(story.querySelectorAll('.scene'));
    var tall = function (w, h) { return w <= 640 && h > w; };
    var boxes = [
      function (w, h) { return tall(w, h) ? [w * .5, h * .31, w * .94, h * .42] : h > w ? [w * .43, h * .57, w * .74, h * .5] : [w * .35, h * .5, w * .6, h * .78]; },
      function (w, h) { return tall(w, h) ? [w * .5, h * .32, w * .92, h * .42] : [w * .68, h * .5, w * .6, h * .9]; },
      function (w, h) { return tall(w, h) ? [w * .5, h * .25, w * .9, h * .3] : [w * .34, h * .5, w * .6, h * .76]; }
    ];
    var noGl = function () { story.classList.add('no-gl'); };
    figures = window.Particles ? window.Particles(document.getElementById('stage'), scenes.map(function (el, i) {
      return { fig: el.dataset.fig, box: boxes[i] };
    }), { onFail: noGl, breathing: function () { return breathing; } }) : null;
    if (!figures) noGl();
    var progress = story.querySelector('.stage__bar i');
    var span = function () { return story.offsetHeight - window.innerHeight; };
    var eased = null;
    var moving = false;
    var last = 0;
    var paint = function (now) {
      var goal = clamp01(-story.getBoundingClientRect().top / span()) * (scenes.length - 1);
      var dt = Math.min(60, now - last);
      last = now;
      if (eased === null || calm) eased = goal;
      eased += (goal - eased) * (1 - Math.exp(-dt / 130));
      if (Math.abs(goal - eased) < .0005) eased = goal;
      /* पढ़ने की जगह पर ठहराव, बीच में तेज़ */
      var i = Math.min(scenes.length - 2, Math.floor(eased));
      var x = clamp01((eased - i - .24) / .52);
      if (figures) figures.to(i + x * x * (3 - 2 * x));
      var near = Math.round(eased);
      scenes.forEach(function (el, k) { el.classList.toggle('is-on', k === near && Math.abs(eased - k) < .36); });
      progress.style.setProperty('--p', (eased / (scenes.length - 1)).toFixed(4));
      if (breathing && near !== 1) document.getElementById('breath-btn').click();
      moving = eased !== goal;
      if (moving) requestAnimationFrame(paint);
    };
    onScroll(function () { if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(paint); } });
    /* कीबोर्ड से किसी दृश्य के बटन पर पहुंचें, या #saans लिंक खोलें, तो वही दृश्य दिखे */
    var goTo = function (k, how) {
      window.scrollTo({ top: story.getBoundingClientRect().top + window.pageYOffset + span() * k / (scenes.length - 1), behavior: how });
    };
    scenes.forEach(function (el, k) {
      el.addEventListener('focusin', function () { if (!el.classList.contains('is-on')) goTo(k, 'auto'); });
    });
    if (location.hash === '#saans') window.addEventListener('load', function () { requestAnimationFrame(function () { goTo(1, 'auto'); }); });
  }

  /* अंदर के पेज की एक आकृति */
  var fig = document.querySelector('.page-top__fig');
  if (fig && window.Particles) {
    window.Particles(fig, [{ fig: fig.dataset.fig, box: function (w, h) {
      if (w > 640) return [w * .76, h * .53, w * .42, h * .76];
      /* फ़ोन पर: हेडर और शीर्षक के बीच की खाली जगह */
      var room = fig.parentNode.querySelector('.wrap').offsetTop - 84;
      return [w * .5, 76 + room / 2, w * .84, room * .94];
    } }]);
  }

  /* नमन का परिचय: पढ़ते-पढ़ते शब्द गहरे होते हैं */
  var says = document.getElementById('says');
  if (says && !calm) {
    var words = says.textContent.trim().split(/\s+/);
    says.textContent = '';
    var bits = words.map(function (w, i) {
      var b = document.createElement('b');
      b.textContent = w;
      says.appendChild(b);
      if (i < words.length - 1) says.appendChild(document.createTextNode(' '));
      return b;
    });
    onScroll(function () {
      var r = says.getBoundingClientRect();
      var read = (window.innerHeight * .86 - r.top) / (r.height + window.innerHeight * .32);
      bits.forEach(function (b, i) { b.classList.toggle('is-read', i / bits.length < read); });
    });
  }

  /* अंतिम दृश्य की गहराई */
  var finale = document.querySelector('.finale');
  if (finale && !calm) {
    onScroll(function () {
      var r = finale.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) finale.style.setProperty('--y', clamp01((window.innerHeight - r.top) / (window.innerHeight + r.height)).toFixed(4));
    });
  }

  /* स्क्रॉल पर आना। जो पहले से स्क्रीन पर है उसे नहीं छिपाते */
  if (!calm && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
      });
    }, { rootMargin: '99999px 0px -10% 0px' }); /* ऊपर छूट गई चीज़ें भी गिनी जाएं, जैसे End दबाने पर */
    var watch = function (el, kind, d) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add(kind);
      if (d) el.style.setProperty('--d', d);
      seen.observe(el);
    };
    document.querySelectorAll('main h2:not(.notch h2), .frame__end, .finder, .mat--cta p, .mat--cta .actions').forEach(function (el) { watch(el, 'rise'); });
    document.querySelectorAll('.issues, .steps, .values, .duo, .faq').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (el, i) { watch(el, 'rise', Math.min(i, 6)); });
    });
    document.querySelectorAll('.split img, .meet__pic img').forEach(function (el) { watch(el, 'grow'); });
  }

  /* फ़ॉर्म: जानकारी WhatsApp संदेश में भरकर खोलता है */
  var form = document.getElementById('contactForm');
  if (form) {
    var name = form.querySelector('#name');
    var message = form.querySelector('#message');
    var check = function (field, text) {
      var bad = !field.value.trim();
      field.setAttribute('aria-invalid', String(bad));
      document.getElementById(field.id + '-err').textContent = bad ? text : '';
      return !bad;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var okName = check(name, 'अपना नाम लिखें');
      var okMessage = check(message, 'अपना सवाल या ज़रूरत लिखें');
      if (!okName) return name.focus();
      if (!okMessage) return message.focus();
      var text = 'नमस्ते नमन जी, मेरा नाम ' + name.value.trim() + ' है।\n' +
        'कक्षा: ' + form.querySelector('#kind').value + '\n' + message.value.trim();
      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
      document.getElementById('form-status').textContent = 'WhatsApp खुल रहा है। वहां "भेजें" दबाते ही आपका संदेश पहुंच जाएगा।';
      window.location.href = url;
    });
    [name, message].forEach(function (f) {
      f.addEventListener('input', function () {
        f.removeAttribute('aria-invalid');
        document.getElementById(f.id + '-err').textContent = '';
      });
    });
  }
})();

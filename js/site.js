(function () {
  var WHATSAPP = '918126012198';

  /* मोबाइल मेन्यू */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'बंद करें' : 'मेन्यू';
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
    });
  }

  /* अगला बैच, भारतीय समय के अनुसार */
  var slots = document.querySelectorAll('.slot[data-min]');
  if (slots.length) {
    var ist = new Date(Date.now() + 330 * 60000);
    var now = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    var next = Array.prototype.find.call(slots, function (s) { return Number(s.dataset.min) > now; }) || slots[0];
    next.classList.add('is-next');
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
  if (lotus) {
    var button = document.getElementById('breath-btn');
    var say = document.getElementById('breath-say');
    var count = document.getElementById('breath-count');
    var timer = null;
    var second = 0;
    var stop = function (text) {
      clearInterval(timer);
      timer = null;
      lotus.style.setProperty('--t', '1.2s');
      lotus.classList.remove('is-in');
      say.textContent = text;
      count.textContent = '';
      button.textContent = 'फिर से शुरू करें';
    };
    var tick = function () {
      if (second >= 60) return stop('बहुत बढ़िया');
      var at = second % 10;
      if (at === 0 || at === 4) {
        lotus.style.setProperty('--t', at === 0 ? '4s' : '6s');
        lotus.classList.toggle('is-in', at === 0);
        say.textContent = at === 0 ? 'सांस लें' : 'सांस छोड़ें';
      }
      count.textContent = at < 4 ? 4 - at : 10 - at;
      second++;
    };
    button.addEventListener('click', function () {
      if (timer) return stop('रुक गए');
      second = 0;
      button.textContent = 'रोकें';
      timer = setInterval(tick, 1000);
      tick();
    });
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
    var show = function (i) {
      at = (i + photos.length) % photos.length;
      big.src = photos[at].href;
      big.alt = photos[at].querySelector('img').alt;
      viewer.querySelector('p').textContent = photos[at].dataset.name;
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
      if (e.target.dataset.go) show(at + Number(e.target.dataset.go));
      else if ('close' in e.target.dataset) viewer.close();
    });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
    var startX = null;
    big.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    big.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var moved = e.changedTouches[0].clientX - startX;
      if (Math.abs(moved) > 50) show(at + (moved < 0 ? 1 : -1));
      startX = null;
    });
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

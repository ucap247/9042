/* Sanfte Enhancements: ohne JS bleibt die Seite voll nutzbar. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* 1) Einblenden beim ersten Erscheinen */
  document.querySelectorAll('.skylt-kopf').forEach(function (el) {
    if (!el.closest('.anim')) el.classList.add('anim');
  });
  document.querySelectorAll('.anim.staffel').forEach(function (box) {
    Array.prototype.forEach.call(box.children, function (el, i) { el.style.setProperty('--i', i); });
  });
  var els = document.querySelectorAll('.anim');
  if (els.length) {
    if (!hasIO || reduce) {
      els.forEach(function (e) { e.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
      els.forEach(function (e) { io.observe(e); });
    }
  }

  /* 2) Burger-Menü */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('mainmenu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();

  // Hold the CSS phone back only if the 3D phone can possibly start; give up after 8 s.
  (function () {
    var forcedCss = /[?&]phone=css\b/.test(location.search) || location.hash === '#phone-css';
    var c = document.createElement('canvas');
    var webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
    if (forcedCss || !webgl) return;
    document.documentElement.classList.add('p3d-loading');
    setTimeout(function () { document.documentElement.classList.remove('p3d-loading'); }, 8000);
  })();

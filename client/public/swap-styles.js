// Turns preloaded stylesheets (the web font) into real stylesheets once they
// have arrived, without blocking first paint. This used to be an inline
// onload="" attribute, which the Content-Security-Policy in
// client/nginx-security-headers.conf does not allow (#126).
(function () {
  var links = document.querySelectorAll('link[rel="preload"][data-swap-style]');
  for (var i = 0; i < links.length; i += 1) {
    (function (link) {
      var swap = function () {
        link.rel = 'stylesheet';
      };
      if (link.sheet) swap();
      else {
        link.addEventListener('load', swap);
        // A preload that already finished before this ran fires no load
        // event, so swap on the next tick as well; swapping twice is harmless.
        setTimeout(swap, 0);
      }
    })(links[i]);
  }
})();

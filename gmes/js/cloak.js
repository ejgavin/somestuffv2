(function () {
  function cloak() {
    const game = typeof state !== 'undefined' ? state.current : null;

    if (!game) {
      alert('Open a game first, then click Cloak.');
      return;
    }

    const win = window.open('about:blank', '_blank');
    if (!win || win.closed) {
      alert('Please allow popups for this site, then click Cloak again.');
      return;
    }

    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('testGame', game.id);

    const doc = win.document;
    doc.title = 'Google Classroom';
    doc.body.style.margin = '0';
    doc.body.style.background = '#000';

    const icon = doc.createElement('link');
    icon.rel = 'icon';
    icon.href = 'https://ssl.gstatic.com/classroom/favicon.png';
    doc.head.appendChild(icon);

    const iframe = doc.createElement('iframe');
    iframe.src = url.href;
    iframe.allow = 'fullscreen *; autoplay *; gamepad *';
    iframe.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;';
    doc.body.appendChild(iframe);
  }

  window.cloak = cloak;
})();
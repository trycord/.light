// Apply operator branding to the document shell. Ownership attribution embedded
// server-side is never modified here. Keeps accessible theme tokens intact.
(function () {
  fetch('/api/branding').then((r) => r.json()).then((b) => {
    if (!b) return;
    if (b.docTitle) document.title = b.docTitle;
    const favicon = b.favicon || document.querySelector('link[rel=icon]')?.getAttribute('href');
    if (favicon) {
      let link = document.querySelector('link[rel=icon]');
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
      link.href = favicon;
    }
    const root = document.documentElement;
    if (b.primaryColor) root.style.setProperty('--lt-brand-primary', b.primaryColor);
    if (b.accentColor) root.style.setProperty('--lt-brand-accent', b.accentColor);
    if (b.product) root.setAttribute('data-product', b.product);
  }).catch(() => { /* static fallback remains */ });
})();

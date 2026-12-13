// Without enhancement, every page exposes its full list of navigation links.
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary');
  if (!toggle || !nav) return;

  const compact = matchMedia('(max-width: 63.99em)');
  function setMenu(open) {
    toggle.hidden = !compact.matches;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    nav.hidden = compact.matches && !open;
  }
  setMenu(false);
  compact.addEventListener('change', () => setMenu(false));
  toggle.addEventListener('click', () => setMenu(nav.hidden));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact.matches && !nav.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
})();

const contents = document.querySelector('.contents');
if (contents && matchMedia('(max-width: 57.99em)').matches) contents.open = false;

// Retry the original once, including failures that preceded this deferred script.
function retryPhoto(image) {
  if (!(image instanceof HTMLImageElement) || !image.dataset.fb) return;
  const original = image.dataset.fb;
  delete image.dataset.fb;
  image.removeAttribute('srcset');
  image.removeAttribute('sizes');
  image.src = original;
}
window.addEventListener('error', event => retryPhoto(event.target), true);
document.querySelectorAll('img[data-fb]').forEach(image => {
  if (image.complete && !image.naturalWidth) retryPhoto(image);
});

// Leave content visible by default. Animate only as a new section enters view.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      entrances.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.work-head, .index-head, .production, .about, .pg-includes-grid, .pg-cta-banner')
    .forEach(section => entrances.observe(section));
}

// Gallery and enquiry interactions. The document is visible before enhancement.
(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  /* ---------- LIGHTBOX — VIEWFINDER ---------- */
  (() => {
    const lb = $('#lightbox');
    const stage = $('#lightboxStage');
    if (!lb || !stage) return;
    const counter = $('#lbCounter');
    const cap = $('#lbCap');
    const prevBtn = $('.lb-prev', lb);
    const nextBtn = $('.lb-next', lb);

    // Serve lightbox images via the same CDN at display size (faster than raw originals)
    const sized = (src, w = 1920) =>
      src.includes('i.ibb.co') && !src.includes('wsrv.nl')
        ? `https://wsrv.nl/?url=${src}&w=${w}&q=85&output=webp&we&maxage=1y`
        : src;

    const closeBtn = $('.lightbox-close', lb);
    const status = $('#lbStatus');
    let opener = null;
    let items = [];
    let idx = -1;
    let requestId = 0;

    const show = (i) => {
      if (!lb.open || !items.length) return;
      idx = (i + items.length) % items.length;
      // Snapshot this frame. A later navigation or close invalidates every attempt.
      const id = ++requestId;
      const trigger = items[idx];
      const thumb = $('img', trigger);
      const source = trigger.dataset.lightbox;
      const caption = thumb.alt;
      const position = 'Photograph ' + (idx + 1) + ' of ' + items.length;
      const candidates = [...new Set([sized(source), source, thumb.currentSrc || thumb.src])].filter(Boolean);
      const current = () => lb.open && requestId === id;
      const pad = n => String(n).padStart(2, '0');
      counter.textContent = pad(idx + 1) + ' of ' + pad(items.length);
      cap.textContent = caption;
      stage.textContent = 'Loading photograph…';
      status.textContent = position + '. ' + caption;

      const load = () => {
        if (!current()) return;
        const url = candidates.shift();
        if (!url) {
          stage.textContent = 'Photograph unavailable. Try the previous or next photograph.';
          status.textContent = position + '. ' + stage.textContent;
          return;
        }
        const image = new Image();
        image.alt = caption;
        image.onload = () => {
          if (current()) stage.replaceChildren(image);
        };
        image.onerror = load;
        image.src = url;
      };
      load();
    };

    const close = () => {
      if (!lb.open) return;
      ++requestId;
      items = [];
      idx = -1;
      stage.replaceChildren();
      counter.textContent = cap.textContent = status.textContent = '';
      document.body.classList.remove('lb-lock');
      lb.close();
      const target = opener?.getClientRects().length ? opener
        : opener?.closest('details')?.querySelector('summary') || $('.wf-tab.active');
      target?.focus({ preventScroll: true });
      opener = null;
    };

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('button[data-lightbox]');
      if (!trigger || lb.open || trigger.closest('[inert]')) return;
      items = $$('button[data-lightbox]').filter(button => !button.closest('[inert]'));
      opener = trigger;
      document.body.classList.add('lb-lock');
      lb.showModal();
      closeBtn.focus();
      show(items.indexOf(trigger));
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => show(idx - 1));
    nextBtn.addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.addEventListener('cancel', e => { e.preventDefault(); close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(idx + (e.key === 'ArrowRight' ? 1 : -1));
      } else if (e.key === 'Tab') {
        // Keep the tab loop within the dialog, including at browser chrome boundaries.
        const first = e.shiftKey ? nextBtn : closeBtn;
        const last = e.shiftKey ? closeBtn : nextBtn;
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  })();

  /* ---------- WORK FILTERS ---------- */
  (() => {
    const tabs = document.querySelectorAll('.wf-tab');
    const cards = document.querySelectorAll('.work-card[data-category]');
    if (!tabs.length || !cards.length) return;
    $('.work-filters').hidden = false;
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => {
          t.classList.toggle('active', t === tab);
          t.setAttribute('aria-pressed', String(t === tab));
        });
        const filter = tab.getAttribute('data-filter');
        cards.forEach(card => {
          const match = filter === 'all' || card.getAttribute('data-category') === filter;
          card.hidden = !match;
          card.inert = !match;
        });
        $('.work-grid').classList.toggle('filtered', filter !== 'all');
        const count = $('.work-grid').querySelectorAll('figure:not([hidden])').length;
        $('#work-status').textContent = count + (count === 1 ? ' photograph' : ' photographs');
      });
    });
  })();

  /* ---------- CAROUSELS ---------- */
  (() => {
    // Disclosures hide thumbnails, but navigation still includes their photographs.
    const revealTarget = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target?.matches('details.collection')) {
        target.open = true;
        target.scrollIntoView({ block: 'start' });
      }
      if (target?.id === 'work') {
        const filter = new URLSearchParams(location.search).get('filter');
        if (filter) $$('.wf-tab').find(btn => btn.dataset.filter === filter)?.click();
      }
    };
    window.addEventListener('hashchange', revealTarget);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (a && a.hash === location.hash) revealTarget();
    });
    revealTarget();
    const wire = (trackId, prevId, nextId) => {
      const track = document.getElementById(trackId);
      const prev = document.getElementById(prevId);
      const next = document.getElementById(nextId);
      if (!track) return;
      const nav = prev.closest('.fm-nav');
      const updateNav = () => { nav.hidden = track.scrollWidth <= track.clientWidth + 1; };
      updateNav();
      track.closest('details').addEventListener('toggle', updateNav);
      if ('ResizeObserver' in window) new ResizeObserver(updateNav).observe(track);
      else window.addEventListener('resize', updateNav);
      const step = () => {
        const slide = track.querySelector('.fm-slide');
        const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
        return slide ? slide.offsetWidth + gap : track.clientWidth * 0.8;
      };
      if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -step() }));
      if (next) next.addEventListener('click', () => track.scrollBy({ left: step() }));
    };
    wire('hospFan', 'hospPrev', 'hospNext');
    wire('corpFan', 'corpPrev', 'corpNext');
  })();

  /* ---------- ENQUIRY WIZARD (3-step) ---------- */
  (() => {
    const form = $('#bookingForm');
    const success = $('#formSuccess');
    if (!form) return;
    const panels = $$('.fw-panel', form);
    form.noValidate = true;
    form.classList.add('enhanced');
    let sending = false;
    $$('.fg', form).forEach((field, i) => {
      const message = $('.msg', field);
      if (!message) return;
      message.id = 'field-error-' + i;
      $$('input', field).forEach(input => input.setAttribute('aria-describedby', message.id));
    });
    const barFill = $('#fwBarFill');
    const label = $('#fwLabel');
    if (!panels.length) return;
    const titles = ['Project type', 'Date & location', 'Your details'];
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let current = 0;

    const fieldOf = (el) => el.closest('.fg');
    const fail = (el, msg) => {
      const fg = fieldOf(el); if (!fg) return;
      fg.classList.add('error');
      el.setAttribute('aria-invalid', 'true');
      const m = $('.msg', fg); if (m) m.textContent = msg;
    };
    const clearErr = (el) => {
      const fg = fieldOf(el); if (!fg) return;
      fg.classList.remove('error');
      $$('input', fg).forEach(input => input.removeAttribute('aria-invalid'));
      const m = $('.msg', fg); if (m) m.textContent = '';
    };
    $$('input, select, textarea', form).forEach(el => {
      el.addEventListener('input', () => clearErr(el));
      el.addEventListener('change', () => clearErr(el));
    });

    const goTo = (idx) => {
      const previous = current;
      current = clamp(idx, 0, panels.length - 1);
      panels.forEach((p, i) => p.classList.toggle('active', i === current));
      if (barFill) barFill.style.width = ((current + 1) / panels.length) * 100 + '%';
      if (label) label.textContent = `Step ${current + 1} of ${panels.length} · ${titles[current] || ''}`;

      if (previous !== current) {
        $('#formError').classList.remove('show');
        const panel = panels[current];
        ($('input:checked', panel) || $('input', panel))?.focus();
      }
    };

    const validatePanel = (idx) => {
      const panel = panels[idx];
      let ok = true;
      // required radio group
      const radio = panel.querySelector('input[type="radio"][required]');
      if (radio && !panel.querySelector(`input[name="${radio.name}"]:checked`)) {
        fail(radio, 'Please pick one'); ok = false;
      }
      $$('input:not([type="radio"])[required], select[required], textarea[required]', panel).forEach(el => {
        const v = el.value.trim();
        if (!v) { fail(el, 'This field is required'); ok = false; }
        else if (el.type === 'email' && !emailRe.test(v)) { fail(el, 'Enter a valid email'); ok = false; }
      });
      if (!ok) $('[aria-invalid="true"]', panel)?.focus();
      return ok;
    };

    $$('.fw-next', form).forEach(btn => btn.addEventListener('click', () => {
      if (validatePanel(current)) goTo(current + 1);
    }));
    $$('.fw-back', form).forEach(btn => btn.addEventListener('click', () => goTo(current - 1)));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending || !validatePanel(current)) return;
      if (current < panels.length - 1) {
        goTo(current + 1);
        return;
      }

      const btn = form.querySelector('[type="submit"]');
      sending = true;
      const back = $('.fw-back', panels[current]);
      if (back) back.disabled = true;
      const origText = btn ? btn.textContent : '';
      const errDiv = $('#formError');
      if (errDiv) errDiv.classList.remove('show');
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        if (res.ok) {
          form.classList.add('gone');
          success.classList.add('show');
          success.focus();
        } else {
          throw new Error('Enquiry failed');
        }
      } catch {
        errDiv.classList.add('show');
        errDiv.focus();
      } finally {
        sending = false;
        if (back) back.disabled = false;
        if (btn) { btn.disabled = false; btn.textContent = origText; }
      }
    });

    goTo(0);
  })();
})();

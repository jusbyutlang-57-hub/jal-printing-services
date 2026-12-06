/* SITE NAVIGATION, HOURS, CACHED REVIEWS, MESSENGER UPLOAD & GALLERY LIGHTBOX */
(function () {
  const PAGE_MESSENGER_ID = '61596203884366';
  const EMAIL = 'garadon90@gmail.com';
  const REVIEWS_CSV = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vT35APsroBL2D6zoAkVcwBb3vwz2kKI0AbgXi69BiWoe0Et1_ds1Ez2qJMDAmdQ6IJm7xZjTRU41ST_/pub?gid=913573391&single=true&output=csv';
  const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeDuwS7VRbY7i_gaHWLp3GT9NlKUASBOoQDwS8P4TMcY9PUsQ/formResponse';
  const REVIEWS_CACHE_KEY = 'jal_reviews_v3';

  const MSG_BASE = 'https://m.me/' + PAGE_MESSENGER_ID;
  ['msgr', 'msgr3', 'msgr4', 'msgr5'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.href = MSG_BASE;
  });

  /* ---------- 1. Unified Hash Routing ---------- */
  const validPages = ['home', 'services', 'about', 'visit', 'reviews', 'upload', 'queue'];

  function syncPageRoute() {
    const hash = (location.hash || '#home').replace('#', '');
    const targetId = validPages.includes(hash) ? hash : 'home';

    document.querySelectorAll('.page').forEach(function (p) {
      p.style.display = '';
      p.classList.toggle('active', p.id === targetId);
    });

    document.querySelectorAll('nav a[data-p]').forEach(function (a) {
      const isCurrent = a.dataset.p === targetId;
      a.classList.toggle('active', isCurrent);
      if (isCurrent) {
        a.setAttribute('aria-current', 'page');
        if (a.scrollIntoView) {
          a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
        }
      } else {
        a.removeAttribute('aria-current');
      }
    });

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', syncPageRoute);
  window.addEventListener('load', syncPageRoute);
  syncPageRoute();

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  /* ---------- 2. Upload a File -> Pre-filled Messenger ---------- */
  const uf = document.getElementById('uf');
  const ufile = document.getElementById('ufile');
  const ufn = document.getElementById('ufn');
  let latestUploadText = '';

  if (ufile && ufn) {
    ufile.addEventListener('change', function () {
      ufn.textContent = ufile.files[0]
        ? 'Selected file: ' + ufile.files[0].name + ' (' + (ufile.files[0].size / 1024).toFixed(1) + ' KB) — Remember to attach this in Messenger!'
        : 'PDF, JPG, PNG, DOC, DOCX, AI, PSD or CDR. You will attach this file directly in the Messenger chat that opens.';
    });
  }

  if (uf) {
    uf.addEventListener('submit', function (e) {
      e.preventDefault();

      const fileName = ufile && ufile.files[0] ? ufile.files[0].name : 'Will attach in chat';
      latestUploadText = [
        'NEW PRINT ORDER — JAL PRINTING SERVICES',
        'Service: ' + val('us'),
        'Color Mode: ' + val('uc'),
        'Size: ' + (val('uz') || 'Not specified'),
        'Copies / Pages: ' + (val('uq') || 'Not specified'),
        'Needed By: ' + (val('ud') || 'As soon as possible'),
        'File to Attach: ' + fileName,
        'Instructions: ' + (val('um') || 'None')
      ].join('\n');

      const messengerUrl = MSG_BASE + '?text=' + encodeURIComponent(latestUploadText);

      document.getElementById('usum').textContent = latestUploadText;
      const msgr3 = document.getElementById('msgr3');
      if (msgr3) msgr3.href = messengerUrl;

      const uok = document.getElementById('uok');
      uok.classList.remove('hidden');

      if (navigator.clipboard) {
        navigator.clipboard.writeText(latestUploadText).catch(function () {});
      }

      window.open(messengerUrl, '_blank', 'noopener');
      uok.focus();
    });

    const ucp = document.getElementById('ucp');
    if (ucp) {
      ucp.addEventListener('click', function () {
        if (navigator.clipboard && latestUploadText) {
          navigator.clipboard.writeText(latestUploadText);
          ucp.textContent = 'Copied!';
          setTimeout(function () { ucp.textContent = 'Copy Details Again'; }, 2000);
        }
      });
    }
  }

  /* ---------- 3. Feedback Form (sends to Google Form) ---------- */
  let rt = '';
  function showReviewResult(sent) {
    document.getElementById('rtitle').textContent = sent
      ? 'Thank You for Your Feedback!'
      : 'We Could Not Send It Automatically';
    document.getElementById('rtext').textContent = sent
      ? 'We received your review. You can also send a copy by Messenger or email if you like.'
      : 'Please send it to us on Messenger or by email using the buttons below. Your review is copied, so you can paste it.';
    const box = document.getElementById('rok');
    box.classList.remove('hidden');
    box.focus();
  }

  const rfForm = document.getElementById('rf');
  if (rfForm) {
    rfForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const rate = document.querySelector('input[name="rate"]:checked');
      let ok = true;
      document.getElementById('er').textContent = rate ? '' : (ok = false, 'Choose a star rating.');
      document.getElementById('ec').textContent = val('rc') ? '' : (ok = false, 'Write a short comment.');
      if (!ok) return;

      rt = 'REVIEW - JAL Printing Services\n' +
        'Name: ' + (val('rn') || 'Anonymous') + '\nService: ' + val('rs') +
        '\nRating: ' + rate.value + ' / 5\nComment: ' + val('rc') +
        '\nOK to show on website: ' + (document.getElementById('rp').checked ? 'Yes' : 'No');

      document.getElementById('rsum').textContent = rt;
      document.getElementById('rmail').href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Customer review') + '&body=' + encodeURIComponent(rt);
      try { navigator.clipboard.writeText(rt); } catch (_) {}

      const data = new URLSearchParams();
      data.append('entry.1432666575', val('rn'));
      const svc = val('rs');
      if (svc === 'Other') {
        data.append('entry.1534820048', '__other_option__');
        data.append('entry.1534820048.other_option_response', 'Other');
      } else {
        data.append('entry.1534820048', svc);
      }
      data.append('entry.688939052', rate.value);
      data.append('entry.142515444', val('rc'));

      const btn = rfForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Sending...';
      fetch(FORM_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data
      })
        .then(function () { showReviewResult(true); rfForm.reset(); })
        .catch(function () { showReviewResult(false); })
        .then(function () { btn.disabled = false; btn.textContent = 'Send my Feedback'; });
    });
  }

  /* ---------- 4. Live Reviews from Google Sheet ---------- */
  function parseCSV(t) {
    const rows = [];
    let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) {
        if (c === '"') {
          if (t[i + 1] === '"') { f += '"'; i++; }
          else q = false;
        } else {
          f += c;
        }
      } else if (c === '"') {
        q = true;
      } else if (c === ',') {
        row.push(f); f = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && t[i + 1] === '\n') i++;
        row.push(f); f = ''; rows.push(row); row = [];
      } else {
        f += c;
      }
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  const NO_REVIEWS_HTML = '<p class="text-sm text-slate-600 bg-slate-50 p-5 rounded-xl border border-slate-300">No reviews yet. Be the first to share your experience.</p>';
  const LOADING_REVIEWS_HTML = '<p class="text-sm text-slate-600 bg-slate-50 p-5 rounded-xl border border-slate-300">Loading customer reviews...</p>';

  function renderReviewsCSV(txt) {
    const list = document.getElementById('reviewList');
    if (!list || !txt) return false;
    const rows = parseCSV(txt);
    if (rows.length < 2) return false;

    const head = rows[0].map(function (h) { return h.toLowerCase(); });
    function col(k) {
      for (let i = 0; i < head.length; i++) {
        if (head[i].indexOf(k) > -1) return i;
      }
      return -1;
    }

    const iN = col('name'), iS = col('service'), iR = col('rating'), iC = col('comment'), iA = col('approved');
    if (iC < 0) return false;

    let shown = 0;
    const frag = document.createDocumentFragment();

    rows.slice(1).reverse().forEach(function (r) {
      if (iA > -1 && (r[iA] || '').trim().toLowerCase() !== 'yes') return;
      if (!r[iC] || !r[iC].trim()) return;

      const n = Math.max(1, Math.min(5, parseInt(r[iR], 10) || 5));
      const card = document.createElement('div');
      card.className = 'bg-slate-50 p-5 rounded-xl border border-slate-300 shadow-sm';

      const st = document.createElement('p');
      st.className = 'text-amber-500 text-lg tracking-wider mb-1';
      st.textContent = '★'.repeat(n) + '☆'.repeat(5 - n);
      st.setAttribute('aria-label', n + ' out of 5 stars');

      const cm = document.createElement('p');
      cm.className = 'text-sm text-slate-700';
      cm.textContent = r[iC].trim();

      const who = document.createElement('p');
      who.className = 'text-xs font-bold text-navy mt-2';
      who.textContent = ((r[iN] || '').trim() || 'Anonymous') + (r[iS] && r[iS].trim() ? ' · ' + r[iS].trim() : '');

      card.appendChild(st);
      card.appendChild(cm);
      card.appendChild(who);
      frag.appendChild(card);
      shown++;
    });

    list.innerHTML = '';
    if (shown) {
      list.appendChild(frag);
    } else {
      list.innerHTML = NO_REVIEWS_HTML;
    }
    return true;
  }

  function loadReviews(isRetry) {
    const list = document.getElementById('reviewList');
    if (!list || REVIEWS_CSV.indexOf('PASTE_') === 0 || REVIEWS_CSV.indexOf('/edit') > -1) return;

    try {
      localStorage.removeItem('jal_reviews_v1');
      localStorage.removeItem('jal_reviews_v2');
    } catch (_) {}

    let hasCached = false;
    try {
      const cached = localStorage.getItem(REVIEWS_CACHE_KEY);
      if (cached) hasCached = renderReviewsCSV(cached);
    } catch (_) {}

    if (!hasCached && !isRetry) {
      list.innerHTML = LOADING_REVIEWS_HTML;
    }

    fetch(REVIEWS_CSV + (REVIEWS_CSV.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now())
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (txt) {
        const valid = renderReviewsCSV(txt);
        if (valid) {
          try { localStorage.setItem(REVIEWS_CACHE_KEY, txt); } catch (_) {}
        } else if (!hasCached) {
          list.innerHTML = NO_REVIEWS_HTML;
        }
      })
      .catch(function (err) {
        console.warn('Reviews fetch error:', err);
        if (!isRetry) {
          setTimeout(function () { loadReviews(true); }, 2500);
        } else if (!hasCached) {
          list.innerHTML = NO_REVIEWS_HTML;
        }
      });
  }
  loadReviews(false);

  /* ---------- 5. Live Open / Closed Status (Philippine Time) ---------- */
  function updateHoursStatus() {
    const el = document.getElementById('hoursStatus');
    if (!el) return;
    const pill = document.querySelector('.hours');
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23'
    }).formatToParts(new Date());

    let wd = '', h = 0, m = 0;
    parts.forEach(function (p) {
      if (p.type === 'weekday') wd = p.value;
      if (p.type === 'hour') h = parseInt(p.value, 10);
      if (p.type === 'minute') m = parseInt(p.value, 10);
    });

    const tt = (location.search.match(/[?&]t=(Sun|Mon|Tue|Wed|Thu|Fri|Sat)-(\d{1,2}):(\d{2})/i) || []);
    if (tt.length) {
      wd = tt[1].charAt(0).toUpperCase() + tt[1].slice(1).toLowerCase();
      h = parseInt(tt[2], 10);
      m = parseInt(tt[3], 10);
    }

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const idx = days.indexOf(wd);
    function openH(i) { return (i === 0 || i === 6) ? 9 : 8; }
    function closeH(i) { return (i === 0 || i === 6) ? 18 : 20; }
    function fmt(hr) { return (hr > 12 ? hr - 12 : hr) + ':00 ' + (hr >= 12 ? 'PM' : 'AM'); }

    const mins = h * 60 + m;
    let isOpen, msg;
    if (mins >= openH(idx) * 60 && mins < closeH(idx) * 60) {
      isOpen = true;
      msg = 'Open Now · Closes at ' + fmt(closeH(idx));
    } else if (mins < openH(idx) * 60) {
      isOpen = false;
      msg = 'Closed Right Now · Opens Today at ' + fmt(openH(idx));
    } else {
      isOpen = false;
      msg = 'Closed Right Now · Opens Tomorrow at ' + fmt(openH((idx + 1) % 7));
    }

    el.className = 'hours-status ' + (isOpen ? 'is-open' : 'is-closed');
    el.innerHTML = '<span class="sdot"></span>' + msg;
    if (pill) pill.classList.toggle('closed', !isOpen);
  }
  updateHoursStatus();
  setInterval(updateHoursStatus, 60000);

  /* ---------- 6. Shop Gallery Click-to-Enlarge Lightbox ---------- */
  const shopCards = Array.from(document.querySelectorAll('#shopGallery .shop-photo'));
  const lightbox = document.getElementById('photoLightbox');
  const lbImg = document.getElementById('lbImg');
  const lbTitle = document.getElementById('lbTitle');
  const lbDesc = document.getElementById('lbDesc');
  const lbCounter = document.getElementById('lbCounter');
  let currentPhotoIdx = 0;

  function openPhotoModal(index) {
    if (!shopCards.length || !lightbox) return;
    currentPhotoIdx = (index + shopCards.length) % shopCards.length;
    const card = shopCards[currentPhotoIdx];
    const img = card.querySelector('img');
    const title = card.querySelector('figcaption b') ? card.querySelector('figcaption b').textContent : '';
    const desc = card.querySelector('figcaption') && card.querySelector('figcaption').lastChild
      ? card.querySelector('figcaption').lastChild.textContent
      : '';

    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbTitle.textContent = title;
    lbDesc.textContent = desc;
    lbCounter.textContent = 'Photo ' + (currentPhotoIdx + 1) + ' of ' + shopCards.length;

    lightbox.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closePhotoModal() {
    if (!lightbox) return;
    lightbox.classList.add('hidden');
    document.body.style.overflow = '';
  }

  shopCards.forEach(function (card, idx) {
    card.addEventListener('click', function () { openPhotoModal(idx); });
  });

  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  if (lbClose) lbClose.addEventListener('click', closePhotoModal);
  if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); openPhotoModal(currentPhotoIdx - 1); });
  if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); openPhotoModal(currentPhotoIdx + 1); });
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closePhotoModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!lightbox || lightbox.classList.contains('hidden')) return;
    if (e.key === 'Escape') closePhotoModal();
    if (e.key === 'ArrowLeft') openPhotoModal(currentPhotoIdx - 1);
    if (e.key === 'ArrowRight') openPhotoModal(currentPhotoIdx + 1);
  });

  /* ---------- 7. Desktop Drag-to-Scroll Navigation ---------- */
  const nav = document.querySelector('nav');
  if (nav) {
    let down = false, sx = 0, sl = 0, moved = false;
    nav.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; moved = false; sx = e.clientX; sl = nav.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 5) moved = true;
      nav.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () { down = false; });
    nav.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); moved = false; }
    }, true);
  }
})();
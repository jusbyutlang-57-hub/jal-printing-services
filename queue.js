/* PUBLIC THESIS FORMAT AND STYLE QUEUE + SUBMISSION FORM
 * Optimized for weak/intermittent mobile data:
 *  1. Instant <5ms render from localStorage (Stale-While-Revalidate)
 *  2. 7-second AbortController network timeout + automatic retry
 *  3. Zero-latency Realtime delta patching (INSERT / UPDATE / DELETE)
 *  4. Tab-visibility & online reconnect auto-sync
 */
(function () {
  const SUPABASE_URL = 'https://gqdnxuvswmtoyytkugud.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_wLUm0i4yIfLskIQd55jveg_hKMThI5p';
  const CACHE_KEY = 'jal_thesis_queue_v1';
  const MY_QUEUE_KEY = 'jal_my_queue_no';
  const FETCH_TIMEOUT_MS = 7000;

  if (!window.supabase) return;
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const STATUS = {
    pending:     ['Pending',     'bg-amber-100 text-amber-800'],
    in_progress: ['In Progress', 'bg-sky-100 text-sky-800'],
    done:        ['Done',        'bg-emerald-100 text-emerald-800']
  };

  let queueRows = [];
  let isFetching = false;
  let retryTimer = null;

  /* ---------- Cache Helpers ---------- */
  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.rows) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache(rows) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        rows: rows,
        savedAt: Date.now()
      }));
    } catch (_) {}
  }

  function getMyQueueNo() {
    try {
      const v = localStorage.getItem(MY_QUEUE_KEY);
      return v ? parseInt(v, 10) : null;
    } catch (_) {
      return null;
    }
  }

  function setMyQueueNo(num) {
    try {
      localStorage.setItem(MY_QUEUE_KEY, String(num));
    } catch (_) {}
  }

  function formatTimeAgo(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 10) return 'just now';
    if (diffSec < 60) return diffSec + 's ago';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + 'm ago';
    const diffHr = Math.floor(diffMin / 60);
    return diffHr + 'h ago';
  }

  /* ---------- Sync Badge UI ---------- */
  function setSyncState(state, savedAt) {
    const badge = document.getElementById('qSyncBadge');
    const timeEl = document.getElementById('qSyncTime');
    if (!badge) return;

    if (state === 'live') {
      badge.className = 'inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>Live</span>';
    } else if (state === 'syncing') {
      badge.className = 'inline-flex items-center gap-1.5 text-xs font-bold text-sky-700';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span><span>Syncing...</span>';
    } else if (state === 'cached') {
      badge.className = 'inline-flex items-center gap-1.5 text-xs font-bold text-amber-700';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Offline · Saved copy</span>';
    } else {
      badge.className = 'inline-flex items-center gap-1.5 text-xs font-bold text-red-700';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-red-500"></span><span>Slow connection</span>';
    }

    if (timeEl) {
      timeEl.textContent = savedAt ? '· Updated ' + formatTimeAgo(savedAt) : '';
    }
  }

  /* ---------- Render Queue & Now Serving ---------- */
  function renderQueue(data) {
    const list = document.getElementById('qList');
    const nsText = document.getElementById('nsText');
    if (!list || !nsText) return;

    const rows = Array.isArray(data) ? data : [];
    const myNo = getMyQueueNo();

    // "Now serving" = first item that is not done yet
    const current = rows.find(r => r.status !== 'done');
    nsText.textContent = current
      ? '#' + current.queue_no + ' · ' + current.display_name + ' · ' + current.service
      : (rows.length ? 'All caught up. No one waiting!' : 'No one in the queue yet.');

    if (!rows.length) {
      list.innerHTML = '<tr><td colspan="4" class="py-6 px-4 text-slate-500 text-center">Queue is empty.</td></tr>';
      return;
    }

    const frag = document.createDocumentFragment();
    rows.forEach(r => {
      const tr = document.createElement('tr');
      const isCurrent = current && r.queue_no === current.queue_no;
      const isMine = myNo && r.queue_no === myNo;

      if (isCurrent) {
        tr.className = 'bg-amber-50';
      } else if (isMine) {
        tr.className = 'bg-sky-50/80';
      }

      const s = STATUS[r.status] || STATUS.pending;

      // Col 1: Queue #
      const tdNo = document.createElement('td');
      tdNo.className = 'py-3 px-4 font-bold text-navy whitespace-nowrap';
      tdNo.textContent = '#' + r.queue_no;
      if (isMine) {
        const youTag = document.createElement('span');
        youTag.className = 'ml-1.5 inline-block text-[10px] font-bold uppercase tracking-wide bg-navy text-cmykCyan px-1.5 py-0.5 rounded';
        youTag.textContent = 'You';
        tdNo.appendChild(youTag);
      }
      tr.appendChild(tdNo);

      // Col 2: Student Initials
      const tdName = document.createElement('td');
      tdName.className = 'py-3 px-4 font-medium text-slate-800';
      tdName.textContent = r.display_name;
      tr.appendChild(tdName);

      // Col 3: Service
      const tdSvc = document.createElement('td');
      tdSvc.className = 'py-3 px-4 text-slate-600';
      tdSvc.textContent = r.service;
      tr.appendChild(tdSvc);

      // Col 4: Status Badge
      const tdStatus = document.createElement('td');
      tdStatus.className = 'py-3 px-4';
      const b = document.createElement('span');
      b.className = 'inline-block text-xs font-bold px-2.5 py-1 rounded-full ' + s[1];
      b.textContent = s[0];
      tdStatus.appendChild(b);
      tr.appendChild(tdStatus);

      frag.appendChild(tr);
    });

    list.innerHTML = '';
    list.appendChild(frag);
  }

  /* ---------- Network Fetch with Timeout & Retry ---------- */
  async function loadQueue(opts) {
    const options = opts || {};
    if (isFetching && !options.force) return;
    isFetching = true;

    const cached = readCache();
    if (!options.silent) {
      setSyncState('syncing', cached ? cached.savedAt : null);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      let query = db
        .from('queue')
        .select('queue_no, display_name, service, status')
        .order('queue_no', { ascending: true });

      if (typeof query.abortSignal === 'function') {
        query = query.abortSignal(controller.signal);
      }

      const { data, error } = await query;
      clearTimeout(timeoutId);

      if (error) throw error;

      queueRows = (data || []).sort((a, b) => a.queue_no - b.queue_no);
      const now = Date.now();
      writeCache(queueRows);
      renderQueue(queueRows);
      setSyncState('live', now);
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn('Queue sync fallback:', err && err.message ? err.message : err);

      if (cached && cached.rows) {
        if (!queueRows.length) {
          queueRows = cached.rows;
          renderQueue(queueRows);
        }
        setSyncState('cached', cached.savedAt);
      } else {
        setSyncState('offline', null);
        const list = document.getElementById('qList');
        const nsText = document.getElementById('nsText');
        if (nsText && nsText.textContent === 'Loading queue...') {
          nsText.textContent = 'Connection slow — tap Refresh to retry';
        }
        if (list && list.querySelector('.skeleton-bar')) {
          list.innerHTML = '<tr><td colspan="4" class="py-6 px-4 text-slate-600 text-center">Slow internet connection. Tap <b>Refresh</b> above to reload the queue.</td></tr>';
        }
      }

      // Auto-retry once after 3 seconds on transient failure
      if (!options.isRetry) {
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => loadQueue({ isRetry: true, silent: true }), 3000);
      }
    } finally {
      isFetching = false;
    }
  }

  /* ---------- Instant Realtime Delta Patching ---------- */
  function applyRealtimeDelta(payload) {
    if (!payload || !payload.eventType) {
      loadQueue({ silent: true });
      return;
    }

    const type = payload.eventType;
    const nextRow = payload.new || {};
    const oldRow = payload.old || {};

    if (type === 'DELETE' && oldRow.queue_no != null) {
      queueRows = queueRows.filter(r => r.queue_no !== oldRow.queue_no);
    } else if ((type === 'INSERT' || type === 'UPDATE') && nextRow.queue_no != null) {
      // Remove if archived/hidden in admin panel
      if (nextRow.archived === true || nextRow.is_archived === true) {
        queueRows = queueRows.filter(r => r.queue_no !== nextRow.queue_no);
      } else {
        const cleanRow = {
          queue_no: nextRow.queue_no,
          display_name: nextRow.display_name || 'Student',
          service: nextRow.service || 'Thesis Format & Style',
          status: nextRow.status || 'pending'
        };
        const idx = queueRows.findIndex(r => r.queue_no === cleanRow.queue_no);
        if (idx > -1) {
          queueRows[idx] = { ...queueRows[idx], ...cleanRow };
        } else {
          queueRows.push(cleanRow);
        }
        queueRows.sort((a, b) => a.queue_no - b.queue_no);
      }
    }

    const now = Date.now();
    writeCache(queueRows);
    renderQueue(queueRows);
    setSyncState('live', now);

    // Quietly verify full view/RLS consistency in background
    setTimeout(() => loadQueue({ silent: true }), 900);
  }

  /* ---------- 1. Instant Boot from Local Cache (<5ms) ---------- */
  const initialCache = readCache();
  if (initialCache) {
    queueRows = initialCache.rows;
    renderQueue(queueRows);
    setSyncState('syncing', initialCache.savedAt);
  }

  /* ---------- 2. Fetch Latest from Supabase ---------- */
  loadQueue();

  /* ---------- 3. Live Realtime Channel ---------- */
  db.channel('queue-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'queue' }, applyRealtimeDelta)
    .subscribe();

  /* ---------- 4. Smart Polling & Reconnect Listeners ---------- */
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      loadQueue({ silent: true });
    }
  }, 60000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      loadQueue({ silent: true });
    }
  });

  window.addEventListener('online', () => {
    loadQueue({ force: true });
  });

  const refreshBtn = document.getElementById('qRefreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadQueue({ force: true });
    });
  }

  /* ---------- 5. Submission Form ---------- */
  const form = document.getElementById('qf');
  if (!form) return;
  const err = document.getElementById('qerr');
  const btn = document.getElementById('qbtn');
  const MAX = 10 * 1024 * 1024;
  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    err.textContent = '';

    if (document.getElementById('qhp').value) return; // honeypot

    const name = document.getElementById('qn').value.trim();
    const service = document.getElementById('qs').value;
    const notes = document.getElementById('qnote').value.trim();
    const file = document.getElementById('qfile').files[0];

    if (name.length < 2) {
      err.textContent = 'Please enter your full name.';
      return;
    }
    if (!file) {
      err.textContent = 'Please select your file.';
      return;
    }
    if (!/\.(pdf|docx?)$/i.test(file.name)) {
      err.textContent = 'Only PDF, DOC or DOCX files are allowed.';
      return;
    }
    if (file.size > MAX) {
      err.textContent = 'File is too large (max 10 MB).';
      return;
    }
    if (!document.getElementById('qconsent').checked) {
      err.textContent = 'Please tick the consent box.';
      return;
    }

    isSubmitting = true;
    btn.disabled = true;
    btn.textContent = 'Uploading file...';

    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = crypto.randomUUID() + '/' + safe;
      const up = await db.storage.from('thesis-files').upload(path, file, { upsert: false });
      if (up.error) throw up.error;

      btn.textContent = 'Assigning queue #...';
      const { data, error } = await db.rpc('submit_request', {
        p_full_name: name,
        p_contact: '',
        p_service: service,
        p_notes: notes,
        p_file_path: path
      });
      if (error) throw error;

      setMyQueueNo(data);
      document.getElementById('qno').textContent = '#' + data;
      const ok = document.getElementById('qok');
      ok.classList.remove('hidden');
      ok.focus();
      form.reset();
      await loadQueue({ force: true });
    } catch (ex) {
      console.error('Submission error:', ex);
      err.textContent = 'Upload failed (check your internet connection and try again): ' + (ex.message || 'Network error');
    } finally {
      isSubmitting = false;
      btn.disabled = false;
      btn.textContent = 'Submit & Get Queue Number';
    }
  });
})();
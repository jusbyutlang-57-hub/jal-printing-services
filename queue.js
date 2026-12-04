/* PUBLIC THESIS FORMAT AND STYLE QUEUE + SUBMISSION FORM */
const SUPABASE_URL = 'https://gqdnxuvswmtoyytkugud.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wLUm0i4yIfLskIQd55jveg_hKMThI5p';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const STATUS = {
  pending:     ['Pending',     'bg-amber-100 text-amber-800'],
  in_progress: ['In Progress', 'bg-sky-100 text-sky-800'],
  done:        ['Done',        'bg-emerald-100 text-emerald-800']
};

async function loadQueue() {
  const list = document.getElementById('qList');
  if (!list) return;
  const { data, error } = await db.from('queue')
    .select('queue_no, display_name, service, status')
    .order('queue_no', { ascending: true });
  if (error) { console.log('Queue error:', error); return; }

  // "Now serving" = first item that is not done yet
  const current = (data || []).find(r => r.status !== 'done');
  document.getElementById('nsText').textContent = current
    ? '#' + current.queue_no + ' · ' + current.display_name + ' · ' + current.service
    : (data && data.length ? 'All caught up. No one waiting!' : 'No one in the queue yet.');

  list.innerHTML = '';
  if (!data || !data.length) {
    list.innerHTML = '<tr><td colspan="4" class="py-6 px-4 text-slate-500 text-center">Queue is empty.</td></tr>';
    return;
  }
  data.forEach(r => {
    const tr = document.createElement('tr');
    if (current && r.queue_no === current.queue_no) tr.className = 'bg-amber-50';
    const s = STATUS[r.status] || STATUS.pending;
    [['#' + r.queue_no, 'font-bold text-navy'], [r.display_name, ''], [r.service, 'text-slate-600']].forEach(c => {
      const td = document.createElement('td');
      td.className = 'py-3 px-4 ' + c[1];
      td.textContent = c[0];
      tr.appendChild(td);
    });
    const td = document.createElement('td');
    td.className = 'py-3 px-4';
    const b = document.createElement('span');
    b.className = 'inline-block text-xs font-bold px-2.5 py-1 rounded-full ' + s[1];
    b.textContent = s[0];
    td.appendChild(b);
    tr.appendChild(td);
    list.appendChild(tr);
  });
}

loadQueue();
db.channel('queue-live')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'queue' }, loadQueue)
  .subscribe();
// Fallback: archived rows disappear from public view and may not trigger an event
setInterval(loadQueue, 60000);

/* ---------- Submission form ---------- */
(function () {
  const form = document.getElementById('qf');
  if (!form) return;
  const err = document.getElementById('qerr');
  const btn = document.getElementById('qbtn');
  const MAX = 10 * 1024 * 1024;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    if (document.getElementById('qhp').value) return; // bot caught

    const name = document.getElementById('qn').value.trim();
    const service = document.getElementById('qs').value;
    const notes = document.getElementById('qnote').value.trim();
    const file = document.getElementById('qfile').files[0];

    if (name.length < 2) return err.textContent = 'Please enter your full name.';
    if (!file) return err.textContent = 'Please select your file.';
    if (!/\.(pdf|docx?)$/i.test(file.name)) return err.textContent = 'Only PDF, DOC or DOCX files are allowed.';
    if (file.size > MAX) return err.textContent = 'File is too large (max 10 MB).';
    if (!document.getElementById('qconsent').checked) return err.textContent = 'Please tick the consent box.';

    btn.disabled = true; btn.textContent = 'Uploading...';
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = crypto.randomUUID() + '/' + safe;
      const up = await db.storage.from('thesis-files').upload(path, file, { upsert: false });
      if (up.error) throw up.error;

      const { data, error } = await db.rpc('submit_request', {
        p_full_name: name, p_contact: '', p_service: service,
        p_notes: notes, p_file_path: path
        });
      if (error) throw error;

      document.getElementById('qno').textContent = '#' + data;
      const ok = document.getElementById('qok');
      ok.classList.remove('hidden'); ok.focus();
      form.reset();
      loadQueue();
    } catch (ex) {
        console.log(ex);
        err.textContent = 'Error: ' + (ex.message || JSON.stringify(ex));
    }
    btn.disabled = false; btn.textContent = 'Submit & Get Queue Number';
  });
})();
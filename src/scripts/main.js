// FortuneStudios — the only client-side JS (~3 KB). Loaded as a deferred module.

const html = document.documentElement;
const provider = html.dataset.analytics || 'none';

/* ---------------- analytics (cookieless by default) ---------------- */
function track(name, data = {}) {
  try {
    if (provider === 'umami' && window.umami) window.umami.track(name, data);
    else if (provider === 'plausible' && window.plausible) window.plausible(name, { props: data });
    else if (provider === 'ga4' && window.gtag) window.gtag('event', name, data);
  } catch {}
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-event]');
  if (!el) return;
  const { event, ...rest } = el.dataset;
  const data = {};
  for (const k of ['game', 'store', 'location', 'network']) if (rest[k]) data[k] = rest[k];
  track(event, data);
});

/* ---------------- UTM forwarding ----------------
   If the visitor arrived with utm_* params (e.g. from a TikTok bio link),
   they replace our defaults on outbound store links, so stores credit the real source. */
const UTM_KEY = 'fs_utm';
const incoming = new URLSearchParams(location.search);
const utm = {};
for (const [k, v] of incoming) if (k.startsWith('utm_')) utm[k] = v;
try {
  if (Object.keys(utm).length) sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
  else Object.assign(utm, JSON.parse(sessionStorage.getItem(UTM_KEY) || '{}'));
} catch {}
if (Object.keys(utm).length) {
  document.querySelectorAll('a[data-utm]').forEach((a) => {
    try {
      const u = new URL(a.href);
      for (const [k, v] of Object.entries(utm)) u.searchParams.set(k, v);
      a.href = u.href;
    } catch {}
  });
}

/* ---------------- game dialogs ---------------- */
let lastTrigger = null;
document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-dialog-open]');
  if (opener) {
    const dlg = document.getElementById(opener.dataset.dialogOpen);
    if (dlg && !dlg.open) {
      // Dialog content ships inside <template> so it costs nothing at page load; build it on first open.
      const tpl = dlg.querySelector('template[data-dialog-content]');
      if (tpl) {
        dlg.append(tpl.content.cloneNode(true));
        tpl.remove();
      }
      lastTrigger = opener.matches('button, a') ? opener : opener.closest('.dock')?.querySelector('button[data-dialog-open]') || opener;
      dlg.showModal();
      dlg.querySelector('[data-dialog-close]')?.focus();
      track('game_details', { game: opener.dataset.dialogOpen.replace(/^game-/, '') });
    }
    return;
  }
  const closer = e.target.closest('[data-dialog-close]');
  if (closer) {
    closer.closest('dialog')?.close();
    return;
  }
  // Click on the backdrop closes the dialog.
  if (e.target instanceof HTMLDialogElement && e.target.open) {
    const r = e.target.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) e.target.close();
  }
});
document.querySelectorAll('dialog').forEach((dlg) => {
  dlg.addEventListener('close', () => {
    // Stop any playing trailer and return focus to what opened the dialog.
    dlg.querySelectorAll('iframe').forEach((f) => f.remove());
    dlg.querySelectorAll('.yt-btn[hidden]').forEach((b) => (b.hidden = false));
    // Wait a frame: the browser restores focus itself first, then we move it to the trigger.
    const trigger = lastTrigger;
    requestAnimationFrame(() => trigger?.focus());
  });
});

/* ---------------- YouTube facade ---------------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-yt]');
  if (!btn) return;
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.yt)}?autoplay=1&rel=0`;
  iframe.title = btn.dataset.ytTitle || 'YouTube video';
  iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  btn.hidden = true;
  btn.after(iframe);
  iframe.focus();
  track('trailer_play', { game: btn.closest('dialog')?.id.replace(/^game-/, '') || '' });
});

/* ---------------- newsletter ---------------- */
document.querySelectorAll('form[data-newsletter]').forEach((form) => {
  const status = form.querySelector('.nl-status');
  const email = form.querySelector('input[type="email"]');
  const consent = form.querySelector('input[name="consent"]');
  const msg = (key, tone = 'info') => {
    status.textContent = form.dataset[key];
    status.dataset.tone = tone;
  };
  email.addEventListener('input', () => email.removeAttribute('aria-invalid'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!email.value || !email.checkValidity()) {
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return msg('msgInvalid', 'error');
    }
    if (!consent.checked) {
      consent.focus();
      return msg('msgConsent', 'error');
    }
    if (form.dataset.connected !== 'true') return msg('msgNotConnected', 'error');
    if (form.querySelector('[name="b_hp"]')?.value) return msg('msgSuccess');

    const fd = new FormData(form);
    fd.delete('b_hp');
    fd.delete('consent');
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    msg('msgSending');
    try {
      // Providers don't send CORS headers: "no-cors" posts the form and returns an opaque response.
      await fetch(form.action, { method: 'POST', mode: 'no-cors', body: fd });
      msg('msgSuccess');
      form.reset();
      track('newsletter_signup', { provider: form.dataset.provider, location: 'newsletter' });
    } catch {
      msg('msgError', 'error');
    } finally {
      btn.disabled = false;
    }
  });
});

/* ---------------- GA4 consent (only when analytics.provider = "ga4") ---------------- */
const gaId = document.querySelector('meta[name="ga4-id"]')?.content;
const banner = document.getElementById('consent');
if (gaId && banner) {
  const KEY = 'fs_consent';
  const loadGa = () => {
    if (window.gtag) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
  };
  const choice = localStorage.getItem(KEY);
  if (choice === 'accepted') loadGa();
  else if (!choice) banner.hidden = false;

  banner.addEventListener('click', (e) => {
    const b = e.target.closest('[data-consent]');
    if (!b) return;
    const accepted = b.dataset.consent === 'accept';
    localStorage.setItem(KEY, accepted ? 'accepted' : 'rejected');
    banner.hidden = true;
    if (accepted) loadGa();
    else if (window.gtag) location.reload(); // withdrawing consent: reload without GA
  });
  document.querySelectorAll('[data-consent-open]').forEach((b) =>
    b.addEventListener('click', () => {
      banner.hidden = false;
      banner.querySelector('button')?.focus();
    })
  );
}

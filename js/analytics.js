/* IntegraCore · Analítica web (GA4) con consentimiento previo.
   Un solo componente: consentimiento, carga de gtag.js, eventos y preferencias de privacidad.
   - Sin aceptación no se carga ninguna etiqueta de Google ni se envía ningún dato.
   - Solo el identificador de medición G-BMCZRDDKR2. Sin Google Tag Manager, Ads, remarketing ni Google Signals.
   - No lee ni transmite datos del formulario. Del formulario solo salen valores de una lista cerrada (ver ALLOW).
   - No modifica js/zoho-form.js ni js/confirmacion.js: escucha desde fuera.
   Marca local de la decisión: localStorage «ic_consent» (decisión, fecha, versión). Sin datos personales.
   La decisión vale 180 días desde que se toma (no se renueva al visitar): al vencer se vuelve a preguntar y no se envía nada hasta una nueva aceptación. */
(() => {
  'use strict';
  const MID = 'G-BMCZRDDKR2';
  const KEY = 'ic_consent';
  const VER = 1;
  const TTL = 180 * 24 * 60 * 60 * 1000;   // vigencia de la decisión: 180 días
  const COOKIE_DAYS = 180;                  // vigencia de las cookies de Google Analytics, sin renovación
  const TEST = 'ic_ga_test';           // localStorage «1»: debug_mode (DebugView; excluido de informes por el filtro de desarrolladores)
  const SRC = 'https://www.googletagmanager.com/gtag/js?id=' + MID;

  /* ---------- almacenamiento seguro ---------- */
  let mem = null;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };

  const readChoice = () => {
    try {
      const raw = lsGet(KEY);
      const o = JSON.parse(raw || 'null');
      if (o && o.v === VER && (o.c === 'granted' || o.c === 'denied') && typeof o.t === 'number') {
        const edad = Date.now() - o.t;
        if (edad >= 0 && edad <= TTL) return o.c;
      }
      if (raw) { lsDel(KEY); killCookies(); mem = null; return null; }   // vencida o ilegible: vuelve al estado sin consentimiento
    } catch (e) { /* ignorar */ }
    return mem;
  };
  const writeChoice = (c) => { mem = c; lsSet(KEY, JSON.stringify({ c: c, v: VER, t: Date.now() })); };

  /* ---------- rutas y listas cerradas ---------- */
  const normPath = (p) => { p = p.replace(/index\.html$/, ''); return p.endsWith('/') ? p : p + '/'; };
  const CS = document.currentScript;
  const IS404 = !!(CS && CS.getAttribute('data-page') === '404');   // la 404 se informa con una ruta fija, nunca con la URL escrita
  const PATH = IS404 ? '/404/' : normPath(location.pathname);
  /* Rutas institucionales del sitio (lista cerrada, una por cada index.html publicado). Si se publica una página nueva, se añade aquí. */
  const RUTAS = ['/', '/como-trabajamos/', '/contacto/', '/contacto/confirmacion/', '/privacidad/', '/soluciones/', '/soluciones/datos-data-warehouse-bi/', '/soluciones/soluciones-ia/'];
  const SERVICES = { coe_ia: 1, soluciones_ia: 1, datos_bi: 1, formacion_ia: 1 };
  const SECTION_SERVICE = { 'centro-excelencia-ia': 'coe_ia', 'soluciones-ia': 'soluciones_ia', 'datos-data-warehouse-bi': 'datos_bi', 'formacion-ia': 'formacion_ia' };
  const PAGE_SERVICE = { '/soluciones/soluciones-ia/': 'soluciones_ia', '/soluciones/datos-data-warehouse-bi/': 'datos_bi' };
  const TEMA = { datos: 1, ia: 1, coe: 1, formacion: 1, alianza: 1, otro: 1 };
  const OPTION_SERVICE = {
    'Datos, Data Warehouse o Business Intelligence': 'datos_bi',
    'Soluciones e implementaciones de IA': 'soluciones_ia',
    'Centro de Excelencia de IA': 'coe_ia',
    'Formación especializada en IA': 'formacion_ia',
    'Posible colaboración o alianza': 'alianza',
    'Otro desafío o consulta': 'otro'
  };
  const FIELD_IDS = { LEADCF1: 1, First_Name: 1, Last_Name: 1, Company: 1, Email: 1, consent: 1 };
  const NETWORKS = { 'linkedin.com': 'linkedin', 'facebook.com': 'facebook', 'instagram.com': 'instagram' };
  /* Campañas: solo se conservan valores de esta lista (se comparan en minúsculas). Todo valor no reconocido se descarta.
     utm_content y utm_term no se conservan. Los valores son una PROPUESTA por ratificar (Frente 04 / Dirección):
     para medir una campaña nueva hay que añadirla aquí y publicar. */
  const UTM_CONTROLADOS = {
    utm_source: ['linkedin', 'facebook', 'instagram', 'newsletter', 'bni', 'estratek', 'email', 'whatsapp'],
    utm_medium: ['social', 'email', 'referral', 'qr', 'evento'],
    utm_campaign: ['lanzamiento_integracore', 'fuera_del_piloto_automatico', 'bni_transformacion']
  };

  /* Parámetros permitidos por evento. Todo lo demás se descarta antes de enviar. */
  const TOKEN = /^[a-z0-9_]{1,40}$/;
  const ALLOW = {
    page_view: { page_location: 'url', page_referrer: 'url', page_title: 'title' },
    view_service: { service_id: TOKEN, view_context: /^(page|section)$/ },
    contact_cta_click: { cta_topic: /^(none|datos|ia|coe|formacion|alianza|otro)$/, link_location: /^(header|footer|main|other)$/ },
    email_click: { link_location: /^(header|footer|main|other)$/ },
    schedule_click: { link_location: /^(header|footer|main|other)$/ },
    social_click: { network: /^(linkedin|facebook|instagram)$/, link_location: /^(header|footer|main|other)$/ },
    form_start: { form_id: /^contacto$/ },
    form_submit_attempt: { form_id: /^contacto$/, service_id: TOKEN },
    form_error: { form_id: /^contacto$/, error_count: 'int', error_fields: /^[A-Za-z0-9_,]{1,60}$/ },
    contact_confirmation: { form_id: /^contacto$/, service_id: TOKEN }
  };

  /* ---------- URL y referrer sin datos sobrantes ---------- */
  const cleanUrl = () => {
    let q = '';
    if (IS404) return location.origin + PATH;
    try {
      const p = new URLSearchParams(location.search);
      const keep = [];
      Object.keys(UTM_CONTROLADOS).forEach((k) => {
        const v = (p.get(k) || '').toLowerCase();
        if (v && UTM_CONTROLADOS[k].indexOf(v) !== -1) keep.push(k + '=' + v);
      });
      const t = p.get('tema'); if (t && TEMA[t]) keep.push('tema=' + t);
      if (keep.length) q = '?' + keep.join('&');
    } catch (e) { /* sin parámetros */ }
    return location.origin + PATH + q;
  };
  const REF0 = document.referrer;         // se lee una sola vez, antes de sustituir el getter
  const cleanRef = () => {
    if (!REF0) return '';
    try {
      const u = new URL(REF0);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      if (u.origin !== location.origin) return u.origin + '/';
      const rp = normPath(u.pathname);               // mismo origen: solo rutas institucionales; cualquier otra (p. ej. la que origina una 404) se reduce al origen
      return RUTAS.indexOf(rp) !== -1 ? u.origin + rp : u.origin + '/';
    } catch (e) { return ''; }
  };

  /* ---------- envío ---------- */
  let loaded = false;
  let active = false;                     // true solo mientras haya consentimiento vigente
  const testMode = lsGet(TEST) === '1';

  const gtag = function () { window.dataLayer.push(arguments); };

  const send = (name, raw) => {
    if (!active || !loaded) return;
    const rules = ALLOW[name]; if (!rules) return;
    const out = {};
    Object.keys(rules).forEach((k) => {
      const r = rules[k]; let v = raw ? raw[k] : undefined;
      if (v === undefined || v === null || v === '') return;
      if (r === 'url' || r === 'title') { out[k] = String(v).slice(0, 200); return; }
      if (r === 'int') { v = parseInt(v, 10); if (v >= 0 && v < 20) out[k] = v; return; }
      if (r.test(String(v))) out[k] = String(v);
    });
    if (testMode) out.debug_mode = true;   // DebugView: la etiqueta real solo lo aplica como parámetro del evento
    gtag('event', name, out);
  };

  let pvSent = false;
  const pageView = () => { if (pvSent) return; pvSent = true; send('page_view', { page_location: cleanUrl(), page_referrer: cleanRef(), page_title: document.title }); };

  /* Incidencia 14/12/2026, causa confirmada con la etiqueta real: gtag.js?id=G-... se autoconfigura al cargar y envía
     su propio page_view con la URL completa del navegador; los parámetros de un gtag('config') posterior (send_page_view,
     page_location, page_referrer, cookie_expires, cookie_update, debug_mode) no llegan a ese primer envío. Los valores
     globales de gtag('set') sí se aplican a la autoconfiguración. Por eso todo parámetro de privacidad, ubicación y cookies
     se declara con gtag('set') ANTES de cargar la librería, y la dirección visible y el historial no se tocan. */
  const load = () => {
    if (loaded) return;
    window.dataLayer = window.dataLayer || [];
    const glob = {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      transport_type: 'beacon',
      cookie_flags: 'SameSite=Lax;Secure',
      cookie_expires: COOKIE_DAYS * 24 * 60 * 60,
      cookie_update: false,
      page_location: cleanUrl(),
      page_referrer: cleanRef()
    };
    gtag('set', glob);
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', MID, { send_page_view: false });
    const s = document.createElement('script');
    s.async = true; s.src = SRC;
    document.head.appendChild(s);
    loaded = true;
  };

  const killCookies = () => {
    const host = location.hostname.replace(/^www\./, '');
    const names = ['_ga', '_ga_' + MID.replace('G-', ''), '_gid', '_gat'];
    names.forEach((n) => {
      [null, host, '.' + host].forEach((d) => {
        document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '') + '; SameSite=Lax';
      });
    });
  };

  /* ---------- eventos de la página ---------- */
  const seen = {};
  const once = (k) => { if (seen[k]) return false; seen[k] = 1; return true; };
  let observer = null;

  const viewService = (id, ctx) => { if (SERVICES[id] && once('vs_' + id)) send('view_service', { service_id: id, view_context: ctx }); };

  const pageEvents = () => {
    if (PAGE_SERVICE[PATH]) viewService(PAGE_SERVICE[PATH], 'page');
    if (PATH === '/soluciones/' && 'IntersectionObserver' in window && !observer) {
      observer = new IntersectionObserver((list) => {
        list.forEach((en) => {
          if (!en.isIntersecting) return;
          const id = SECTION_SERVICE[en.target.id]; if (id) { viewService(id, 'section'); observer.unobserve(en.target); }
        });
      }, { threshold: 0.35 });
      Object.keys(SECTION_SERVICE).forEach((sid) => { const el = document.getElementById(sid); if (el) observer.observe(el); });
    }
    if (PATH === '/contacto/confirmacion/') {
      let env = null; try { env = JSON.parse(ssGet('ic_envio') || 'null'); } catch (e) { /* sin marca */ }
      /* Solo cuenta si esta pestaña envió el formulario y confirmacion.js validó la marca (ok reciente). Una visita directa no cuenta. */
      if (env && env.t && env.ok && Date.now() - env.ok < 60000 && ssGet('ic_ga_conf') !== String(env.t)) {
        ssSet('ic_ga_conf', String(env.t));
        send('contact_confirmation', { form_id: 'contacto', service_id: ssGet('ic_ga_svc') || '' });
      }
    }
  };

  const where = (a) => (a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : a.closest('main') ? 'main' : 'other');
  let lastClick = '';
  let lastClickT = 0;
  let pdKey = '', pdT = 0;

  /* El evento se registra al pulsar (pointerdown, botón principal, sin teclas modificadoras) y no al soltar: da unas decenas de
     milisegundos de ventaja a la etiqueta antes de que el navegador salga de la página. No retrasa la navegación. El click posterior
     y el teclado (Enter) pasan por la misma deduplicación, así que cada enlace cuenta una vez. */
  const onPointerDown = (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    onClick(e);
  };
  const onClick = (e) => {
    if (!active || !loaded || e.defaultPrevented) return;
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    let u; try { u = new URL(a.href, location.href); } catch (err) { return; }
    const loc = where(a);
    let name = '', p = null;
    if (u.protocol === 'mailto:') { name = 'email_click'; p = { link_location: loc }; }
    else if (u.hostname === 'calendar.app.google') { name = 'schedule_click'; p = { link_location: loc }; }
    else if (u.origin !== location.origin) {
      const h = u.hostname.replace(/^www\./, ''); const net = NETWORKS[h];
      if (net) { name = 'social_click'; p = { network: net, link_location: loc }; }
    } else if (normPath(u.pathname) === '/contacto/' && a.getAttribute('aria-current') !== 'page') {
      const t = u.searchParams.get('tema');
      name = 'contact_cta_click'; p = { cta_topic: t && TEMA[t] ? t : 'none', link_location: loc };
    }
    if (!name) return;
    const key = name + '|' + a.href + '|' + loc; const now = Date.now();
    if (e.type === 'click' && key === pdKey && now - pdT < 10000) { pdKey = ''; return; }   // ya se registró al pulsar
    if (key === lastClick && now - lastClickT < 800) return;   // evita duplicados por doble disparo
    lastClick = key; lastClickT = now;
    if (e.type === 'pointerdown') { pdKey = key; pdT = now; }
    send(name, p);
  };

  /* Formulario de contacto: solo escucha. No lee valores de campos de texto. */
  const bindForm = () => {
    if (PATH !== '/contacto/') return;
    const form = document.querySelector('form.form-zoho'); if (!form) return;
    let started = false, t0 = 0;
    form.addEventListener('focusin', () => { if (!started && active) { started = true; send('form_start', { form_id: 'contacto' }); } });
    form.addEventListener('input', () => { if (!started && active) { started = true; send('form_start', { form_id: 'contacto' }); } });
    document.addEventListener('submit', () => { t0 = Date.now(); }, true);
    /* Se registra después que zoho-form.js, así que corre cuando su validación ya terminó. */
    form.addEventListener('submit', () => {
      if (!active) return;
      let env = null; try { env = JSON.parse(ssGet('ic_envio') || 'null'); } catch (e) { /* sin marca */ }
      if (env && env.t >= t0 - 50 && !env.ok) {
        const sel = form.querySelector('#LEADCF1');
        const svc = sel ? OPTION_SERVICE[sel.value] || '' : '';
        if (svc) ssSet('ic_ga_svc', svc);
        send('form_submit_attempt', { form_id: 'contacto', service_id: svc });
      } else {
        const bad = Array.prototype.slice.call(form.querySelectorAll('[aria-invalid="true"]')).map((el) => el.id).filter((id) => FIELD_IDS[id]);
        if (bad.length) send('form_error', { form_id: 'contacto', error_count: bad.length, error_fields: bad.join(',') });
      }
    });
  };

  /* ---------- interfaz de preferencias ---------- */
  let banner = null, opener = null;

  const setOffset = () => {
    const h = banner && !banner.hidden ? banner.offsetHeight + 32 : 0;
    document.documentElement.style.setProperty('--ic-consent-h', h + 'px');
  };

  const hideBanner = (restoreFocus) => {
    if (!banner) return;
    banner.hidden = true; setOffset();
    if (restoreFocus && opener && opener.focus) opener.focus();
  };

  const stateText = () => {
    const c = readChoice();
    return c === 'granted' ? 'Ahora la analítica está activada.' : c === 'denied' ? 'Ahora la analítica está desactivada.' : '';
  };

  const buildBanner = () => {
    const el = document.createElement('section');
    el.className = 'ic-consent theme-dark'; el.id = 'ic-consent';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false');
    el.setAttribute('aria-labelledby', 'ic-consent-t'); el.setAttribute('aria-describedby', 'ic-consent-d');
    el.tabIndex = -1; el.hidden = true;
    el.innerHTML =
      '<p class="t-etiqueta" id="ic-consent-t">Privacidad</p>' +
      '<p class="ic-consent__txt" id="ic-consent-d">Con tu permiso, usamos Google Analytics para ver qué páginas se visitan y mejorar el sitio. No registramos datos de tu formulario ni usamos publicidad. El sitio funciona igual si rechazas. <a href="/privacidad/#analitica">Cómo funciona</a></p>' +
      '<p class="t-small ic-consent__state" role="status" aria-live="polite"></p>' +
      '<div class="ic-consent__act"><button class="btn" type="button" data-ic="denied">Rechazar</button><button class="btn" type="button" data-ic="granted">Aceptar analítica</button></div>';
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-ic]'); if (b) choose(b.getAttribute('data-ic'));
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideBanner(true); });
    document.body.insertBefore(el, document.body.firstChild);
    window.addEventListener('resize', setOffset);
    return el;
  };

  const showBanner = (fromFooter) => {
    if (!banner) banner = buildBanner();
    banner.querySelector('.ic-consent__state').textContent = fromFooter ? stateText() : '';
    banner.hidden = false; setOffset();
    if (fromFooter) banner.focus();
  };

  const choose = (c) => {
    writeChoice(c);
    if (c === 'granted') {
      active = true; window['ga-disable-' + MID] = false;
      if (loaded) gtag('consent', 'update', { analytics_storage: 'granted' }); else load();
      pageView(); pageEvents();
    } else {
      active = false; window['ga-disable-' + MID] = true;
      if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
      killCookies();
    }
    hideBanner(true);
  };

  const addFooterControl = () => {
    const meta = document.querySelector('.foot-meta'); if (!meta) return;
    const p = document.createElement('p'); p.className = 't-small';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ic-prefs-link';
    b.textContent = 'Preferencias de privacidad';
    b.addEventListener('click', () => { opener = b; showBanner(true); });
    p.appendChild(b);
    const first = meta.firstElementChild;
    if (first && first.nextSibling) meta.insertBefore(p, first.nextSibling); else meta.appendChild(p);
  };

  /* ---------- arranque ---------- */
  const init = () => {
    addFooterControl();
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    bindForm();
    const c = readChoice();
    if (c === 'granted') {
      active = true; window['ga-disable-' + MID] = false; load(); pageView(); pageEvents();
    } else {
      window['ga-disable-' + MID] = true;
      if (c !== 'denied') showBanner(false);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

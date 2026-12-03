'use strict';

const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));

// The browser's native lazy threshold can include two cargo cards while the
// visitor is still in the hero. Give that bandwidth to the first moving frames.
function loadNearbyPhotos() {
  const sources = new Map();
  function reveal(container) {
    const {image, url} = sources.get(container);
    image.src = url;
    sources.delete(container);
  }
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  }, {rootMargin:'320px 0px'});
  for (const fallback of all('noscript.near-photo')) {
    const template = document.createElement('template');
    template.innerHTML = fallback.textContent;
    const image = template.content.querySelector('img');
    const container = fallback.parentElement;
    sources.set(container, {image, url:image.getAttribute('src')});
    image.removeAttribute('src');
    image.decoding = 'async';
    fallback.replaceWith(image);
    if (observer) observer.observe(container);
    else reveal(container);
  }
}
loadNearbyPhotos();

const menu = one('#hlavni-menu');
const menuButton = one('.menu-toggle');
const masthead = one('.masthead');
const narrow = matchMedia('(max-width: 740px)');
let navPivot = window.scrollY;
let navFrame = 0;
const hideDistance = 32;
const revealDistance = 5;

function showNavigation() {
  masthead.removeAttribute('data-away');
  navPivot = Math.max(0, window.scrollY);
}
function trackNavigation() {
  navFrame = 0;
  const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - innerHeight));
  if (y <= 8 || masthead.hasAttribute('data-menu-open') || masthead.querySelector(':focus-visible')) {
    showNavigation();
    return;
  }
  if (masthead.hasAttribute('data-away')) {
    navPivot = Math.max(navPivot, y);
    if (navPivot - y >= revealDistance) showNavigation();
  } else {
    navPivot = Math.min(navPivot, y);
    if (y - navPivot >= hideDistance) {
      masthead.setAttribute('data-away', '');
      navPivot = y;
    }
  }
}
window.addEventListener('scroll', () => {
  if (!navFrame) navFrame = requestAnimationFrame(trackNavigation);
}, {passive:true});
window.addEventListener('pageshow', showNavigation);
window.addEventListener('hashchange', showNavigation);
masthead.addEventListener('focusin', showNavigation);

function setMenu(open) {
  menu.hidden = narrow.matches && !open;
  menuButton.hidden = !narrow.matches;
  menuButton.setAttribute('aria-expanded', String(narrow.matches && open));
  masthead.toggleAttribute('data-menu-open', narrow.matches && open);
  if (open) showNavigation();
}
setMenu(false);
masthead.setAttribute('data-nav-ready', '');
one('.head-inner').addEventListener('focusin', (event) => {
  if (event.target.matches(':focus-visible')) {
    one('.head-inner').getAnimations().forEach((animation) => animation.finish());
  }
});
narrow.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && narrow.matches && !menu.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

// Move keyboard focus with in-page navigation, including links inside the mobile menu.
all('a[href^="#"]').forEach((link) => link.addEventListener('click', () => {
  const target = document.getElementById(link.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({preventScroll: true});
    requestAnimationFrame(showNavigation);
  }
}));

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = one('.hero');
const heroStage = one('.hero-stage');
let scrollFrame = 0;
let heroInView = true;

function updateFilm() {
  scrollFrame = 0;
  const travel = hero.offsetHeight - heroStage.offsetHeight || heroStage.offsetHeight * 0.75;
  const header = parseFloat(getComputedStyle(hero).getPropertyValue('--header-height'));
  const position = reducedMotion.matches ? 0 : (header - hero.getBoundingClientRect().top) / travel;
  const progress = Math.max(0, Math.min(1, position));
  const mix = Math.max(0, Math.min(1, (progress - 0.1) / 0.8));
  hero.style.setProperty('--progress', progress.toFixed(4));
  hero.style.setProperty('--mix', mix.toFixed(4));
  hero.style.setProperty('--light', Math.sin(progress * Math.PI).toFixed(4));
}
function queueFilm() {
  if (!scrollFrame && heroInView) scrollFrame = requestAnimationFrame(updateFilm);
}
hero.classList.add('film-ready');
updateFilm();
new IntersectionObserver(([entry]) => {
  heroInView = entry.isIntersecting;
  if (heroInView) queueFilm();
}).observe(hero);
window.addEventListener('scroll', queueFilm, {passive: true});
window.addEventListener('resize', queueFilm);
window.addEventListener('pageshow', updateFilm);

// One accessible heading, with the printed letters individually available for the wave.
const title = one('#hero-title');
title.setAttribute('aria-label', Array.from(title.children, line => line.textContent.trim()).join(' '));
for (const line of title.children) {
  const characters = Array.from(line.textContent);
  line.setAttribute('aria-hidden', 'true');
  line.replaceChildren(...characters.map((character) => {
    if (character === ' ') return document.createTextNode(' ');
    const glyph = document.createElement('span');
    glyph.className = 'glyph';
    glyph.textContent = character;
    return glyph;
  }));
}
const openingEase = 'cubic-bezier(.22,1,.36,1)';

function playIntro() {
  if (reducedMotion.matches) return;
  const letters = all('.glyph');
  for (const [index, letter] of letters.entries()) {
    const distance = Math.min(index, letters.length - 1 - index);
    letter.animate([
      {opacity: 0, color: '#FE7F2D'},
      {opacity: 1, color: getComputedStyle(letter).color}
    ], {id: 'pismeno', delay: 14 * distance, duration: 245,
      easing: 'cubic-bezier(.6,-.28,.735,.045)', fill: 'backwards'});
  }
}
playIntro();

const fieldObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    fieldObserver.unobserve(entry.target);
    if (reducedMotion.matches || entry.target.contains(document.activeElement)) continue;
    entry.target.querySelectorAll('.field:not(.wide)').forEach((field, index) => {
      field.animate([{opacity:.85,transform:'translateY(8px)'},{opacity:1,transform:'none'}], {id: 'pole', duration: 210, delay: 30 * index,
        easing: openingEase, fill: 'backwards'});
    });
  }
}, {threshold: 0.15});
fieldObserver.observe(one('.fields'));
one('.fields').addEventListener('focusin', (event) => {
  event.target.closest('.field')?.getAnimations().forEach((animation) => animation.cancel());
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) document.getAnimations().forEach((animation) => animation.cancel());
  updateFilm();
});

// Reveal measured chapter entrances once. The unclipped text and controls remain in document order.
function revealChapter(selector, targetSelector, threshold, keyframes, timing, startClass) {
  const section = one(selector);
  const target = targetSelector ? section.querySelector(targetSelector) : section;
  target.classList.add(startClass);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio + 0.000001 < threshold) return;
    observer.disconnect();
    target.classList.remove(startClass);
    if (!reducedMotion.matches) target.animate(keyframes, timing);
  }, {threshold});
  observer.observe(section);
}

const chapterHeadingFrames = [
  {opacity:.82, transform:'translateX(-15px)', easing:'cubic-bezier(.25,.46,.45,.94)'},
  {opacity:1, transform:'translateX(0)'}
];
for (const heading of ['#fleet-title', '#map-title']) {
  revealChapter(heading, null, .25, chapterHeadingFrames,
    {id:'kapitola', duration:240}, 'before-heading');
}
revealChapter('#kariera', '.career-image', .15,
  [{translate:'0px -7%'}, {translate:'0px 0px'}],
  {id:'kabina', duration:245, easing:'cubic-bezier(.625,.05,0,1)', fill:'forwards'}, 'before-photo');

const stagedLayout = matchMedia('(min-height:500px) and (prefers-reduced-motion:no-preference)');
const cargoStories = one('.cargo-stories');
// A backwards Tab can reach a card under the next sticky card.
cargoStories.addEventListener('focusin', (event) => {
  const link = event.target.closest('.cargo-choice');
  if (!link || !link.matches(':focus-visible')) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== link) return;
    const card = link.closest('.cargo-story');
    const cardStyle = getComputedStyle(card);
    const box = link.getClientRects()[0];
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    if (link.contains(document.elementFromPoint(x, y))) return;
    if (cardStyle.position !== 'sticky') {
      link.scrollIntoView({block:'center', behavior:'instant'});
      return;
    }
    const cards = Array.from(cargoStories.children);
    const before = cards.slice(0, cards.indexOf(card));
    const gap = parseFloat(getComputedStyle(cargoStories).rowGap);
    const distance = before.reduce((sum, previous) => sum + previous.offsetHeight + gap, 0);
    window.scrollTo({top:window.scrollY + cargoStories.getBoundingClientRect().top + distance - parseFloat(cardStyle.top), behavior:'instant'});
  });
});
const trust = one('#duvera');
const trustRail = one('.trust-list');
const trustWindow = one('.trust-window');
const trustStage = one('.trust-stage');
const railSpeed = 1.5191;
let railDistance = 0;
let chapterFrame = 0;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function paintChapters() {
  chapterFrame = 0;
  if (!railDistance) return;
  const offset = clamp(-trust.getBoundingClientRect().top * railSpeed, 0, railDistance);
  trustRail.style.transform = 'translateX(' + -offset + 'px)';
}

function queueChapters() {
  if (!chapterFrame && railDistance) chapterFrame = requestAnimationFrame(paintChapters);
}

function sizeChapters() {
  const viewport = window.visualViewport;
  const canPin = stagedLayout.matches && (!viewport || viewport.scale <= 1.01);
  trust.classList.toggle('rail-ready', canPin);
  // Enlarged text must remain readable even when a pinned card no longer fits.
  const fits = canPin && trustStage.offsetHeight <= Math.ceil(viewport?.height || innerHeight) + 1;
  railDistance = fits ? Math.max(0, trustRail.scrollWidth - trustWindow.clientWidth) : 0;
  if (!railDistance) {
    trust.classList.remove('rail-ready');
    trustRail.style.removeProperty('transform');
  }
  trust.style.setProperty('--trust-travel', (railDistance / railSpeed) + 'px');
  queueChapters();
}
stagedLayout.addEventListener('change', sizeChapters);
window.addEventListener('resize', sizeChapters);
window.visualViewport?.addEventListener('resize', sizeChapters);
window.addEventListener('pageshow', sizeChapters);
window.addEventListener('scroll', queueChapters, {passive:true});
document.fonts.ready.then(sizeChapters);
sizeChapters();

function initFleetCatalogue() {
  const catalogue = one('.fleet-layout');
  const cards = Array.from(catalogue.querySelectorAll('.fleet-card'));
  if (!window.PointerEvent || cards.length < 2) return;

  const control = catalogue.querySelector('.fleet-gesture');
  const status = catalogue.querySelector('.fleet-announcement');
  const hint = one('.fleet-hint');
  let current = 0;
  let gesture = null;
  let ignoreClick = false;
  let manual = false;
  let visible = false;
  let hovered = false;
  let timer;

  const adjacent = direction => (current + direction + cards.length) % cards.length;
  const position = fraction => `translateX(${fraction * 100}%)`;

  function clearMotion() {
    for (const card of cards) {
      card.getAnimations().forEach(animation => animation.cancel());
      card.style.removeProperty('transform');
      card.classList.remove('is-neighbour');
    }
  }

  function displayCard() {
    cards.forEach((card, index) => {
      card.classList.toggle('is-current', index === current);
      card.inert = index !== current;
    });
    const name = cards[current].querySelector('h4').textContent;
    control.setAttribute('aria-label', name + '. Zobrazit další vůz');
  }

  function settle(direction, offset = 0, advance = true) {
    const from = cards[current];
    const next = adjacent(direction);
    const to = cards[next];
    clearMotion();
    if (advance) {
      current = next;
      displayCard();
      if (manual) status.textContent = cards[current].querySelector('h4').textContent;
    }
    if (reducedMotion.matches) return;
    const end = advance ? -direction : 0;
    const options = {duration: Math.max(100, 260 * Math.abs(end - offset)), easing: 'cubic-bezier(.22,.68,.22,1)'};
    for (const [card, start] of [[from, 0], [to, direction]]) {
      card.animate([
        {transform: position(start + offset), visibility: 'visible'},
        {transform: position(start + end), visibility: 'visible'}
      ], options);
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (!manual && visible && !hovered && !document.hidden && !reducedMotion.matches) {
      timer = setTimeout(() => {
        settle(1);
        schedule();
      }, 6000);
    }
  }

  function takeControl() {
    manual = true;
    clearTimeout(timer);
  }

  function cancelGesture() {
    if (!gesture) return;
    const {id} = gesture;
    gesture = null;
    ignoreClick = true;
    catalogue.classList.remove('is-dragging');
    clearMotion();
    if (control.hasPointerCapture(id)) control.releasePointerCapture(id);
  }

  control.addEventListener('pointerdown', event => {
    if (!event.isPrimary) {
      cancelGesture();
      return;
    }
    if (event.button !== 0) return;
    takeControl();
    clearMotion();
    ignoreClick = false;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, width:control.clientWidth, axis:null, offset:0};
    control.setPointerCapture(event.pointerId);
  });

  function trackPointer(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
      gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      ignoreClick = true;
    }
    if (gesture.axis !== 'x') return;
    const offset = Math.max(-1, Math.min(1, dx / gesture.width));
    gesture.offset = offset;
    if (reducedMotion.matches) return;
    catalogue.classList.add('is-dragging');
    const direction = offset < 0 ? 1 : -1;
    const neighbour = cards[adjacent(direction)];
    cards[current].style.transform = position(offset);
    for (const card of cards) card.classList.toggle('is-neighbour', card === neighbour);
    neighbour.style.transform = position(direction + offset);
  }

  control.addEventListener('pointermove', trackPointer);
  control.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    trackPointer(event);
    const {axis, offset, width} = gesture;
    gesture = null;
    catalogue.classList.remove('is-dragging');
    if (axis === 'x') {
      const advance = Math.abs(offset * width) >= Math.min(64, width * .12);
      settle(offset < 0 ? 1 : -1, offset, advance);
    }
  });
  control.addEventListener('pointercancel', cancelGesture);
  control.addEventListener('lostpointercapture', cancelGesture);
  control.addEventListener('click', event => {
    if (ignoreClick && event.detail !== 0) return;
    takeControl();
    settle(1);
  });
  control.addEventListener('focus', takeControl);
  control.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelGesture();
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    takeControl();
    cancelGesture();
    settle(event.key === 'ArrowLeft' ? -1 : 1);
  });

  catalogue.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovered = true; schedule(); }
  });
  catalogue.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') { hovered = false; schedule(); }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .35;
    schedule();
  }, {threshold:[0, .35]}).observe(catalogue);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', () => { cancelGesture(); clearTimeout(timer); });
  window.addEventListener('pageshow', schedule);
  reducedMotion.addEventListener('change', () => {
    cancelGesture();
    clearMotion();
    schedule();
  });
  catalogue.classList.add('is-interactive');
  hint.hidden = false;
  control.hidden = false;
  displayCard();
}
initFleetCatalogue();

function wireDialog(trigger, dialog) {
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus({preventScroll: true}));
}
wireDialog(one('#career-open'), one('#career-dialog'));

const form = one('#inquiry-form');
const success = one('#success');
const checkedFields = Array.from(form.querySelectorAll('[required], #transport-details input'));
const transportDetails = one('#transport-details');
const pickupDate = one('#pickup-date');
const deliveryDate = one('#delivery-date');
const statusMessage = one('#form-status');
const rentalFields = one('#rental-fields');
const rentalStart = one('#rental-start');
const rentalEnd = one('#rental-end');
const requestGuide = one('#inquiry-guide');
const notes = one('#notes');
const transportGuide = requestGuide.textContent;
const transportHint = notes.placeholder;
const noteDrafts = {transport: '', rental: ''};
const czechDate = new Intl.DateTimeFormat('cs-CZ', {day:'numeric', month:'numeric', year:'numeric', timeZone:'UTC'});
const missingMessages = {
  origin: 'Napište, kde má řidič zásilku vyzvednout.',
  destination: 'Napište, kam má řidič zásilku doručit.',
  cargo: 'Vyberte typ přepravy.',
  'vehicle-kind': 'Napište, jaké vozidlo potřebujete.',
  'rental-start': 'Vyberte první den pronájmu.',
  'rental-end': 'Vyberte poslední den pronájmu.',
  email: 'Doplňte ukázkovou e-mailovou adresu.'
};

function updateDateLimits() {
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  rentalStart.min = today;
  rentalEnd.min = rentalStart.value && !rentalStart.validity.rangeUnderflow ? rentalStart.value : today;
  deliveryDate.min = pickupDate.value;
}

function validate(field) {
  let message = '';
  if (field.validity.badInput) message = field.type === 'date' ? 'Zadejte celé datum.' : 'Zadejte platné číslo.';
  else if (!field.value.trim()) message = field.required ? missingMessages[field.id] : '';
  else if (field.type === 'email' && field.validity.typeMismatch) message = 'Zadejte e-mail ve tvaru ukazka@example.com.';
  else if (field === rentalStart && field.validity.rangeUnderflow) message = 'Vyberte dnešní nebo pozdější datum.';
  else if (field === rentalEnd && field.validity.rangeUnderflow) message = 'Zvolte ' + czechDate.format(new Date(rentalEnd.min + 'T00:00:00Z')) + ' nebo pozdější datum.';
  else if (field === deliveryDate && field.validity.rangeUnderflow) message = 'Vyberte den nakládky nebo pozdější datum.';
  else if (field.id === 'cargo-weight' && !(field.valueAsNumber > 0)) message = 'Zadejte hmotnost větší než 0 kg.';
  else if (field.id === 'pallet-count' && (!Number.isSafeInteger(field.valueAsNumber) || field.valueAsNumber < 0)) message = 'Zadejte počet palet jako celé číslo od nuly výš.';
  else if (field.type === 'tel' && (!/^\+?[\d\s()./-]+$/.test(field.value.trim()) || !/^\d{4,15}$/.test(field.value.replace(/\D/g, '')))) message = 'Zadejte telefonní číslo včetně případné předvolby.';
  field.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(field.id + '-error').textContent = message;
  return !message;
}
checkedFields.forEach((field) => {
  field.addEventListener('input', () => {
    if (field === rentalStart || field === pickupDate) {
      updateDateLimits();
      const end = field === rentalStart ? rentalEnd : deliveryDate;
      if (end.hasAttribute('aria-invalid')) validate(end);
    }
    if (field.hasAttribute('aria-invalid')) validate(field);
    statusMessage.textContent = '';
  });
});
function clearErrors() {
  statusMessage.textContent = '';
  checkedFields.forEach((field) => {
    field.removeAttribute('aria-invalid');
    document.getElementById(field.id + '-error').textContent = '';
  });
}
function setRequestMode(mode) {
  const previous = form.dataset.mode;
  if (previous && previous !== mode) {
    noteDrafts[previous] = notes.value;
    notes.value = noteDrafts[mode];
  }
  const rental = mode === 'rental';
  form.dataset.mode = mode;
  one('#request-' + mode).checked = true;
  rentalFields.hidden = !rental;
  rentalFields.querySelectorAll('input').forEach((field) => { field.disabled = !rental; });
  form.querySelectorAll('[data-transport-field]').forEach((row) => {
    row.hidden = rental;
    row.querySelectorAll('input, select').forEach((field) => { field.disabled = rental; });
  });
  one('#form-title em').textContent = rental ? 'pronájem' : 'přepravu';
  requestGuide.textContent = rental ? 'Jaké vozidlo potřebujete a na jak dlouho? Do poznámky můžete připsat, kde byste ho chtěli převzít.' : transportGuide;
  notes.placeholder = rental ? 'Např. místo převzetí nebo vybavení vozidla' : transportHint;
  updateDateLimits();
  clearErrors();
}
function showForm() {
  form.hidden = false;
  success.hidden = true;
}
setRequestMode(one('input[name="request-mode"]:checked').value);
form.querySelectorAll('input[name="request-mode"]').forEach((radio) => {
  radio.addEventListener('change', () => setRequestMode(radio.value));
});
all('[data-rental-entry]').forEach((link) => link.addEventListener('click', () => {
  showForm();
  setRequestMode('rental');
  if (link.closest('.catalogue-wrap')) {
    const model = one('.fleet-card.is-current h4');
    if (model) one('#vehicle-kind').value = model.textContent;
  }
}));

// The route started in the header and the full enquiry share one draft.
const routeStart = one('#route-start');
const routeFields = ['origin', 'destination'].map(id => ({
  quick: document.getElementById('quick-' + id),
  full: document.getElementById(id)
}));
for (const {quick, full} of routeFields) {
  quick.addEventListener('input', () => {
    full.value = quick.value;
    full.dispatchEvent(new Event('input'));
  });
  full.addEventListener('input', () => { quick.value = full.value; });
}
routeStart.hidden = false;
one('.route-fallback').hidden = true;
routeStart.addEventListener('submit', event => {
  event.preventDefault();
  showForm();
  setRequestMode('transport');
  for (const {quick, full} of routeFields) full.value = quick.value.trim();
  if (location.hash !== '#poptavka') history.pushState(null, '', '#poptavka');
  const next = [one('#origin'), one('#destination'), one('#cargo'), one('#email')].find(field => !field.value) || one('#cargo');
  form.scrollIntoView({block:'start'});
  next.focus({preventScroll:true});
  if (next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({block:'center'});
});
all('[data-cargo]').forEach((link) => link.addEventListener('click', () => {
  showForm();
  setRequestMode('transport');
  const cargo = one('#cargo');
  cargo.value = link.dataset.cargo;
  cargo.dispatchEvent(new Event('input'));
}));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  updateDateLimits();
  const invalidFields = checkedFields.filter((field) => !field.disabled && !validate(field));
  if (invalidFields.length) {
    statusMessage.textContent = 'Zkontrolujte označená pole.';
    if (invalidFields.some((field) => transportDetails.contains(field))) transportDetails.open = true;
    invalidFields[0].focus();
    return;
  }
  statusMessage.textContent = '';
  const rows = [];
  if (form.dataset.mode === 'rental') {
    rows.push(['Poptávka', 'Pronájem vozidla'], ['Vozidlo', one('#vehicle-kind').value.trim()],
      ['Termín', czechDate.format(rentalStart.valueAsDate) + ' – ' + czechDate.format(rentalEnd.valueAsDate)]);
  } else {
    rows.push(['Typ přepravy', one('#cargo').value],
      ['Trasa', one('#origin').value.trim() + ' → ' + one('#destination').value.trim()]);
    if (one('#frequency').value) rows.push(['Četnost', one('#frequency').value]);
    for (const field of transportDetails.querySelectorAll('input')) {
      if (!field.value.trim()) continue;
      let value = field.value.trim();
      if (field.type === 'date') value = czechDate.format(field.valueAsDate);
      if (field.type === 'number') value = field.valueAsNumber.toLocaleString('cs-CZ', {maximumSignificantDigits:15});
      rows.push([field.labels[0].textContent, value]);
    }
  }
  rows.push(['Firma', one('#company').value.trim()], ['Číslo objednávky', one('#customer-reference').value.trim()],
    ['E-mail', one('#email').value.trim()], ['Poznámka', notes.value.trim()]);
  const recap = one('#recap');
  recap.replaceChildren();
  for (const [label, value] of rows) {
    if (!value) continue;
    const pair = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    pair.append(term, description);
    recap.append(pair);
  }
  success.hidden = false;
  form.hidden = true;
  one('#success-title').focus();
});
one('#print-request').addEventListener('click', () => window.print());
one('#edit-request').addEventListener('click', () => {
  showForm();
  one(form.dataset.mode === 'rental' ? '#vehicle-kind' : '#origin').focus();
});
one('#new-request').addEventListener('click', () => {
  form.reset();
  routeStart.reset();
  transportDetails.open = false;
  noteDrafts.rental = '';
  noteDrafts.transport = '';
  setRequestMode('transport');
  one('#recap').textContent = '';
  showForm();
  one('#origin').focus();
});



// Scroll Craft supplies the section progress used by the paper and road transitions.
let score;
function setJourneyMotion() {
  score?.destroy();
  score = reducedMotion.matches ? undefined : window.ScrollCraft?.mount(document.body, {lerp:1});
}
setJourneyMotion();
reducedMotion.addEventListener('change', setJourneyMotion);
if (window.ResizeObserver) new ResizeObserver(() => score?.layout()).observe(document.body);

function initRouteJourney() {
  const track = one('.route-scroll');
  const stage = track.querySelector('.route-stage');
  const path = track.querySelector('#route-ink');
  const truck = track.querySelector('#route-truck');
  if (!path || !truck) return;
  path.setAttribute('pathLength', '1');
  const length = path.getTotalLength();
  const facings = [...truck.querySelectorAll('[data-route-facing]')];
  const notes = [...track.querySelectorAll('.route-notes li')];
  const layers = [...track.querySelectorAll('[data-iso-stop]')];
  const shell = track.querySelector('svg[data-iso-pending]');
  let staticOnly = false;
  if (shell) {
    const showStaticMap = () => {
      if (!shell.hasAttribute('data-iso-pending')) return;
      const image = new Image(960, 600);
      image.alt = '';
      image.src = 'aktiva/cesta-izometrie.svg';
      shell.parentElement.append(image);
      staticOnly = true;
      sizeJourney();
    };
    const nearMap = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      nearMap.disconnect();
      const drawing = document.createElement('script');
      drawing.src = 'studie/izometrie/krajina.js';
      drawing.async = true;
      drawing.addEventListener('load', showStaticMap, {once:true});
      drawing.addEventListener('error', showStaticMap, {once:true});
      document.head.append(drawing);
    }, {rootMargin:'125% 0px'});
    nearMap.observe(track);
  }
  const canPin = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 555px)');
  let visible = false;
  let queued = 0;
  let lastProgress = -1;

  function paintJourney() {
    queued = 0;
    const active = track.classList.contains('is-directed');
    const space = Math.max(1, track.offsetHeight - stage.offsetHeight);
    const progress = active ? clamp(-track.getBoundingClientRect().top / space, 0, 1) : 1;
    if (progress === lastProgress) return;
    lastProgress = progress;
    const phase = progress < .32 ? 0 : progress < .76 ? 1 : 2;
    track.dataset.step = String(phase);
    path.style.strokeDasharray = '1';
    path.style.strokeDashoffset = String(1 - progress);
    const point = path.getPointAtLength(length * progress);
    truck.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
    const ahead = path.getPointAtLength(Math.min(length, length * progress + 1));
    const behind = path.getPointAtLength(Math.max(0, length * progress - 1));
    const facing = ahead.y < behind.y ? 'ne' : 'se';
    facings.forEach(side => { side.setAttribute('display', side.dataset.routeFacing === facing ? 'inline' : 'none'); });
    notes.forEach((note, i) => note.classList.toggle('is-current', i === phase));
    for (const layer of layers) {
      const index = Number(layer.dataset.isoStop);
      const start = [0,.17,.60][index];
      const reveal = !active || index === 0 ? 1 : clamp((progress-start)/.19,0,1);
      const eased = 1 - (1 - reveal) ** 2;
      layer.style.opacity = String(eased);
      layer.style.translate = '0 ' + (1 - eased) * -12 + 'px';
    }
  }

  function queueJourney() {
    if (visible && !queued) queued = requestAnimationFrame(paintJourney);
  }
  function sizeJourney() {
    // At high text zoom the three captions return to the ordinary document flow.
    track.classList.toggle('is-directed', canPin.matches && !staticOnly);
    if (stage.offsetHeight > innerHeight + 2) track.classList.remove('is-directed');
    lastProgress = -1;
    paintJourney();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    queueJourney();
  }, {rootMargin:'15% 0px'}).observe(track);
  canPin.addEventListener('change', sizeJourney);
  window.addEventListener('scroll', queueJourney, {passive:true});
  window.addEventListener('resize', sizeJourney);
  window.addEventListener('pageshow', sizeJourney);
  document.fonts.ready.then(sizeJourney);
  sizeJourney();
}
initRouteJourney();

const terminal = one('.terminus');
let edgeFrame = 0;

function resolveEdges() {
  edgeFrame = 0;
  if (reducedMotion.matches) return;
  const footer = terminal.getBoundingClientRect();
  const end = document.documentElement.scrollHeight - innerHeight;
  const start = scrollY + footer.top - innerHeight;
  terminal.style.setProperty('--finish', clamp((scrollY - start) / Math.max(1, end - start), 0, 1));

}

function scheduleEdges() {
  if (!edgeFrame && !reducedMotion.matches) edgeFrame = requestAnimationFrame(resolveEdges);
}
window.addEventListener('scroll', scheduleEdges, {passive:true});
window.addEventListener('resize', scheduleEdges);
window.addEventListener('pageshow', scheduleEdges);
reducedMotion.addEventListener('change', scheduleEdges);
if (window.ResizeObserver) new ResizeObserver(scheduleEdges).observe(document.body);
scheduleEdges();

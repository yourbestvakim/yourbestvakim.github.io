const root = document.documentElement;
const themeButton = document.querySelector('#theme-toggle');
function syncTheme(){
  const dark = root.dataset.theme === 'dark';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  themeButton.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#201c24' : '#fbf6ef';
}
syncTheme();
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('kc-theme', root.dataset.theme); } catch {}
  syncTheme();
});
const menuButton = document.querySelector('#menu-toggle');
const nav = document.querySelector('#navigation');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuButton.focus(); }
});
const filters = [...document.querySelectorAll('.filter')];
const projects = [...document.querySelectorAll('.project')];
filters.forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  filters.forEach(other => {
    const active = other === button;
    other.classList.toggle('active', active);
    other.setAttribute('aria-pressed', String(active));
  });
  projects.forEach(project => project.hidden = category !== 'all' && project.dataset.category !== category);
  document.querySelector('#empty').hidden = projects.some(project => !project.hidden);
}));

// Self-contained work sample gallery (works both on GitHub Pages and locally).
const gallery = document.querySelector('#work-gallery');
if (gallery) {
  const galleryCards = [...gallery.querySelectorAll('.gallery-item')];
  const galleryFilters = [...gallery.querySelectorAll('.gallery-filter')];
  const more = gallery.querySelector('#gallery-more');
  const status = gallery.querySelector('#gallery-status');
  let currentCategory = 'all', limit = 12, activeIndex = 0;
  let relevant = galleryCards;
  function updateGallery() {
    relevant = galleryCards.filter(card => currentCategory === 'all' || card.dataset.category === currentCategory);
    galleryCards.forEach(card => { card.hidden = !relevant.slice(0,limit).includes(card); });
    status.textContent = 'Showing ' + Math.min(limit,relevant.length) + ' of ' + relevant.length + ' work samples';
    more.hidden = limit >= relevant.length;
    galleryFilters.forEach(button => {
      const active = button.dataset.kind === currentCategory;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  galleryFilters.forEach(button => button.addEventListener('click', () => {
    currentCategory = button.dataset.kind; limit = 12; updateGallery();
  }));
  more.addEventListener('click', () => { limit += 12; updateGallery(); });
  const dialog = document.querySelector('#gallery-dialog');
  const viewer = dialog.querySelector('#gallery-viewer');
  const title = dialog.querySelector('#gallery-viewer-title');
  const position = dialog.querySelector('#gallery-position');
  const prev = dialog.querySelector('#gallery-prev');
  const next = dialog.querySelector('#gallery-next');
  let openingCard;
  function showItem() {
    const card = relevant[activeIndex];
    if (!card) return;
    title.textContent = card.dataset.title;
    viewer.replaceChildren();
    const media = document.createElement(card.dataset.type === 'video' ? 'video' : 'img');
    media.src = card.dataset.src;
    if (media.tagName === 'VIDEO') {
      media.controls = true; media.playsInline = true; media.preload = 'metadata';
      media.poster = card.querySelector('img').src;
      media.setAttribute('aria-label', card.dataset.title);
    } else media.alt = card.dataset.title;
    viewer.appendChild(media);
    position.textContent = (activeIndex+1) + ' / ' + relevant.length;
    prev.disabled = activeIndex === 0;
    next.disabled = activeIndex === relevant.length - 1;
  }
  galleryCards.forEach(card => card.addEventListener('click', () => {
    openingCard = card; activeIndex = relevant.indexOf(card);
    showItem(); dialog.showModal();
  }));
  prev.addEventListener('click', () => { if(activeIndex > 0){activeIndex--;showItem();} });
  next.addEventListener('click', () => { if(activeIndex < relevant.length-1){activeIndex++;showItem();} });
  dialog.querySelector('#gallery-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if(e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { viewer.replaceChildren(); if(openingCard) openingCard.focus(); });
  dialog.addEventListener('keydown', e => {
    if(e.target.tagName === 'VIDEO')return;
    if(e.key === 'ArrowLeft' && !prev.disabled){e.preventDefault();prev.click();}
    if(e.key === 'ArrowRight' && !next.disabled){e.preventDefault();next.click();}
  });
  updateGallery();
}

// Progressive enhancement: all content stays readable when animations are
// unavailable, disabled or interrupted. Reveal each selected item only once.
(function initMotion(){
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion && reducedMotion.matches) return;
  document.documentElement.classList.add('motion-ready');
  document.querySelectorAll('.gallery-item').forEach((card,i) => {
    card.style.setProperty('--gallery-delay', ((i % 4) * 35) + 'ms');
  });
  if (!('IntersectionObserver' in window)) return;
  const targets = Array.from(document.querySelectorAll([
    '.stats > div','.section-heading','.about-main','.about-note',
    '.timeline article > div','.bento .tile','.career-record > h3',
    '.career-group','.skill-grid > div','.projects .project',
    '.work-gallery > .gallery-title','.certs article','.learning-intro',
    '.roadmap article','.review-card','.contact-grid > div'
  ].join(',')));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('motion-in');
      observer.unobserve(entry.target);
    });
  }, {threshold:0.12,rootMargin:'0px 0px -25px 0px'});
  // Small stagger for neighboring cards, never a long animated sequence.
  targets.forEach((el,index) => {
    el.style.setProperty('--motion-delay', ((index % 3)*45)+'ms');
    observer.observe(el);
    el.addEventListener('focusin', () => {
      // Keyboard navigation must reveal and stabilize the focused target immediately.
      el.classList.remove('motion-in');
      observer.unobserve(el);
    }, {once:true});
  });
  if (reducedMotion && typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', e => {
      if (e.matches) {
        observer.disconnect();
        document.documentElement.classList.remove('motion-ready');
        targets.forEach(el => el.classList.remove('motion-in'));
      }
    });
  }
})();

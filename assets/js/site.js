(() => {
  const $ = (s, c=document) => c.querySelector(s);
  const $$ = (s, c=document) => [...c.querySelectorAll(s)];
  const loader = $('.page-loader');
  const hideLoader = () => setTimeout(() => loader?.classList.add('hidden'), 120);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hideLoader, {once:true}); else hideLoader();
  window.addEventListener('load', hideLoader, {once:true});

  const header = $('[data-header]');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 24);
  onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

  const toggle = $('.menu-toggle');
  const menu = $('.mobile-menu');
  const closeMenu = () => { menu?.classList.remove('open'); toggle?.setAttribute('aria-expanded','false'); menu?.setAttribute('aria-hidden','true'); document.body.classList.remove('menu-open'); };
  toggle?.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-hidden', String(!open)); document.body.classList.toggle('menu-open', open);
  });
  $$('.mobile-menu a').forEach(a => a.addEventListener('click', closeMenu));

  const observer = new IntersectionObserver(entries => entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('visible'); observer.unobserve(e.target); } }), {threshold:.12, rootMargin:'0px 0px -7%'});
  $$('.reveal').forEach(el => observer.observe(el));

  const strip = $('[data-project-strip]');
  $('[data-prev]')?.addEventListener('click', () => strip?.scrollBy({left:-strip.clientWidth*.72, behavior:'smooth'}));
  $('[data-next]')?.addEventListener('click', () => strip?.scrollBy({left:strip.clientWidth*.72, behavior:'smooth'}));

  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  const form = $('.contact-form');
  form?.addEventListener('submit', e => {
    const status = $('.form-status', form);
    if(!form.checkValidity()) { e.preventDefault(); form.reportValidity(); if(status) status.textContent='Controlla i campi richiesti.'; }
  });
})();

// Video responsive: seleziona un solo file in base alla larghezza reale del dispositivo.
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chooseSource = (video) => {
    if (!video) return '';
    const width = window.innerWidth;
    return width <= 680 ? video.dataset.videoMobile
      : width <= 1180 ? video.dataset.videoTablet
      : video.dataset.videoDesktop;
  };
  const mountVideo = (video, autoplay = false) => {
    if (!video || reducedMotion) return;
    const src = chooseSource(video);
    if (!src || video.dataset.activeSrc === src) return;
    const wasPlaying = !video.paused;
    video.src = src;
    video.dataset.activeSrc = src;
    video.load();
    if (autoplay || wasPlaying) video.play().catch(() => {});
  };

  const heroVideo = document.querySelector('.hero-video');
  const section = document.querySelector('[data-video-section]');
  const storyVideo = section?.querySelector('.chapter-video');
  const control = section?.querySelector('[data-video-control]');

  mountVideo(heroVideo, true);

  if (section && storyVideo) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio > .18) {
        mountVideo(storyVideo, true);
      } else {
        storyVideo.pause();
      }
    }, { threshold: [0, .18, .5] });
    observer.observe(section);

    control?.addEventListener('click', () => {
      mountVideo(storyVideo, false);
      if (storyVideo.paused) {
        storyVideo.play().catch(() => {});
        control.innerHTML = '<span aria-hidden="true">Ⅱ</span>';
        control.setAttribute('aria-label', 'Metti in pausa il video');
      } else {
        storyVideo.pause();
        control.innerHTML = '<span aria-hidden="true">▶</span>';
        control.setAttribute('aria-label', 'Riproduci il video');
      }
    });
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      mountVideo(heroVideo, true);
      if (storyVideo?.dataset.activeSrc) mountVideo(storyVideo, !storyVideo.paused);
    }, 220);
  }, {passive:true});

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      heroVideo?.pause();
      storyVideo?.pause();
    } else {
      heroVideo?.play().catch(() => {});
    }
  });
})();


/* Protezione deterrente dei contenuti multimediali.
   Nota: nessuna protezione lato browser può impedire in modo assoluto
   il salvataggio di risorse che il browser deve necessariamente ricevere. */
(() => {
  const stop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    return false;
  };

  // Disabilita menu contestuale e trascinamento su immagini e video.
  document.addEventListener('contextmenu', (event) => {
    if (event.target.closest('img, video, picture, .hero, .video-chapter, .project-strip, .experience-media, .technology-media')) stop(event);
  }, { capture: true });

  document.addEventListener('dragstart', (event) => {
    if (event.target.closest('img, video, picture')) stop(event);
  }, { capture: true });

  const protectMedia = () => {
    document.querySelectorAll('img').forEach((img) => {
      img.draggable = false;
      img.setAttribute('draggable', 'false');
      img.setAttribute('oncontextmenu', 'return false');
    });

    document.querySelectorAll('video').forEach((video) => {
      video.controls = false;
      video.setAttribute('controlsList', 'nodownload noremoteplayback nofullscreen');
      video.setAttribute('disablePictureInPicture', '');
      video.disablePictureInPicture = true;
      video.setAttribute('oncontextmenu', 'return false');
      video.setAttribute('draggable', 'false');
    });
  };

  protectMedia();
  new MutationObserver(protectMedia).observe(document.documentElement, { childList: true, subtree: true });

  // Blocca le scorciatoie più comuni. È una barriera deterrente, non una protezione assoluta.
  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const blocked =
      event.key === 'F12' ||
      (event.ctrlKey && event.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
      (event.ctrlKey && ['u', 's'].includes(key)) ||
      (event.metaKey && event.altKey && ['i', 'j', 'c'].includes(key)) ||
      (event.metaKey && ['s', 'u'].includes(key));

    if (blocked) stop(event);
  }, { capture: true });

  // Evita selezione e copia nelle aree visuali, senza penalizzare moduli e accessibilità testuale.
  document.addEventListener('copy', (event) => {
    const selection = window.getSelection();
    const anchor = selection?.anchorNode?.parentElement;
    if (anchor?.closest('.hero, .video-chapter, .project-strip, .experience-media, .technology-media')) stop(event);
  }, { capture: true });
})();

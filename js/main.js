/**
 * KAKI EQ - Main Application Scripts (v2.0.3)
 * Theme switcher, hero preview tabs, 33-screenshot gallery filter + swipe lightbox,
 * FAQ accordion, SHA-256 copy with fallback, scroll reveal & scroll spy.
 */

(function () {
  'use strict';

  let currentTheme = localStorage.getItem('kaki-theme') || 'dark';
  let heroFadeTimer = null;

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const navbar = document.querySelector('.navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const copyHashBtn = document.getElementById('btnCopyHash');
  const heroMainImg = document.getElementById('heroMainImg');
  const heroViewTabs = document.querySelectorAll('.view-tab-btn');
  const faqItems = document.querySelectorAll('.faq-item');
  const backToTopBtn = document.getElementById('btnBackToTop');

  // Gallery & Lightbox Elements
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryCards = document.querySelectorAll('.gallery-card');
  const galleryCounterEl = document.getElementById('galleryCounter');
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounterPill = document.getElementById('lightboxCounterPill');
  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
  const lightboxNextBtn = document.getElementById('lightboxNextBtn');
  const lightboxMobilePrev = document.getElementById('lightboxMobilePrev');
  const lightboxMobileNext = document.getElementById('lightboxMobileNext');

  let currentGalleryIndex = 0;
  let visibleGalleryItems = [];

  function init() {
    setupTheme();
    setupNavbarScroll();
    setupMobileMenu();
    setupHeroViewTabs();
    setupGalleryLightbox();
    setupFaqAccordion();
    setupCopyHash();
    setupBackToTop();
    setupScrollSpy();
    setupScrollReveal();
  }

  /**
   * Theme switcher with persistence
   */
  function setupTheme() {
    document.documentElement.setAttribute('data-theme', currentTheme);

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('kaki-theme', currentTheme);
      });
    }
  }

  /**
   * Navbar glass elevation on scroll
   */
  function setupNavbarScroll() {
    if (!navbar) return;
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /**
   * Mobile menu drawer toggle with Escape & backdrop close
   */
  function setupMobileMenu() {
    if (!mobileMenuBtn || !mobileDrawer) return;

    const hamburgerIcon =
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
    const closeIcon =
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    function setDrawerState(open) {
      mobileDrawer.classList.toggle('open', open);
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileMenuBtn.innerHTML = open ? closeIcon : hamburgerIcon;
      document.body.style.overflow = open ? 'hidden' : '';
    }

    mobileMenuBtn.addEventListener('click', () => {
      setDrawerState(!mobileDrawer.classList.contains('open'));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerState(false));
    });

    mobileDrawer.addEventListener('click', (e) => {
      if (e.target === mobileDrawer) setDrawerState(false);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        setDrawerState(false);
      }
    });
  }

  /**
   * Hero preview window view switcher tabs (updated for all v2.0.3 screens)
   */
  function setupHeroViewTabs() {
    if (!heroViewTabs.length || !heroMainImg) return;

    const viewImages = {
      inicio: {
        src: 'assets/screenshots/Home.png',
        alt: 'Kaki EQ v2.0.3 Pantalla de Inicio y Kronatl'
      },
      ecualizador: {
        src: 'assets/screenshots/Equalizer_DynamicEQ.png',
        alt: 'Ecualizador Gráfico DSP de 10 Bandas con Espectro FFT'
      },
      nowplaying: {
        src: 'assets/screenshots/NowPlaying.png',
        alt: 'Vista Reproduciendo Ahora con badge técnico Hi-Res'
      },
      karaoke: {
        src: 'assets/screenshots/Karaoke_FullScreen_TS_Lyrics.png',
        alt: 'Modo Karaoke IA en 0 ms con Letras Sincronizadas'
      },
      constelacion: {
        src: 'assets/screenshots/Harmonic_Constellation.png',
        alt: 'Constelación Armónica 2D Camelot por BPM'
      },
      kronatl: {
        src: 'assets/screenshots/Kronatl.png',
        alt: 'Kronatl Códice Musical Estacional'
      },
      miniplayer: {
        src: 'assets/screenshots/Mini-player_1.png',
        alt: 'Mini-Reproductor Flotante Picture-in-Picture'
      }
    };

    // Preload preview tabs gently after initial load
    window.addEventListener('load', () => {
      Object.values(viewImages).forEach((entry) => {
        const preload = new Image();
        preload.src = entry.src;
      });
    });

    heroViewTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const viewKey = tab.getAttribute('data-view');
        const nextView = viewImages[viewKey];
        if (!nextView) return;

        heroViewTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');

        if (heroFadeTimer) {
          clearTimeout(heroFadeTimer);
        }

        heroMainImg.style.opacity = '0';
        heroFadeTimer = setTimeout(() => {
          heroMainImg.src = nextView.src;
          heroMainImg.alt = nextView.alt;
          heroMainImg.style.opacity = '1';
          heroFadeTimer = null;
        }, 160);
      });
    });
  }

  /**
   * 33-Screenshot Gallery Filter + Accessible Touch-Friendly Lightbox
   */
  function setupGalleryLightbox() {
    visibleGalleryItems = Array.from(galleryCards);
    updateGalleryCounter(visibleGalleryItems.length, galleryCards.length);

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');

        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        visibleGalleryItems = [];
        galleryCards.forEach((card) => {
          const cats = (card.getAttribute('data-category') || '').split(/\s+/);
          if (filter === 'all' || cats.includes(filter)) {
            card.style.display = 'flex';
            card.classList.add('is-visible');
            visibleGalleryItems.push(card);
          } else {
            card.style.display = 'none';
          }
        });

        updateGalleryCounter(visibleGalleryItems.length, galleryCards.length);
      });
    });

    galleryCards.forEach((card) => {
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');

      const openCard = () => {
        const index = visibleGalleryItems.indexOf(card);
        if (index !== -1) openLightbox(index);
      };

      card.addEventListener('click', openCard);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCard();
        }
      });
    });

    if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeLightbox);

    if (lightboxModal) {
      lightboxModal.addEventListener('click', (e) => {
        if (e.target === lightboxModal) closeLightbox();
      });
    }

    const goPrev = (e) => {
      if (e) e.stopPropagation();
      navigateLightbox(-1);
    };
    const goNext = (e) => {
      if (e) e.stopPropagation();
      navigateLightbox(1);
    };

    if (lightboxPrevBtn) lightboxPrevBtn.addEventListener('click', goPrev);
    if (lightboxNextBtn) lightboxNextBtn.addEventListener('click', goNext);
    if (lightboxMobilePrev) lightboxMobilePrev.addEventListener('click', goPrev);
    if (lightboxMobileNext) lightboxMobileNext.addEventListener('click', goNext);

    // Touch swipe support inside Lightbox
    let touchStartX = 0;
    if (lightboxModal) {
      lightboxModal.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      lightboxModal.addEventListener('touchend', (e) => {
        if (!lightboxModal.classList.contains('open')) return;
        const deltaX = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(deltaX) > 45) {
          navigateLightbox(deltaX > 0 ? -1 : 1);
        }
      }, { passive: true });
    }

    // Keyboard navigation inside Lightbox
    window.addEventListener('keydown', (e) => {
      if (!lightboxModal || !lightboxModal.classList.contains('open')) return;

      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') navigateLightbox(-1);
      else if (e.key === 'ArrowRight') navigateLightbox(1);
    });
  }

  function updateGalleryCounter(shown, total) {
    if (!galleryCounterEl) return;
    galleryCounterEl.textContent =
      shown === total
        ? `Mostrando todas las ${total} capturas oficiales (haz clic en cualquiera para ampliar)`
        : `Mostrando ${shown} de ${total} capturas oficiales`;
  }

  function openLightbox(index) {
    if (!lightboxModal || !visibleGalleryItems[index]) return;
    currentGalleryIndex = index;
    updateLightboxContent();
    lightboxModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function navigateLightbox(direction) {
    if (visibleGalleryItems.length === 0) return;
    currentGalleryIndex = (currentGalleryIndex + direction + visibleGalleryItems.length) % visibleGalleryItems.length;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const item = visibleGalleryItems[currentGalleryIndex];
    if (!item) return;

    const img = item.querySelector('img');
    const title = item.querySelector('.gallery-card-title')?.textContent || '';
    const desc = item.querySelector('.gallery-card-desc')?.textContent || '';
    const badge = item.querySelector('.gallery-cat-pill')?.textContent || '';

    if (lightboxImg && img) {
      lightboxImg.src = img.src;
      lightboxImg.alt = title;
    }

    if (lightboxCounterPill) {
      lightboxCounterPill.textContent = `${badge ? badge + ' · ' : ''}${currentGalleryIndex + 1} / ${visibleGalleryItems.length}`;
    }

    if (lightboxCaption) {
      lightboxCaption.textContent = '';
      const strong = document.createElement('strong');
      strong.textContent = title;
      const span = document.createElement('span');
      span.textContent = desc ? ` — ${desc}` : '';
      lightboxCaption.appendChild(strong);
      lightboxCaption.appendChild(span);
    }
  }

  /**
   * FAQ Accordion
   */
  function setupFaqAccordion() {
    faqItems.forEach((item) => {
      const question = item.querySelector('.faq-question');
      if (!question) return;

      question.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        faqItems.forEach((other) => {
          if (other !== item) other.classList.remove('open');
        });
        item.classList.toggle('open', !isOpen);
      });
    });
  }

  /**
   * Copy SHA-256 Checksum with clipboard API + fallback for local file:// viewing
   */
  function setupCopyHash() {
    if (!copyHashBtn) return;

    const showCopiedState = () => {
      const originalHtml = copyHashBtn.innerHTML;
      copyHashBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>¡Copiado!</span>
      `;
      copyHashBtn.style.background = 'var(--accent-primary)';
      copyHashBtn.style.color = '#121212';

      setTimeout(() => {
        copyHashBtn.innerHTML = originalHtml;
        copyHashBtn.style.background = '';
        copyHashBtn.style.color = '';
      }, 2200);
    };

    copyHashBtn.addEventListener('click', () => {
      const hashCode = document.getElementById('sha256Code')?.textContent?.trim() || '';
      if (!hashCode) return;

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(hashCode).then(showCopiedState).catch(() => fallbackCopy(hashCode));
      } else {
        fallbackCopy(hashCode);
      }
    });

    function fallbackCopy(text) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showCopiedState();
      } catch (err) {
        console.warn('No se pudo copiar:', err);
      }
      document.body.removeChild(textarea);
    }
  }

  /**
   * Smooth back-to-top button
   */
  function setupBackToTop() {
    if (!backToTopBtn) return;
    backToTopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /**
   * ScrollSpy keeping exact section links highlighted
   */
  function setupScrollSpy() {
    const sections = document.querySelectorAll('section[id]');
    const navAnchors = document.querySelectorAll('.nav-link');
    if (!sections.length || !navAnchors.length) return;

    const updateActive = () => {
      const scrollY = window.pageYOffset + 140;
      let activeId = 'inicio';

      sections.forEach((sec) => {
        const top = sec.offsetTop;
        const height = sec.offsetHeight;
        if (scrollY >= top && scrollY < top + height) {
          activeId = sec.getAttribute('id') || activeId;
        }
      });

      // Keep #descargar active when scrolled down into FAQ
      if (activeId === 'faq') activeId = 'descargar';

      navAnchors.forEach((link) => {
        const href = link.getAttribute('href');
        link.classList.toggle('active', href === `#${activeId}`);
      });
    };

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  /**
   * Fluid IntersectionObserver reveal for cards & spotlights
   */
  function setupScrollReveal() {
    const targets = document.querySelectorAll(
      '.feature-card, .spotlight-container, .gallery-card, .formats-card, .specs-table-card, .download-master-card, .faq-item'
    );

    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    targets.forEach((el, idx) => {
      el.classList.add('reveal-item');
      el.style.transitionDelay = `${(idx % 4) * 55}ms`;
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

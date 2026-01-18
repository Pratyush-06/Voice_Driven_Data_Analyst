// Initialize Lenis smooth scrolling
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  gestureOrientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 2,
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Smooth scroll to section (using Lenis)
function scrollToSection(sectionId) {
  const section = document.getElementById(sectionId);
  if (section) {
    lenis.scrollTo(section, { offset: 0, duration: 1.2 });
  }
}

// Navigation scroll effect
let lastScroll = 0;
const nav = document.querySelector('.nav');

window.addEventListener('scroll', () => {
  const currentScroll = window.pageYOffset;

  if (currentScroll > 100) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }

  lastScroll = currentScroll;
});

// Mobile navigation toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle) {
  navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    navToggle.classList.toggle('active');
  });
}

// Intersection Observer for animations on scroll
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

// Observe all animated elements
document.addEventListener('DOMContentLoaded', async () => {
  // Load saved language or default to English
  const savedLang = localStorage.getItem('preferredLanguage') || 'en';
  await i18n.loadLanguage(savedLang);

  // Update button to show current language
  const langIndex = languages.findIndex(l => l.code === savedLang);
  if (langIndex !== -1) {
    currentLangIndex = langIndex;
    document.getElementById('currentLang').textContent = languages[langIndex].short;
  }

  const animatedElements = document.querySelectorAll('.feature-card, .step, .benefit-item');
  animatedElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
});

// Add smooth scroll to all anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href !== '#' && href.length > 1) {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
});

// Language switcher for landing page
const languageBtn = document.getElementById('languageBtn');
const languages = [
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'es', name: 'Español', short: 'ES' },
  { code: 'fr', name: 'Français', short: 'FR' },
  { code: 'de', name: 'Deutsch', short: 'DE' },
  { code: 'it', name: 'Italiano', short: 'IT' },
  { code: 'ja', name: '日本語', short: 'JA' },
  { code: 'hi', name: 'हिन्दी', short: 'HI' }
];

let currentLangIndex = 0;

if (languageBtn) {
  languageBtn.addEventListener('click', async () => {
    // Cycle to next language
    currentLangIndex = (currentLangIndex + 1) % languages.length;
    const newLang = languages[currentLangIndex];

    // Update button text
    document.getElementById('currentLang').textContent = newLang.short;

    // Load new language
    await i18n.loadLanguage(newLang.code);

    console.log(`Language switched to: ${newLang.name}`);
  });
}
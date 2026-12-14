<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

defineProps<{ currentPath: string }>();

const links = [
  { href: '/', label: 'Overview' },
  { href: '/primer/', label: 'Primer' },
  { href: '/spec/', label: 'Specification' },
  { href: '/crystals/', label: 'Crystals' },
  { href: '/models/', label: 'Models' },
  { href: '/about/', label: 'About' },
];

const open = defineModel<boolean>('open', { default: false });
const theme = ref<'light' | 'dark'>('light');

function applyTheme(next: 'light' | 'dark') {
  theme.value = next;
  document.documentElement.setAttribute('data-theme', next);
  document.documentElement.style.colorScheme = next;
}

function toggleTheme() {
  const next = theme.value === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem('secryst-theme', next);
  } catch {
    // localStorage may be unavailable in restricted contexts.
  }
}

let mediaQuery: MediaQueryList | null = null;
function handleMediaChange(event: MediaQueryListEvent) {
  try {
    const stored = localStorage.getItem('secryst-theme');
    if (stored === 'light' || stored === 'dark') return;
  } catch {
    // Ignore storage errors.
  }
  applyTheme(event.matches ? 'dark' : 'light');
}

onMounted(() => {
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'dark' || current === 'light') {
    theme.value = current;
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    theme.value = 'dark';
  }
  if (window.matchMedia) {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', handleMediaChange);
  }
});

onUnmounted(() => {
  mediaQuery?.removeEventListener('change', handleMediaChange);
});
</script>

<template>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="/" aria-label="secryst home">
        <span class="brand-gem" aria-hidden="true"></span>secryst
      </a>
      <nav class="nav" aria-label="Primary">
        <a
          v-for="l in links"
          :key="l.href"
          :href="l.href"
          :class="{ 'is-active': currentPath === l.href }"
        >{{ l.label }}</a>
      </nav>
      <div class="topbar-controls">
        <button
          id="theme-toggle"
          class="theme-toggle"
          type="button"
          :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :title="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :aria-pressed="theme === 'dark'"
          @click="toggleTheme"
        >
          <svg v-if="theme === 'dark'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </button>
        <button
          class="menu-toggle"
          type="button"
          :aria-expanded="open"
          aria-controls="site-nav"
          @click="open = !open"
        >
          <span class="visually-hidden">Menu</span>
          <span class="menu-bar" :class="{ 'menu-open-a': open }"></span>
          <span class="menu-bar" :class="{ 'menu-open-b': open }"></span>
        </button>
      </div>
    </div>
    <nav id="site-nav" class="nav-drawer" :class="{ 'is-open': open }" aria-label="Mobile">
      <a
        v-for="l in links"
        :key="l.href"
        :href="l.href"
        :class="{ 'is-active': currentPath === l.href }"
        @click="open = false"
      >{{ l.label }}</a>
    </nav>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--topbar-bg, rgba(250, 251, 252, 0.92));
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--color-line);
}
.topbar-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 2.25rem;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.15rem;
  letter-spacing: -0.01em;
  color: var(--color-ink);
}
.brand:hover { text-decoration: none; }
.brand-gem {
  width: 18px;
  height: 18px;
  background: var(--spectral);
  clip-path: polygon(50% 0, 100% 38%, 50% 100%, 0 38%);
}
.nav {
  display: flex;
  gap: 1.4rem;
  margin-left: auto;
  font-size: 0.9rem;
  font-weight: 500;
}
.nav a {
  color: var(--color-slate);
  padding: 0.3rem 0;
  border-bottom: 2px solid transparent;
}
.nav a:hover { color: var(--color-ink); text-decoration: none; }
.nav a.is-active {
  color: var(--color-ink);
  border-bottom-color: var(--color-violet);
}
.topbar-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--color-slate);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  width: 34px;
  height: 34px;
  padding: 0;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.theme-toggle:hover {
  color: var(--color-ink);
  border-color: var(--color-ink);
}
.theme-toggle:focus-visible { outline: 2px solid var(--color-violet); outline-offset: 2px; }
.menu-toggle {
  display: none;
  background: transparent;
  border: 1px solid var(--color-line);
  border-radius: 6px;
  width: 38px;
  height: 34px;
  padding: 0;
  cursor: pointer;
  position: relative;
}
.menu-toggle:focus-visible { outline: 2px solid var(--color-violet); outline-offset: 2px; }
.menu-bar {
  position: absolute;
  left: 9px;
  right: 9px;
  height: 1.5px;
  background: var(--color-ink);
  transition: transform 0.2s ease, top 0.2s ease;
}
.menu-bar:nth-child(2) { top: 13px; }
.menu-bar:nth-child(3) { top: 19px; }
.menu-open-a { top: 16px; transform: rotate(45deg); }
.menu-open-b { top: 16px; transform: rotate(-45deg); }
.nav-drawer {
  display: none;
  flex-direction: column;
  padding: 0.25rem 1.5rem 1rem;
  border-top: 1px solid var(--color-line);
  background: var(--color-paper);
}
.nav-drawer a {
  padding: 0.7rem 0.25rem;
  color: var(--color-slate);
  border-bottom: 1px solid var(--color-line);
  font-weight: 500;
}
.nav-drawer a.is-active { color: var(--color-violet); }
.nav-drawer.is-open { display: flex; }
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
@media (max-width: 760px) {
  .nav { display: none; }
  .topbar-controls { margin-left: auto; }
  .menu-toggle { display: block; }
  .topbar-inner { gap: 1rem; }
}
</style>

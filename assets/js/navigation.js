const navToggle = document.querySelector('.nav-toggle');
const narrowNav = window.matchMedia('(max-width: 48rem)');

function setMenu(open) {
  navToggle.setAttribute('aria-expanded', String(open));
}

function updateNavLayout() {
  navToggle.hidden = !narrowNav.matches;
  setMenu(false);
}

navToggle.addEventListener('click', () => {
  setMenu(navToggle.getAttribute('aria-expanded') === 'false');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    navToggle.focus();
  }
});

narrowNav.addEventListener('change', updateNavLayout);
updateNavLayout();

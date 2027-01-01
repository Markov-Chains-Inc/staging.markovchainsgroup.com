(() => {
  const toggle = document.querySelector('.toggle');
  const mast = document.querySelector('.mast');
  function menu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstElementChild.textContent = open ? 'Close' : 'Menu';
  }
  toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!mast.contains(event.target) || event.target.closest('a')) menu(false);
  });
  mast.addEventListener('focusout', event => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) menu(false);
  });
  matchMedia('(max-width:760px)').addEventListener('change', () => menu(false));
  document.documentElement.classList.add('js');
})();

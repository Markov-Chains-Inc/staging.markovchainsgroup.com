(() => {
  const menu = document.querySelector('.menu');
  const mast = document.querySelector('.mast');
  const close = () => menu.setAttribute('aria-expanded', 'false');
  menu.hidden = false;
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  mast.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      close();
      menu.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!mast.contains(e.target) || e.target.closest('a')) close();
  });
  mast.addEventListener('focusout', e => {
    if (e.relatedTarget && !mast.contains(e.relatedTarget)) close();
  });
  matchMedia('(max-width: 800px)').addEventListener('change', close);

  // The three plain project links become preview selectors when scripting is available.
  const list = document.querySelector('.select-list');
  if (list) {
    const previews = [...document.querySelectorAll('.preview')];
    const buttons = [...list.children].map((link, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = link.className;
      button.setAttribute('aria-controls', previews[i].id);
      button.append(...link.childNodes);
      link.replaceWith(button);
      button.addEventListener('click', () => show(i));
      button.addEventListener('keydown', e => {
        const move = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key];
        if (!move) return;
        e.preventDefault();
        const next = (i + move + previews.length) % previews.length;
        buttons[next].focus();
        show(next);
      });
      return button;
    });
    function show(index) {
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        previews[i].hidden = index !== i;
      });
    }
    show(0);
  }
})();

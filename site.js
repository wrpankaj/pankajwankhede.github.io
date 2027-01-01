(() => {
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open'); menu.setAttribute('aria-expanded','false');
    }));
    document.addEventListener('keydown', e => {if(e.key === 'Escape'){nav.classList.remove('open'); menu.setAttribute('aria-expanded','false');}});
  }
  const search = document.querySelector('[data-search]');
  const select = document.querySelector('[data-filter]');
  const items = [...document.querySelectorAll('[data-item]')];
  if (search && items.length) {
    const filter = () => {
      const q = search.value.trim().toLowerCase();
      const cat = select ? select.value : '';
      let count = 0;
      items.forEach(item => {
        const ok = item.textContent.toLowerCase().includes(q) && (!cat || item.dataset.category === cat);
        item.hidden = !ok;
        if(ok) count++;
      });
      const result = document.querySelector('[data-count]');
      if (result) result.textContent = count + (count === 1 ? ' result' : ' results');
      const empty = document.querySelector('[data-empty]');
      if (empty) empty.style.display = count ? 'none' : 'block';
    };
    search.addEventListener('input',filter); if(select)select.addEventListener('change',filter); filter();
  }
  document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
})();

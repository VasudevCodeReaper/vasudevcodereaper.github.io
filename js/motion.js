// The page's movement: smooth scrolling, stacked panels, headings that rise, the menu and the last star.
{
  const { $, calm, clamp, smooth } = site, root = document.documentElement, all = q => [...document.querySelectorAll(q)];
  const panels = all('.panel'); panels.forEach((p, i) => p.style.setProperty('--i', i));

  // ---- the menu: which part of the page is on screen, and my name once the opening has gone
  const links = all('.bar nav a'), parts = links.map(a => $(a.hash.slice(1))), end = $('contact');
  const where = () => {
    const line = innerHeight * .45, bottom = scrollY + innerHeight > root.scrollHeight - 60; let now = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < line) now = i; }); if (bottom) now = parts.length - 1;
    links.forEach((a, i) => { if (i === now) { if (!a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); } else a.removeAttribute('aria-current'); });
    root.classList.toggle('past', now >= 0);
  };
  let due = false; const soon = () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; where(); }); } };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); where();

  // ---- the last star, rising at the end of the page
  {
    const sun = new Sun($('star2'), $('sun2')), sky = $('star2').parentElement;
    const frame = (now, passed) => {
      const w = sky.clientWidth, h = sky.clientHeight, box = sky.getBoundingClientRect(), up = calm ? 1 : smooth(0, 1, clamp((innerHeight - box.top) / Math.min(h, innerHeight * 1.1)));
      const r = Math.max(w * .46, 300), y = h + r * (.46 - .2 * up + (1 - up) * .5); sun.draw(calm ? 30000 : now, passed, { w, h, x: w * .5, y, r, lit: .25 + .75 * up, driftX: 30, driftY: -40 });
    };
    if (calm) { const once = () => frame(0, 0); new ResizeObserver(once).observe(sky); sun.picture.addEventListener('load', once); } else site.loop(sky, frame);
  }

  // ---- keyboard: moving to something in a panel that another one covers brings that panel back
  const go = (y, how) => window.lenis ? window.lenis.scrollTo(y, how || { duration: .8 }) : scrollTo({ top: y });
  panels.forEach((p, i) => p.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible') || getComputedStyle(p).position !== 'sticky') return; const next = panels[i + 1];
    if (next && next.getBoundingClientRect().top < p.getBoundingClientRect().bottom - 30) { let y = p.parentElement.getBoundingClientRect().top + scrollY; for (let k = 0; k < i; k++) y += panels[k].offsetHeight + parseFloat(getComputedStyle(panels[k + 1]).marginTop); go(y - parseFloat(getComputedStyle(p).top) + 4); }
  }));

  // ---- pictures that open large
  const box = document.createElement('dialog'), large = document.createElement('img'), shut = document.createElement('button'); shut.type = 'button'; shut.className = 'btn'; shut.textContent = 'Close'; box.append(large, shut); document.body.append(box);
  shut.addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
  for (const b of all('[data-zoom]')) b.addEventListener('click', () => { large.src = b.dataset.zoom; large.alt = b.dataset.alt; box.showModal(); });

  if (!calm && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    // smooth scrolling for mice and trackpads; touch screens keep their own
    if (window.Lenis && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const lenis = window.lenis = new Lenis({ lerp: .115, wheelMultiplier: 1 });
      lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      for (const a of all('a[href^="#"]')) a.addEventListener('click', e => { const to = $(a.hash.slice(1)); if (!to || e.metaKey || e.ctrlKey) return; e.preventDefault(); lenis.scrollTo(a.hash === '#top' ? 0 : to, { duration: 1.5, easing: u => u < .5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2, onComplete: () => { if (a.classList.contains('skip')) { to.tabIndex = -1; to.focus({ preventScroll: true }); } } }); try { history.replaceState(null, '', a.hash); } catch { /* not allowed inside some viewers */ } });
      box.addEventListener('close', () => lenis.start()); for (const b of all('[data-zoom]')) b.addEventListener('click', () => lenis.stop());
    }

    // headings: letters rise out of their line
    if (window.SplitText) {
      gsap.registerPlugin(SplitText);
      document.fonts.ready.then(() => { for (const h of all('h2, .panel h3')) SplitText.create(h, { type: 'lines, chars', mask: 'lines', linesClass: 'l', autoSplit: true, onSplit: s => gsap.from(s.chars, { yPercent: 112, rotate: 5, duration: 1.05, ease: 'power4.out', stagger: { each: .022 }, scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) }); });
    }

    const mm = gsap.matchMedia();
    // stacked panels: the one below shrinks back and darkens as the next slides over it (the same condition is in css/site.css)
    const pinned = '(min-width: 1000px) and (min-height: 600px), (min-width: 1240px) and (min-height: 540px)';
    mm.add(pinned, () => {
      panels.forEach((p, i) => {
        const next = panels[i + 1], card = p.firstElementChild, shade = p.querySelector('.shade');
        if (next) gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 130px', scrub: true } }).fromTo(card, { scale: 1 }, { scale: .925 + i * .012 }, 0).fromTo(shade, { opacity: 0 }, { opacity: .62 }, 0);
        gsap.from(p.querySelector('.vis'), { y: 110, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'top 20%', scrub: true } });
      });
      const page = $('cbPage'), view = page.parentElement; gsap.fromTo(page, { y: 0 }, { y: () => view.clientHeight - page.clientHeight, ease: 'none', scrollTrigger: { trigger: $('p-claim'), start: 'top 30%', endTrigger: $('p-exo'), end: 'top 40%', scrub: .6, invalidateOnRefresh: true } });
      const small = $('cbPhoneImg'), hole = small.parentElement; gsap.fromTo(small, { y: 0 }, { y: () => hole.clientHeight - small.clientHeight, ease: 'none', scrollTrigger: { trigger: $('p-claim'), start: 'top 20%', endTrigger: $('p-exo'), end: 'top 30%', scrub: .6, invalidateOnRefresh: true } });
    });
    mm.add('not all and ' + pinned.replace(', ', ', not all and '), () => { if (matchMedia(pinned).matches) return; for (const [img, m] of [[$('cbPage'), 1], [$('cbPhoneImg'), 1]]) gsap.fromTo(img, { y: 0 }, { y: () => (img.parentElement.clientHeight - img.clientHeight) * m, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top 75%', end: 'bottom 12%', scrub: .5, invalidateOnRefresh: true } }); });

    // project pictures open up as they arrive, and drift a little inside their frames
    for (const pic of all('.card .pic')) {
      gsap.from(pic, { clipPath: 'inset(14% 9% 14% 9% round 60px)', y: 70, ease: 'none', scrollTrigger: { trigger: pic, start: 'top 100%', end: 'top 52%', scrub: .4 } });
      const img = pic.querySelector('img'); if (img) gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: pic, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    for (const row of all('.rows li')) gsap.from(row.children, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', stagger: .07, scrollTrigger: { trigger: row, start: 'top 92%', once: true } });
    gsap.from('.split p', { scaleX: 0, transformOrigin: '0 0', duration: 1.1, ease: 'power3.inOut', stagger: .12, scrollTrigger: { trigger: '#split', start: 'top 92%', once: true } });
    gsap.from('.links li', { y: 90, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .09, scrollTrigger: { trigger: '.links', start: 'top 94%', once: true } });
    addEventListener('load', () => ScrollTrigger.refresh());
  }
}

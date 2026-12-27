import { gsap, ScrollTrigger, calmo, lenis } from './rolagem.js';
import { criarNavalha } from './navalha.js';
import './agenda.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add(calmo ? 'calmo' : 'vivo');

/* Abertura: a navalha abre, corta a tela e revela o salão */
let nav = null, prog = 0;
const iniciar = () => {
  try { nav = criarNavalha($('#navalha')); } catch (e) { console.warn('Sem WebGL, seguindo sem o 3D.', e); return; }
  const ini = performance.now(); let visivel = true, feito = false;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe($('.palco'));
  const quadro = () => {
    if (!visivel || prog > .72) return;
    const t = (performance.now() - ini) / 1000, e = calmo ? 1 : 1 - Math.pow(1 - Math.min(1, t / 1.8), 4);
    if (calmo && feito) return;
    nav.desenhar(calmo ? 0 : prog, calmo ? 0 : t, e); feito = true;
  };
  gsap.ticker.add(quadro);
  addEventListener('resize', () => { nav.medir(); feito = false; });
};
(document.fonts?.load ? Promise.race([document.fonts.load('90px Anton'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(iniciar, iniciar);

if (!calmo) {
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.palco', start: 'top top', end: 'bottom bottom', scrub: .4, onUpdate: s => { prog = s.progress; } } });
  gsap.ticker.add(() => { prog = tl.progress(); });
  tl.to('.capa .extra', { autoAlpha: 0, duration: .14 }, .02)
    .to('.capa h1, .capa .h1', { scale: innerWidth > 800 ? 1.1 : 1, duration: .5 }, 0)
    .fromTo('.risco', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .14, ease: 'power1.in' }, .46)
    .set('.capa.cima', { clipPath: 'polygon(0% 0%,100% 0%,100% 38%,0% 62%)' }, .6)
    .to('.risco', { autoAlpha: 0, duration: .06 }, .66)
    .to('.capa.cima', { yPercent: -75, xPercent: -6, rotation: -5, duration: .3, ease: 'power2.in' }, .62)
    .to('.capa.baixo', { yPercent: 75, xPercent: 6, rotation: -5, duration: .3, ease: 'power2.in' }, .62)
    .set('.capa', { visibility: 'hidden' }, .925)
    .fromTo('.salao img', { scale: 1.45 }, { scale: 1.02, duration: .42, ease: 'power2.out' }, .58)
    .fromTo('.salao div', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .12, ease: 'power2.out' }, .82)
    .to({}, { duration: .06 }, .94);

  /* Ritual: rolagem horizontal com paralaxe nas fotos */
  gsap.matchMedia().add('(min-width: 801px)', () => {
    const trilho = $('.trilho'), dist = () => trilho.scrollWidth - innerWidth;
    const ajusta = () => { $('.ritual').style.height = dist() + innerHeight + 'px'; };
    ajusta(); ScrollTrigger.addEventListener('refreshInit', ajusta);
    const anda = gsap.to(trilho, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.ritual', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true } });
    $$('.trilho figure img').forEach(i => gsap.fromTo(i, { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: i.parentNode, containerAnimation: anda, start: 'left right', end: 'right left', scrub: true } }));
    return () => { ScrollTrigger.removeEventListener('refreshInit', ajusta); $('.ritual').style.height = ''; };
  });

  /* Entradas */
  $$('.sobe').forEach(e => gsap.from(e, { yPercent: 40, autoAlpha: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: e, start: 'top 92%' } }));
  gsap.from('#team article', { clipPath: 'inset(100% 0 0 0)', duration: 1.3, stagger: .15, ease: 'power4.inOut', scrollTrigger: { trigger: '#team', start: 'top 80%' } });
  gsap.fromTo('.visita > img', { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.visita', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.gigante', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* Serviços: a foto troca com um corte diagonal */
const fotos = $$('.vitrine img'), itens = $$('.lista li'); let z = 1, atual = 0;
const mostra = i => {
  if (i === atual) return; atual = i;
  itens.forEach((e, k) => e.classList.toggle('on', k === i));
  const f = fotos[i]; f.style.zIndex = ++z;
  if (!calmo) gsap.fromTo(f, { clipPath: 'polygon(0% 100%,100% 135%,100% 135%,0% 100%)', scale: 1.15 }, { clipPath: 'polygon(0% -35%,100% 0%,100% 135%,0% 100%)', scale: 1, duration: .9, ease: 'power3.out', overwrite: true });
};
itens.forEach((e, i) => {
  e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') mostra(i); });
  e.addEventListener('focusin', () => mostra(i));
  if (matchMedia('(hover: none)').matches) ScrollTrigger.create({ trigger: e, start: 'top 68%', end: 'bottom 68%', onToggle: s => s.isActive && mostra(i) });
});

let alt = 0, espera;
// Recalcular no meio de uma rolagem animada a interromperia; espera ela terminar.
const atualizar = () => { if (lenis?.isScrolling) espera = setTimeout(atualizar, 200); else ScrollTrigger.refresh(); };
ScrollTrigger.create({ trigger: '#ritual', start: 'top 80', end: 1e7, toggleClass: { targets: '.topo', className: 'cheio' } });
new ResizeObserver(() => { const h = $('main').offsetHeight; if (h !== alt) { alt = h; clearTimeout(espera); espera = setTimeout(atualizar, 200); } }).observe($('main'));
const inclina = () => { const w = innerWidth, h = $('.tela').clientHeight, d = Math.hypot(w, .24 * h); $('.risco').style.cssText += `;width:${d}px;transform:translate(-50%,-50%) rotate(${-Math.atan2(.24 * h, w)}rad)`; };
inclina(); addEventListener('resize', inclina);

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lenis = calmo ? null : new Lenis({ lerp: .1 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
export const irPara = alvo => {
  const el = document.querySelector(alvo);
  if (!el) return;
  if (lenis) lenis.scrollTo(alvo === '#inicio' ? 0 : el, { duration: 1.6, force: true });
  else el.scrollIntoView();
};
// Salto direto: usado quando a página muda de altura (confirmar ou cancelar).
export const pularPara = alvo => { lenis?.stop(); document.querySelector(alvo).scrollIntoView(); lenis?.start(); };
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); irPara(a.getAttribute('href')); }));
export { gsap, ScrollTrigger };

import { irPara, pularPara } from './rolagem.js';

const $ = id => document.getElementById(id);
const KEY = 'nonato-agendamento';
const SERVICOS = [
  { id: 'corte', nome: 'Corte', min: 45, preco: 50 },
  { id: 'barba', nome: 'Barba com toalha quente', min: 30, preco: 40 },
  { id: 'infantil', nome: 'Corte infantil', min: 45, preco: 45 },
  { id: 'sobrancelha', nome: 'Sobrancelha', min: 15, preco: 20 },
  { id: 'hidratacao', nome: 'Hidratação', min: 30, preco: 35 },
  { id: 'pigmentacao', nome: 'Pigmentação de barba', min: 30, preco: 45 },
];
const EQUIPE = [
  { nome: 'Nonato', txt: 'Fundador da casa. Tesoura, navalha e corte clássico.', foto: 'nonato' },
  { nome: 'Davi', txt: 'Degradê, risco e acabamento na máquina.', foto: 'davi' },
  { nome: 'Rafa', txt: 'Barba desenhada, pigmentação e cabelo comprido.', foto: 'rafa' },
];
// Minutos desde a meia-noite, de domingo a sábado. null = fechado.
const HORAS = [null, null, [540, 1200], [540, 1200], [540, 1200], [540, 1200], [480, 1080]];
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const hora = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const data = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const dia = s => data(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const dur = m => m < 60 ? m + ' min' : (m / 60 | 0) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
const agora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

const ler = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const gravar = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };
let salvo = ler();

// Agenda de demonstração: horários ocupados fixos por barbeiro e dia.
const ocupado = (quem, d, m) => {
  let h = 7;
  for (const c of quem + d + (m / 60 | 0)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h ^ h >>> 7) % 10 < 3;
};
const livre = (quem, d, ini, min) => {
  for (let m = ini; m < ini + min; m += 15) if (ocupado(quem, d, m)) return false;
  return true;
};

const st = { svc: ['corte'], quem: 'Qualquer um', dia: '', hora: null };
const total = () => {
  const s = SERVICOS.filter(x => st.svc.includes(x.id));
  const combo = st.svc.includes('corte') && st.svc.includes('barba');
  return { s, min: s.reduce((a, x) => a + x.min, 0), preco: s.reduce((a, x) => a + x.preco, 0) - (combo ? 10 : 0) };
};
const vagas = d => {
  const { min } = total(), [abre, fecha] = HORAS[data(d).getDay()], out = [];
  const nomes = st.quem === 'Qualquer um' ? EQUIPE.map(e => e.nome) : [st.quem];
  for (let m = abre; min && m + min <= fecha; m += 30) {
    if (d === iso(new Date()) && m <= agora()) continue;
    const quem = nomes.find(n => livre(n, d, m, min));
    if (quem) out.push({ m, quem });
  }
  return out;
};

const dias = [];
for (let i = 0, d = new Date(); dias.length < 10; i++) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i), h = HORAS[x.getDay()];
  if (h && (i || agora() < h[1] - 60)) dias.push(iso(x));
}
st.dia = dias[0];

const op = (tipo, nome, valor, on, html) => `<label><input type="${tipo}" name="${nome}" value="${valor}" ${on ? 'checked' : ''}>${html}</label>`;
$('svc').innerHTML = SERVICOS.map(s => op('checkbox', 'svc', s.id, st.svc.includes(s.id), `<b>${s.nome}</b><i>R$ ${s.preco}</i><span>${dur(s.min)}</span>`)).join('');
$('who').innerHTML = ['Qualquer um', ...EQUIPE.map(e => e.nome)].map(n => op('radio', 'quem', n, n === st.quem, n)).join('');
$('days').innerHTML = dias.map(d => op('radio', 'dia', d, d === st.dia, `<span>${DIAS[data(d).getDay()].slice(0, 3)}</span><b>${data(d).getDate()}</b><span>${data(d).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>`)).join('');

const resumo = () => {
  const t = total(), v = vagas(st.dia).find(x => x.m === st.hora);
  const linhas = [['Serviço', t.s.map(x => x.nome).join(' + ') || 'Escolha um serviço'], ['Barbeiro', v ? v.quem : st.quem], ['Dia', dia(st.dia)], ['Horário', v ? hora(v.m) : 'Escolha um horário'], ['Duração', dur(t.min)]];
  $('sum').innerHTML = linhas.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('') + `<div class="tot"><dt>Total</dt><dd>R$ ${t.preco}</dd></div>`;
};
const horarios = () => {
  const v = vagas(st.dia);
  if (!v.some(x => x.m === st.hora)) st.hora = null;
  $('slots').innerHTML = v.map(x => op('radio', 'hora', x.m, x.m === st.hora, hora(x.m))).join('')
    || `<p>${st.svc.length ? 'Sem horário livre para esse tempo de serviço. Tente outro dia ou outro barbeiro.' : 'Escolha um serviço para ver os horários.'}</p>`;
  resumo();
};

$('form').addEventListener('change', e => {
  const { name, value } = e.target;
  if (!name) return;
  $('err').textContent = '';
  if (name === 'svc') st.svc = [...document.querySelectorAll('[name=svc]:checked')].map(x => x.value);
  else st[name] = name === 'hora' ? +value : value;
  name === 'hora' ? resumo() : horarios();
});
$('fone').addEventListener('input', e => {
  const n = e.target.value.replace(/\D/g, '').slice(0, 11);
  e.target.value = n.length < 3 ? n : `(${n.slice(0, 2)}) ` + (n.length < 8 ? n.slice(2) : n.slice(2, -4) + '-' + n.slice(-4));
});

const comprovante = () => {
  $('form').hidden = !!salvo; $('ok').hidden = !salvo;
  if (!salvo) return;
  $('ok').innerHTML = `<strong>${hora(salvo.hora)}</strong><div><h3></h3><p></p></div><button class="btn" type="button">Cancelar horário</button>`;
  $('ok').querySelector('h3').textContent = `Tudo certo, ${salvo.nome.split(' ')[0]}!`;
  $('ok').querySelector('p').textContent = `${salvo.svc} com ${salvo.quem}, ${dia(salvo.dia)}. Total de R$ ${salvo.preco}, pago na barbearia.`;
  $('ok').querySelector('button').onclick = () => { salvo = null; gravar(null); comprovante(); horarios(); pularPara('#agendar'); };
};
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const nome = $('nome').value.trim(), v = vagas(st.dia).find(x => x.m === st.hora), t = total();
  const erro = !t.s.length ? 'Escolha pelo menos um serviço.' : !v ? 'Escolha um horário.' : !nome ? 'Escreva seu nome.' : $('fone').value.replace(/\D/g, '').length < 10 ? 'Confira o WhatsApp, com DDD.' : '';
  $('err').textContent = erro;
  if (erro) { if (v && t.s.length) $(nome ? 'fone' : 'nome').focus(); return; }
  salvo = { nome, svc: t.s.map(x => x.nome).join(' + '), quem: v.quem, dia: st.dia, hora: v.m, preco: t.preco };
  gravar(salvo); comprovante();
  pularPara('#agendar'); $('ok').focus({ preventScroll: true });
});

$('team').innerHTML = EQUIPE.map(e => `<article><img src="img/${e.foto}.webp" alt="" loading="lazy"><div><h3>${e.nome}</h3><p>${e.txt}</p><button type="button" data-n="${e.nome}">Agendar com ${e.nome}</button></div></article>`).join('');
$('team').addEventListener('click', e => {
  const n = e.target.dataset.n;
  if (!n) return;
  if (!salvo) { document.querySelector(`[name=quem][value="${n}"]`).checked = true; st.quem = n; horarios(); }
  irPara('#agendar');
});

const hoje = new Date().getDay();
$('hours').tBodies[0].innerHTML = [2, 3, 4, 5, 6, 0, 1].map(i => `<tr class="${i === hoje ? 'now' : ''}"><td>${DIAS[i]}${i === hoje ? ' (hoje)' : ''}</td><td>${HORAS[i] ? HORAS[i].map(hora).join(' às ') : 'Fechado'}</td></tr>`).join('');

if (salvo && salvo.dia < iso(new Date())) { salvo = null; gravar(null); }
comprovante(); horarios();

// Botões da lista de serviços: marcam o serviço e levam à agenda.
document.querySelectorAll('[data-svc]').forEach(b => b.addEventListener('click', () => {
  if (!salvo) {
    st.svc = [b.dataset.svc];
    document.querySelectorAll('[name=svc]').forEach(x => { x.checked = x.value === b.dataset.svc; });
    horarios();
  }
  irPara('#agendar');
}));

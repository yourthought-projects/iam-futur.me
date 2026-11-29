import {
  $, esc, uid, nz, ic, pad, key, wd, today, fmt, DN, MON3, DNL,
  S, isAlive, displayName, getSyncStatus, uLbl, toU, nav, draft, ui, routinesOn, eatenOf, calcNeeds, imc, pr, mp
} from './state.js';
import { MUSCLES, EXL, getExMeta, MM_ASSETS } from './catalog.js';
import {
  PT_BADGES, evalPartnerStats, getSetState, getPRMap, getDailyStats, getNutritionStats, getMuscleLoad
} from './analytics.js';

export const aiRoutineIcon = () => `<svg width="26" height="26" viewBox="0 0 120 120" aria-hidden="true"><rect x="3" y="3" width="114" height="114" rx="28" fill="#101828" stroke="#B8F05A" stroke-opacity=".55" stroke-width="4"/><path d="M40 46V35a16 16 0 0 1 32 0v11" fill="none" stroke="#B8F05A" stroke-width="9" stroke-linecap="round"/><circle cx="56" cy="73" r="27" fill="#B8F05A"/><path d="M40 69a18 18 0 0 1 11-13" fill="none" stroke="#101828" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/><path d="M92 17l4.2 10.8L107 32l-10.8 4.2L92 47l-4.2-10.8L77 32l10.8-4.2Z" fill="#F4F1EA"/><path d="M100 50l2.4 5.6L108 58l-5.6 2.4L100 66l-2.4-5.6L92 58l5.6-2.4Z" fill="#B8F05A"/></svg>`;
export const aiNutIcon = () => `<svg width="26" height="26" viewBox="0 0 120 120" aria-hidden="true"><rect x="3" y="3" width="114" height="114" rx="28" fill="#101828" stroke="#B8F05A" stroke-opacity=".55" stroke-width="4"/><path d="M56 42c-16-6-35 2-35 24 0 21 15 36 30 36 3.5 0 4.5-2 5-2s1.5 2 5 2c15 0 30-15 30-36 0-22-19-30-35-24z" fill="#B8F05A"/><path d="M56 41V27" stroke="#B8F05A" stroke-width="7" stroke-linecap="round"/><path d="M55 36c-14 0-21-9-21-19 11 0 21 6 21 19z" fill="#B8F05A"/><path d="M36 69a18 18 0 0 1 8-14" fill="none" stroke="#101828" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/><path d="M92 17l4.2 10.8L107 32l-10.8 4.2L92 47l-4.2-10.8L77 32l10.8-4.2Z" fill="#F4F1EA"/><path d="M100 50l2.4 5.6L108 58l-5.6 2.4L100 66l-2.4-5.6L92 58l5.6-2.4Z" fill="#B8F05A"/></svg>`;
export const fabLogo = () => `<img src="icons/iam-futur-icono-oscuro.svg" alt="" class="fab-ic-idle" aria-hidden="true"><img src="icons/iam-futur-icono-lima.svg" alt="" class="fab-ic-on" aria-hidden="true">`;
export const logo = s => `<svg width="${s}" height="${s}" viewBox="0 0 120 120" role="img" aria-label="iam-futur.me"><rect width="120" height="120" rx="28" fill="#101828" stroke="#B8F05A" stroke-opacity=".35" stroke-width="3"/><rect x="24" y="72" width="16" height="26" rx="8" fill="#B8F05A" opacity=".55"/><rect x="52" y="56" width="16" height="42" rx="8" fill="#B8F05A" opacity=".8"/><rect x="80" y="40" width="16" height="58" rx="8" fill="#B8F05A"/><circle cx="88" cy="24" r="9" fill="#B8F05A"/></svg>`;
const bar = e => `<div class="bar"><i style="width:${Math.min(100, e / S.goal * 100)}%"></i></div><p class="mut">${e} / ${S.goal} kcal</p>`;

export const TABS = [
  ['ej', 'Ejercicios', '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>'],
  ['nut', 'Nutrición', '<path d="M12 7c-2-2-7-1-7 5 0 4 3 8 7 8s7-4 7-8c0-6-5-7-7-5zM12 7c0-2 1-4 3-5"/>'],
  ['hoy', 'Hoy', 'FAB'],
  ['per', 'Personal', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'],
  ['his', 'Progreso', '<path d="M4 19h16M7 15v-4M12 15V7M17 15v-7"/>']
];

export const art = () => {
  const v = '92;54;92', p = '78;40;78';
  const an = (a, x) => `<animate attributeName="${a}" values="${x}" dur="1.8s" repeatCount="indefinite"/>`;
  return `<svg viewBox="0 0 200 140" width="100%" role="img" aria-label="Animación del ejercicio" style="background:var(--bg);border-radius:12px"><g stroke="var(--ink)" stroke-width="5" stroke-linecap="round" fill="none"><circle cx="100" cy="30" r="10"/><path d="M100 42v58M100 100l-15 30M100 100l15 30"/><line x1="100" y1="56" x2="72" y2="92">${an('y2', v)}</line><line x1="100" y1="56" x2="128" y2="92">${an('y2', v)}</line></g><line x1="55" y1="92" x2="145" y2="92" stroke="var(--hi)" stroke-width="5" stroke-linecap="round">${an('y1', v)}${an('y2', v)}</line><g fill="var(--hi)"><rect x="48" y="78" width="7" height="28" rx="3">${an('y', p)}</rect><rect x="145" y="78" width="7" height="28" rx="3">${an('y', p)}</rect></g></svg>`;
};
window.art = art;

export function syncModalLock() {
  document.body.classList.toggle('modal-open', !!$('.ov'));
}

export function closeModals() {
  document.querySelectorAll('.ov').forEach(el => el.remove());
  syncModalLock();
}

export function openSheet(innerHTML, label) {
  if ($('.ov')) $('.ov').remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="ov sheet" data-a="close"><div class="md sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet-grip"></div>${innerHTML}</div></div>`);
}

export function openM(n) {
  const x = getExMeta(n), pr = getPRMap()[nz(n)];
  const mTags = [...(x.m1 || []).map(m => MUSCLES[m] ? MUSCLES[m].n : m), ...(x.m2 || []).map(m => (MUSCLES[m] ? MUSCLES[m].n : m) + ' (sec)')].join(' · ');
  const badges = [x.cat, x.diff, x.bw ? 'Peso corporal' : '', x.uni ? 'Unilateral' : ''].filter(Boolean).join(' · ');
  const imgHTML = x.i
    ? `<img src="${esc(x.i)}" alt="Ejemplo de ${esc(n)}" onerror="this.outerHTML=art()" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px;margin-top:8px;background:var(--bg)">`
    : `<div style="margin-top:8px">${art()}</div>`;
  const stepsHTML = (x.steps && x.steps.length)
    ? `<h3 style="margin:12px 0 4px">Ejecución</h3><ol style="margin:0;padding-left:20px;font-size:14px">${x.steps.map(s => `<li style="margin:4px 0">${esc(s)}</li>`).join('')}</ol>`
    : '';
  const tipsHTML = (x.tips && x.tips.length)
    ? `<h3 style="margin:12px 0 4px">Consejos</h3><ul style="margin:0;padding-left:18px;font-size:13px;color:var(--mut)">${x.tips.map(t => `<li style="margin:4px 0">${esc(t)}</li>`).join('')}</ul>`
    : '';
  if ($('.ov')) $('.ov').remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="ov sheet" data-a="close"><div class="md sheet" role="dialog" aria-modal="true" aria-label="${esc(n)}">
    <div class="sheet-grip"></div>
    <h2 style="margin-bottom:4px">${esc(n)}</h2>
    ${mTags ? `<p class="mut" style="margin:0 0 4px">Músculos: <b>${esc(mTags)}</b></p>` : ''}
    ${badges ? `<p class="mut" style="margin:0 0 6px;font-size:12px;text-transform:capitalize">${esc(badges)}</p>` : ''}
    ${pr ? `<div class="pr-pill">🏆 PR: ${pr.kg} kg × ${pr.reps} (1RM est. ${pr.e1rm} kg)</div>` : ''}
    ${imgHTML}
    <p style="font-size:14px">${esc(x.d)}</p>
    ${stepsHTML}
    ${tipsHTML}
    <button class="btn" style="width:100%;margin-top:14px" data-a="close">Cerrar</button>
  </div></div>`);
}

// --- ASISTENTES IA (ENTRENADOR + NUTRICIONAL CON CONTEXTO DE USUARIO) ---
export function getUserContextSummary() {
  const w = S.w[S.w.length - 1], m = S.m[S.m.length - 1], needs = calcNeeds();
  const prList = Object.values(getPRMap()).slice(0, 5).map(p => `${p.name}: ${p.kg}kg×${p.reps}`).join(', ');
  return {
    name: displayName(),
    sex: S.sex === 'f' ? 'Mujer' : 'Hombre',
    age: S.age || 30,
    weight: w ? w.v + ' kg' : 'No registrado',
    height: S.h ? S.h + ' cm' : 'No registrada',
    waist: m && m.ci !== '–' ? m.ci + ' cm' : 'No registrada',
    goalText: S.meta && S.meta.n ? S.meta.n : 'Recomposición y salud',
    subGoals: (S.meta && S.meta.o || []).map(o => `${o.t} (${o.a}->${o.m} ${o.u})`).join('; ') || 'Ninguno',
    kcalTarget: S.goal,
    macrosTarget: S.macros || { p: 150, c: 220, g: 70 },
    tdee: needs ? needs.tdee + ' kcal' : 'No calculado',
    prs: prList || 'Sin marcas previas'
  };
}

export function buildRoutineAIPrompt(q) {
  const u = getUserContextSummary();
  return `Actúa como entrenador personal experto en hipertrofia y fuerza. Diseña una rutina estructurada en JSON/lista clara para:
- Usuario: ${u.name} (${u.sex}, ${u.age} años, Peso: ${u.weight}, Altura: ${u.height})
- Objetivo principal: ${u.goalText} | Metas específicas: ${u.subGoals}
- Récords actuales (PRs): ${u.prs}
- Cuestionario de esta rutina:
  * Enfoque / Objetivo de la rutina: ${q.focus}
  * Días disponibles por semana: ${q.days} días
  * Nivel de experiencia: ${q.level}
  * Equipo disponible: ${q.equip}
  * Limitaciones o molestias: ${q.injuries || 'Ninguna'}
Reglas: Selecciona ejercicios reales del catálogo estándar en español, indica series x repeticiones y peso inicial sugerido según sus PRs. No divagues.`;
}

export function draftSmartRoutineFromAnswers(q) {
  const daysMap = { '2': [0, 3], '3': [0, 2, 4], '4': [0, 1, 3, 4], '5': [0, 1, 2, 4, 5] };
  const dList = daysMap[q.days] || [0, 2, 4];
  const isHome = q.equip === 'casa';
  const setsBase = q.level === 'principiante' ? 3 : 4;
  const repsBase = q.focus === 'fuerza' ? 6 : (q.focus === 'resistencia' ? 15 : 10);

  let pool = [];
  if (isHome) {
    pool = ['Sentadilla', 'Zancadas', 'Fondos', 'Dominadas', 'Plancha', 'Crunch abdominal'];
  } else if (q.focus === 'gluteo_pierna') {
    pool = ['Sentadilla', 'Hip Thrust', 'Peso muerto rumano', 'Prensa de piernas', 'Curl femoral', 'Elevación de talones'];
  } else if (q.focus === 'torso') {
    pool = ['Press de banca', 'Remo con barra', 'Press militar', 'Jalón al pecho', 'Elevaciones laterales', 'Curl de bíceps', 'Extensión de tríceps en polea'];
  } else {
    pool = ['Sentadilla', 'Press de banca', 'Remo con barra', 'Press militar', 'Peso muerto rumano', 'Jalón al pecho', 'Plancha'];
  }
  if (q.injuries && nz(q.injuries).includes('espalda')) {
    pool = pool.filter(x => !['Peso muerto', 'Remo con barra', 'Sentadilla'].includes(x));
    pool.unshift('Prensa de piernas', 'Remo en polea baja');
  }
  const prMap = getPRMap();
  const selected = pool.slice(0, q.level === 'principiante' ? 4 : 5).map(n => {
    const p = prMap[nz(n)];
    const sugKg = p ? Math.round(p.kg * (q.focus === 'fuerza' ? 0.88 : 0.78) * 2) / 2 : '';
    return { n, s: setsBase, r: repsBase, kg: sugKg, w: true };
  });
  Object.assign(draft, {
    name: `IA · ${q.focus.replace('_', ' ').toUpperCase()} (${q.days}d)`,
    days: dList,
    months: 1,
    ex: selected
  });
}

export function openAIRoutineSheet() {
  const u = getUserContextSummary();
  openSheet(`
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
      ${aiRoutineIcon()}
      <div><h2 style="margin:0">Entrenador IA</h2><span class="mut" style="margin:0;font-size:12px">Contexto cargado: ${esc(u.sex)}, ${esc(u.weight)}, ${esc(u.height)}</span></div>
    </div>
    <p class="mut" style="margin-top:0">Responde estas preguntas breves para construir el prompt exacto y prellenar tu rutina sin divagar:</p>
    <form data-f="ai-rut">
      <div class="fl">
        <div><label class="mut" style="font-size:11px">Objetivo de rutina</label>
          <select name="focus">
            <option value="hipertrofia">Hipertrofia / Masa</option>
            <option value="fuerza">Fuerza base</option>
            <option value="torso">Énfasis Torso</option>
            <option value="gluteo_pierna">Énfasis Pierna y Glúteo</option>
            <option value="resistencia">Acondicionamiento / Definición</option>
          </select>
        </div>
        <div><label class="mut" style="font-size:11px">Días / semana</label>
          <select name="days">
            <option value="3" selected>3 días (L-X-V)</option>
            <option value="4">4 días (L-M-J-V)</option>
            <option value="2">2 días (Full Body)</option>
            <option value="5">5 días</option>
          </select>
        </div>
      </div>
      <div class="fl">
        <div><label class="mut" style="font-size:11px">Nivel</label>
          <select name="level">
            <option value="principiante">Principiante</option>
            <option value="intermedio" selected>Intermedio</option>
            <option value="avanzado">Avanzado</option>
          </select>
        </div>
        <div><label class="mut" style="font-size:11px">Equipamiento</label>
          <select name="equip">
            <option value="gym">Gimnasio completo</option>
            <option value="casa">Casa / Peso corporal</option>
          </select>
        </div>
      </div>
      <input name="injuries" placeholder="¿Alguna lesión o molestia? (ej. lumbar, hombro, ninguna)" aria-label="Lesiones o molestias">
      <div id="ai-rut-preview"></div>
      <div class="fl" style="margin-top:10px">
        <button type="button" class="btn g" data-a="prev-ai-rut">Ver Prompt IA</button>
        <button class="btn">Generar rutina en borrador</button>
      </div>
    </form>
    <button type="button" class="btn g" style="width:100%;margin-top:8px" data-a="close">Cerrar</button>
  `, 'Entrenador IA');
}

export function buildNutritionAIPrompt(q) {
  const u = getUserContextSummary();
  return `Actúa como nutriólogo deportivo. Genera un menú semanal de 7 días (Lunes a Domingo) personalizado para:
- Paciente: ${u.name} (${u.sex}, ${u.age} años, Peso: ${u.weight}, Altura: ${u.height}, Cintura: ${u.waist})
- Objetivo: ${u.goalText} | Gasto estimado: ${u.tdee}
- Metas diarias: ${u.kcalTarget} kcal (Proteína: ${u.macrosTarget.p}g, Carbos: ${u.macrosTarget.c}g, Grasas: ${u.macrosTarget.g}g)
- Preferencias del cuestionario:
  * Enfoque nutricional: ${q.style}
  * Comidas al día: ${q.mealsCount} tiempos
  * Alimentos a evitar / alergias: ${q.avoid || 'Ninguno'}
  * Presupuesto / Tiempo de cocina: ${q.prep}
Reglas: Devuelve cada comida con porciones caseras exactas, kcal, proteína, carbohidratos y grasas en gramos.`;
}

export function generateSmartMealPlanFromAnswers(q) {
  const needs = calcNeeds();
  const baseKcal = q.style === 'deficit' ? (needs ? needs.def : 1800) : (q.style === 'volumen' ? (needs ? needs.vol : 2800) : (needs ? needs.tdee : S.goal));
  const wKg = (S.w[S.w.length - 1] && S.w[S.w.length - 1].v) || 75;
  const pG = Math.round(wKg * (S.sex === 'f' ? 1.9 : 2.1));
  const gG = q.style === 'keto' ? Math.round(baseKcal * 0.60 / 9) : Math.round(wKg * 0.85);
  const cG = Math.max(30, Math.round((baseKcal - (pG * 4 + gG * 9)) / 4));

  const meals = [
    { n: 'Desayuno: Tortilla de claras/huevo con avena y fruta', k: Math.round(baseKcal * 0.28), p: 'Porción ajustada a tu meta', pr: Math.round(pG * 0.28), cb: Math.round(cG * 0.35), gr: Math.round(gG * 0.25) },
    { n: 'Comida: Proteína magra a la plancha, arroz/papa y ensalada', k: Math.round(baseKcal * 0.38), p: '150-200g proteína + guarnición', pr: Math.round(pG * 0.40), cb: Math.round(cG * 0.45), gr: Math.round(gG * 0.35) },
    { n: 'Colación: Yogur griego o batido con almendras', k: Math.round(baseKcal * 0.12), p: 'Snack práctico', pr: Math.round(pG * 0.12), cb: Math.round(cG * 0.10), gr: Math.round(gG * 0.15) },
    { n: 'Cena: Pescado o pollo con verduras salteadas y aguacate', k: Math.round(baseKcal * 0.22), p: 'Cena ligera alta en proteína', pr: Math.round(pG * 0.20), cb: Math.round(cG * 0.10), gr: Math.round(gG * 0.25) }
  ];
  const id = uid(), now = Date.now();
  const labelMap = { deficit: 'Déficit IA', volumen: 'Volumen IA', recomp: 'Recomposición IA', keto: 'Low-Carb / Keto IA' };
  S.customPlans.push({ id, name: `${labelMap[q.style] || 'Plan IA'} (${baseKcal} kcal)`, macros: { p: pG, c: cG, g: gG }, meals, updatedAt: now });
  S.plan = id; S.goal = baseKcal; S.macros = { p: pG, c: cG, g: gG }; S.updatedAt = now;
}

export function openAINutritionSheet() {
  const u = getUserContextSummary();
  openSheet(`
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
      ${aiNutIcon()}
      <div><h2 style="margin:0">Asistente Nutricional IA</h2><span class="mut" style="margin:0;font-size:12px">Datos cargados: ${esc(u.sex)}, ${esc(u.weight)}, ${esc(u.height)}</span></div>
    </div>
    <p class="mut" style="margin-top:0">Completa estos datos para generar el prompt nutricional exacto y crear tu plan semanal:</p>
    <form data-f="ai-nut">
      <div class="fl">
        <div><label class="mut" style="font-size:11px">Objetivo nutricional</label>
          <select name="style">
            <option value="recomp">Recomposición corporal</option>
            <option value="deficit">Perder grasa (Déficit)</option>
            <option value="volumen">Ganar músculo (Volumen)</option>
            <option value="keto">Bajo en carbohidratos</option>
          </select>
        </div>
        <div><label class="mut" style="font-size:11px">Comidas al día</label>
          <select name="mealsCount">
            <option value="4" selected>4 comidas</option>
            <option value="3">3 comidas</option>
            <option value="5">5 comidas</option>
          </select>
        </div>
      </div>
      <div class="fl">
        <div><label class="mut" style="font-size:11px">Estilo de preparación</label>
          <select name="prep">
            <option value="rapido">Rápido (&lt; 20 min)</option>
            <option value="batch">Meal prep semanal</option>
            <option value="economico">Económico / Básico</option>
          </select>
        </div>
      </div>
      <input name="avoid" placeholder="¿Alergias o alimentos que no comes? (ej. lácteos, mariscos)" aria-label="Alergias o alimentos a evitar">
      <div id="ai-nut-preview"></div>
      <div class="fl" style="margin-top:10px">
        <button type="button" class="btn g" data-a="prev-ai-nut">Ver Prompt IA</button>
        <button class="btn">Generar menú semanal</button>
      </div>
    </form>
    <button type="button" class="btn g" style="width:100%;margin-top:8px" data-a="close">Cerrar</button>
  `, 'Asistente Nutricional IA');
}

export const ROUTINE_TPL = [
  {
    id: 'ppl', name: 'Push / Pull / Legs (3 días)', tag: 'Hipertrofia · 3 días/sem',
    desc: 'División clásica de empuje, tirón y pierna para ganar masa muscular equilibrada.',
    sessions: [
      { name: 'Empuje (Push)', days: [0], ex: [{ n: 'Press de banca', s: 4, r: 8, kg: '' }, { n: 'Press inclinado con mancuernas', s: 3, r: 10, kg: '' }, { n: 'Press militar', s: 3, r: 10, kg: '' }, { n: 'Elevaciones laterales', s: 3, r: 15, kg: '' }, { n: 'Extensión de tríceps en polea', s: 3, r: 12, kg: '' }] },
      { name: 'Tirón (Pull)', days: [2], ex: [{ n: 'Dominadas', s: 4, r: 8, kg: '' }, { n: 'Remo con barra', s: 4, r: 10, kg: '' }, { n: 'Jalón al pecho', s: 3, r: 12, kg: '' }, { n: 'Curl de bíceps', s: 3, r: 12, kg: '' }, { n: 'Curl martillo', s: 3, r: 12, kg: '' }] },
      { name: 'Pierna (Legs)', days: [4], ex: [{ n: 'Sentadilla', s: 4, r: 8, kg: '' }, { n: 'Peso muerto rumano', s: 3, r: 10, kg: '' }, { n: 'Prensa de piernas', s: 3, r: 12, kg: '' }, { n: 'Curl femoral', s: 3, r: 12, kg: '' }, { n: 'Elevación de talones', s: 4, r: 15, kg: '' }] }
    ]
  },
  {
    id: 'ul', name: 'Torso / Pierna (4 días)', tag: 'Fuerza e hipertrofia · 4 días/sem',
    desc: 'Frecuencia 2 por grupo muscular ideal para progresar rápido en cargas.',
    sessions: [
      { name: 'Torso A', days: [0, 3], ex: [{ n: 'Press de banca', s: 4, r: 8, kg: '' }, { n: 'Remo con barra', s: 4, r: 8, kg: '' }, { n: 'Press militar', s: 3, r: 10, kg: '' }, { n: 'Jalón al pecho', s: 3, r: 12, kg: '' }, { n: 'Curl de bíceps', s: 2, r: 12, kg: '' }] },
      { name: 'Pierna A', days: [1, 4], ex: [{ n: 'Sentadilla', s: 4, r: 8, kg: '' }, { n: 'Peso muerto rumano', s: 3, r: 10, kg: '' }, { n: 'Zancadas', s: 3, r: 12, kg: '' }, { n: 'Elevación de talones', s: 3, r: 15, kg: '' }, { n: 'Plancha', s: 3, r: 45, kg: '' }] }
    ]
  },
  {
    id: 'fb', name: 'Full Body Express (3 días)', tag: 'Cuerpo completo · 45 min',
    desc: 'Entrena todo el cuerpo en cada sesión; ideal si tienes poco tiempo.',
    sessions: [
      { name: 'Full Body', days: [0, 2, 4], ex: [{ n: 'Sentadilla', s: 3, r: 10, kg: '' }, { n: 'Press de banca', s: 3, r: 10, kg: '' }, { n: 'Remo en polea baja', s: 3, r: 12, kg: '' }, { n: 'Elevaciones laterales', s: 3, r: 15, kg: '' }, { n: 'Crunch abdominal', s: 3, r: 15, kg: '' }] }
    ]
  },
  {
    id: 'home', name: 'Casa sin equipo (Peso corporal)', tag: 'Calistenia · 3 días/sem',
    desc: 'Rutina funcional sin pesas para mantener fuerza y resistencia en casa.',
    sessions: [
      { name: 'Circuito Casa', days: [0, 2, 4], ex: [{ n: 'Zancadas', s: 4, r: 12, kg: '' }, { n: 'Fondos', s: 4, r: 10, kg: '' }, { n: 'Dominadas', s: 3, r: 8, kg: '' }, { n: 'Plancha', s: 3, r: 45, kg: '' }, { n: 'Crunch abdominal', s: 3, r: 20, kg: '' }] }
    ]
  }
];

export const PL = {
  def: ['Definición (déficit calórico)', 1800, { p: 150, c: 165, g: 55 }],
  vol: ['Volumen (superávit)', 2900, { p: 185, c: 340, g: 85 }],
  rec: ['Recomposición corporal', 2200, { p: 175, c: 210, g: 68 }],
  ket: ['Baja en carbohidratos / Keto', 1900, { p: 155, c: 55, g: 115 }]
};

const MB = [['Avena con fruta y claras', 380, 620, [28, 48, 7], [38, 76, 16]], ['Huevos con tostada y aguacate', 400, 650, [22, 26, 22], [32, 44, 36]], ['Yogur griego con granola y fruta', 350, 580, [24, 42, 8], [34, 68, 16]]];
const MC = [['Pollo a la plancha, arroz y ensalada', 560, 850, [42, 58, 14], [58, 98, 22]], ['Pescado con papas y verduras', 520, 800, [38, 52, 15], [52, 85, 24]], ['Carne magra, frijoles y verduras', 580, 880, [44, 50, 20], [62, 82, 30]]];
const MD = [['Ensalada con atún y aguacate', 420, 680, [34, 18, 22], [42, 46, 32]], ['Tortillas de pollo con verduras', 440, 700, [35, 42, 12], [48, 65, 24]], ['Crema de verduras con huevo', 380, 640, [22, 30, 18], [32, 48, 32]]];
const MS = [['Manzana con almendras', 200, 350, [6, 24, 9], [10, 32, 18]], ['Batido de proteína con plátano', 230, 420, [26, 26, 2], [32, 48, 10]]];
const PO = {
  'Avena con fruta y claras': ['½ taza de avena, 1 fruta, 3 claras', '1 taza de avena, 1 fruta, 4 claras, 1 cda de crema de cacahuate'],
  'Huevos con tostada y aguacate': ['2 huevos, 1 tostada, ¼ de aguacate', '3 huevos, 2 tostadas, ½ aguacate'],
  'Yogur griego con granola y fruta': ['1 taza de yogur, 2 cdas de granola, 1 fruta', '1½ tazas de yogur, ⅓ de taza de granola, 1 fruta'],
  'Pollo a la plancha, arroz y ensalada': ['120 g de pollo, ½ taza de arroz, 1 plato de ensalada', '180 g de pollo, 1½ tazas de arroz, 1 plato de ensalada'],
  'Pescado con papas y verduras': ['150 g de pescado, 1 papa mediana, 1 taza de verduras', '200 g de pescado, 2 papas medianas, 1 taza de verduras'],
  'Carne magra, frijoles y verduras': ['120 g de carne, ½ taza de frijoles, 1 taza de verduras', '180 g de carne, 1 taza de frijoles, 1 taza de verduras'],
  'Ensalada con atún y aguacate': ['1 lata de atún, 2 tazas de hojas, ¼ de aguacate', '1 lata de atún, 2 tazas de hojas, ½ aguacate, 2 tostadas'],
  'Tortillas de pollo con verduras': ['2 tortillas, 100 g de pollo, verduras al gusto', '3 tortillas, 150 g de pollo, ¼ de aguacate'],
  'Crema de verduras con huevo': ['1½ tazas de crema, 2 huevos', '2 tazas de crema, 3 huevos, 1 tostada'],
  'Manzana con almendras': ['1 manzana, 10 almendras', '1 manzana, 20 almendras'],
  'Batido de proteína con plátano': ['1 scoop de proteína, ½ plátano, agua', '1 scoop de proteína, 1 plátano, 1 vaso de leche']
};

export const dayMenu = (t, i) => {
  const custom = (S.customPlans || []).find(x => isAlive(x) && x.id === t);
  if (custom) return custom.meals.map(m => ({ ...m }));
  const c = (t === 'def' || t === 'ket') ? 1 : 2;
  const mcIdx = c === 1 ? 3 : 4;
  return [['Desayuno', MB[i % 3]], ['Colación', MS[0]], ['Comida', MC[(i + 1) % 3]], ['Colación', MS[1]], ['Cena', MD[(i + 2) % 3]]].map(x => {
    const mArr = x[1][mcIdx];
    const pVal = t === 'ket' ? Math.round(mArr[0] * 1.1) : mArr[0];
    const cVal = t === 'ket' ? Math.max(5, Math.round(mArr[1] * 0.3)) : mArr[1];
    const gVal = t === 'ket' ? Math.round(mArr[2] * 1.45) : mArr[2];
    const kVal = t === 'ket' ? (pVal * 4 + cVal * 4 + gVal * 9) : x[1][c];
    return { n: x[0] + ': ' + x[1][0], k: kVal, p: PO[x[1][0]][c - 1], pr: pVal, cb: cVal, gr: gVal };
  });
};

const macrosOf = k => (S.meals[k] || []).filter(m => isAlive(m) && m.ok).reduce((a, m) => ({ p: a.p + (+m.pr || 0), c: a.c + (+m.cb || 0), g: a.g + (+m.gr || 0) }), { p: 0, c: 0, g: 0 });
const macroSummaryHTML = k => {
  const cur = macrosOf(k), tgt = S.macros || { p: 150, c: 220, g: 70 };
  const cell = (lbl, v, m) => `<div class="macro-box"><b>${lbl}</b><div class="bar" style="height:6px"><i style="width:${Math.min(100, Math.round(v / (m || 1) * 100))}%"></i></div><span class="mut" style="font-size:11px;margin:4px 0 0;display:block">${v} / ${m} g</span></div>`;
  return `<div class="macro-grid">${cell('Proteína', cur.p, tgt.p)}${cell('Carbos', cur.c, tgt.c)}${cell('Grasas', cur.g, tgt.g)}</div>`;
};

const FD = {
  huevo: [78, 6, 1, 5], tostada: [80, 2, 15, 1], pan: [80, 3, 15, 1], avena: [150, 5, 27, 3], arroz: [200, 4, 44, 0],
  pollo: [250, 32, 0, 12], platano: [105, 1, 27, 0], manzana: [95, 0, 25, 0], leche: [120, 8, 12, 5], yogur: [100, 10, 8, 2],
  atun: [120, 26, 0, 1], ensalada: [60, 2, 8, 2], carne: [300, 30, 0, 19], pescado: [200, 28, 0, 9], tortilla: [70, 2, 14, 1],
  frijol: [130, 8, 23, 1], aguacate: [160, 2, 8, 15], queso: [110, 7, 1, 9], pasta: [220, 8, 43, 1], cafe: [5, 0, 1, 0],
  proteina: [120, 24, 3, 1], almendra: [160, 6, 6, 14], pizza: [285, 12, 36, 10], hamburguesa: [500, 28, 40, 24], fruta: [80, 1, 20, 0], verdura: [50, 2, 10, 0]
};

export function est(t) {
  let tot = 0, p = 0, c = 0, g = 0, hit = [];
  nz(t).split(/,| y | con |\+/).forEach(part => {
    part = part.trim();
    const m = part.match(/^(\d+(?:[.,]\d+)?)/), q = m ? parseFloat(m[1].replace(',', '.')) : 1, f = Object.keys(FD).find(x => part.includes(x));
    if (f) { const v = FD[f]; tot += Math.round(v[0] * q); p += Math.round(v[1] * q); c += Math.round(v[2] * q); g += Math.round(v[3] * q); hit.push(f); }
  });
  return tot ? { k: tot, p, c, g, msg: `Estimación (${hit.join(', ')}): ~${p}g P · ${c}g C · ${g}g G.` } : { k: 0, p: 0, c: 0, g: 0, msg: 'No reconocí esos alimentos; escribe kcal y macros a mano.' };
}

export function openRecipesSheet() {
  const presets = Object.entries(PL).map(([id, val]) => `<div class="row">
    <div><b>${esc(val[0])}</b><br><span class="mut">~${val[1]} kcal · P ${val[2].p}g · C ${val[2].c}g · G ${val[2].g}g</span></div>
    <button type="button" class="btn sm ${S.plan === id ? '' : 'g'}" data-a="pick-plan" data-t="${id}">${S.plan === id ? 'Activo' : 'Usar'}</button>
  </div>`).join('');

  const customs = (S.customPlans || []).filter(isAlive).map(cp => `<div class="row">
    <div><b>${esc(cp.name)}</b><br><span class="mut">~${cp.meals.reduce((a, x) => a + x.k, 0)} kcal · P ${cp.macros.p}g · C ${cp.macros.c}g · G ${cp.macros.g}g</span></div>
    <div style="display:flex;gap:4px;flex:0 0 auto">
      <button type="button" class="btn sm ${S.plan === cp.id ? '' : 'g'}" data-a="pick-plan" data-t="${cp.id}">Usar</button>
      <button type="button" class="btn sm g" data-a="del-cplan" data-id="${cp.id}">✕</button>
    </div>
  </div>`).join('');

  openSheet(`
    <h2 style="margin-bottom:4px">Recetas y planes nutricionales</h2>
    <p class="mut" style="margin-top:0">Elige una receta predefinida o crea la tuya propia.</p>
    ${presets}
    ${customs}
    <details style="margin-top:10px;border-top:1px solid var(--ln);padding-top:6px">
      <summary style="font-weight:700;color:var(--hi);display:flex;align-items:center;justify-content:space-between">
        <span>+ Crear nueva receta nutricional</span>
        <button type="button" class="btn-ai-ic" data-a="open-ai-nut" onclick="event.preventDefault()" title="Asistente Nutricional IA" aria-label="Asistente Nutricional IA">${aiNutIcon()}<span>Nutri IA</span></button>
      </summary>
      <form data-f="cplan" style="margin-top:6px">
        <input name="name" required placeholder="Nombre (ej. Alto en proteína 2400)" aria-label="Nombre de la receta">
        <div class="fl">
          <input name="p" type="number" required placeholder="Prot (g)" aria-label="Proteína diaria">
          <input name="c" type="number" required placeholder="Carbs (g)" aria-label="Carbohidratos diarios">
          <input name="g" type="number" required placeholder="Grasas (g)" aria-label="Grasas diarias">
        </div>
        <textarea name="items" rows="3" required placeholder="Comidas (una por línea):&#10;Desayuno: 3 huevos y avena | 450 | 28 | 45 | 16&#10;Comida: Pollo con arroz | 650 | 48 | 70 | 15" aria-label="Lista de comidas"></textarea>
        <p class="mut" style="font-size:11px;margin:4px 0 8px">Formato por línea: Nombre | kcal | Prot(g) | Carbs(g) | Grasas(g)</p>
        <button class="btn" style="width:100%">Guardar y activar receta</button>
      </form>
    </details>
    <button type="button" class="btn g" style="width:100%;margin-top:12px" data-a="close">Cerrar</button>
  `, 'Más recetas nutricionales');
}

export function openSettingsSheet() {
  const cfg = S.cfg || { theme: 'auto', unit: 'kg' };
  const { isSyncing, pending: pendingCount } = getSyncStatus();
  const syncStatusTxt = isSyncing
    ? 'Sincronizando...'
    : (pendingCount === 0 ? 'Sincronizado' : `${pendingCount} ${pendingCount === 1 ? 'pendiente' : 'pendientes'}`);
  const lastSyncTxt = S.lastSyncAt ? ` · Última sync: ${new Date(S.lastSyncAt).toLocaleString('es')}` : '';

  const cloudBlock = S.account
    ? `<div style="background:var(--bg);border:1px solid var(--hi-mid);border-radius:14px;padding:12px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div><b style="font-size:13px">☁️ ${esc(S.account.email)}</b><br><span id="cloud-sync-status" class="mut" style="font-size:11px;margin:0">${esc(syncStatusTxt)}${esc(lastSyncTxt)}</span></div>
          <button type="button" class="btn sm g" data-a="cloud-logout">Desconectar</button>
        </div>
        <button type="button" class="btn sm" style="width:100%;margin-top:8px" data-a="sync-now">Sincronizar ahora</button>
        <p class="mut" id="cloud-sync-msg" style="font-size:11px;margin:6px 0 0"></p>
      </div>`
    : `<div style="background:var(--bg);border:1px solid var(--ln);border-radius:14px;padding:12px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <div><b style="font-size:13px">📱 Modo local</b><br><span id="cloud-sync-status" class="mut" style="font-size:11px;margin:0">${esc(syncStatusTxt)}</span></div>
          <button type="button" class="btn sm g" data-a="sync-now">Sincronizar ahora</button>
        </div>
        <p class="mut" id="cloud-sync-msg" style="font-size:11px;margin:0 0 8px"></p>
        <details style="border-top:1px solid var(--ln);padding-top:6px">
          <summary style="font-weight:700;font-size:13px;padding:4px 0;color:var(--hi)">☁️ Vincular cuenta en la nube</summary>
          <p class="mut" style="font-size:11px;margin:4px 0 8px">Sincroniza tus rutinas, comidas y récords entre dispositivos. Tus fotos permanecen locales.</p>
          <form data-f="cloud-auth">
            <input name="email" type="email" required placeholder="Correo electrónico" aria-label="Correo electrónico">
            <input name="password" type="password" required minlength="8" placeholder="Contraseña (mín. 8 caracteres)" aria-label="Contraseña" style="margin-top:6px">
            <div class="fl" style="margin-top:8px">
              <button type="submit" class="btn sm" data-mode="login">Iniciar sesión</button>
              <button type="submit" class="btn sm g" data-mode="register">Crear cuenta</button>
            </div>
            <p class="mut" id="cloud-auth-msg" style="font-size:11px;margin:4px 0 0"></p>
          </form>
        </details>
      </div>`;

  openSheet(`
    <h2 style="margin-bottom:4px">Ajustes</h2>
    <p class="mut" style="margin-top:0">Personaliza la apariencia, unidades y respaldos.</p>
    <h3>Tema de color</h3>
    <div class="dys" style="margin-bottom:12px">
      <button type="button" class="btn g ${cfg.theme === 'auto' ? 'on' : ''}" data-a="cfg-theme" data-v="auto">Sistema</button>
      <button type="button" class="btn g ${cfg.theme === 'light' ? 'on' : ''}" data-a="cfg-theme" data-v="light">Claro</button>
      <button type="button" class="btn g ${cfg.theme === 'dark' ? 'on' : ''}" data-a="cfg-theme" data-v="dark">Oscuro</button>
    </div>
    <h3>Unidades de peso</h3>
    <div class="dys" style="margin-bottom:12px">
      <button type="button" class="btn g ${cfg.unit === 'kg' ? 'on' : ''}" data-a="cfg-unit" data-v="kg">Kilogramos (kg)</button>
      <button type="button" class="btn g ${cfg.unit === 'lb' ? 'on' : ''}" data-a="cfg-unit" data-v="lb">Libras (lb)</button>
    </div>
    <h3>Sincronización en la nube</h3>
    ${cloudBlock}
    <h3>Datos y respaldo</h3>
    <div class="fl">
      <button type="button" class="btn" data-a="export-json">Exportar JSON</button>
      <label class="btn g" style="display:flex;align-items:center;justify-content:center;cursor:pointer">Importar JSON<input type="file" accept=".json,application/json" data-a="import-json" style="display:none"></label>
    </div>
    <p class="mut" style="font-size:12px;margin-top:6px">Descarga una copia de seguridad de tus rutinas, comidas, medidas y récords.</p>
    <button type="button" class="btn g" style="width:100%;margin-top:10px" data-a="close">Cerrar</button>
  `, 'Ajustes de la aplicación');
}

export function compressPhoto(file, cb) {
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxW = 540, scale = Math.min(1, maxW / img.width);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cb(cv.toDataURL('image/jpeg', 0.76));
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}

export function openTemplatesSheet() {
  const listHTML = ROUTINE_TPL.map(t => `<div style="border-top:1px solid var(--ln);padding:12px 0">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><b>${esc(t.name)}</b><br><span class="pr-pill" style="margin:4px 0">${esc(t.tag)}</span><p class="mut" style="margin:4px 0">${esc(t.desc)}</p></div>
      <button type="button" class="btn sm" data-a="apply-tpl" data-id="${t.id}">Activar</button>
    </div>
    <div style="font-size:12px;color:var(--mut)">${t.sessions.map(s => `<div>• <b>${esc(s.name)}</b> (${s.days.map(i => DN[i]).join(', ')}): ${s.ex.map(e => e.n).join(', ')}</div>`).join('')}</div>
  </div>`).join('');

  openSheet(`
    <h2 style="margin-bottom:4px">Plantillas de rutinas listas</h2>
    <p class="mut" style="margin-top:0">Activa una plantilla por 1 mes y ajústala a tu ritmo.</p>
    ${listHTML}
    <button type="button" class="btn g" style="width:100%;margin-top:10px" data-a="close">Cerrar</button>
  `, 'Plantillas de rutinas');
}

export function openDayModal(k) {
  const prMap = getPRMap();
  const daySets = S.sets[k] || {};
  const dayDone = S.done[k] || {};
  const exercises = [];
  const seen = new Set();

  Object.entries(daySets).forEach(([id, entry]) => {
    if (!isAlive(entry) || !entry.n) return;
    const dn = Array.isArray(entry.done) ? entry.done : [];
    const vs = entry.v || [], rs = entry.reps || [];
    const completedSets = [];
    dn.forEach((ok, i) => {
      if (ok) completedSets.push({ kg: parseFloat(vs[i]) || 0, reps: parseInt(rs[i]) || 10 });
    });
    if (completedSets.length) {
      seen.add(id);
      const rid = id.split('|')[0], r = S.r.find(x => isAlive(x) && String(x.id) == rid);
      exercises.push({ name: entry.n, routine: r ? r.name : '', sets: completedSets });
    }
  });

  Object.entries(dayDone).forEach(([id, ok]) => {
    if (!ok || seen.has(id)) return;
    const [rid, ix] = id.split('|'), r = S.r.find(x => isAlive(x) && String(x.id) == rid);
    const ex = r && r.ex[+ix];
    if (ex) {
      const sCount = +ex.s || 3, kg = parseFloat(ex.kg) || 0, reps = +ex.r || 10;
      exercises.push({ name: ex.n, routine: r.name, sets: Array.from({ length: sCount }, () => ({ kg, reps })) });
    }
  });

  const totalVol = exercises.reduce((a, e) => a + e.sets.reduce((s, x) => s + x.kg * x.reps, 0), 0);
  const totalSets = exercises.reduce((a, e) => a + e.sets.length, 0);
  const wEntry = S.w.find(x => isAlive(x) && x.d === k);
  const dayMeals = (S.meals[k] || []).filter(isAlive);
  const kc = eatenOf(k);
  const pctDiet = dayMeals.length ? Math.round(dayMeals.filter(m => m.ok).length / dayMeals.length * 100) : (kc > 0 ? Math.min(100, Math.round(kc / S.goal * 100)) : 0);
  const routineNames = [...new Set(exercises.map(e => e.routine).filter(Boolean))].join(' · ');

  const subParts = [fmt(k, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })];
  if (totalSets) subParts.push(`${totalSets} series`);
  if (totalVol > 0) subParts.push(`${totalVol.toLocaleString()} kg`);
  if (wEntry) subParts.push(`${wEntry.v} kg corporal`);
  if (kc > 0 || dayMeals.length) subParts.push(`${kc} kcal (${pctDiet}% dieta)`);

  const exHTML = exercises.length ? exercises.map(ex => {
    const best = prMap[nz(ex.name)];
    const hasPR = best && best.date === k;
    return `<div class="day-ex">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <button type="button" class="lk" style="padding:0;min-height:28px" data-a="view" data-n="${esc(ex.name)}">${esc(ex.name)}</button>
        ${hasPR ? '<span class="pr-pill" style="margin:0;padding:2px 8px;font-size:11px">🏆 PR</span>' : ''}
      </div>
      <div class="set-tags">${ex.sets.map((s, idx) => {
        const isBest = best && s.kg === best.kg && s.reps === best.reps && best.date === k;
        return `<span class="set-tag ${isBest ? 'pr' : ''}">S${idx + 1}: ${s.kg > 0 ? s.kg + ' kg × ' : ''}${s.reps} reps${isBest ? ' 🏆' : ''}</span>`;
      }).join('')}</div>
    </div>`;
  }).join('') : '';

  const mealsHTML = dayMeals.length ? `<div style="margin-top:10px;border-top:1px solid var(--ln);padding-top:8px">
    <b style="font-size:13px;color:var(--hi)">Nutrición del día (${pctDiet}% cumplido)</b>
    ${dayMeals.map(m => `<div class="row" style="min-height:32px;padding:4px 0"><span>${m.ok ? '✅' : '⬜'} ${esc(m.n)}</span><b>${m.k} kcal</b></div>`).join('')}
  </div>` : '';

  const emptyHTML = !exercises.length && !dayMeals.length ? '<p class="mut">No hay registros de entrenamiento ni dieta este día.</p>' : '';

  if ($('.ov')) $('.ov').remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="ov sheet" data-a="close"><div class="md sheet" role="dialog" aria-modal="true" aria-label="Resumen del día">
    <div class="sheet-grip"></div>
    <h2 style="margin-bottom:2px">${esc(routineNames || (dayMeals.length ? 'Registro nutricional' : 'Día de descanso'))}</h2>
    <p class="mut" style="margin-top:0">${esc(subParts.join(' · '))}</p>
    ${exHTML}${mealsHTML}${emptyHTML}
    <button class="btn" style="width:100%;margin-top:14px" data-a="close">Cerrar</button>
  </div></div>`);
}

// --- COMPONENTES VISUALES ---
function renderRadialRing(ex, st, isAct, stB = null, isPtTurn = false) {
  const total = st.sCount, doneCount = st.done.filter(Boolean).length;
  const r = 22, cx = 28, cy = 28, C = 2 * Math.PI * r;
  const gap = total > 1 ? 3 : 0, segLen = Math.max(2, (C / total) - gap);
  let arcs = '';
  for (let i = 0; i < total; i++) {
    const rot = -90 + (i * (360 / total));
    const filled = st.done[i];
    arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${filled ? 'var(--hi)' : 'var(--ln)'}" stroke-width="4.5" stroke-dasharray="${segLen} ${C}" stroke-linecap="round" transform="rotate(${rot} ${cx} ${cy})"/>`;
  }
  if (stB) {
    const r2 = 16, C2 = 2 * Math.PI * r2, seg2 = Math.max(2, (C2 / total) - gap);
    for (let i = 0; i < total; i++) {
      const rot = -90 + (i * (360 / total));
      const filledB = stB.done[i];
      arcs += `<circle cx="${cx}" cy="${cy}" r="${r2}" fill="none" stroke="${filledB ? 'var(--pt)' : 'var(--ln)'}" stroke-width="3.5" stroke-dasharray="${seg2} ${C2}" stroke-linecap="round" transform="rotate(${rot} ${cx} ${cy})"/>`;
    }
  }
  return `<button type="button" class="ring-btn ${isAct ? (isPtTurn ? 'pt-act' : 'act') : ''} ${doneCount === total ? 'full' : ''}" data-a="sel-ring" data-r="${st.id.split('|')[0]}" data-i="${st.id.split('|')[1]}" aria-pressed="${isAct}">
    <svg width="56" height="56" viewBox="0 0 56 56">${arcs}<text x="28" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">${doneCount}/${total}</text></svg>
    <span class="ring-lbl">${esc(ex.n)}</span>
  </button>`;
}

function renderActivityHeatmap(daily, nutStats) {
  const end = new Date(), start = new Date();
  start.setDate(end.getDate() - 363);
  start.setDate(start.getDate() - wd(start)); // Alinear inicio a Lunes
  const isNut = ui.hmDomain === 'nut';
  const vals = Object.values(daily).map(x => ui.hmMode === 'vol' ? x.vol : x.sets).filter(v => v > 0);
  const maxVal = vals.length ? Math.max(...vals) : 1;

  let cells = '', monthLabels = [], lastMonth = -1;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (wd(d) === 0) {
      const m = d.getMonth();
      if (m !== lastMonth) { monthLabels.push(MON3[m]); lastMonth = m; }
      else { monthLabels.push(''); }
    }
    const k = key(d), sel = ui.hmDay === k ? 'sel' : '';
    if (!isNut) {
      const st = daily[k];
      const val = st ? (ui.hmMode === 'vol' ? st.vol : st.sets) : 0;
      let lvl = '';
      if (val > 0) {
        const ratio = val / maxVal;
        lvl = ratio > 0.66 ? 'l3' : ratio > 0.33 ? 'l2' : 'l1';
      }
      cells += `<button type="button" class="hm-cell ${lvl} ${sel}" data-a="hm-day" data-d="${k}" title="${k}: ${st ? st.sets + ' series · ' + st.vol + ' kg' : 'Sin entreno'}" aria-label="${k}"></button>`;
    } else {
      const ns = nutStats[k];
      let lvl = '', tip = `${k}: Sin registro nutricional`;
      if (ns) {
        tip = `${k}: ${ns.pct}% dieta (${ns.kc} kcal)`;
        if (ns.pct === 0) lvl = 'bad';
        else if (ns.pct < 50) lvl = 'l1';
        else if (ns.pct < 90) lvl = 'l2';
        else lvl = 'l3';
      }
      cells += `<button type="button" class="hm-cell ${lvl} ${sel}" data-a="hm-day" data-d="${k}" title="${tip}" aria-label="${k}"></button>`;
    }
  }

  const controlsHTML = isNut
    ? `<button type="button" class="btn sm" data-a="hm-dom" data-v="ex">Ver Entreno</button>`
    : `<button type="button" class="btn sm ${ui.hmMode === 'sets' ? '' : 'g'}" data-a="hm-mode" data-m="sets">Series</button>
      <button type="button" class="btn sm ${ui.hmMode === 'vol' ? '' : 'g'}" data-a="hm-mode" data-m="vol">Volumen</button>
      <button type="button" class="btn sm g" data-a="hm-dom" data-v="nut">Dieta</button>`;

  const legendHTML = isNut
    ? `<div class="hm-leg"><span>0% (Mal día)</span><i style="background:var(--bad-soft);border-color:var(--bad-mid)"></i><i style="background:var(--bg)"></i><i style="background:var(--hi-soft)"></i><i style="background:var(--hi-mid)"></i><i style="background:var(--hi)"></i><span>100% Dieta</span></div>`
    : `<div class="hm-leg"><span>Menos</span><i style="background:var(--bg)"></i><i style="background:var(--hi-soft)"></i><i style="background:var(--hi-mid)"></i><i style="background:var(--hi)"></i><span>Más</span></div>`;

  return `<section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
      <h2 style="margin:0">${isNut ? 'Constancia dieta (12m)' : 'Constancia (12 meses)'}</h2>
      <div style="display:flex;gap:4px">${controlsHTML}</div>
    </div>
    <p class="mut" style="margin:0 0 8px">${isNut ? 'Cumplimiento diario de tu plan nutricional. Toca un cuadro para ver el detalle.' : 'Toca un cuadro verde para abrir el detalle de esa sesión.'}</p>
    <div class="hm-scroll" id="hm-box-${isNut ? 'nut' : 'ex'}">
      <div class="hm-months">${monthLabels.map(m => `<span>${m}</span>`).join('')}</div>
      <div class="hm-grid">${cells}</div>
    </div>
    ${legendHTML}
  </section>`;
}

function renderMuscleHeatmap() {
  const load = getMuscleLoad(ui.mmDays);
  const mult = ui.mmDays === 30 ? 4 : (ui.mmDays === 0 ? 12 : 1);
  const maxSets = Math.max(1, ...Object.values(load).map(x => x.sets));
  const opOf = m => {
    const s = load[m] ? load[m].sets : 0;
    if (s <= 0) return 0;
    const r = s / maxSets;
    return r > 0.65 ? 1 : r > 0.3 ? 0.68 : 0.38;
  };
  const frontLayers = [
    ['hombros', 'frente_deltoides.png'],
    ['pecho', 'frente_pectoral.png'],
    ['biceps', 'frente_biceps.png'],
    ['abdomen', 'frente_abdomen.png'],
    ['cuadriceps', 'frente_cuadriceps.png'],
    ['gemelos', 'frente_gemelos.png']
  ];
  const backLayers = [
    ['hombros', 'espalda_deltoides.png'],
    ['espalda', 'espalda_espalda.png'],
    ['triceps', 'espalda_triceps.png'],
    ['gluteos', 'espalda_gluteos.png'],
    ['isquios', 'espalda_isquiotibiales.png'],
    ['gemelos', 'espalda_gemelos.png']
  ];
  const buildStage = (baseKey, layers) => `<div class="mm-stage">
    <img src="${MM_ASSETS[baseKey]}" alt="">
    ${layers.map(([m, file]) => {
      const op = opOf(m), isSel = ui.mmSel === m;
      const finalOp = op > 0 ? op : (isSel ? 0.25 : 0);
      return `<img class="mm-layer ${isSel ? 'sel' : ''}" src="${MM_ASSETS[file]}" alt="" style="opacity:${finalOp}">`;
    }).join('')}
  </div>`;
  const frontSVG = buildStage('frente.png', frontLayers);
  const backSVG = buildStage('espalda.png', backLayers);

  const sortedKeys = Object.keys(MUSCLES).sort((a, b) => load[b].sets - load[a].sets);
  const visibleKeys = ui.mmAll ? sortedKeys : sortedKeys.slice(0, 5);

  const barsHTML = visibleKeys.map(k => {
    const m = MUSCLES[k], d = load[k];
    const rMin = m.wk[0] * mult, rMax = m.wk[1] * mult;
    const scaleMax = Math.max(rMax * 1.15, d.sets, d.planned, 1);
    const fillPct = Math.min(100, (d.sets / scaleMax) * 100);
    const tLeft = (rMin / scaleMax) * 100;
    const tWidth = ((rMax - rMin) / scaleMax) * 100;
    const planPct = d.planned > 0 ? Math.min(99, (d.planned / scaleMax) * 100) : 0;
    const isLow = d.sets < rMin;

    return `<div class="m-bar-row ${ui.mmSel === k ? 'on' : ''}" data-a="mm-part" data-m="${k}">
      <div class="m-bar-hd">
        <b>${m.n}</b>
        <span><b>${d.sets}</b> <span class="mut" style="font-size:12px">/ ${rMin}–${rMax} series</span></span>
      </div>
      <div class="m-track">
        <div class="m-target" style="left:${tLeft}%;width:${tWidth}%"></div>
        <div class="m-fill ${isLow ? 'low' : ''}" style="width:${fillPct}%"></div>
        ${planPct > 0 ? `<div class="m-tick" style="left:${planPct}%" title="Planeado: ${d.planned} series"></div>` : ''}
      </div>
    </div>`;
  }).join('');

  return `<section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
      <h2 style="margin:0">Mapa muscular</h2>
      <div style="display:flex;gap:4px">
        ${[[7, '7d'], [30, '30d'], [0, 'Todo']].map(o => `<button type="button" class="btn sm ${ui.mmDays === o[0] ? '' : 'g'}" data-a="mm-range" data-d="${o[0]}">${o[1]}</button>`).join('')}
      </div>
    </div>
    <div class="mm-wrap">
      <div class="mm-box">${frontSVG}<span class="mut" style="font-size:11px">Frente</span></div>
      <div class="mm-box">${backSVG}<span class="mut" style="font-size:11px">Espalda</span></div>
    </div>
    <div style="margin-top:4px">${barsHTML}</div>
    <button type="button" class="lk" style="width:100%;text-align:center;font-size:13px;color:var(--hi)" data-a="mm-more">${ui.mmAll ? 'Ver menos ▲' : 'Ver todos los músculos ▼'}</button>
    <div class="m-leg">
      <span><i style="background:var(--hi-soft);border:1px solid var(--hi-mid)"></i> Rango objetivo</span>
      <span><b style="color:var(--ink)">|</b> Planeado</span>
    </div>
  </section>`;
}

// --- PANTALLAS ---
export function login() {
  const hasConsent = !!(S.consent && S.consent.accepted);
  return `<main style="padding-top:44px"><div class="brand-logo"><img src="icons/iam-futur-logo-claro.svg" alt="iam-futur.me" class="logo-light"><img src="icons/iam-futur-logo-oscuro.svg" alt="iam-futur.me" class="logo-dark"></div>
  <section class="card">
    <form data-f="cloud-auth">
      <input name="email" type="email" required placeholder="Correo electrónico" aria-label="Correo electrónico" autocomplete="email">
      <input name="password" type="password" required minlength="8" placeholder="Contraseña (mín. 8 caracteres)" aria-label="Contraseña" autocomplete="current-password" style="margin-top:10px">
      ${!hasConsent ? `
        <div style="background:var(--bg);border:1px solid var(--ln);border-radius:14px;padding:12px;margin-top:12px">
          <b style="font-size:13px;display:block;margin-bottom:4px">🔒 Privacidad y consentimiento de datos</b>
          <p class="mut" style="font-size:12px;margin:0 0 8px">Tus entrenamientos, medidas y fotos se almacenan localmente en tu dispositivo (y en tu cuenta privada cuando actives sincronización). No vendemos ni compartimos tus datos con terceros.</p>
          <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;cursor:pointer">
            <input id="login-consent" type="checkbox" name="consent" required style="width:20px;height:20px;margin-top:1px;flex:0 0 auto">
            <span>Acepto el tratamiento local/privado de mis datos físicos y el uso de asistentes IA bajo mi solicitud.</span>
          </label>
        </div>
      ` : `<p class="mut" style="margin:10px 0 0;font-size:12px">✓ Consentimiento registrado (${esc(S.consent.d)})</p>`}
      <p class="mut" id="cloud-auth-msg" style="font-size:12px;margin:8px 0 0"></p>
      <button type="submit" class="btn" data-mode="login" style="margin-top:12px;width:100%">Iniciar sesión</button>
      <button type="submit" class="btn g" data-mode="register" style="margin-top:8px;width:100%">Crear cuenta</button>
    </form>
    <button type="button" class="lk" data-a="local-enter" style="display:block;margin:12px auto 0;font-size:13px;color:var(--mut);text-align:center">Usar sin cuenta (solo en este dispositivo)</button>
  </section></main>`;
}

const SPOTTER_MSGS = [
  'Dale ánimos en las últimas repeticiones y cuida su postura.',
  'Modo Spotter activo: hoy se levanta en equipo.',
  'Aprovecha para respirar, hidratarte y ajustar tus discos.',
  'Tu apoyo cuenta tanto como el peso en la barra. ¡Vamos equipo!'
];

export function hoy() {
  const k = today(), rs = routinesOn(k), ms = (S.meals[k] || []).filter(isAlive), prMapA = getPRMap(S.sets, true), prMapB = getPRMap(S.partner.bSets, false);
  const pt = S.partner && S.partner.link ? S.partner.link : null;
  const rem = Math.max(0, Math.ceil((ui.timerEnd - Date.now()) / 1000));
  const turnHint = pt ? (ui.turn === 'B' ? ` · Turno de ${esc(pt.name)}` : ` · Tu turno`) : '';
  const timerHTML = rem > 0 ? `<div class="timer-bar ${pt && ui.turn === 'B' ? 'pt' : ''}"><span>⏱ ${Math.floor(rem / 60)}:${pad(rem % 60)}${turnHint}</span><div style="display:flex;gap:4px"><button type="button" data-a="t-adj" data-s="-15">-15s</button><button type="button" data-a="t-adj" data-s="15">+15s</button><button type="button" data-a="t-adj" data-s="0">Omitir</button></div></div>` : '';

  let wodHTML = '';
  if (pt) {
    const wod = S.partner.wod || { title: 'Reto 100 Reps en Equipo', target: 100, a: 0, b: 0 };
    const totWod = (wod.a || 0) + (wod.b || 0), pctWod = Math.min(100, Math.round(totWod / (wod.target || 100) * 100));
    const stPt = evalPartnerStats();
    wodHTML = `<section class="card pt-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h2 style="margin:0">⚡ Team WOD Cooperativo</h2>
        <span class="pt-pill">${totWod}/${wod.target} reps</span>
      </div>
      <p class="mut" style="margin:4px 0 8px">${esc(wod.title)} · Volumen equipo: <b>${stPt.teamKg.toLocaleString()} kg</b></p>
      <div class="bar"><i style="width:${pctWod}%;background:var(--pt)"></i></div>
      <div class="fl" style="margin-top:10px">
        <button type="button" class="btn sm" data-a="wod-add" data-w="a">+10 ${esc(displayName())} (${wod.a || 0})</button>
        <button type="button" class="btn sm" style="background:var(--pt);color:#101828" data-a="wod-add" data-w="b">+10 ${esc(pt.name)} (${wod.b || 0})</button>
        <button type="button" class="btn sm g" style="flex:0 0 42px;min-width:42px" data-a="wod-rst" aria-label="Reiniciar reto">↺</button>
      </div>
    </section>`;
  }

  const showHoyGuide = ui.onboarding && ui.obStep === 'hoy';
  const hoyWorkoutGuide = showHoyGuide ? `<div class="guide-box">
    <h3><span>🏠 Hoy será siempre tu pantalla inicial</span><span class="pr-pill" style="margin:0">Paso 3</span></h3>
    <p style="margin-bottom:8px">Al iniciar sesión siempre llegarás aquí para no saturar tu pantalla con todo el día a la vista. En <b>Rutina de hoy</b> cada ejercicio tiene un anillo de progreso: puedes completar todas las series seguidas o rotar en circuito tocando cualquier anillo.</p>
    <p><b>⏱ Tiempo de descanso:</b> al marcar una serie como completada arranca automáticamente el contador regresivo para que midas tus pausas reales entre series sin perder el ritmo.</p>
  </div>` : '';

  const hoyNutGuide = showHoyGuide ? `<div class="guide-box">
    <h3><span>🥗 Menú de hoy y progreso diario</span></h3>
    <p style="margin-bottom:10px">Aquí ves tu avance calórico y de macros del día. Marca cada comida o alimento conforme avances para registrar tu progreso diario, o entra a <b>Nutrición</b> para planificar menús y calcular macros.</p>
    <button type="button" class="btn" style="width:100%" data-a="go-nut-tour">Ir a Nutrición →</button>
  </div>` : '';

  return `<h1>Hola, ${esc(displayName())}</h1><p class="mut">${fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  ${hoyWorkoutGuide}
  <section class="card ${pt ? 'pt-card' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <h2 style="margin:0">Rutina de hoy</h2>
      ${pt ? `<span class="pt-pill">🤝 Equipo con ${esc(pt.name)}</span>` : ''}
    </div>
    ${rs.length ? rs.map(r => {
      const isShared = pt && String(r.id) === String(S.partner.sharedRid);
      const isTurnB = isShared && ui.turn === 'B';
      const statesA = r.ex.map((_, i) => getSetState(k, r, i, S.sets, false));
      const statesB = isShared ? r.ex.map((_, i) => getSetState(k, r, i, S.partner.bSets, true)) : [];
      const activeStates = isTurnB ? statesB : statesA;
      const totalSets = activeStates.reduce((a, s) => a + s.sCount, 0);
      const doneSets = activeStates.reduce((a, s) => a + s.done.filter(Boolean).length, 0);
      let actIx = ui.ringIdx[r.id];
      if (actIx == null || actIx >= r.ex.length) {
        const firstPending = activeStates.findIndex(s => s.done.filter(Boolean).length < s.sCount);
        actIx = firstPending >= 0 ? firstPending : 0;
      }
      const actEx = r.ex[actIx], actSt = activeStates[actIx];
      const exPR = actEx ? (isTurnB ? prMapB[nz(actEx.n)] : prMapA[nz(actEx.n)]) : null;
      const showYourTurnToast = isShared && !isTurnB && ui.turnBannerUntil && Date.now() < ui.turnBannerUntil;
      let spotterHTML = '';
      if (isTurnB && actEx && actSt) {
        const nextIdx = actSt.done.findIndex(d => !d);
        const curSetIdx = nextIdx >= 0 ? nextIdx : actSt.sCount - 1;
        const doneBoth = statesA.reduce((a, s) => a + s.done.filter(Boolean).length, 0) + statesB.reduce((a, s) => a + s.done.filter(Boolean).length, 0);
        const spotterMsg = SPOTTER_MSGS[doneBoth % SPOTTER_MSGS.length];
        const kgTxt = actSt.v[curSetIdx] ? `${actSt.v[curSetIdx]} kg × ` : '';
        const repsTxt = `${actSt.reps[curSetIdx] || 10} reps`;
        const restTxt = rem > 0 ? ` · ⏱ Descanso ${Math.floor(rem / 60)}:${pad(rem % 60)}` : '';
        spotterHTML = `<div class="spotter-box">
          <h4>🤝 Turno de ${esc(pt.name)} · ¡Es tu momento de apoyar!</h4>
          <p>${esc(spotterMsg)}</p>
          <div class="spotter-meta"><span>Serie ${curSetIdx + 1}/${actSt.sCount} · ${esc(kgTxt + repsTxt)}${restTxt}</span></div>
          <div class="fl" style="margin:10px 0 0">
            <button type="button" class="btn sm g" data-a="pt-turn" data-t="A">Tomar mi turno</button>
            <button type="button" class="btn sm g" data-a="pt-refresh">↻ Actualizar</button>
          </div>
        </div>`;
      }

      return `<div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:6px 0;${isTurnB ? 'color:var(--pt)' : ''}">${esc(r.name)}</h3>
        <span class="mut" style="margin:0;font-weight:700">${doneSets}/${totalSets} series</span>
      </div>
      ${showYourTurnToast ? `<div class="turn-toast">⚡ ¡Tu turno! ${esc(pt.name)} completó su serie.</div>` : ''}
      ${isShared ? `<div class="turn-sw">
        <button type="button" class="${ui.turn !== 'B' ? 'on-a' : ''}" data-a="pt-turn" data-t="A">● ${esc(displayName())} (${statesA.reduce((a, s) => a + s.done.filter(Boolean).length, 0)}/${statesA.reduce((a, s) => a + s.sCount, 0)})</button>
        <button type="button" class="${ui.turn === 'B' ? 'on-b' : ''}" data-a="pt-turn" data-t="B">● ${esc(pt.name)} (${statesB.reduce((a, s) => a + s.done.filter(Boolean).length, 0)}/${statesB.reduce((a, s) => a + s.sCount, 0)})</button>
      </div>` : `<p class="mut" style="margin:0 0 6px;font-size:12px">Toca cualquier anillo para entrenar en orden o rotar en circuito:</p>`}
      <div class="rings-wrap">${r.ex.map((e, i) => renderRadialRing(e, statesA[i], i === actIx, isShared ? statesB[i] : null, isTurnB)).join('')}</div>
      ${spotterHTML}
      ${actEx ? `<div class="set-panel ${isTurnB ? 'spotter-lock' : ''}" style="${isTurnB ? 'border-color:var(--pt-mid)' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <button type="button" class="lk" data-a="view" data-n="${esc(actEx.n)}" ${isTurnB ? 'disabled' : ''}>${esc(actEx.n)} ⓘ</button>
          ${exPR ? `<span class="${isTurnB ? 'pt-pill' : 'pr-pill'}" style="margin:0">PR ${isTurnB ? esc(pt.name) : ''}: ${exPR.kg}kg×${exPR.reps}</span>` : ''}
        </div>
        ${Array.from({ length: actSt.sCount }, (_, j) => `<div class="set-row">
          <span class="set-num">${j + 1}</span>
          <input type="number" step="0.5" inputmode="decimal" class="set-in" data-a="sw" data-f="v" data-k="${actSt.id}" data-j="${j}" value="${esc(actSt.v[j])}" placeholder="kg" aria-label="Kg serie ${j + 1}" ${isTurnB ? 'disabled' : ''}>
          <span class="mut" style="margin:0">kg ×</span>
          <input type="number" inputmode="numeric" class="set-in" data-a="sw" data-f="reps" data-k="${actSt.id}" data-j="${j}" value="${esc(actSt.reps[j])}" placeholder="reps" aria-label="Reps serie ${j + 1}" ${isTurnB ? 'disabled' : ''}>
          <span class="mut" style="margin:0">reps</span>
          <input type="checkbox" style="${isTurnB ? 'accent-color:var(--pt)' : ''}" data-a="ck-set" data-k="${actSt.id}" data-j="${j}" ${actSt.done[j] ? 'checked' : ''} aria-label="Completar serie ${j + 1}" ${isTurnB ? 'disabled' : ''}>
        </div>`).join('')}
      </div>` : ''}`;
    }).join('') : '<p class="mut">Hoy toca descanso. Programa una rutina en Ejercicios.</p>'}
    ${timerHTML}
  </section>
  ${wodHTML}
  ${hoyNutGuide}
  <section class="card"><h2>Menú de hoy</h2>${bar(eatenOf(k))}${macroSummaryHTML(k)}<div style="margin-top:8px">${ms.length ? ms.map(m => `<label class="row"><input type="checkbox" data-a="mk" data-id="${m.id}" ${m.ok ? 'checked' : ''}><span>${esc(m.n)}${m.p ? `<br><span class="mut">${esc(m.p)}</span>` : ''}${(m.pr || m.cb || m.gr) ? `<br><span class="macro-tag">P ${m.pr || 0}g · C ${m.cb || 0}g · G ${m.gr || 0}g</span>` : ''}</span><b>${m.k} kcal</b></label>`).join('') : '<p class="mut">Aún no hay menú. Genéralo en Nutrición.</p>'}</div></section>`;
}

export function nut() {
  const k = today(), ms = (S.meals[k] || []).filter(isAlive), tg = S.macros || { p: 150, c: 220, g: 70 };
  const customActive = (S.customPlans || []).find(x => isAlive(x) && x.id === S.plan);
  const planTitle = PL[S.plan] ? PL[S.plan][0] : (customActive ? customActive.name : '');
  const planKcal = PL[S.plan] ? PL[S.plan][1] : (customActive ? customActive.meals.reduce((a, x) => a + x.k, 0) : 0);

  const showNutGuide = !!(ui.nutTour || (ui.onboarding && ui.obStep === 'nut'));
  const nutIntroGuide = showNutGuide ? `<div class="guide-box">
    <h3><span>🥗 ¿Qué es Nutrición y tus metas?</span><span class="pr-pill" style="margin:0">Guía</span></h3>
    <p>Aquí organizas tu alimentación diaria para apoyar tu entrenamiento. Ajusta tus <b>metas</b> de calorías y macros (proteína, carbohidratos y grasas) según tu objetivo de definición, recomposición o volumen.</p>
  </div>` : '';

  const nutRegGuide = showNutGuide ? `<div class="guide-box">
    <h3><span>📝 Registrar comida y Nutri IA</span></h3>
    <p>Planifica tus comidas o registra lo que comiste. Es clave anotar si comes algo <b>distinto a tu menú</b> para mantener un control real de tu día. Con <b>Estimar con Nutri IA</b> puedes calcular aproximadamente kcal, proteína, carbohidratos y grasas de lo que escribas.</p>
  </div>` : '';

  const nutWeekGuide = showNutGuide ? `<div class="guide-box">
    <h3><span>📅 Menú semanal y Nutri IA</span></h3>
    <p>Elige un plan listo (Déficit, Volumen o más recetas con <b>+</b>) y pulsa <b>Usar el menú de hoy</b> para incorporarlo a tu jornada. Si buscas algo hecho a tu medida, abre <b>Nutri IA</b> para generar un menú semanal basado en tus datos.</p>
  </div>` : '';

  const nutTodayGuide = showNutGuide ? `<div class="guide-box">
    <h3><span>📋 Comidas de hoy: tu reflejo diario</span></h3>
    <p>Esta lista reúne las comidas del día y actúa como el reflejo y guía de tu jornada en <b>Hoy</b>. Marca lo que vayas comiendo para ver tu avance real.</p>
  </div>` : '';

  const nutFooterGuide = showNutGuide ? `<div class="guide-box" style="margin-top:14px">
    <h3><span>🎯 Siguiente paso</span></h3>
    <p style="margin-bottom:10px">¿Quieres quedarte aquí para armar o ajustar tu menú, o revisar cómo funciona el seguimiento en <b>Progreso</b>?</p>
    <div class="fl" style="margin:0">
      <button type="button" class="btn g" data-a="stay-nut">Quedarme a crear mi menú</button>
      <button type="button" class="btn" data-a="go-his-tour">Ver cómo funciona Progreso →</button>
    </div>
  </div>` : '';

  return `<h1>Nutrición</h1><p class="mut">Control de calorías y macros de hoy</p>
  ${nutIntroGuide}
  <section class="card">
    ${bar(eatenOf(k))}
    ${macroSummaryHTML(k)}
    <form data-f="goal" style="margin-top:12px">
      <div class="fl">
        <div><label class="mut" style="font-size:11px">Meta kcal</label><input name="g" type="number" inputmode="numeric" aria-label="Meta diaria de kcal" value="${S.goal}"></div>
        <div><label class="mut" style="font-size:11px">Prot (g)</label><input name="mp" type="number" inputmode="numeric" aria-label="Meta proteína gramos" value="${tg.p}"></div>
        <div><label class="mut" style="font-size:11px">Carbs (g)</label><input name="mc" type="number" inputmode="numeric" aria-label="Meta carbohidratos gramos" value="${tg.c}"></div>
        <div><label class="mut" style="font-size:11px">Grasas (g)</label><input name="mg" type="number" inputmode="numeric" aria-label="Meta grasas gramos" value="${tg.g}"></div>
      </div>
      <button class="btn g" style="width:100%">Guardar metas</button>
    </form>
  </section>
  ${nutRegGuide}
  <section class="card"><h2>Registrar comida</h2>
    <form data-f="meal">
      <input id="mn" name="n" required placeholder="Ej. 2 huevos y avena" aria-label="Qué comiste">
      <input name="p" placeholder="Porción o medida (ej. 1 taza, 150 g)" aria-label="Porción o medida" style="margin-top:8px">
      <div class="fl">
        <input id="mk" name="k" type="number" inputmode="numeric" placeholder="kcal" aria-label="Calorías">
        <button type="button" class="btn-ai-ic" data-a="est" title="Estimar con Nutri IA" aria-label="Estimar con Nutri IA">${aiNutIcon()}<span>Estimar con Nutri IA</span></button>
      </div>
      <div class="fl">
        <input id="mpr" name="pr" type="number" inputmode="numeric" placeholder="Prot (g)" aria-label="Proteína en gramos">
        <input id="mcb" name="cb" type="number" inputmode="numeric" placeholder="Carbs (g)" aria-label="Carbohidratos en gramos">
        <input id="mgr" name="gr" type="number" inputmode="numeric" placeholder="Grasas (g)" aria-label="Grasas en gramos">
      </div>
      <p class="mut" id="mh">Escribe lo que comiste y estimo calorías y macros.</p>
      <button class="btn" style="width:100%">Añadir</button>
    </form>
  </section>
  ${nutWeekGuide}
  <section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <h2 style="margin:0">Menú semanal</h2>
      <button type="button" class="btn-ai-ic" data-a="open-ai-nut" title="Asistente Nutricional IA" aria-label="Asistente Nutricional IA">${aiNutIcon()}<span>Nutri IA</span></button>
    </div>
    <div class="fl">
      <button type="button" class="btn ${S.plan == 'def' ? '' : 'g'}" data-a="plan" data-t="def">Déficit</button>
      <button type="button" class="btn ${S.plan == 'vol' ? '' : 'g'}" data-a="plan" data-t="vol">Volumen</button>
      <button type="button" class="btn ${(S.plan && S.plan !== 'def' && S.plan !== 'vol') ? '' : 'g'}" style="flex:0 0 48px;min-width:48px;padding:0;font-size:20px" data-a="open-recipes" aria-label="Más recetas nutricionales">+</button>
    </div>
    ${S.plan ? `<p class="mut">${esc(planTitle)} · ~${planKcal} kcal/día</p>` + DNL.map((n, i) => { const m = dayMenu(S.plan, i); return `<details ${i == wd(new Date()) ? 'open' : ''}><summary><b>${n}</b> · ${m.reduce((a, x) => a + x.k, 0)} kcal</summary>${m.map(x => `<div class="row"><span>${esc(x.n)}<br><span class="mut">${esc(x.p)}</span>${(x.pr || x.cb || x.gr) ? `<br><span class="macro-tag">P ${x.pr || 0}g · C ${x.cb || 0}g · G ${x.gr || 0}g</span>` : ''}</span><b>${x.k}</b></div>`).join('')}</details>`; }).join('') + '<button type="button" class="btn" style="width:100%;margin-top:10px" data-a="usep">Usar el menú de hoy</button>' : '<p class="mut">Elige una receta nutricional o explora más opciones.</p>'}
  </section>
  ${nutTodayGuide}
  <section class="card"><h2>Comidas de hoy</h2>
    ${ms.map(m => `<div class="row"><div>${esc(m.n)}${m.p ? `<br><span class="mut">${esc(m.p)}</span>` : ''}<br><span class="mut">${m.k} kcal · ${m.ok ? 'comido' : 'planeado'}</span>${(m.pr || m.cb || m.gr) ? `<br><span class="macro-tag">P ${m.pr || 0}g · C ${m.cb || 0}g · G ${m.gr || 0}g</span>` : ''}</div><button type="button" class="btn g" data-a="delm" data-id="${m.id}" aria-label="Borrar comida">Borrar</button></div>`).join('')}
    <button type="button" class="btn g" style="width:100%;margin-top:10px" data-a="sug">Sugerir menú del día</button>
  </section>
  ${nutFooterGuide}`;
}

export function ej() {
  const m = new Date(), k = today(); m.setDate(m.getDate() - wd(m));
  const wk = DN.map((n, i) => { const d = new Date(m); d.setDate(m.getDate() + i); const kk = key(d); return `<div class="${kk == k ? 't' : ''}"><b>${n}</b><br>${d.getDate()}${routinesOn(kk).map(r => `<br><span class="mut">${esc(r.name.slice(0, 6))}</span>`).join('')}</div>`; }).join('');
  const aliveR = (S.r || []).filter(isAlive);
  const aliveCx = (S.cx || []).filter(isAlive);
  const allExNames = [...Object.keys(EXL), ...aliveCx.map(c => c.n)];

  return `<h1>Ejercicios</h1><p class="mut">Tu semana</p><div class="wk">${wk}</div>
  <section class="card"><h2>Mis rutinas</h2>${aliveR.length ? aliveR.map(r => {
    const isSh = S.partner && S.partner.link && String(S.partner.sharedRid) === String(r.id);
    return `<div class="row"><div><b>${esc(r.name)}</b> ${isSh ? '<span class="pt-pill">🤝 Equipo</span>' : ''}<br><span class="mut">${r.days.map(i => DN[i]).join(' ')} · hasta ${fmt(r.until, { day: 'numeric', month: 'short' })} · ${r.ex.length} ejercicios</span></div><div style="display:flex;gap:4px;flex:0 0 auto">${S.partner && S.partner.link && !isSh ? `<button type="button" class="btn sm g" data-a="pt-share" data-id="${r.id}">Equipo</button>` : ''}<button type="button" class="btn sm g" data-a="editr" data-id="${r.id}" aria-label="Editar rutina">Editar</button><button type="button" class="btn sm g" data-a="delr" data-id="${r.id}" aria-label="Borrar rutina">Borrar</button></div></div>`;
  }).join('') : '<p class="mut">Aún no tienes rutinas.</p>'}</section>
  ${ui.onboarding && ui.obStep === 'ej' ? `<div class="guide-box">
    <h3><span>📋 1. Plantillas de rutinas</span><span class="pr-pill" style="margin:0">Paso 2 de 2</span></h3>
    <p>Si quieres empezar rápido sin pensar qué hacer cada día, toca <b>Explorar</b> para activar un plan completo (Push/Pull/Legs, Torso/Pierna, Full Body o Casa) por 1 mes. <b>Si lo prefieres, puedes ignorar esto y crear tu propia rutina</b> justo abajo.</p>
  </div>` : ''}
  <section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div><h2 style="margin:0">Plantillas de rutinas</h2><p class="mut" style="margin:2px 0 0">Planes listos para activar en 1 toque</p></div>
      <button type="button" class="btn sm" data-a="open-tpl">Explorar</button>
    </div>
  </section>
  ${ui.onboarding && ui.obStep === 'ej' ? `<div class="guide-box">
    <h3><span>🏋️ 2. Crea tu propia rutina o usa Coach IA</span></h3>
    <p>Ponle un nombre, elige los días de la semana y busca ejercicios filtrando por músculo (verás tu mejor marca previa si ya lo hiciste). Si no sabes por dónde empezar, toca <b>Coach IA</b> arriba a la derecha para armarla según tu perfil. <b>¿Tienes dudas sobre cómo se ejecuta un movimiento?</b> Pulsa <b>Ver ejemplo</b> para ver su animación paso a paso.</p>
  </div>` : ''}
  <section class="card" id="rut-editor" style="${draft.editId ? 'border-color:var(--hi)' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <h2 style="margin:0">${draft.editId ? 'Editando rutina' : 'Nueva rutina'}</h2>
      <button type="button" class="btn-ai-ic" data-a="open-ai-rut" title="Entrenador IA" aria-label="Entrenador IA">${aiRoutineIcon()}<span>Coach IA</span></button>
    </div>
    <input id="rn" placeholder="Nombre (ej. Pecho y tríceps)" aria-label="Nombre de la rutina" value="${esc(draft.name)}">
    <p class="mut" style="margin:10px 0 4px">Días de la semana</p>
    <div class="dys">${DN.map((d, i) => `<button type="button" class="btn g ${draft.days.includes(i) ? 'on' : ''}" data-a="day" data-i="${i}" aria-pressed="${draft.days.includes(i)}">${d}</button>`).join('')}</div>
    <p class="mut" style="margin:10px 0 4px">Repetir</p>
    <select id="rm" aria-label="Repetir">${[[0, 'Solo esta semana'], [1, '1 mes'], [2, '2 meses'], [3, '3 meses'], [6, '6 meses'], [12, '12 meses']].map(o => `<option value="${o[0]}" ${draft.months == o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
    <h3>Ejercicios</h3>
    ${draft.ex.map((e, i) => `<div style="border-top:1px solid var(--ln);padding:8px 0">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button type="button" class="lk" style="padding:0;min-height:32px" data-a="view" data-n="${esc(e.n)}">${esc(e.n)}</button>
        <button type="button" class="btn sm g" data-a="rmex" data-i="${i}" aria-label="Quitar ejercicio">Quitar</button>
      </div>
      <div class="fl" style="margin:6px 0 0">
        <div><label class="mut" style="font-size:11px">Series</label><input type="number" min="1" inputmode="numeric" data-a="dex" data-i="${i}" data-f="s" value="${esc(e.s)}" aria-label="Series de ${esc(e.n)}"></div>
        <div><label class="mut" style="font-size:11px">Reps</label><input type="number" min="1" inputmode="numeric" data-a="dex" data-i="${i}" data-f="r" value="${esc(e.r)}" aria-label="Reps de ${esc(e.n)}"></div>
        <div><label class="mut" style="font-size:11px">Peso (kg)</label><input type="number" step="0.5" inputmode="decimal" data-a="dex" data-i="${i}" data-f="kg" value="${esc(e.kg ?? '')}" placeholder="—" aria-label="Peso de ${esc(e.n)}"></div>
      </div>
    </div>`).join('')}
    <div class="m-filter" role="tablist" aria-label="Filtrar por músculo principal">
      <button type="button" class="mf-chip ${ui.exFilter === 'all' ? 'on' : ''}" data-a="ex-mf" data-m="all">Todos (${allExNames.length})</button>
      ${Object.entries(MUSCLES).map(([mk, mv]) => `<button type="button" class="mf-chip ${ui.exFilter === mk ? 'on' : ''}" data-a="ex-mf" data-m="${mk}">${mv.n.split(' ')[0]}</button>`).join('')}
    </div>
    <form data-f="ex" autocomplete="off">
      <div class="ex-picker" id="ex-picker-box">
        <div style="position:relative">
          <input id="exn" name="n" required placeholder="Buscar o escribir ejercicio..." aria-label="Ejercicio" style="padding-right:38px">
          <button type="button" data-a="toggle-exdd" aria-label="Desplegar lista de ejercicios" style="position:absolute;right:4px;top:4px;bottom:4px;width:36px;background:none;border:0;color:var(--mut);font-size:14px">▼</button>
        </div>
        <div id="ex-dd" class="ex-dd" style="display:none"></div>
      </div>
      <div id="ex-pr-hint" style="min-height:24px"></div>
      <div class="fl">
        <input name="s" type="number" placeholder="Series (3)" aria-label="Series">
        <input name="r" type="number" placeholder="Reps (10)" aria-label="Repeticiones">
        <input id="exkg" name="kg" type="number" step="0.5" placeholder="Peso kg" aria-label="Peso planeado en kg">
      </div>
      <div class="fl"><button type="button" class="btn g" data-a="viewf">Ver ejemplo</button><button class="btn">Añadir</button></div>
    </form>
    <p class="mut" id="err"></p>
    ${draft.editId
      ? `<div class="fl" style="margin:0"><button type="button" class="btn g" data-a="cancel-editr">Cancelar edición</button><button type="button" class="btn" data-a="saver">Guardar cambios</button></div>`
      : `<button class="btn" style="width:100%" data-a="saver">Guardar rutina</button>`}
  </section>
  ${ui.onboarding && ui.obStep === 'ej' ? `<div class="guide-box">
    <h3><span>🛠️ 3. Diseñador de ejercicios</span></h3>
    <p>¿Haces algún movimiento especial o usas una máquina que no está en los más de 700 ejercicios del catálogo? Aquí puedes crearlo con su nombre, músculo principal, descripción e imagen para que también sume en tu mapa muscular.</p>
  </div>` : ''}
  <section class="card"><h2>Diseñador de ejercicios</h2>
    <form data-f="cx">
      <input name="n" required placeholder="Nombre del ejercicio" aria-label="Nombre del ejercicio">
      <select name="m1" aria-label="Músculo principal" style="margin-top:8px">
        <option value="">Músculo principal (para el mapa)</option>
        ${Object.entries(MUSCLES).map(([k, m]) => `<option value="${k}">${m.n}</option>`).join('')}
      </select>
      <textarea name="d" rows="2" placeholder="Descripción: cómo se hace" aria-label="Descripción" style="margin-top:8px"></textarea>
      <p class="mut" style="margin:8px 0 4px">Imagen o GIF (máx. 400 KB)</p>
      <input name="img" type="file" accept="image/*" aria-label="Imagen o GIF">
      <p class="mut" id="cxe"></p>
      <button class="btn" style="width:100%">Guardar ejercicio</button>
    </form>
    ${aliveCx.map(c => `<div class="row"><span><button class="lk" data-a="view" data-n="${esc(c.n)}">${esc(c.n)}</button></span><button class="btn g" data-a="delc" data-id="${c.id}" aria-label="Borrar ejercicio">Borrar</button></div>`).join('')}
  </section>
  ${ui.onboarding && ui.obStep === 'ej' ? `<div class="guide-box" style="margin-top:14px">
    <h3><span>🎯 ¿Qué quieres hacer ahora?</span></h3>
    <p style="margin-bottom:10px">Puedes quedarte aquí mismo para armar o activar tu primera rutina, o ir directo a la pantalla principal de entrenamiento.</p>
    <div class="fl" style="margin:0">
      <button type="button" class="btn g" data-a="stay-ej">Quedarme a crear mi rutina</button>
      <button type="button" class="btn" data-a="finish-all-ob">Seguir a Hoy →</button>
    </div>
  </div>` : ''}`;
}

function spark() {
  const a = (S.w || []).filter(isAlive).slice(-12);
  if (a.length < 2) return '';
  const v = a.map(x => x.v), mn = Math.min(...v), r = (Math.max(...v) - mn) || 1;
  return `<svg viewBox="0 0 300 70" width="100%" role="img" aria-label="Tendencia de peso"><polyline points="${a.map((x, i) => `${Math.round(i / (a.length - 1) * 280 + 10)},${Math.round(60 - (x.v - mn) / r * 50)}`).join(' ')}" fill="none" stroke="var(--hi)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function per() {
  const aliveW = (S.w || []).filter(isAlive), aliveM = (S.m || []).filter(isAlive);
  const w = aliveW[aliveW.length - 1], m = aliveM[aliveM.length - 1], u = uLbl(), needs = calcNeeds(), imcVal = imc();
  const photos = (S.photos || []).filter(isAlive);
  const aliveGoals = (S.meta && S.meta.o || []).filter(isAlive);
  const aliveNotes = (S.n || []).filter(isAlive);
  const aliveRoutines = (S.r || []).filter(isAlive);
  const cmpHTML = photos.length >= 2 ? `<div class="cmp-wrap">
    <div class="cmp-box"><img src="${photos[photos.length - 1].src}" alt="Inicio"><div class="mut" style="font-size:11px;margin:4px 0">Inicio · ${photos[photos.length - 1].d}</div></div>
    <div class="cmp-box"><img src="${photos[0].src}" alt="Actual"><div class="mut" style="font-size:11px;margin:4px 0">Actual · ${photos[0].d}</div></div>
  </div>` : '';

  const dName = displayName();
  const obBanner = ui.onboarding ? `<section class="card" style="border:2px solid var(--hi);background:var(--hi-soft)">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <h2 style="margin:0;color:var(--hi)">👋 ¡Bienvenido, ${esc(dName)}!</h2>
      <span class="pr-pill" style="margin:0">Guía rápida</span>
    </div>
    <p style="font-size:13px;margin:6px 0 0;line-height:1.45">Antes de entrenar, tómate un minuto para conocer tu espacio <b>Personal</b>: aquí puedes registrar tu <b>nombre, sexo, edad, altura, peso y metas</b> a tu propio ritmo para que la app calcule tus calorías ideales. No tienes que llenar todo ahora, pero mientras más completo esté, más precisas serán tus métricas.</p>
  </section>` : '';

  return `<h1>Personal</h1><p class="mut">${esc(dName)} · ${S.sex === 'f' ? 'Mujer' : 'Hombre'}</p>${obBanner}
  <section class="card"><h2>Perfil y cálculo metabólico</h2>
    <div class="dys" style="margin-bottom:8px">
      <button type="button" class="btn g ${S.sex !== 'f' ? 'on' : ''}" data-a="set-sex" data-v="m">♂ Hombre</button>
      <button type="button" class="btn g ${S.sex === 'f' ? 'on' : ''}" data-a="set-sex" data-v="f">♀ Mujer</button>
    </div>
    <form data-f="profile">
      <input name="name" placeholder="Tu nombre" value="${esc(S.user || '')}" aria-label="Tu nombre">
      <div class="fl">
        <input name="age" type="number" inputmode="numeric" required placeholder="Edad (años)" value="${S.age || 30}" aria-label="Edad en años">
        <input name="h" type="number" inputmode="numeric" placeholder="Altura (cm)" value="${S.h || ''}" aria-label="Altura en cm">
      </div>
      <button class="btn g" style="width:100%">Guardar perfil</button>
    </form>
    ${needs ? `<div style="background:var(--bg);border:1px solid var(--ln);border-radius:14px;padding:10px 12px;margin-top:8px;font-size:13px">
      <div>Metabolismo basal (${needs.isF ? 'Mujer' : 'Hombre'}): <b>${needs.bmr} kcal</b> · Mantenimiento: <b>${needs.tdee} kcal</b></div>
      <div class="mut" style="margin:4px 0 8px">Sugerido: <b>${needs.p}g</b> Prot · <b>${needs.c}g</b> Carbs · <b>${needs.g}g</b> Grasas</div>
      <div class="fl" style="margin:0">
        <button type="button" class="btn sm g" data-a="apply-calc" data-k="${needs.def}">Déficit (${needs.def})</button>
        <button type="button" class="btn sm g" data-a="apply-calc" data-k="${needs.tdee}">Mantener (${needs.tdee})</button>
        <button type="button" class="btn sm g" data-a="apply-calc" data-k="${needs.vol}">Volumen (${needs.vol})</button>
      </div>
    </div>` : '<p class="mut" style="margin:4px 0 0">Registra tu peso y altura para calcular tus calorías y macros ideales.</p>'}
  </section>
  <section class="card"><h2>Mi peso e IMC</h2>
    <p style="margin:4px 0"><b>${w ? toU(w.v) + ' ' + u : 'Sin registro'}</b>${imcVal ? ` · IMC <b>${imcVal[0]}</b> (${imcVal[1]})${imcVal[2] ? ' · ~' + imcVal[2] + '% grasa' : ''}` : ''}</p>
    ${spark()}
    <form data-f="w" class="fl"><input name="v" type="number" step="0.1" inputmode="decimal" required placeholder="${u}" aria-label="Peso en ${u}"><button class="btn">Guardar</button></form>
  </section>
  <section class="card"><h2>Mi meta</h2><form data-f="mn" class="fl"><input name="n" required placeholder="Ej. Bajar a 75 ${u}" aria-label="Mi meta" value="${esc(S.meta.n)}"><button class="btn g">Guardar</button></form>${aliveGoals.length ? `<div class="bar"><i style="width:${mp()}%"></i></div><p class="mut">${mp()}% de tu meta</p>` : '<p class="mut">Divídela en pasos pequeños y medibles, por ejemplo 85 → 82 y luego 80.</p>'}${aliveGoals.map(o => `<div style="border-top:1px solid var(--ln);padding:10px 0"><div class="row" style="border:0"><div><b>${esc(o.t)}</b><br><span class="mut">${o.a} → ${o.m} ${esc(o.u)}</span></div><input type="number" step="0.1" style="width:84px" data-a="oc" data-id="${o.id}" value="${o.c}" aria-label="Valor actual de ${esc(o.t)}"><button class="btn g" data-a="delob" data-id="${o.id}" aria-label="Borrar objetivo">Borrar</button></div><div class="bar"><i style="width:${Math.round(pr(o) * 100)}%"></i></div></div>`).join('')}<h3>Nuevo objetivo medible</h3><form data-f="ob"><input name="t" required placeholder="Ej. Llegar a 82" aria-label="Objetivo"><div class="fl"><input name="a" type="number" step="0.1" required placeholder="Inicio" aria-label="Valor inicial"><input name="m" type="number" step="0.1" required placeholder="Meta" aria-label="Valor meta"><input name="u" placeholder="Unidad" aria-label="Unidad"></div><button class="btn" style="width:100%">Añadir objetivo</button></form></section>
  ${ui.onboarding ? `<div class="guide-box">
    <h3><span>🤝 ¿Qué es Partner Mode?</span><span class="pr-pill" style="margin:0">Opcional</span></h3>
    <p>Es un módulo pensado para cuando entrenas con tu pareja o un compañero de gimnasio: permite turnarse en los aparatos compartiendo una rutina base mientras cada uno lleva sus propios pesos y logros. <b>No es necesario configurarlo ahora</b>; puedes activarlo cuando quieras.</p>
  </div>` : ''}
  <section class="card ${S.partner && S.partner.link ? 'pt-card' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
      <h2 style="margin:0">Partner Mode (Equipo)</h2>
      <span class="pt-pill">${S.partner && S.partner.link ? 'Activo' : 'D1-Ready'}</span>
    </div>
    ${!(S.partner && S.partner.link) ? `
      <p class="mut" style="margin-top:0">Vincula a tu pareja o compañero de gym por 1 mes o más. Entrenen por turnos en los mismos anillos y desbloqueen logros.</p>
      <form data-f="partner">
        <div class="fl">
          <input name="pname" required placeholder="Nombre del partner (ej. Esposa)" aria-label="Nombre de tu partner">
          <select name="psex" aria-label="Sexo del partner" style="flex:0 0 110px"><option value="f">♀ Mujer</option><option value="m">♂ Hombre</option></select>
        </div>
        <div class="fl">
          <select name="pmonths" aria-label="Duración del reto"><option value="1">Reto 1 mes</option><option value="3">Reto 3 meses</option><option value="12">Continuo (1 año)</option></select>
          <select name="prid" aria-label="Rutina compartida">${aliveRoutines.length ? aliveRoutines.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('') : '<option value="">Sin rutinas aún</option>'}</select>
        </div>
        <button class="btn" style="width:100%;background:var(--pt);color:#101828">Activar vínculo de equipo</button>
      </form>
      <div style="margin-top:14px;border-top:1px solid var(--ln);padding-top:10px">
        <b style="font-size:13px;display:block;margin-bottom:4px">¿Tienes un código de equipo?</b>
        <p class="mut" style="font-size:12px;margin:0 0 8px">Si tu partner ya creó el equipo, ingresa su código para sincronizar la rutina compartida.</p>
        <form data-f="partner-join" class="fl" style="margin:0">
          <input name="code" required placeholder="Ej. FUTUR-BBKP" aria-label="Código de equipo" style="text-transform:uppercase">
          <button class="btn sm" style="flex:0 0 auto;background:var(--pt);color:#101828">Unirme al equipo</button>
        </form>
        <p class="mut" id="pt-join-msg" style="font-size:12px;margin:6px 0 0"></p>
      </div>
    ` : (() => {
      const pt = S.partner.link, stPt = evalPartnerStats(), un = new Set((S.partner.badges || []).map(b => b.code));
      const goalSes = (pt.months || 1) * 12, pct = Math.min(100, Math.round(stPt.sessions / goalSes * 100));
      return `<div class="row" style="border-top:0;padding-top:0">
        <div><b>${esc(dName)} & ${esc(pt.name)}</b><br><span class="mut">Código D1: <b>${esc(pt.code)}</b> · ${pt.months} mes(es)</span></div>
        <div style="display:flex;gap:4px;flex:0 0 auto">
          <button type="button" class="btn sm g" data-a="pt-copy" data-code="${esc(pt.code)}">Copiar código</button>
          <button type="button" class="btn sm g" data-a="pt-unlink">Desvincular</button>
        </div>
      </div>
      <div class="bar"><i style="width:${pct}%;background:var(--pt)"></i></div>
      <p class="mut">${stPt.sessions}/${goalSes} sesiones juntos (${pct}%) · ${stPt.teamKg.toLocaleString()} kg en equipo</p>
      <div class="badge-grid">${PT_BADGES.map(b => `<div class="ach-box ${un.has(b.code) ? 'on' : ''}">
        <div style="font-size:18px">${b.icon}</div>
        <b style="font-size:12px;display:block;margin-top:2px">${b.name}</b>
        <span class="mut" style="font-size:11px;margin:0;display:block">${b.desc}</span>
      </div>`).join('')}</div>`;
    })()}
  </section>
  <section class="card"><h2>Mis medidas (cm)</h2>${m ? `<p class="mut">Última vez: pecho ${m.pe} · cintura ${m.ci} · cadera ${m.ca} · brazo ${m.br}</p>` : ''}<form data-f="m"><div class="fl"><input name="pe" type="number" step="0.1" placeholder="Pecho" aria-label="Pecho"><input name="ci" type="number" step="0.1" placeholder="Cintura" aria-label="Cintura"><input name="ca" type="number" step="0.1" placeholder="Cadera" aria-label="Cadera"><input name="br" type="number" step="0.1" placeholder="Brazo" aria-label="Brazo"></div><button class="btn" style="width:100%">Guardar medidas</button></form></section>
  <section class="card"><h2>Fotos de progreso</h2>
    <p class="mut" style="margin-top:0">Guarda fotos locales (se comprimen automáticamente en tu dispositivo).</p>
    <form data-f="photo" class="fl">
      <input name="pic" type="file" accept="image/*" required aria-label="Seleccionar foto de progreso">
      <button class="btn" style="flex:0 0 auto">Subir foto</button>
    </form>
    ${cmpHTML}
    ${photos.length ? `<div class="photo-grid">${photos.map(ph => `<div class="photo-card"><img src="${ph.src}" alt="Progreso ${ph.d}" data-a="view-photo" data-id="${ph.id}"><span>${ph.d}${ph.w ? ' · ' + toU(ph.w) + u : ''}</span><button type="button" data-a="del-photo" data-id="${ph.id}" aria-label="Borrar foto">✕</button></div>`).join('')}</div>` : ''}
  </section>
  <section class="card"><h2>Mis anotaciones</h2><form data-f="n"><textarea name="t" required rows="2" placeholder="¿Cómo te sentiste hoy?" aria-label="Anotación"></textarea><button class="btn" style="margin-top:8px">Añadir</button></form>${aliveNotes.map(x => `<div class="row"><div><span class="mut">${x.d}</span><br>${esc(x.t)}</div><button class="btn g" data-a="deln" data-id="${x.id}" aria-label="Borrar anotación">Borrar</button></div>`).join('')}</section>
  ${ui.onboarding ? `<div class="guide-box">
    <h3><span>⚙️ Sobre los Ajustes</span><span class="pr-pill" style="margin:0">Tip</span></h3>
    <p>Para mantener la pantalla limpia, las opciones para cambiar entre <b>modo claro/oscuro</b>, elegir unidades (<b>kg o lb</b>) y <b>exportar respaldos</b> de tu progreso están guardadas dentro del botón <b>Configurar</b> aquí abajo.</p>
  </div>` : ''}
  <section class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div><h2 style="margin:0">Ajustes</h2><p class="mut" style="margin:2px 0 0">Tema, unidades (${u}) y respaldo de datos</p></div>
      <button type="button" class="btn g" data-a="open-settings">Configurar</button>
    </div>
  </section>
  ${ui.onboarding ? `<button type="button" class="btn" style="width:100%;margin-bottom:10px" data-a="finish-ob">Estoy listo para crear mi primera rutina →</button>` : ''}
  <button class="btn g" style="width:100%" data-a="out">Cerrar sesión</button>`;
}

export function his() {
  const daily = getDailyStats(), nutStats = getNutritionStats(), prList = Object.values(getPRMap()).sort((a, b) => b.kg - a.kg);
  const mpMap = {}, g = k => mpMap[k] = mpMap[k] || {};
  Object.entries(daily).forEach(([k, st]) => { g(k).sets = st.sets; g(k).vol = st.vol; });
  Object.entries(nutStats).forEach(([k, ns]) => { g(k).kc = ns.kc; g(k).pct = ns.pct; });
  (S.w || []).filter(isAlive).forEach(x => g(x.d).w = x.v);
  (S.n || []).filter(isAlive).forEach(x => g(x.d).n = (g(x.d).n || 0) + 1);
  (S.m || []).filter(isAlive).forEach(x => g(x.d).me = 1);
  const ks = Object.keys(mpMap).sort().reverse();

  return `<h1>Progreso</h1><p class="mut">Constancia, anatomía y récords</p>
  ${renderActivityHeatmap(daily, nutStats)}
  ${renderMuscleHeatmap()}
  <section class="card"><h2>Récords Personales (PR)</h2>
    ${prList.length ? prList.map(p => `<div class="row"><div><b>${esc(p.name)}</b><br><span class="mut">1RM est. ${p.e1rm} kg · ${fmt(p.date, { day: 'numeric', month: 'short' })}</span></div><span class="pr-pill">${p.kg} kg × ${p.reps}</span></div>`).join('') : '<p class="mut">Completa series con peso en Hoy para registrar tus récords.</p>'}
  </section>
  <h2>Historial diario</h2>
  ${ks.length ? ks.map(k => { const o = mpMap[k]; return `<section class="card" style="cursor:pointer" data-a="hm-day" data-d="${k}"><h3 style="margin:0 0 6px">${fmt(k, { weekday: 'short', day: 'numeric', month: 'short' })}</h3>${o.sets ? `<div>Entrenamiento: <b>${o.sets} series</b> (${o.vol.toLocaleString()} kg)</div>` : ''}${o.kc != null ? `<div>Nutrición: <b>${o.kc} kcal</b> (${o.pct}% dieta)</div>` : ''}${o.w ? `<div>Peso: <b>${o.w}</b> kg</div>` : ''}${o.me ? '<div>Medidas registradas</div>' : ''}${o.n ? `<div>Anotaciones: ${o.n}</div>` : ''}</section>`; }).join('') : '<section class="card"><p class="mut">Aún no hay registros. Marca tus series en Hoy para empezar.</p></section>'}`;
}

export function renderExDropdown() {
  const dd = $('#ex-dd'), inp = $('#exn');
  if (!dd || !inp) return;
  if (!ui.exOpen) { dd.style.display = 'none'; return; }
  const q = nz(inp.value), prMap = getPRMap();
  const allNames = [...Object.keys(EXL), ...(S.cx || []).filter(isAlive).map(c => c.n)];
  const filtered = allNames.filter(name => {
    const meta = getExMeta(name);
    const matchMuscle = ui.exFilter === 'all' || (meta.m1 || []).includes(ui.exFilter);
    const matchText = !q || nz(name).includes(q);
    return matchMuscle && matchText;
  });
  dd.style.display = 'block';
  if (!filtered.length) {
    dd.innerHTML = `<div style="padding:12px;font-size:13px;color:var(--mut)">Sin coincidencias en este filtro. Escribe el nombre para crearlo o cambia el músculo.</div>`;
    return;
  }
  const shown = filtered.slice(0, 60);
  dd.innerHTML = shown.map(name => {
    const p = prMap[nz(name)], meta = getExMeta(name);
    const mName = (meta.m1 && meta.m1[0] && MUSCLES[meta.m1[0]]) ? MUSCLES[meta.m1[0]].n.split(' ')[0] : '';
    return `<button type="button" class="ex-opt" data-a="pick-ex" data-n="${esc(name)}" data-kg="${p ? p.kg : ''}">
      <div><b>${esc(name)}</b>${mName ? `<br><span class="mut" style="font-size:11px">${esc(mName)}</span>` : ''}</div>
      ${p ? `<span class="pr-pill" style="margin:0;font-size:11px">PR: ${p.kg}kg×${p.reps}</span>` : '<span class="mut" style="font-size:11px">Nuevo</span>'}
    </button>`;
  }).join('') + (filtered.length > 60 ? `<div style="padding:8px 12px;font-size:12px;color:var(--mut);text-align:center">Mostrando 60 de ${filtered.length}. Escribe para refinar la búsqueda.</div>` : '');
}

export function updateExPRHint() {
  const inp = $('#exn'), box = $('#ex-pr-hint');
  if (!inp || !box) return;
  const val = inp.value.trim();
  if (!val) { box.innerHTML = ''; return; }
  const p = getPRMap()[nz(val)];
  box.innerHTML = p ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 0"><span class="pr-pill" style="margin:0">🏆 Tu PR: ${p.kg} kg × ${p.reps}</span><button type="button" class="btn sm g" data-a="use-pr" data-kg="${p.kg}">Usar ${p.kg} kg</button></div>` : `<p class="mut" style="margin:4px 0;font-size:12px">✨ Ejercicio nuevo (sin marca previa)</p>`;
}

function scrollHeatmapsRight() {
  document.querySelectorAll('.hm-scroll').forEach(el => { el.scrollLeft = el.scrollWidth; });
}

export function render() {
  const a = $('#app');
  if (!S.sessionActive && !S.account) { a.innerHTML = login(); return; }
  const views = { hoy, nut, ej, per, his };
  a.innerHTML = `<main>${views[nav.tab]()}</main><nav><div>${TABS.map(t => t[2] === 'FAB'
    ? `<button data-a="tab" data-t="${t[0]}" class="nav-fab ${nav.tab == t[0] ? 'on' : ''}" aria-label="${t[1]}"><span class="fab-orb">${fabLogo()}</span>${t[1]}</button>`
    : `<button data-a="tab" data-t="${t[0]}" class="${nav.tab == t[0] ? 'on' : ''}" aria-label="${t[1]}">${ic(t[2])}${t[1]}</button>`
  ).join('')}</div></nav>`;
  updateExPRHint();
  renderExDropdown();
  if (nav.tab === 'his') requestAnimationFrame(scrollHeatmapsRight);
}


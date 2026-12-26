import 'server-only';
import { randomBytes } from 'crypto';
import { courseName } from '@/lib/family/courses';
import { FALL_2026_COURSES } from '@/lib/coursesConfig';
import { rows } from '../db';
import { Refusal } from '../http';
import { REGISTRATIONS, actions, type Registration } from './actions';
import type { Staff } from './auth';

/** The papers of the staff site: black on white, one language each. The browser prints them or saves them as a PDF. */
export type Lang = 'en' | 'fr' | 'ar';
const at = { en: 0, fr: 1, ar: 2 } as const;
const W = {
  registration: ['Registration form', 'Formulaire d’inscription', 'استمارة التسجيل'],
  idea: ['Course proposal', 'Proposition de cours', 'اقتراح دورة'],
  attendance: ['Attendance sheet', 'Feuille de présence', 'ورقة الحضور'],
  ideaIntro: ['Do you have an idea for a course at Avenir Souriant? Fill in this form and give it to the administration.', 'Vous avez une idée de cours pour Avenir Souriant ? Remplissez ce formulaire et remettez-le à l’administration.', 'لديكم فكرة دورة في المستقبل الباسم؟ املؤوا هذه الاستمارة وسلّموها إلى الإدارة.'],
  oneSheet: ['One sheet for each student.', 'Une feuille par élève.', 'ورقة واحدة لكل طالب.'],
  who: ['Who is registering?', 'Qui s’inscrit ?', 'من المسجَّل؟'],
  child: ['My child (under 18)', 'Mon enfant (moins de 18 ans)', 'طفلي (أقل من 18 سنة)'], self: ['Myself (18 or older)', 'Moi-même (18 ans ou plus)', 'أنا (18 سنة أو أكثر)'],
  contact: ['Contact person', 'Personne à joindre', 'الشخص المسؤول'], name: ['Full name', 'Nom complet', 'الاسم الكامل'],
  relation: ['Relationship to the student', 'Lien avec l’élève', 'الصلة بالطالب'], mother: ['Mother', 'Mère', 'الأم'], father: ['Father', 'Père', 'الأب'], guardian: ['Legal guardian', 'Tuteur légal', 'الوصي القانوني'], other: ['Other:', 'Autre :', 'غير ذلك:'],
  email: ['Email', 'Courriel', 'البريد الإلكتروني'], phone: ['Phone', 'Téléphone', 'الهاتف'], language: ['Preferred language', 'Langue préférée', 'اللغة المفضلة'],
  french: ['French', 'Français', 'الفرنسية'], english: ['English', 'Anglais', 'الإنجليزية'], arabic: ['Arabic', 'Arabe', 'العربية'],
  student: ['Student', 'Élève', 'الطالب'], born: ['Date of birth (year-month-day)', 'Date de naissance (année-mois-jour)', 'تاريخ الميلاد (سنة-شهر-يوم)'],
  female: ['Girl / Woman', 'Fille / Femme', 'أنثى'], male: ['Boy / Man', 'Garçon / Homme', 'ذكر'], grade: ['School grade or level of education', 'Niveau scolaire ou d’études', 'الصف الدراسي أو المستوى التعليمي'],
  course: ['Course', 'Cours', 'الدورة'], payment: ['How do you prefer to pay?', 'Comment préférez-vous payer ?', 'كيف تفضلون الدفع؟'], cash: ['Cash', 'Argent comptant', 'نقدًا'], transfer: ['Interac e-Transfer', 'Virement Interac', 'تحويل Interac'],
  agree: ['Agreement', 'Accord', 'الموافقة'],
  consent: [
    'I am the student (18 or older), or I am allowed to register this child. The information above is correct. I agree that Avenir Souriant uses it to register the student, organise the classes and contact me, as explained at avenirsouriant.com/privacy, and I agree to pay the fees of the course.',
    'Je suis l’élève (18 ans ou plus) ou je suis autorisé(e) à inscrire cet enfant. Les renseignements ci-dessus sont exacts. J’accepte qu’Avenir Souriant les utilise pour inscrire l’élève, organiser les cours et me joindre, comme l’explique avenirsouriant.com/privacy, et j’accepte de payer les frais du cours.',
    'أنا الطالب (18 سنة أو أكثر) أو أنا مخوَّل بتسجيل هذا الطفل. المعلومات أعلاه صحيحة. أوافق على أن يستخدمها المستقبل الباسم لتسجيل الطالب وتنظيم الدروس والتواصل معي، كما هو موضح في avenirsouriant.com/privacy، وأوافق على دفع رسوم الدورة.'],
  sign: ['Signature', 'Signature', 'التوقيع'], date: ['Date', 'Date', 'التاريخ'], office: ['For the administration', 'Réservé à l’administration', 'خاص بالإدارة'],
  received: ['Received by', 'Reçu par', 'استلمها'], entered: ['Entered on the staff site', 'Inscrit sur le site du personnel', 'أُدخلت في موقع الموظفين'],
  about: ['About you', 'À propos de vous', 'عنكم'], experience: ['Your experience with this subject', 'Votre expérience dans ce domaine', 'خبرتكم في هذا الموضوع'],
  theCourse: ['The course', 'Le cours', 'الدورة'], title: ['Name of the course', 'Nom du cours', 'اسم الدورة'], learn: ['What will the students learn?', 'Qu’apprendront les élèves ?', 'ماذا سيتعلم الطلاب؟'],
  teacher: ['Who will teach it?', 'Qui l’enseignera ?', 'من سيدرّسها؟'], meMyself: ['Me', 'Moi', 'أنا'], forWhom: ['For whom?', 'Pour qui ?', 'لمن؟'], ages: ['Ages: from ______ to ______', 'Âges : de ______ à ______', 'الأعمار: من ______ إلى ______'],
  everyone: ['Everyone', 'Tous', 'الجميع'], girls: ['Girls or women only', 'Filles ou femmes seulement', 'للإناث فقط'], boys: ['Boys or men only', 'Garçons ou hommes seulement', 'للذكور فقط'],
  taught: ['Taught in', 'Enseigné en', 'لغة التدريس'], when: ['When and where', 'Quand et où', 'متى وأين'], days: ['Days and times', 'Jours et heures', 'الأيام والأوقات'], start: ['First class', 'Premier cours', 'أول درس'], count: ['Number of classes', 'Nombre de cours', 'عدد الدروس'],
  place: ['Place', 'Lieu', 'المكان'], centre: ['At the centre', 'Au centre', 'في المركز'], online: ['Online', 'En ligne', 'عبر الإنترنت'], size: ['Students: at least ______, at most ______', 'Élèves : au moins ______, au plus ______', 'عدد الطلاب: على الأقل ______، على الأكثر ______'],
  price: ['Suggested price: $ ________', 'Prix suggéré : ________ $', 'السعر المقترح: ________ $'], perClass: ['per class', 'par cours', 'لكل درس'], perCourse: ['for the whole course', 'pour tout le cours', 'للدورة كاملة'],
  needs: ['Room and material needed', 'Salle et matériel nécessaires', 'القاعة والمواد اللازمة'],
  ideaConsent: ['I agree that Avenir Souriant keeps this form and contacts me about this course. Giving it does not mean that the course is accepted.', 'J’accepte qu’Avenir Souriant garde ce formulaire et me joigne au sujet de ce cours. Le remettre ne veut pas dire que le cours est accepté.', 'أوافق على أن يحتفظ المستقبل الباسم بهذه الاستمارة ويتواصل معي بشأن هذه الدورة. تسليمها لا يعني قبول الدورة.'],
  decision: ['Decision', 'Décision', 'القرار'], accepted: ['Accepted', 'Accepté', 'مقبولة'], later: ['Later', 'Plus tard', 'لاحقًا'], declined: ['Declined', 'Refusé', 'مرفوضة'],
  room: ['Room', 'Salle', 'القاعة'], teacherIs: ['Teacher', 'Enseignant(e)', 'المعلّم'], marks: ['P present, L late, A absent, E excused', 'P présent, R en retard, A absent, E excusé', 'ح حاضر، ت متأخر، غ غائب، ع بعذر'],
  print: ['Print or save as PDF', 'Imprimer ou enregistrer en PDF', 'طباعة أو حفظ بصيغة PDF'], answers: ['Other answers', 'Autres réponses', 'إجابات أخرى'],
  status: ['Status', 'Statut', 'الحالة'], sent: ['Received on', 'Reçue le', 'تاريخ الاستلام'], note: ['Staff note', 'Note du personnel', 'ملاحظة الموظفين'],
} satisfies Record<string, [string, string, string]>;
const STATUS: Record<Registration['status'], [string, string, string]> = {
  new: ['New', 'Nouvelle', 'جديد'], contacted: ['Contacted', 'Contactée', 'تم التواصل'], waitlist: ['Waiting list', 'Liste d’attente', 'قائمة الانتظار'],
  placed: ['In a class', 'Dans un cours', 'في درس'], declined: ['Declined', 'Refusée', 'مرفوض'], withdrawn: ['Withdrawn', 'Retirée', 'منسحب'],
};

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const word = (l: Lang) => (k: keyof typeof W) => esc(W[k][at[l]].replace(/ (?=[?:])/g, '\u00a0'));
const line = (label: string, value: unknown = '', wide = false) => `<div class="f${wide ? ' w' : ''}"><small>${label}</small><b dir="auto">${esc(value)}</b></div>`;
const box = (label: string, on = false) => `<span class="c"><i>${on ? '✕' : ''}</i>${label}</span>`;
const blank = (label: string, lines: number) => `<div class="f w r"><small>${label}</small>${'<b></b>'.repeat(lines)}</div>`;
const day = (iso: string | Date) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

function page(l: Lang, title: string, body: string, landscape = false): Response {
  const nonce = randomBytes(12).toString('base64');
  const html = `<!doctype html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title} - Avenir Souriant</title><style>
@page{size:letter${landscape ? ' landscape' : ''};margin:11mm 14mm}*{box-sizing:border-box}:root{--ink:#0b3a31;--line:#5f7a73}
body{font:10.5pt/1.35 "IBM Plex Sans","IBM Plex Sans Arabic",Arial,"Noto Sans Arabic","Geeza Pro",sans-serif;color:#111;background:#fff;max-width:${landscape ? '250mm' : '188mm'};margin:0 auto;padding:14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2{font-family:Literata,"Noto Naskh Arabic",Georgia,"Times New Roman",serif;font-weight:600;color:var(--ink)}header{display:flex;align-items:center;gap:16px;border-bottom:2.5pt solid #f59c10;padding-bottom:9px}header img{width:72px}h1{font-size:21pt;margin:0;line-height:1.15}header p{margin:2px 0 0;font-size:8.5pt}
h2{font-size:12.5pt;line-height:1.25;margin:0}section{display:grid;grid-template-columns:34mm minmax(0,1fr);column-gap:6mm;padding:9px 0;border-bottom:.5pt solid #b9c8c2;break-inside:avoid}section>div>:first-child{margin-top:0}.g{display:flex;flex-wrap:wrap;gap:7px 18px}.f{flex:1 1 40%;min-width:0}.f.w{flex-basis:100%}small{display:block;font-size:8.5pt;color:#333}.f b{display:block;min-height:25px;padding-top:4px;border-bottom:.75pt solid var(--line);font-weight:500;overflow-wrap:anywhere}
.r b{min-height:33px}.roomy .f b{min-height:34px}.roomy p{margin:12px 0}.roomy section{padding-block:15px}.back{break-before:page}.c{display:inline-flex;vertical-align:middle;align-items:center;gap:7px;margin-inline-end:18px;padding:2.5px 0}.c i{flex:none;width:14px;height:14px;border:1pt solid var(--ink);border-radius:3px;font:700 11px/12px Arial;text-align:center}.two{columns:2;column-gap:14px}.two .c{display:flex;margin:0;break-inside:avoid}
.o{border:0;border-radius:9px;background:#eef5ee;padding:10px 12px;margin-top:11px}p{margin:6px 0}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{border:.6pt solid var(--line);padding:4px 5px;text-align:center;height:27px;font-size:9.5pt}thead th{background:#eef5ee;color:var(--ink)}th:first-child,td:first-child{text-align:start;min-width:46mm}tr{break-inside:avoid}body>h2{font-size:15pt;margin-top:12px;text-align:start}
button{font:inherit;font-weight:600;min-height:48px;padding:10px 24px;border:0;border-radius:99px;background:var(--ink);color:#fff;margin-bottom:18px;cursor:pointer}button:focus-visible{outline:3px solid #f59c10;outline-offset:3px}@media print{button{display:none}body{padding:0;max-width:none}}
@media screen and (max-width:640px){section{grid-template-columns:minmax(0,1fr);row-gap:6px}.two{columns:1}.f{flex-basis:100%}table{display:block;overflow-x:auto}}
</style></head><body><button type="button">${word(l)('print')}</button><header><img src="/images/logo.png" alt=""><div><h1>${title}</h1><p>Avenir Souriant · 1325 Rue Cartier, Saint-Laurent, QC H4L 2N6 · <bdi>(514) 581-5305</bdi> · administration@avenirsouriant.com</p></div></header>${body}<script nonce="${nonce}">document.querySelector('button').onclick=()=>print()</script></body></html>`;
  return new Response(html, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'Content-Security-Policy': `default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'`,
  } });
}

function registration(l: Lang, r?: Registration): Response {
  const t = word(l), a = r?.answers ?? {}, web = r?.source !== 'learn-arabic';
  const is = (value: string | undefined, ...names: string[]) => names.some((n) => n.toLowerCase() === value?.toLowerCase());
  const own = !!r && web && (is(a.relationship, 'Does not apply', 'self') || (!a.relationship && r.contactName === r.studentName));
  const relation = r && web && !own ? a.relationship : '', known = is(relation, 'Mother', 'Father', 'Legal Guardian');
  const paid = r && web ? a.payment : '', paidKnown = is(paid, 'Cash', 'e-Transfer');
  const courses = FALL_2026_COURSES.filter((c) => c.isActive), listed = courses.some((c) => c.id === r?.courseId);
  const section = (title: string, body: string) => `<section><h2>${title}</h2><div>${body}</div></section>`;
  return page(l, t('registration'), [
    r ? '' : `<p>${t('oneSheet')}</p>`,
    section(t('who'), box(t('child'), !!r && web && !own) + box(t('self'), own)),
    section(t('contact'), `<div class="g">${line(t('name'), r?.contactName)}${line(t('phone'), r?.contactPhone)}${line(t('email'), r?.contactEmail, true)}</div><p>${t('relation')}<br>${box(t('mother'), is(relation, 'Mother'))}${box(t('father'), is(relation, 'Father'))}${box(t('guardian'), is(relation, 'Legal Guardian'))}${box(`${t('other')} ${relation && !known ? esc(relation) : '______________'}`, !!relation && !known)}</p><p>${t('language')}<br>${box(t('french'), r?.language === 'fr')}${box(t('english'), r?.language === 'en')}${box(t('arabic'), r?.language === 'ar')}</p>`),
    section(t('student'), `<div class="g">${line(t('name'), r?.studentName)}${line(t('born'), r?.dateOfBirth)}${line(t('grade'), web ? a.education : '')}<div class="f">${box(t('female'), is(a.gender, 'Female'))}${box(t('male'), is(a.gender, 'Male'))}</div></div>`),
    section(t('course'), `<div class="two">${courses.map((c) => box(esc(courseName(c.id, l, c.name)), c.id === r?.courseId)).join('')}${box(`${t('other')} ${r && !listed ? esc(r.courseTitle) : '______________'}`, !!r && !listed)}</div>`),
    section(t('payment'), box(t('cash'), is(paid, 'Cash')) + box(t('transfer'), is(paid, 'e-Transfer')) + box(`${t('other')} ${paid && !paidKnown ? esc(paid) : '______________'}`, !!paid && !paidKnown)),
    web ? '' : section(t('answers'), `<div class="g">${Object.entries(a).map(([k, v]) => line(esc(k), v)).join('')}</div>`),
    section(t('agree'), `<p>${t('consent')}</p><div class="g">${line(t('sign'))}${line(t('date'))}</div>`),
    `<section class="o"><h2>${t('office')}</h2><div><div class="g">${line(t('received'))}${line(t('date'), r ? day(r.createdAt) : '')}</div><p>${box(t('entered'), !!r)}</p></div></section>`,
  ].join(''));
}

function idea(l: Lang): Response {
  const t = word(l), section = (title: string, body: string) => `<section><h2>${title}</h2><div>${body}</div></section>`;
  return page(l, t('idea'), [ // two sides, with room to write by hand
    `<div class="roomy"><p>${t('ideaIntro')}</p>`,
    section(t('about'), `<div class="g">${line(t('name'))}${line(t('phone'))}${line(t('email'), '', true)}${blank(t('experience'), 3)}</div>`),
    section(t('theCourse'), `<div class="g">${line(t('title'), '', true)}${blank(t('learn'), 6)}</div><p>${t('teacher')} ${box(t('meMyself'))}${box(`${t('other')} __________________________`)}</p><p>${t('forWhom')} ${t('ages')}<br>${box(t('everyone'))}${box(t('girls'))}${box(t('boys'))}</p><p>${t('taught')}: ${box(t('french'))}${box(t('english'))}${box(t('arabic'))}</p>`),
    '<div class="back"></div>',
    section(t('when'), `<div class="g">${line(t('days'), '', true)}${line(t('start'))}${line(t('count'))}</div><p>${t('place')}: ${box(t('centre'))}${box(t('online'))}</p><p>${t('size')}</p><p>${t('price')} ${box(t('perClass'))}${box(t('perCourse'))}</p><div class="g">${blank(t('needs'), 3)}</div>`),
    section(t('agree'), `<p>${t('ideaConsent')}</p><div class="g">${line(t('sign'))}${line(t('date'))}</div>`),
    `<section class="o"><h2>${t('office')}</h2><div><div class="g">${line(t('received'))}${line(t('date'))}</div><p>${t('decision')}: ${box(t('accepted'))}${box(t('later'))}${box(t('declined'))}</p></div></section></div>`,
  ].join(''));
}

/** The next ten class days, or the last ten when the class is over. A teacher prints their own classes only (classes.get checks). */
async function attendance(l: Lang, staff: Staff, id: string): Promise<Response> {
  const t = word(l), c = await actions['classes.get'].run(staff, { id }), held = c.sessions.filter((s) => !s.cancelled);
  const next = held.filter((s) => s.date >= day(new Date())), days = next.length ? next.slice(0, 10) : held.slice(-10);
  const columns = days.length ? days.map((s) => `<bdi>${s.date.slice(5)}</bdi>`) : Array<string>(10).fill('');
  const names = [...c.students.filter((s) => s.active).map((s) => s.fullName), '', '', ''];
  return page(l, t('attendance'), `<h2 dir="auto">${esc(c.title)}</h2><p>${t('teacherIs')}: ${esc(c.teacher ?? '______________')} · ${t('room')}: ${esc(c.room || '______')} · ${days.length ? `<bdi>${days[0].date}</bdi> – <bdi>${days.at(-1)!.date}</bdi>` : ''}</p><p>${t('marks')}</p><table><thead><tr><th>${t('name')}</th>${columns.map((d) => `<th>${d}</th>`).join('')}</tr></thead><tbody>${names.map((n) => `<tr><td dir="auto">${esc(n)}</td>${'<td></td>'.repeat(columns.length)}</tr>`).join('')}</tbody></table>`, true);
}

/** UTF-16 with tabs: Excel opens it with its accents and Arabic, in French and English alike. A cell can never run as a formula. */
async function list(l: Lang): Promise<Response> {
  const t = (k: keyof typeof W) => W[k][at[l]];
  const cell = (v: unknown) => { const s = String(v ?? '').replace(/\s+/g, ' '); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
  const all = await rows<Registration>(`${REGISTRATIONS} order by r.created_at desc`);
  const table = [
    [t('sent'), t('status'), t('student'), t('born'), t('course'), t('contact'), t('email'), t('phone'), t('language'), t('payment'), t('note')],
    ...all.map((r) => [day(r.createdAt), STATUS[r.status][at[l]], r.studentName, r.dateOfBirth, courseName(r.courseId, l, r.courseTitle), r.contactName, r.contactEmail, r.contactPhone, r.language, r.answers.payment, r.staffNote]),
  ];
  return new Response(Buffer.from(`\ufeff${table.map((x) => x.map(cell).join('\t')).join('\r\n')}`, 'utf16le'), { headers: {
    'Content-Type': 'text/csv; charset=utf-16le', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="avenir-registrations-${day(new Date())}.csv"`,
  } });
}

export async function paper(staff: Staff, kind: string, l: Lang, id: string | null): Promise<Response> {
  if (kind === 'idea') return idea(l);
  if (kind === 'attendance') return attendance(l, staff, id ?? '');
  if (staff.role === 'teacher') throw new Refusal(403, 'not_allowed');
  if (kind === 'list') return list(l);
  if (!id) return registration(l);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) throw new Refusal(400, 'invalid:id');
  const [r] = await rows<Registration>(`${REGISTRATIONS} where r.id = $1`, [id]);
  if (!r) throw new Refusal(404, 'not_found');
  return registration(l, r);
}

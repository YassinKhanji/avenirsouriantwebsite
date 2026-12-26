import type { Language } from '@/contexts/LanguageContext';
import { checkCourseEligibility, FALL_2026_COURSES } from '@/lib/coursesConfig';
import type { Gender, Words } from './types';

interface CourseWords { name: Words; when: Words | Record<Gender, Words>; price: Words }
const session: Words = { en: '$15 per session attended', fr: '15\u00a0$ par séance suivie', ar: '15\u00a0$ عن كل جلسة يحضرها' };
const week: Words = { en: 'Monday to Friday, 8:00 AM to 4:00 PM', fr: 'Du lundi au vendredi, de 8\u00a0h à 16\u00a0h', ar: 'من الاثنين إلى الجمعة، 8:00 ص إلى 4:00 م' };
const asked: Words = { en: 'The centre will tell you the days', fr: 'Le centre vous dira les jours', ar: 'سيخبركم المركز بالأيام' };
const soon: Words = { en: 'New dates soon', fr: 'Nouvelles dates bientôt', ar: 'مواعيد جديدة قريبًا' };
/** The same courses as on the site, in the few words a card needs. */
const COURSES: Record<string, CourseWords> = {
  'foundation-arabic-6-8': { name: { en: 'Arabic, ages 6 to 8', fr: 'Arabe, 6 à 8 ans', ar: 'العربية، من 6 إلى 8 سنوات' }, when: week, price: session },
  'arabic-language-8-12': { name: { en: 'Arabic, ages 8 to 12', fr: 'Arabe, 8 à 12 ans', ar: 'العربية، من 8 إلى 12 سنة' }, when: week, price: session },
  'reading-skills-girls-8-14': { name: { en: 'Arabic reading for girls, ages 8 to 14', fr: 'Lecture arabe pour filles, 8 à 14 ans', ar: 'القراءة العربية للفتيات، من 8 إلى 14 سنة' }, when: asked, price: session },
  'reading-skills-boys-12-14': { name: { en: 'Arabic reading for boys, ages 12 to 14', fr: 'Lecture arabe pour garçons, 12 à 14 ans', ar: 'القراءة العربية للفتيان، من 12 إلى 14 سنة' }, when: asked, price: session },
  'foundation-arabic-16-plus': { name: { en: 'Arabic for beginners, ages 16 and over', fr: 'Arabe pour débutants, 16 ans et plus', ar: 'العربية للمبتدئين، من 16 سنة' }, when: { female: { en: 'Women: Thursdays, 6:00 to 8:00 PM', fr: 'Femmes : le jeudi, de 18\u00a0h à 20\u00a0h', ar: 'النساء: الخميس، 6:00 إلى 8:00 م' }, male: { en: 'Men: Sundays, 6:00 to 8:00 PM', fr: 'Hommes : le dimanche, de 18\u00a0h à 20\u00a0h', ar: 'الرجال: الأحد، 6:00 إلى 8:00 م' } }, price: session },
  'homeschooling-support': { name: { en: 'Homeschooling support', fr: 'Soutien à l’école à la maison', ar: 'دعم التعليم المنزلي' }, when: { en: 'Monday to Friday, 9:00 AM to 1:00 PM', fr: 'Du lundi au vendredi, de 9\u00a0h à 13\u00a0h', ar: 'من الاثنين إلى الجمعة، 9:00 ص إلى 1:00 م' }, price: { en: '$149 per month and up', fr: 'À partir de 149\u00a0$ par mois', ar: 'ابتداءً من 149\u00a0$ في الشهر' } },
  'cybersecurity-14-plus': { name: { en: 'Cybersecurity, ages 14 and over', fr: 'Cybersécurité, 14 ans et plus', ar: 'الأمن السيبراني، من 14 سنة' }, when: soon, price: { en: '$150 for the course', fr: '150\u00a0$ pour le cours', ar: '150\u00a0$ للدورة' } },
  'chess-beginners-9-14': { name: { en: 'Chess for boys, ages 9 to 14', fr: 'Échecs pour garçons, 9 à 14 ans', ar: 'الشطرنج للفتيان، من 9 إلى 14 سنة' }, when: soon, price: { en: '$120 for the course', fr: '120\u00a0$ pour le cours', ar: '120\u00a0$ للدورة' } },
};
export const courseName = (id: string, l: Language, other = id) => COURSES[id]?.name[l] ?? other;
export const coursePrice = (id: string, l: Language) => COURSES[id]?.price[l] ?? '';
export const courseWhen = (id: string, l: Language, g: Gender | null) => { const w = COURSES[id]?.when; return !w ? '' : 'en' in w ? w[l] : g ? w[g][l] : `${w.female[l]} / ${w.male[l]}`; };
/** Only what this person may take, with the courses that have dates first. */
export const coursesFor = (who: { age: number; gender: Gender; me: boolean }) => FALL_2026_COURSES
  .filter((c) => c.isActive && COURSES[c.id] && (who.me ? c.isAdultEligible && who.age >= 18 : c.isChildEligible && who.age < 18) && checkCourseEligibility(c, { age: who.age, gender: who.gender, pathway: who.me ? 'adult' : 'parent' }).eligible)
  .map((c) => c.id).sort((a, b) => Number(COURSES[a].when === soon) - Number(COURSES[b].when === soon));

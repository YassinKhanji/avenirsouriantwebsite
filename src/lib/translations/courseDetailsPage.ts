import type { Language } from '@/contexts/LanguageContext';

export interface CourseDetailsPageTranslations {
  all: string;
  facts: string;
  who: string;
  when: string;
  price: string;
  where: string;
  register: string;
  questions: string;
  lastSession: string;
  more: string;
  groups: string;
  plans: string;
  month: string;
  term: string;
  year: string;
  helps: string;
  weeks: string;
  learn: string;
  tools: string;
  teachers: string;
  details: string;
}

export const COURSE_DETAILS_PAGE_TRANSLATIONS: Record<Language, CourseDetailsPageTranslations> = {
  en: {
    all: 'All programs', facts: 'At a glance', who: 'For', when: 'When', price: 'Price', where: 'Where', register: 'Register', questions: 'Questions? Call',
    lastSession: 'New dates are coming. The dates further down are from the session that has just ended. Register now and we will write to you when the next one is set.',
    more: 'Read more about this program', groups: 'The groups', plans: 'Three ways to join', month: '1 month', term: '1 term', year: 'School year',
    helps: 'What we help parents with', weeks: 'The program, step by step', learn: 'What you will learn', tools: 'Tools and materials', teachers: 'Who teaches', details: 'All the details',
  },
  fr: {
    all: 'Tous les programmes', facts: 'En bref', who: 'Pour', when: 'Quand', price: 'Prix', where: 'Où', register: 'S’inscrire', questions: 'Des questions ? Appelez le',
    lastSession: 'De nouvelles dates arrivent. Les dates indiquées plus bas sont celles de la session qui vient de se terminer. Inscrivez-vous dès maintenant et nous vous écrirons dès que la prochaine sera fixée.',
    more: 'En savoir plus sur ce programme', groups: 'Les groupes', plans: 'Trois formules', month: '1 mois', term: '1 session', year: 'Année scolaire',
    helps: 'Ce que nous facilitons aux parents', weeks: 'Le programme, étape par étape', learn: 'Ce que vous apprendrez', tools: 'Outils et matériel', teachers: 'Qui enseigne', details: 'Tous les détails',
  },
  ar: {
    all: 'جميع البرامج', facts: 'باختصار', who: 'لمن', when: 'متى', price: 'السعر', where: 'أين', register: 'سجّل', questions: 'لديك سؤال؟ اتصل على',
    lastSession: 'مواعيد جديدة قريباً. التواريخ المذكورة أدناه تخص الدورة التي انتهت للتو. سجّل الآن وسنراسلك عند تحديد موعد الدورة القادمة.',
    more: 'اقرأ المزيد عن هذا البرنامج', groups: 'المجموعات', plans: 'ثلاث صيغ للاشتراك', month: 'شهر واحد', term: 'فصل واحد', year: 'السنة الدراسية',
    helps: 'بماذا نساعد أولياء الأمور', weeks: 'البرنامج خطوة بخطوة', learn: 'ماذا ستتعلّم', tools: 'الأدوات والمواد', teachers: 'من يدرّس', details: 'كل التفاصيل',
  },
};

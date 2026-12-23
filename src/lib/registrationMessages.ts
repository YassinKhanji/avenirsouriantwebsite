import type { FormLang } from '@/lib/registrationI18n';

/**
 * French and Arabic for the messages, choices and summaries that the form keeps in English.
 * The form still stores and sends the English values, so the emails the centre receives do not change.
 */
const T: Record<string, [fr: string, ar: string]> = {
  'Parent/Guardian full name is required': ['Écrivez le nom complet du parent ou tuteur', 'اكتب الاسم الكامل لولي الأمر'],
  'Please select your relationship to the student': ['Choisissez votre lien avec l’élève', 'اختر صلة قرابتك بالطالب'],
  'Please specify your relationship': ['Précisez votre lien', 'حدّد صلة القرابة'],
  'Email address is required': ['Écrivez votre adresse courriel', 'اكتب بريدك الإلكتروني'],
  'Invalid email format': ['Vérifiez l’adresse : il manque peut-être le @ ou la fin', 'تحقّق من البريد: قد ينقصه الرمز @ أو نهايته'],
  'Phone number is required': ['Écrivez votre numéro de téléphone', 'اكتب رقم هاتفك'],
  'Please select a preferred language': ['Choisissez une langue', 'اختر لغة'],
  'Full name is required': ['Écrivez votre nom complet', 'اكتب اسمك الكامل'],
  'Date of birth is required': ['Indiquez la date de naissance', 'أدخل تاريخ الميلاد'],
  'Please select your gender': ['Choisissez une réponse', 'اختر إجابة'],
  'Please select gender': ['Choisissez une réponse', 'اختر إجابة'],
  'Student full name is required': ['Écrivez le nom complet de l’élève', 'اكتب الاسم الكامل للطالب'],
  'Please select a course for this student': ['Choisissez un cours pour cet élève', 'اختر دورة لهذا الطالب'],
  'Student is not eligible for this course': ['Ce cours ne convient pas à cet élève', 'هذه الدورة لا تناسب هذا الطالب'],
  'Please select current level of education': ['Choisissez le niveau d’études', 'اختر المستوى التعليمي'],
  'Please select your current level of education': ['Choisissez votre niveau d’études', 'اختر مستواك التعليمي'],
  'Please select current school grade': ['Choisissez l’année scolaire', 'اختر الصف الدراسي'],
  'Please specify your education level': ['Précisez le niveau d’études', 'حدّد المستوى التعليمي'],
  'Please specify your level of education': ['Précisez votre niveau d’études', 'حدّد مستواك التعليمي'],
  'Please select a course': ['Choisissez un cours', 'اختر دورة'],
  'Please select a preferred payment method': ['Choisissez un mode de paiement', 'اختر طريقة الدفع'],
  'Please specify your payment method': ['Précisez le mode de paiement', 'حدّد طريقة الدفع'],
  'You must confirm and agree to proceed': ['Cochez cette case pour envoyer l’inscription', 'ضع علامة هنا لإرسال التسجيل'],
  'Something went wrong. Please try again.': ['L’envoi n’a pas fonctionné. Réessayez ou appelez-nous au (514) 581-5305.', 'لم يتم الإرسال. حاول مجدداً أو اتصل بنا على ‎(514) 581-5305.'],
  'Network error. Please check your internet connection and try again.': ['Pas de connexion. Vérifiez votre accès à Internet, puis réessayez.', 'لا يوجد اتصال. تحقّق من الإنترنت ثم حاول مجدداً.'],
  'This course is exclusively for female students.': ['Ce cours est réservé aux filles.', 'هذه الدورة مخصصة للفتيات.'],
  'This course is exclusively for male students.': ['Ce cours est réservé aux garçons.', 'هذه الدورة مخصصة للفتيان.'],
  'You must be 18 or older to register yourself.': ['Il faut avoir 18 ans ou plus pour s’inscrire soi-même.', 'يجب أن يكون عمرك 18 سنة أو أكثر لتسجّل بنفسك.'],
  'We use it to show the courses for that age.': ['Elle sert à montrer les cours pour cet âge.', 'نستخدمه لعرض الدورات المناسبة للعمر.'],
  'Register as a parent or guardian': ['Inscrire en tant que parent ou tuteur', 'التسجيل كولي أمر'],
  'Student and course': ['L’élève et son cours', 'الطالب والدورة'],
  'Your studies and your course': ['Vos études et votre cours', 'دراستك ودورتك'],
  "Student's Full Name": ['Nom complet de l’élève', 'الاسم الكامل للطالب'],
  'You can register all your children at once.': ['Vous pouvez inscrire tous vos enfants en une seule fois.', 'يمكنك تسجيل جميع أطفالك دفعة واحدة.'],
  'These courses are open to adults:': ['Ces cours sont ouverts aux adultes :', 'هذه الدورات متاحة للكبار:'],
  'Check your answers and choose how you prefer to pay.': ['Vérifiez vos réponses et choisissez comment vous préférez payer.', 'راجع إجاباتك واختر طريقة الدفع التي تفضّلها.'],
  'Your registration': ['Votre inscription', 'تسجيلك'],
  Name: ['Nom', 'الاسم'],
  Email: ['Courriel', 'البريد الإلكتروني'],
  Phone: ['Téléphone', 'الهاتف'],
  Language: ['Langue', 'اللغة'],
  Payment: ['Paiement', 'الدفع'],
  Course: ['Cours', 'الدورة'],
  Session: ['Séance', 'الموعد'],
  Education: ['Études', 'الدراسة'],
  Born: ['Date de naissance', 'تاريخ الميلاد'],
  'Back to the home page': ['Retour à l’accueil', 'العودة إلى الصفحة الرئيسية'],
  'See the programs': ['Voir les programmes', 'عرض البرامج'],
  English: ['Anglais', 'الإنجليزية'],
  French: ['Français', 'الفرنسية'],
  Arabic: ['Arabe', 'العربية'],
  Cash: ['Argent comptant', 'نقداً'],
  'e-Transfer': ['Virement Interac', 'تحويل إلكتروني'],
  Other: ['Autre', 'أخرى'],
  Thursday: ['Jeudi', 'الخميس'],
  Sunday: ['Dimanche', 'الأحد'],
  'New dates to be announced': ['Nouvelles dates à venir', 'مواعيد جديدة قريباً'],
  'Monday – Friday mornings (9:00 AM – 1:00 PM)': ['Lundi au vendredi, 9 h à 13 h', 'من الاثنين إلى الجمعة، 9:00 ص – 1:00 م'],
  'Thursday (Women) / Sunday (Men)': ['Jeudi (femmes), dimanche (hommes)', 'الخميس (النساء)، الأحد (الرجال)'],
  Kindergarten: ['Maternelle', 'الروضة'],
  'High School – Grade 10': ['Secondaire 4', 'الثانوية – الصف 10'],
  'High School – Grade 11': ['Secondaire 5', 'الثانوية – الصف 11'],
  'High School – Grade 12': ['12e année', 'الثانوية – الصف 12'],
  CEGEP: ['Cégep', 'سيجيب (CEGEP)'],
  'Undergraduate Studies': ['Études de premier cycle', 'المرحلة الجامعية الأولى'],
  'Graduate Studies': ['Cycles supérieurs', 'الدراسات العليا'],
  'Not currently a student': ['Pas aux études en ce moment', 'لست طالباً حالياً'],
  'e.g. Grandparent, Aunt, Brother': ['p. ex. grand-parent, tante, frère', 'مثال: جدّ، خالة، أخ'],
  'e.g. Vocational Diploma, Certificate': ['p. ex. diplôme professionnel, certificat', 'مثال: دبلوم مهني، شهادة'],
  "e.g. Master's in Engineering, Self-employed": ['p. ex. maîtrise en génie, travail autonome', 'مثال: ماجستير هندسة، عمل حر'],
  'e.g. Cheque, installment plan': ['p. ex. chèque, paiement en plusieurs fois', 'مثال: شيك، دفع على أقساط'],
};

const PATTERNS: [RegExp, fr: string, ar: string][] = [
  [/^Student must be at least 16 years old for this course \(current age: (\d+)\)\.$/, 'Ce cours commence à 16 ans (âge actuel : $1).', 'تبدأ هذه الدورة من عمر 16 سنة (العمر الحالي: $1).'],
  [/^Student is (\d+) years old\. Minimum age for this course is (\d+)\.$/, 'L’élève a $1 ans. Ce cours commence à $2 ans.', 'عمر الطالب $1. تبدأ هذه الدورة من عمر $2.'],
  [/^Student is (\d+) years old\. Maximum age for this course is (\d+)\.$/, 'L’élève a $1 ans. Ce cours s’arrête à $2 ans.', 'عمر الطالب $1. الحد الأعلى لهذه الدورة هو $2.'],
];

export function localize(text: string, lang: FormLang): string {
  if (lang === 'en') return text;
  const i = lang === 'fr' ? 0 : 1;
  if (T[text]) return T[text][i];
  const grade = /^Grade (\d+)$/.exec(text);
  if (grade) {
    const n = Number(grade[1]);
    if (lang === 'ar') return `الصف ${n}`;
    return n <= 6 ? `${n === 1 ? '1re' : `${n}e`} année` : n <= 11 ? `Secondaire ${n - 6}` : '12e année';
  }
  for (const [re, fr, ar] of PATTERNS) if (re.test(text)) return text.replace(re, i ? ar : fr);
  return text;
}

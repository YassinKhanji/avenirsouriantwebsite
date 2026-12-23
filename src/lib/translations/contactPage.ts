import type { Language } from '@/contexts/LanguageContext';

export interface ContactPageTranslations {
  hero: {
    title: string;
    subtitle: string;
  };
  form: {
    heading: string;
    fullName: string;
    email: string;
    phone: string;
    message: string;
    submitBtn: string;
    submittingBtn: string;
    successTitle: string;
    successMessage: string;
    errorRequired: string;
    errorNetwork: string;
  };
}

export const CONTACT_PAGE_TRANSLATIONS: Record<Language, ContactPageTranslations> = {
  en: {
    hero: {
      title: 'Contact',
      subtitle: 'Ask about a class, a level or a schedule, in English, French or Arabic.',
    },
    form: {
      heading: 'Write to us',
      fullName: 'Full Name',
      email: 'Email Address',
      phone: 'Phone Number',
      message: 'Your question (optional)',
      submitBtn: 'Send',
      submittingBtn: 'Sending...',
      successTitle: 'Your message is sent',
      successMessage: 'Someone from the centre will answer you by email or phone.',
      errorRequired: 'Fill in your name, email and phone number.',
      errorNetwork: 'Network error. Please check your connection and try again.',
    },
  },

  fr: {
    hero: {
      title: 'Contact',
      subtitle: 'Posez vos questions sur un cours, un niveau ou un horaire, en français, en anglais ou en arabe.',
    },
    form: {
      heading: 'Écrivez-nous',
      fullName: 'Nom complet',
      email: 'Adresse courriel',
      phone: 'Numéro de téléphone',
      message: 'Votre question (facultatif)',
      submitBtn: 'Envoyer',
      submittingBtn: 'Envoi en cours...',
      successTitle: 'Votre message est envoyé',
      successMessage: 'Quelqu’un du centre vous répondra par courriel ou par téléphone.',
      errorRequired: 'Remplissez votre nom, votre courriel et votre téléphone.',
      errorNetwork: 'Erreur réseau. Veuillez vérifier votre connexion et réessayer.',
    },
  },

  ar: {
    hero: {
      title: 'تواصل معنا',
      subtitle: 'اسألنا عن صف أو مستوى أو موعد، بالعربية أو الفرنسية أو الإنجليزية.',
    },
    form: {
      heading: 'اكتب إلينا',
      fullName: 'الاسم الكامل',
      email: 'البريد الإلكتروني',
      phone: 'رقم الهاتف',
      message: 'سؤالك (اختياري)',
      submitBtn: 'إرسال',
      submittingBtn: 'جارٍ الإرسال...',
      successTitle: 'تم إرسال رسالتك',
      successMessage: 'سيجيبك أحد أعضاء المركز عبر البريد أو الهاتف.',
      errorRequired: 'اكتب اسمك وبريدك الإلكتروني ورقم هاتفك.',
      errorNetwork: 'حدث خطأ في الاتصال بالشبكة. يرجى التحقق من اتصالك والمحاولة مجدداً.',
    },
  },
};

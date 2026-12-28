import type { Language } from '@/contexts/LanguageContext';
import type { PrivacyPage } from './privacyPage';

/** The day this text was last published. Change it whenever the text changes. */
export const TERMS_DATE = '2026-12-28';

// The refund rule is the owner's (2026-12-28). Prices and the discount must stay what the course pages say.
export const TERMS_PAGE: Record<Language, PrivacyPage> = {
  en: {
    title: 'Terms',
    lead: 'What you can expect from the centre, and what we ask of you.',
    updated: 'Updated',
    parts: [
      { h: 'Who we are', body: ['Avenir Souriant, 1325 Rue Cartier, Saint-Laurent, Quebec H4L 2N6. Write to administration@avenirsouriant.com or call (514) 581-5305.'] },
      { h: 'Registering', body: [[
        'You register from your family account. A parent or guardian registers a student under 18.',
        'Sending the form asks for a place. The place is yours when the centre confirms it.',
        'Registering costs nothing. Please keep your information true and up to date, above all the phone number we would call in an emergency.',
      ]] },
      { h: 'Prices and paying', body: [[
        'The price of each course is on its page. You see it before you register.',
        'For classes priced by the session, you pay only for the sessions the student attends. A day away is not charged.',
        'For homeschooling support, you pay for the period you choose: a month, a term or a school year.',
        'When several members of a family take classes, the Arabic courses cost 10% less.',
        'You pay at the centre in cash or by e-Transfer. When the website offers it, you can also pay by card. Stripe handles the card, and we never see its number.',
        'A new price does not apply to the sessions or the period you already agreed to.',
      ]] },
      { h: 'If a class is cancelled or moved', body: [[
        'We tell you by email and in your account as early as we can.',
        'We offer another date. If there is none, or it does not suit you, the session is not charged, or we return what you paid for it.',
      ]] },
      { h: 'If you want to stop', body: [[
        'You can stop at any time. Write to us or tell us at the centre.',
        'If you stop before the third class, we return what you paid for the classes not yet given.',
        'After the second class there are no refunds, except where the law gives you the right to one.',
      ]] },
      { h: 'At the centre', body: [[
        'We want every student to feel safe and respected. We ask the same of students and parents.',
        'If there is a problem, we speak with you first. If it continues, or if someone is in danger, we can end a registration, and we return what was not used.',
        'Please bring and pick up children on time, and tell us who may pick them up.',
        'Tell us about allergies, health needs or anything else that helps us take good care of your child.',
      ]] },
      { h: 'Photos', body: ['We do not publish a photo of a student without the agreement of the student or, under 18, of a parent.'] },
      { h: 'Your account', body: ['Your account is for your family. Do not share your sign-in codes. You can ask us to close it at any time.'] },
      { h: 'The Minna app', body: ['Minna, our app to learn Arabic, is free. It has its own terms.'] },
      { h: 'Your information', body: ['The privacy page says what we keep and why.'] },
      { h: 'Changes and law', body: [
        'If we change these terms in a way that matters, we write to you at least 30 days before. If you do not agree, you can stop with no fee.',
        'The laws of Quebec apply. Nothing here takes away a right the law gives you.',
      ] },
    ],
  },
  fr: {
    title: 'Conditions',
    lead: 'Ce que vous pouvez attendre du centre, et ce que nous vous demandons.',
    updated: 'Mise à jour :',
    parts: [
      { h: 'Qui nous sommes', body: ['Avenir Souriant, 1325, rue Cartier, Saint-Laurent (Québec) H4L 2N6. Écrivez à administration@avenirsouriant.com ou appelez au 514 581-5305.'] },
      { h: 'L’inscription', body: [[
        'Vous vous inscrivez depuis votre compte famille. Un parent ou un tuteur inscrit l’élève de moins de 18 ans.',
        'Envoyer le formulaire, c’est demander une place. La place est à vous quand le centre la confirme.',
        'L’inscription est gratuite. Gardez vos renseignements exacts et à jour, surtout le numéro à appeler en cas d’urgence.',
      ]] },
      { h: 'Les prix et le paiement', body: [[
        'Le prix de chaque cours est sur sa page. Vous le voyez avant de vous inscrire.',
        'Pour les cours payés à la séance, vous payez seulement les séances auxquelles l’élève assiste. Une absence n’est pas facturée.',
        'Pour l’accompagnement à l’école à la maison, vous payez la période choisie : un mois, un trimestre ou une année scolaire.',
        'Quand plusieurs membres d’une famille suivent des cours, les cours d’arabe coûtent 10 % de moins.',
        'Vous payez au centre en argent comptant ou par virement Interac. Quand le site le propose, vous pouvez aussi payer par carte. Stripe s’occupe de la carte, et nous ne voyons jamais son numéro.',
        'Un nouveau prix ne s’applique pas aux séances ni à la période que vous avez déjà acceptées.',
      ]] },
      { h: 'Si un cours est annulé ou déplacé', body: [[
        'Nous vous prévenons par courriel et dans votre compte, le plus tôt possible.',
        'Nous proposons une autre date. S’il n’y en a pas, ou si elle ne vous convient pas, la séance n’est pas facturée, ou nous vous remboursons ce que vous avez payé pour elle.',
      ]] },
      { h: 'Si vous voulez arrêter', body: [[
        'Vous pouvez arrêter à tout moment. Écrivez-nous ou dites-le-nous au centre.',
        'Si vous arrêtez avant le troisième cours, nous vous remboursons les cours qui n’ont pas encore été donnés.',
        'Après le deuxième cours, il n’y a aucun remboursement, sauf si la loi vous y donne droit.',
      ]] },
      { h: 'Au centre', body: [[
        'Nous voulons que chaque élève se sente en sécurité et respecté. Nous demandons la même chose aux élèves et aux parents.',
        'S’il y a un problème, nous vous en parlons d’abord. S’il continue, ou si quelqu’un est en danger, nous pouvons mettre fin à une inscription, et nous remboursons ce qui n’a pas été utilisé.',
        'Amenez les enfants et venez les chercher à l’heure, et dites-nous qui peut venir les chercher.',
        'Parlez-nous des allergies, des besoins de santé et de tout ce qui nous aide à bien prendre soin de votre enfant.',
      ]] },
      { h: 'Les photos', body: ['Nous ne publions aucune photo d’un élève sans son accord ou, avant 18 ans, sans l’accord d’un parent.'] },
      { h: 'Votre compte', body: ['Votre compte est pour votre famille. Ne partagez pas vos codes de connexion. Vous pouvez nous demander de le fermer à tout moment.'] },
      { h: 'L’application Minna', body: ['Minna, notre application pour apprendre l’arabe, est gratuite. Elle a ses propres conditions.'] },
      { h: 'Vos renseignements', body: ['La page Confidentialité dit ce que nous gardons et pourquoi.'] },
      { h: 'Changements et loi', body: [
        'Si nous modifions ces conditions de façon importante, nous vous écrivons au moins 30 jours avant. Si vous n’êtes pas d’accord, vous pouvez arrêter sans frais.',
        'Les lois du Québec s’appliquent. Rien ici ne vous enlève un droit que la loi vous donne.',
      ] },
    ],
  },
  ar: {
    title: 'الشروط',
    lead: 'ما يمكنكم أن تنتظروه من المركز، وما نطلبه منكم.',
    updated: 'آخر تحديث:',
    parts: [
      { h: 'من نحن', body: ['المستقبل الباسم (Avenir Souriant)، 1325 Rue Cartier, Saint-Laurent, Quebec H4L 2N6. اكتبوا إلى administration@avenirsouriant.com أو اتصلوا بالرقم (514) 581-5305.'] },
      { h: 'التسجيل', body: [[
        'تسجّلون من حساب العائلة. ويسجّل أحد الوالدين أو الوصي الطالب الذي يقل عمره عن 18 سنة.',
        'إرسال الاستمارة هو طلب مكان. ويصبح المكان لكم عندما يؤكده المركز.',
        'التسجيل مجاني. نرجو أن تبقى معلوماتكم صحيحة ومحدّثة، وخاصة رقم الهاتف الذي نتصل به في حالات الطوارئ.',
      ]] },
      { h: 'الأسعار والدفع', body: [[
        'سعر كل دورة مكتوب في صفحتها، وترونه قبل التسجيل.',
        'في الدورات المسعّرة بالحصة، تدفعون فقط ثمن الحصص التي يحضرها الطالب. ولا يُحتسب يوم الغياب.',
        'في دعم التعليم المنزلي، تدفعون عن الفترة التي تختارونها: شهر أو فصل أو سنة دراسية.',
        'عندما يدرس عدة أفراد من العائلة، ينخفض سعر دورات اللغة العربية بنسبة 10%.',
        'تدفعون في المركز نقدًا أو بتحويل إلكتروني. وعندما يتيح الموقع ذلك، يمكنكم الدفع بالبطاقة أيضًا. تتولى Stripe أمر البطاقة، ولا نرى رقمها أبدًا.',
        'لا يُطبَّق السعر الجديد على الحصص أو الفترة التي وافقتم عليها من قبل.',
      ]] },
      { h: 'إذا أُلغيت حصة أو تغيّر موعدها', body: [[
        'نخبركم بالبريد الإلكتروني وفي حسابكم في أقرب وقت ممكن.',
        'نقترح موعدًا آخر. وإذا لم يوجد موعد آخر أو لم يناسبكم، فلا تُحتسب الحصة، أو نعيد إليكم ما دفعتموه عنها.',
      ]] },
      { h: 'إذا أردتم التوقف', body: [[
        'يمكنكم التوقف في أي وقت. اكتبوا إلينا أو أخبرونا في المركز.',
        'إذا توقفتم قبل الحصة الثالثة، نعيد إليكم ما دفعتموه عن الحصص التي لم تُعطَ بعد.',
        'بعد الحصة الثانية لا تُعاد المبالغ المدفوعة، إلا إذا أعطاكم القانون الحق في ذلك.',
      ]] },
      { h: 'في المركز', body: [[
        'نريد أن يشعر كل طالب بالأمان والاحترام، ونطلب الأمر نفسه من الطلاب والأهل.',
        'إذا حدثت مشكلة، نتحدث معكم أولًا. وإذا استمرت، أو كان أحد في خطر، يمكننا إنهاء التسجيل، ونعيد إليكم ثمن ما لم يُستخدم.',
        'نرجو إحضار الأطفال واصطحابهم في الموعد، وإخبارنا بمن يُسمح له باصطحابهم.',
        'أخبرونا عن الحساسية أو الاحتياجات الصحية أو أي شيء يساعدنا على العناية بطفلكم.',
      ]] },
      { h: 'الصور', body: ['لا ننشر صورة أي طالب من دون موافقته، أو من دون موافقة أحد الوالدين إذا كان عمره أقل من 18 سنة.'] },
      { h: 'حسابكم', body: ['حسابكم مخصص لعائلتكم. لا تشاركوا رموز الدخول مع أحد. ويمكنكم أن تطلبوا منا إغلاقه في أي وقت.'] },
      { h: 'تطبيق Minna', body: ['Minna، تطبيقنا لتعلّم اللغة العربية، مجاني. وله شروطه الخاصة.'] },
      { h: 'معلوماتكم', body: ['توضّح صفحة الخصوصية ما نحتفظ به ولماذا.'] },
      { h: 'التغييرات والقانون', body: [
        'إذا غيّرنا هذه الشروط تغييرًا مهمًا، نكتب إليكم قبل 30 يومًا على الأقل. وإذا لم توافقوا، يمكنكم التوقف من دون أي رسوم.',
        'تُطبَّق قوانين كيبك. ولا شيء هنا يسلبكم حقًا يمنحكم إياه القانون.',
      ] },
    ],
  },
};

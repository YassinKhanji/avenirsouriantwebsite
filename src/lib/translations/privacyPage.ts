import type { Language } from '@/contexts/LanguageContext';

/** The day this text was last published. Change it whenever the text changes. */
export const PRIVACY_DATE = '2026-12-25';

export interface PrivacyPage {
  title: string;
  lead: string;
  updated: string;
  /** Each part: its heading, then paragraphs (a string) and lists (an array). */
  parts: { h: string; body: (string | string[])[] }[];
}

// Every line describes what the site does today. Check it against the code before changing either.
export const PRIVACY_PAGE: Record<Language, PrivacyPage> = {
  en: {
    title: 'Privacy',
    lead: 'What we collect, why, and what you can ask us to do.',
    updated: 'Updated',
    parts: [
      { h: 'Who we are', body: ['Avenir Souriant, 1325 Rue Cartier, Saint-Laurent, Quebec H4L 2N6. The administration of Avenir Souriant is in charge of protecting personal information: administration@avenirsouriant.com, (514) 581-5305.'] },
      { h: 'What we collect and why', body: [[
        'To answer you and register you: your name, email, phone and preferred language.',
        'To place a student in the right class: their name, date of birth or age, gender, school level, and the courses you choose. Some groups are for girls or for boys only.',
        'To meet with you: the date, time and kind of meeting.',
        'To arrange payment: how you prefer to pay, what is owed and what you paid. We take no cards on this website.',
        'To give you an account, if you make one: your email, and the name and phone you add. You sign in with a code we email you or with Google, which then gives us your name and email. We never see your Google password.',
        'To follow the classes: the student’s group, attendance and teachers’ notes.',
      ], 'We ask only for what we need. If you prefer not to use the website, call us or come to the centre. Without the information needed for a class, we cannot register the student.'] },
      { h: 'Children', body: ['A parent or guardian gives the information of a child under 14 and agrees to its use.'] },
      { h: 'Who can see it', body: [[
        'The people at the centre who handle registrations and classes. Teachers see only their own classes, without payments or phone numbers.',
        'The companies that run our tools, each only for its part: Google (email, calendar, video meetings, the map on our contact page and, if you choose it, sign-in), Vercel (this website), Neon (the database that keeps accounts, registrations and class records), Stripe (only if you pay by card on this website: it receives your card, your email and the amount, and the centre never sees the card number) and Cloudflare (it stands in front of this website and passes on the emails sent to the centre). Vercel and Cloudflare keep normal technical records, such as internet addresses.',
      ], 'We do not sell your information or use it for advertising. We share it with anyone else only if you agree or the law requires it.'] },
      { h: 'Outside Quebec', body: ['These companies can keep information outside Quebec, mainly in the United States, where other laws apply.'] },
      { h: 'On your device', body: ['We remember your language on your own device. If you sign in, a cookie keeps you signed in for up to 30 days, or until you sign out. We use no advertising or tracking cookies. The map comes from Google, which can set its own.'] },
      { h: 'How long we keep it', body: ['As long as we need it for your registration, your classes and what the law asks of us. You can ask us to delete it sooner.'] },
      { h: 'Your rights', body: [
        'You can ask to see your information or your child’s, receive a copy, correct it, take back your agreement, or have it deleted when we no longer need it. Write to us and we answer within 30 days.',
        'If you are not satisfied, tell us first. You can also complain to the Commission d’accès à l’information du Québec: www.cai.gouv.qc.ca.',
        'If an incident could cause you serious harm, we tell you and the Commission.',
      ] },
      { h: 'Changes', body: ['If we change this page in a way that matters, we say so here, with the date.'] },
    ],
  },
  fr: {
    title: 'Confidentialité',
    lead: 'Ce que nous recueillons, pourquoi, et ce que vous pouvez nous demander.',
    updated: 'Mise à jour :',
    parts: [
      { h: 'Qui nous sommes', body: ['Avenir Souriant, 1325, rue Cartier, Saint-Laurent (Québec) H4L 2N6. L’administration d’Avenir Souriant est responsable de la protection des renseignements personnels : administration@avenirsouriant.com, 514 581-5305.'] },
      { h: 'Ce que nous recueillons et pourquoi', body: [[
        'Pour vous répondre et vous inscrire : votre nom, votre courriel, votre téléphone et votre langue préférée.',
        'Pour placer un élève dans le bon groupe : son nom, sa date de naissance ou son âge, son genre, son niveau scolaire et les cours que vous choisissez. Certains groupes sont réservés aux filles ou aux garçons.',
        'Pour vous rencontrer : la date, l’heure et le type de rencontre.',
        'Pour organiser le paiement : le mode de paiement que vous préférez, ce qui est dû et ce que vous avez payé. Aucune carte n’est acceptée sur ce site.',
        'Pour vous donner un compte, si vous en créez un : votre courriel, ainsi que le nom et le téléphone que vous ajoutez. Vous vous connectez avec un code envoyé par courriel ou avec Google, qui nous donne alors votre nom et votre courriel. Nous ne voyons jamais votre mot de passe Google.',
        'Pour suivre les cours : le groupe de l’élève, ses présences et les notes des enseignants.',
      ], 'Nous demandons seulement ce qui est nécessaire. Si vous préférez ne pas utiliser le site, appelez-nous ou venez au centre. Sans les renseignements nécessaires à un cours, nous ne pouvons pas inscrire l’élève.'] },
      { h: 'Les enfants', body: ['Un parent ou un tuteur fournit les renseignements d’un enfant de moins de 14 ans et consent à leur utilisation.'] },
      { h: 'Qui peut les voir', body: [[
        'Les personnes du centre qui s’occupent des inscriptions et des cours. Les enseignants voient seulement leurs propres groupes, sans les paiements ni les numéros de téléphone.',
        'Les entreprises qui font fonctionner nos outils, chacune pour sa partie seulement : Google (courriel, agenda, rencontres vidéo, carte de la page Contact et, si vous le choisissez, connexion), Vercel (ce site), Neon (la base de données qui conserve les comptes, les inscriptions et le suivi des cours), Stripe (seulement si vous payez par carte sur ce site : elle reçoit votre carte, votre courriel et le montant, et le centre ne voit jamais le numéro de la carte) et Cloudflare (devant ce site, et pour acheminer les courriels envoyés au centre). Vercel et Cloudflare gardent des données techniques habituelles, comme les adresses Internet.',
      ], 'Nous ne vendons pas vos renseignements et ne les utilisons pas pour la publicité. Nous les communiquons à d’autres seulement si vous y consentez ou si la loi l’exige.'] },
      { h: 'À l’extérieur du Québec', body: ['Ces entreprises peuvent conserver des renseignements à l’extérieur du Québec, surtout aux États-Unis, où d’autres lois s’appliquent.'] },
      { h: 'Sur votre appareil', body: ['Votre langue est gardée sur votre propre appareil. Si vous vous connectez, un témoin vous garde connecté jusqu’à 30 jours, ou jusqu’à votre déconnexion. Nous n’utilisons aucun témoin publicitaire ou de suivi. La carte vient de Google, qui peut utiliser ses propres témoins.'] },
      { h: 'Durée de conservation', body: ['Aussi longtemps que nécessaire pour votre inscription, vos cours et ce que la loi nous demande. Vous pouvez nous demander de les supprimer plus tôt.'] },
      { h: 'Vos droits', body: [
        'Vous pouvez demander à voir vos renseignements ou ceux de votre enfant, en recevoir une copie, les faire corriger, retirer votre consentement ou les faire supprimer quand nous n’en avons plus besoin. Écrivez-nous et nous répondons dans les 30 jours.',
        'Si vous n’êtes pas satisfait, dites-le-nous d’abord. Vous pouvez aussi porter plainte à la Commission d’accès à l’information du Québec : www.cai.gouv.qc.ca.',
        'Si un incident risque de vous causer un préjudice sérieux, nous vous avisons ainsi que la Commission.',
      ] },
      { h: 'Changements', body: ['Si nous modifions cette page de façon importante, nous l’indiquons ici, avec la date.'] },
    ],
  },
  ar: {
    title: 'الخصوصية',
    lead: 'ما المعلومات التي نجمعها، ولماذا، وما الذي يمكنكم أن تطلبوه منا.',
    updated: 'آخر تحديث:',
    parts: [
      { h: 'من نحن', body: ['المستقبل الباسم (Avenir Souriant)، 1325 Rue Cartier, Saint-Laurent, Quebec H4L 2N6. إدارة المركز هي المسؤولة عن حماية المعلومات الشخصية: administration@avenirsouriant.com، (514) 581-5305.'] },
      { h: 'ما نجمعه ولماذا', body: [[
        'للرد عليكم وتسجيلكم: اسمكم وبريدكم الإلكتروني ورقم هاتفكم ولغتكم المفضلة.',
        'لوضع الطالب في المجموعة المناسبة: اسمه وتاريخ ميلاده أو عمره وجنسه ومستواه الدراسي والدورات التي تختارونها. بعض المجموعات مخصصة للبنات أو للبنين فقط.',
        'لترتيب لقاء معكم: تاريخ اللقاء ووقته ونوعه.',
        'لترتيب الدفع: طريقة الدفع التي تفضلونها، والمبالغ المستحقة والمدفوعة. لا نقبل أي بطاقة على هذا الموقع.',
        'لإعطائكم حساباً إن أنشأتموه: بريدكم الإلكتروني، والاسم ورقم الهاتف اللذان تضيفونهما. تدخلون برمز نرسله إلى بريدكم أو عن طريق Google التي تعطينا عندئذ اسمكم وبريدكم. ولا نرى كلمة مرور Google الخاصة بكم أبداً.',
        'لمتابعة الدروس: مجموعة الطالب وحضوره وملاحظات المعلمين.',
      ], 'لا نطلب إلا ما هو ضروري. إن كنتم تفضلون عدم استخدام الموقع، فاتصلوا بنا أو تفضلوا بزيارة المركز. ومن دون المعلومات اللازمة للدورة لا يمكننا تسجيل الطالب.'] },
      { h: 'الأطفال', body: ['يقدّم أحد الوالدين أو الوصي معلومات الطفل الذي يقل عمره عن 14 عاماً، ويوافق على استخدامها.'] },
      { h: 'من يمكنه الاطلاع عليها', body: [[
        'العاملون في المركز الذين يتولون التسجيل والدورات. ولا يرى المعلمون إلا مجموعاتهم، من دون المدفوعات أو أرقام الهواتف.',
        'الشركات التي تشغّل أدواتنا، كل منها في حدود عملها فقط: Google (البريد الإلكتروني والتقويم واللقاءات المرئية والخريطة في صفحة التواصل، والدخول إن اخترتموه)، وVercel (هذا الموقع)، وNeon (قاعدة البيانات التي تحفظ الحسابات والتسجيلات ومتابعة الدروس)، وStripe (فقط إن دفعتم بالبطاقة على هذا الموقع: تتلقى بطاقتكم وبريدكم الإلكتروني والمبلغ، ولا يرى المركز رقم البطاقة أبدًا)، وCloudflare (تمرّ عبرها زيارات هذا الموقع والرسائل المرسلة إلى المركز). وتحتفظ Vercel وCloudflare ببيانات تقنية معتادة، مثل عناوين الإنترنت.',
      ], 'لا نبيع معلوماتكم ولا نستخدمها في الإعلانات. ولا نشاركها مع أي جهة أخرى إلا بموافقتكم أو إذا ألزمنا القانون بذلك.'] },
      { h: 'خارج كيبك', body: ['قد تحتفظ هذه الشركات بمعلومات خارج كيبك، ولا سيما في الولايات المتحدة، حيث تُطبَّق قوانين أخرى.'] },
      { h: 'على جهازكم', body: ['نحفظ على جهازكم لغتكم المختارة. وإن دخلتم إلى حسابكم، يبقيكم ملف تعريف ارتباط متصلين حتى 30 يوماً أو إلى أن تخرجوا. لا نستخدم أي ملفات تعريف ارتباط للإعلانات أو التتبع. الخريطة مقدّمة من Google، وقد تستخدم ملفات خاصة بها.'] },
      { h: 'مدة الاحتفاظ بها', body: ['نحتفظ بها ما دامت لازمة لتسجيلكم ودوراتكم ولما يطلبه منا القانون. ويمكنكم أن تطلبوا منا حذفها قبل ذلك.'] },
      { h: 'حقوقكم', body: [
        'يمكنكم طلب الاطلاع على معلوماتكم أو معلومات طفلكم، أو الحصول على نسخة منها، أو تصحيحها، أو سحب موافقتكم، أو حذفها عندما لا نعود بحاجة إليها. اكتبوا إلينا ونجيبكم خلال 30 يوماً.',
        'إن لم تكونوا راضين، فأخبرونا أولاً. ويمكنكم أيضاً تقديم شكوى إلى لجنة الوصول إلى المعلومات في كيبك (Commission d’accès à l’information du Québec): www.cai.gouv.qc.ca.',
        'إذا وقع حادث قد يسبب لكم ضرراً جسيماً، فسنبلغكم ونبلغ اللجنة.',
      ] },
      { h: 'التغييرات', body: ['إذا غيّرنا هذه الصفحة تغييراً مهماً، فسنذكر ذلك هنا مع التاريخ.'] },
    ],
  },
};

/** The word on every link to this page, beside a form. */
export const PRIVACY_LINK: Record<Language, string> = {
  en: 'How we use your information',
  fr: 'Comment nous utilisons vos renseignements',
  ar: 'كيف نستخدم معلوماتكم',
};

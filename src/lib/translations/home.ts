import type { Language } from '@/contexts/LanguageContext';

/** Ages shown as choices above the list of programs. */
export type AgeGroup = 'all' | 'kids' | 'tweens' | 'teens' | 'adults';

export interface ProgramRow {
  slug: string;
  ages: Exclude<AgeGroup, 'all'>[];
  who: string;
  name: string;
  what: string;
  when: string[];
  /** The same three lines on every card; the course page has the full schedule in `when`. */
  card: { days: string; hours: string; plus: string };
  price: string;
  priceNote: string;
  /** Between two sessions: the dates of the last one are over and new ones are on their way. */
  soon?: boolean;
}

export interface HomeTranslations {
  hero: { title: string; body: string; find: string; call: string; wordLabel: string; caption: string };
  programs: {
    title: string;
    body: string;
    ageLabel: string;
    ages: Record<AgeGroup, string>;
    arabic: string;
    beyond: string;
    soon: string;
    details: string; all: string;
    rows: { arabic: ProgramRow[]; beyond: ProgramRow[] };
    none: string;
  };
  goals: { title: string; body: string; items: { title: string; body: string }[]; talk: string[]; text: string; photo: string };
  app: { title: string; body: string; points: { title: string; body: string }[]; parents: string; free: string; tryIt: string; card: string; alt: string };
  centre: { title: string; body: string; photo: string; room: string; door: string; address: string; map: string; stats: { val: string; label: string }[] };
  parents: { title: string; items: { name: string; quote: string }[] };
  questions: { title: string; items: { q: string; a: string }[] };
  closing: { title: string; body: string; register: string; or: string };
}

export const HOME_TRANSLATIONS: Record<Language, HomeTranslations> = {
  en: {
    hero: {
      title: 'Arabic, taught in person in Saint\u2060-\u2060Laurent',
      body: 'Classes for children from age 6 and for adults, grouped by age and level. A session costs $15, and you pay only for the ones you attend.',
      find: 'Find a class',
      call: 'or call',
      wordLabel: 'The Arabic word for “learn”, drawn on a calligraphy lesson sheet',
      caption: 'This word means “learn”. In calligraphy, letters are measured in dots: here the tallest one stands five dots high.',
    },
    programs: {
      title: 'Programs',
      body: 'Every class takes place at our centre, 1325 Rue Cartier.',
      ageLabel: 'Show programs for',
      ages: { all: 'Everyone', kids: 'Ages 6 to 8', tweens: 'Ages 9 to 13', teens: 'Ages 14 and 15', adults: 'Ages 16 and over' },
      arabic: 'Arabic',
      beyond: 'Beyond Arabic',
      soon: 'New dates soon',
      details: 'See the program',
      all: 'See all programs',
      none: 'There is no program in this group for that age.',
      rows: {
        arabic: [
          { slug: 'arabic-youth-program', ages: ['kids', 'tweens', 'teens'], who: 'Ages 6 to 14', name: 'Arabic for children and teens', what: 'Letters, vowels, reading and conversation, in four groups by age and level.', when: ['Monday to Friday, 8:00 AM to 4:00 PM', 'Ages 8 to 14 also on Fridays, 7:30 AM to 6:00 PM'], card: { days: 'Monday to Friday', hours: '8:00 AM to 4:00 PM', plus: 'Minna app included, free' }, price: '$15', priceNote: 'per session' },
          { slug: 'arabic-for-non-speakers', ages: ['adults'], who: 'Ages 16 and over', name: 'Arabic for beginners', what: 'From the first letter to reading Arabic texts and Quranic script on your own.', when: ['Men: Sundays, 6:00 to 8:00 PM', 'Women: Thursdays, 6:00 to 8:00 PM'], card: { days: 'Men Sundays, women Thursdays', hours: '6:00 to 8:00 PM', plus: 'Minna app included, free' }, price: '$15', priceNote: 'per session' },
        ],
        beyond: [
          { slug: 'homeschooling-support', ages: ['tweens', 'teens', 'adults'], who: 'Grades 7 to 12', name: 'Homeschooling support', what: 'Workshops, tutoring and help with the evaluation portfolio.', when: ['Monday to Friday, 9:00 AM to 1:00 PM'], card: { days: 'Monday to Friday', hours: '9:00 AM to 1:00 PM', plus: 'Help with the portfolio' }, price: '$149', priceNote: 'per month and up' },
          { slug: 'cybersecurity-for-teens', ages: ['teens', 'adults'], who: 'Ages 14 and over', name: 'Cybersecurity fundamentals', what: 'Six weeks of hands-on labs on networks, Linux and online safety. No experience needed.', when: ['Six Thursday evenings'], card: { days: 'Six Thursday evenings', hours: 'New dates soon', plus: 'No experience needed' }, price: '$150', priceNote: 'for the course', soon: true },
          { slug: 'chess-for-beginners', ages: ['tweens', 'teens'], who: 'Boys, ages 9 to 14', name: 'Chess for beginners', what: 'Eight weeks of lessons and puzzles, ending with a friendly tournament.', when: ['Eight Sunday mornings'], card: { days: 'Eight Sunday mornings', hours: 'New dates soon', plus: 'Ends with a tournament' }, price: '$120', priceNote: 'for the course', soon: true },
        ],
      },
    },
    goals: {
      title: 'What you will be able to do',
      body: 'Children begin with letters, songs and everyday phrases. Adults start from zero and work toward reading on their own.',
      items: [
        { title: 'Know all 28 letters', body: 'On their own, and joined to one another.' },
        { title: 'Say every vowel', body: 'Small marks above and below a letter tell you how it sounds.' },
        { title: 'Talk with people', body: 'Everyday words and phrases, practiced out loud in class.' },
        { title: 'Read a short text', body: 'First sentences, then short stories.' },
        { title: 'Open a book by yourself', body: 'Arabic books and Quranic script, without relying on anyone.' },
      ],
      talk: ['How are you?', 'I am well, thank you.'],
      text: 'In the morning I drink milk, then I go to school.',
      photo: 'A woman in a headscarf reading a book at a table beside a bright window',
    },
    app: {
      title: 'Practice at home with the free Minna app',
      body: 'Minna is our own Arabic learning app, and it comes with every Arabic course. Its AI tutor practices with you between classes, for as long as you like.',
      points: [
        { title: 'It listens', body: 'Say a sound or a word, and hear at once if it was clear.' },
        { title: 'It guides your hand', body: 'Write a letter with your finger, stroke by stroke.' },
        { title: 'It remembers', body: 'Words come back for review before you forget them.' },
      ],
      parents: 'For a child, a parent creates the profile and decides if the microphone is used.',
      free: 'Free. It opens in your browser, with nothing to install.',
      tryIt: 'Try Minna’s first lesson',
      card: 'Minna app included, free',
      alt: 'Three screens of the Minna app: seeing a letter, writing it and choosing its sound',
    },
    centre: {
      title: 'The centre',
      body: 'Our classrooms are in Saint-Laurent, Montreal. Come and see where your child will learn, and meet the people who teach here.',
      room: 'A second classroom, with long tables, a whiteboard and a shelf of books',
      door: 'The entrance at 1325 Rue Cartier, under a blue awning',
      photo: 'A bright classroom at Avenir Souriant with white desks, a whiteboard and a projector',
      address: 'Address',
      map: 'Open in Google Maps',
      stats: [
        { val: '37', label: 'students' },
        { val: '7', label: 'instructors' },
        { val: '5', label: 'programs' },
        { val: '98%', label: 'satisfaction' },
      ],
    },
    parents: {
      title: 'What parents say',
      items: [
        { name: 'Nour Al-Sabah', quote: 'My kids used to dread Arabic classes, but Avenir Souriant completely flipped the script. They come home excited to learn!' },
        { name: 'Kareem Hassan', quote: 'The blend of language learning with robotics and soccer is incredible. It keeps my son engaged and active all weekend.' },
        { name: 'Layla M.', quote: "An amazing center! The teachers are passionate, the environment is safe, and my daughter's confidence has skyrocketed." },
      ],
    },
    questions: {
      title: 'Before you register',
      items: [
        { q: 'What if we miss a class?', a: 'You are not charged for it. In the Arabic programs you pay by the session, and only for the sessions you attend.' },
        { q: 'Nobody at home speaks Arabic. Is that a problem?', a: 'No. Both Arabic programs are made for people who do not speak it, and the beginner groups start from the first letter.' },
        { q: 'Is there a discount for families?', a: 'Yes, 10% for brothers, sisters and other members of the same family. Ten Arabic sessions together cost $150.' },
        { q: 'Can I have private lessons?', a: 'Yes, one-on-one Arabic lessons are available from age 16. Call us to arrange a time.' },
      ],
    },
    closing: { title: 'Save a place', body: 'Fill in the form in a few minutes, and we will get back to you to confirm the group and the start date.', register: 'Register', or: 'Prefer to talk first? Call' },
  },

  fr: {
    hero: {
      title: 'L’arabe, enseigné en personne à Saint\u2060-\u2060Laurent',
      body: 'Des cours pour les enfants dès 6 ans et pour les adultes, en groupes selon l’âge et le niveau. La séance coûte 15 $, et vous ne payez que celles auxquelles vous assistez.',
      find: 'Trouver un cours',
      call: 'ou appelez le',
      wordLabel: 'Le mot arabe pour « apprends », tracé sur une feuille de calligraphie',
      caption: 'Ce mot veut dire « apprends ». En calligraphie, les lettres se mesurent en points : ici, la plus haute en compte cinq.',
    },
    programs: {
      title: 'Programmes',
      body: 'Tous les cours ont lieu à notre centre, au 1325, rue Cartier.',
      ageLabel: 'Voir les programmes pour',
      ages: { all: 'Tout le monde', kids: '6 à 8 ans', tweens: '9 à 13 ans', teens: '14 et 15 ans', adults: '16 ans et plus' },
      arabic: 'Arabe',
      beyond: 'Et aussi',
      soon: 'Nouvelles dates bientôt',
      details: 'Voir le programme',
      all: 'Voir tous les programmes',
      none: 'Aucun programme de ce groupe pour cet âge.',
      rows: {
        arabic: [
          { slug: 'arabic-youth-program', ages: ['kids', 'tweens', 'teens'], who: '6 à 14 ans', name: 'L’arabe pour les enfants et les ados', what: 'Lettres, voyelles, lecture et conversation, en quatre groupes selon l’âge et le niveau.', when: ['Lundi au vendredi, 8 h à 16 h', '8 à 14 ans : aussi le vendredi, 7 h 30 à 18 h'], card: { days: 'Lundi au vendredi', hours: '8 h à 16 h', plus: 'Application Minna gratuite' }, price: '15 $', priceNote: 'par séance' },
          { slug: 'arabic-for-non-speakers', ages: ['adults'], who: '16 ans et plus', name: 'L’arabe pour débutants', what: 'De la première lettre à la lecture autonome de textes arabes et de l’écriture coranique.', when: ['Hommes : dimanche, 18 h à 20 h', 'Femmes : jeudi, 18 h à 20 h'], card: { days: 'Hommes dimanche, femmes jeudi', hours: '18 h à 20 h', plus: 'Application Minna gratuite' }, price: '15 $', priceNote: 'par séance' },
        ],
        beyond: [
          { slug: 'homeschooling-support', ages: ['tweens', 'teens', 'adults'], who: 'Secondaire', name: 'Soutien à l’école à la maison', what: 'Ateliers, tutorat et aide pour le portfolio d’évaluation.', when: ['Lundi au vendredi, 9 h à 13 h'], card: { days: 'Lundi au vendredi', hours: '9 h à 13 h', plus: 'Aide pour le portfolio' }, price: '149 $', priceNote: 'par mois et plus' },
          { slug: 'cybersecurity-for-teens', ages: ['teens', 'adults'], who: '14 ans et plus', name: 'Bases de la cybersécurité', what: 'Six semaines de pratique : réseaux, Linux et sécurité en ligne. Aucune expérience requise.', when: ['Six jeudis soir'], card: { days: 'Six jeudis soir', hours: 'Nouvelles dates bientôt', plus: 'Aucune expérience requise' }, price: '150 $', priceNote: 'pour le cours', soon: true },
          { slug: 'chess-for-beginners', ages: ['tweens', 'teens'], who: 'Garçons, 9 à 14 ans', name: 'Échecs pour débutants', what: 'Huit semaines de leçons et de problèmes, avec un tournoi amical à la fin.', when: ['Huit dimanches matin'], card: { days: 'Huit dimanches matin', hours: 'Nouvelles dates bientôt', plus: 'Tournoi amical à la fin' }, price: '120 $', priceNote: 'pour le cours', soon: true },
        ],
      },
    },
    goals: {
      title: 'Ce que vous saurez faire',
      body: 'Les enfants commencent par les lettres, les comptines et les phrases du quotidien. Les adultes partent de zéro et avancent vers une lecture autonome.',
      items: [
        { title: 'Connaître les 28 lettres', body: 'Seules, puis liées les unes aux autres.' },
        { title: 'Dire chaque voyelle', body: 'De petits signes, au-dessus ou au-dessous de la lettre, indiquent comment la lire.' },
        { title: 'Parler avec les gens', body: 'Des mots et des phrases du quotidien, pratiqués à voix haute en classe.' },
        { title: 'Lire un court texte', body: 'D’abord des phrases, puis de petites histoires.' },
        { title: 'Ouvrir un livre sans aide', body: 'Des livres en arabe et l’écriture coranique, sans dépendre de personne.' },
      ],
      talk: ['Comment vas-tu ?', 'Je vais bien, merci.'],
      text: 'Le matin, je bois du lait, puis je vais à l’école.',
      photo: 'Une femme voilée lit un livre à une table, près d’une fenêtre lumineuse',
    },
    app: {
      title: 'Exercez-vous à la maison avec l’application Minna, gratuite',
      body: 'Minna est notre propre application pour apprendre l’arabe, et elle est comprise dans chaque cours d’arabe. Son tuteur IA s’exerce avec vous entre les cours, aussi longtemps que vous le voulez.',
      points: [
        { title: 'Il vous écoute', body: 'Dites un son ou un mot, et sachez tout de suite s’il était clair.' },
        { title: 'Il guide votre main', body: 'Écrivez une lettre du bout du doigt, trait par trait.' },
        { title: 'Il se souvient', body: 'Les mots reviennent en révision avant que vous les oubliiez.' },
      ],
      parents: 'Pour un enfant, c’est un parent qui crée le profil et qui décide si le micro est utilisé.',
      free: 'Gratuit. L’application s’ouvre dans votre navigateur, sans rien installer.',
      tryIt: 'Essayer Minna',
      card: 'Application Minna incluse, gratuite',
      alt: 'Trois écrans de l’application Minna : voir une lettre, l’écrire et reconnaître son son',
    },
    centre: {
      title: 'Le centre',
      body: 'Nos salles de classe sont à Saint-Laurent, à Montréal. Venez voir où votre enfant apprendra et rencontrer celles et ceux qui y enseignent.',
      room: 'Une deuxième salle de classe, avec de longues tables, un tableau blanc et une étagère de livres',
      door: 'L’entrée du 1325, rue Cartier, sous un auvent bleu',
      photo: 'Une salle de classe lumineuse d’Avenir Souriant, avec des tables blanches, un tableau et un projecteur',
      address: 'Adresse',
      map: 'Ouvrir dans Google Maps',
      stats: [
        { val: '37', label: 'élèves' },
        { val: '7', label: 'enseignants' },
        { val: '5', label: 'programmes' },
        { val: '98 %', label: 'de satisfaction' },
      ],
    },
    parents: {
      title: 'Ce que disent les parents',
      items: [
        { name: 'Nour Al-Sabah', quote: "Mes enfants redoutaient les cours d'arabe traditionnels, mais l'Avenir Souriant a complètement changé la donne. Ils reviennent à la maison ravis et motivés !" },
        { name: 'Kareem Hassan', quote: "L'alliance de l'arabe avec la robotique et le soccer est formidable. Mon fils reste concentré, enthousiaste et actif tout le week-end." },
        { name: 'Layla M.', quote: "Un centre exceptionnel ! Les enseignants sont passionnés, l'ambiance est sécuritaire et bienveillante, et la confiance de ma fille s'est envolée." },
      ],
    },
    questions: {
      title: 'Avant de vous inscrire',
      items: [
        { q: 'Et si nous manquons un cours ?', a: 'Il ne vous est pas facturé. Les programmes d’arabe se paient à la séance, et seulement pour les séances suivies.' },
        { q: 'Personne ne parle arabe à la maison. Est-ce un problème ?', a: 'Non. Nos deux programmes d’arabe sont conçus pour les personnes qui ne le parlent pas, et les groupes débutants commencent à la première lettre.' },
        { q: 'Y a-t-il un rabais pour les familles ?', a: 'Oui, 10 % pour les frères, les sœurs et les autres membres d’une même famille. Dix séances d’arabe coûtent 150 $.' },
        { q: 'Peut-on suivre des cours particuliers ?', a: 'Oui, des cours d’arabe individuels sont offerts dès 16 ans. Appelez-nous pour convenir d’un horaire.' },
      ],
    },
    closing: { title: 'Réservez une place', body: 'Remplissez le formulaire en quelques minutes : nous vous répondrons pour confirmer le groupe et la date de début.', register: 'S’inscrire', or: 'Vous préférez en parler d’abord ? Appelez le' },
  },

  ar: {
    hero: {
      title: 'العربية، نعلّمها حضورياً في سان لوران',
      body: 'دروس للأطفال من عمر 6 سنوات وللكبار، في مجموعات بحسب العمر والمستوى. سعر الحصة 15 دولاراً، ولا تدفع إلا ثمن الحصص التي تحضرها.',
      find: 'ابحث عن صف',
      call: 'أو اتصل على',
      wordLabel: 'كلمة «تعلّم» مرسومة على ورقة درس في الخط',
      caption: 'في فن الخط تُقاس الحروف بالنقاط: طول أعلى حرف هنا خمس نقاط.',
    },
    programs: {
      title: 'البرامج',
      body: 'تُقام جميع الدروس في مركزنا، 1325 شارع كارتييه.',
      ageLabel: 'اعرض البرامج لـ',
      ages: { all: 'الجميع', kids: 'من 6 إلى 8 سنوات', tweens: 'من 9 إلى 13 سنة', teens: '14 و15 سنة', adults: '16 سنة فما فوق' },
      arabic: 'العربية',
      beyond: 'برامج أخرى',
      soon: 'مواعيد جديدة قريباً',
      details: 'تفاصيل البرنامج',
      all: 'اعرض جميع البرامج',
      none: 'لا يوجد برنامج لهذا العمر في هذه المجموعة.',
      rows: {
        arabic: [
          { slug: 'arabic-youth-program', ages: ['kids', 'tweens', 'teens'], who: 'من 6 إلى 14 سنة', name: 'العربية للأطفال واليافعين', what: 'الحروف والحركات والقراءة والمحادثة، في أربع مجموعات بحسب العمر والمستوى.', when: ['من الاثنين إلى الجمعة، 8:00 ص – 4:00 م', 'من 8 إلى 14 سنة: الجمعة أيضاً، 7:30 ص – 6:00 م'], card: { days: 'من الاثنين إلى الجمعة', hours: '8:00 ص – 4:00 م', plus: 'تطبيق «مِنّا» مجاناً' }, price: '$15', priceNote: 'للحصة' },
          { slug: 'arabic-for-non-speakers', ages: ['adults'], who: '16 سنة فما فوق', name: 'العربية للمبتدئين', what: 'من الحرف الأول إلى قراءة النصوص العربية والرسم القرآني باستقلالية.', when: ['الرجال: الأحد، 6:00 – 8:00 م', 'النساء: الخميس، 6:00 – 8:00 م'], card: { days: 'الرجال الأحد، النساء الخميس', hours: '6:00 – 8:00 م', plus: 'تطبيق «مِنّا» مجاناً' }, price: '$15', priceNote: 'للحصة' },
        ],
        beyond: [
          { slug: 'homeschooling-support', ages: ['tweens', 'teens', 'adults'], who: 'الصفوف 7 إلى 12', name: 'دعم التعليم المنزلي', what: 'ورش عمل ودروس تقوية ومساعدة في ملف التقييم.', when: ['من الاثنين إلى الجمعة، 9:00 ص – 1:00 م'], card: { days: 'من الاثنين إلى الجمعة', hours: '9:00 ص – 1:00 م', plus: 'مساعدة في ملف التقييم' }, price: '$149', priceNote: 'في الشهر فما فوق' },
          { slug: 'cybersecurity-for-teens', ages: ['teens', 'adults'], who: '14 سنة فما فوق', name: 'أساسيات الأمن السيبراني', what: 'ستة أسابيع من التطبيق العملي: الشبكات ولينكس والسلامة على الإنترنت. لا حاجة إلى خبرة.', when: ['ستة أيام خميس مساءً'], card: { days: 'ستة أيام خميس مساءً', hours: 'مواعيد جديدة قريباً', plus: 'لا حاجة إلى خبرة' }, price: '$150', priceNote: 'للدورة', soon: true },
          { slug: 'chess-for-beginners', ages: ['tweens', 'teens'], who: 'الفتيان، من 9 إلى 14 سنة', name: 'الشطرنج للمبتدئين', what: 'ثمانية أسابيع من الدروس والتمارين، تنتهي ببطولة ودية.', when: ['ثمانية أيام أحد صباحاً'], card: { days: 'ثمانية أيام أحد صباحاً', hours: 'مواعيد جديدة قريباً', plus: 'بطولة ودية في الختام' }, price: '$120', priceNote: 'للدورة', soon: true },
        ],
      },
    },
    goals: {
      title: 'ما ستتمكّن من فعله',
      body: 'يبدأ الأطفال بالحروف والأناشيد وعبارات الحياة اليومية، ويبدأ الكبار من الصفر حتى يقرؤوا بأنفسهم.',
      items: [
        { title: 'تعرف الحروف الثمانية والعشرين', body: 'منفردةً، ثم متصلةً بعضها ببعض.' },
        { title: 'تنطق كل حركة', body: 'علامات صغيرة فوق الحرف أو تحته تبيّن كيف يُنطق.' },
        { title: 'تتحدّث مع الناس', body: 'كلمات وعبارات يومية نتدرّب عليها بصوت عالٍ في الصف.' },
        { title: 'تقرأ نصًّا قصيرًا', body: 'جملًا أولًا، ثم قصصًا قصيرة.' },
        { title: 'تفتح كتابًا وحدك', body: 'كتبًا عربية والرسم القرآني، من دون الاعتماد على أحد.' },
      ],
      talk: ['', ''],
      text: '',
      photo: 'امرأة محجّبة تقرأ كتابًا على طاولة قرب نافذة مضيئة',
    },
    app: {
      title: 'تدرّب في البيت مع تطبيق «مِنّا» المجاني',
      body: '«مِنّا» هو تطبيقنا الخاص لتعلّم العربية، وتحصل عليه مع كل دورة عربية. معلّمه المدعوم بالذكاء الاصطناعي يتدرّب معك بين الحصص، قدر ما تشاء.',
      points: [
        { title: 'يستمع إليك', body: 'انطق صوتاً أو كلمة، واعرف فوراً إن كان نطقك واضحاً.' },
        { title: 'يوجّه يدك', body: 'اكتب الحرف بإصبعك، خطوة بعد خطوة.' },
        { title: 'يتذكّر عنك', body: 'تعود الكلمات للمراجعة قبل أن تنساها.' },
      ],
      parents: 'للأطفال، ينشئ أحد الوالدين الحساب ويقرّر استخدام الميكروفون.',
      free: 'مجاني، ويفتح في المتصفح دون تثبيت. واجهته بالإنجليزية أو الفرنسية.',
      tryIt: 'جرّب «مِنّا»',
      card: 'يشمل تطبيق «مِنّا» مجاناً',
      alt: 'ثلاث شاشات من تطبيق «مِنّا»: رؤية الحرف وكتابته وتمييز صوته',
    },
    centre: {
      title: 'المركز',
      body: 'صفوفنا في سان لوران بمونتريال. تفضّلوا بزيارتنا لتروا أين سيتعلّم طفلكم وتتعرّفوا على من يدرّس هنا.',
      room: 'صف ثانٍ فيه طاولات طويلة ولوح أبيض ورف كتب',
      door: 'مدخل المركز في 1325 شارع كارتييه، تحت مظلة زرقاء',
      photo: 'صف مضيء في المستقبل الباسم فيه طاولات بيضاء وسبورة وجهاز عرض',
      address: 'العنوان',
      map: 'افتح في خرائط Google',
      stats: [
        { val: '37', label: 'طالباً وطالبة' },
        { val: '7', label: 'معلّمين' },
        { val: '5', label: 'برامج' },
        { val: '98%', label: 'نسبة الرضا' },
      ],
    },
    parents: {
      title: 'ماذا يقول أولياء الأمور',
      items: [
        { name: 'نور الصباح', quote: 'كان أطفالي يترددون في دروس العربية التقليدية، لكن المستقبل الباسم أحدث فرقاً شاسعاً. أصبحوا يعودون إلى المنزل في غاية الحماس للتحدث بها!' },
        { name: 'كريم حسن', quote: 'الدمج بين تعلم اللغة والروبوتات والأنشطة الرياضية فكرة عبقرية. حافظت على نشاط ابني واهتمامه طوال عطلة نهاية الأسبوع.' },
        { name: 'ليلى م.', quote: 'مركز ممتاز بكل المعايير! المعلمون في قمة العطاء، والبيئة محفزة وآمنة، وثقة ابنتي بنفسها وبالتحدث بالعربية زادت بشكل ملحوظ.' },
      ],
    },
    questions: {
      title: 'قبل التسجيل',
      items: [
        { q: 'ماذا لو فاتتنا حصة؟', a: 'لا تدفع ثمنها. الدفع في برامج العربية بالحصة، وللحصص التي تحضرها فقط.' },
        { q: 'لا أحد في البيت يتكلم العربية. هل هذه مشكلة؟', a: 'لا. برنامجا العربية مصمَّمان لغير الناطقين بها، ومجموعات المبتدئين تبدأ من الحرف الأول.' },
        { q: 'هل هناك خصم للعائلات؟', a: 'نعم، 10% للإخوة وأفراد العائلة الواحدة. وعشر حصص عربية بـ 150 دولاراً.' },
        { q: 'هل يمكن أخذ دروس خاصة؟', a: 'نعم، تتوفر دروس عربية فردية من عمر 16 سنة. اتصل بنا لترتيب الموعد.' },
      ],
    },
    closing: { title: 'احجز مكاناً', body: 'املأ النموذج في دقائق، وسنتواصل معك لتأكيد المجموعة وتاريخ البدء.', register: 'سجّل', or: 'تفضّل التحدث أولاً؟ اتصل على' },
  },
};

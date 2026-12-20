import type { Language, JourneySceneId, MosaicRegionId } from "../types/journey";

export interface BilingualText {
  fr: string;
  ar: string;
}

export const OFFICIAL_SOS_URL = "https://www.sosve.tn";

export function formatCurrencyDT(amount: number, lang: Language): string {
  const formatted = amount.toFixed(3).replace(".", ",");
  return lang === "ar" ? `${formatted} د.ت` : `${formatted} DT`;
}

export interface ThankYouTierInfo {
  level: 1 | 2 | 3 | 4;
  editionName: string;
  sealTitle: string;
  title: string;
  message: string;
  emphasis: string;
}

export function getPersonalizedThankYouTier(
  amount: number,
  lang: Language
): ThankYouTierInfo {
  if (amount <= 2) {
    return lang === "fr"
      ? {
          level: 1,
          editionName: "Édition Lumière de l'Aube",
          sealTitle: "Attestation d'Élan Solidaire",
          title: "Avec toute notre gratitude pour ce premier pas",
          message:
            "Votre don volontaire lors de vos courses prouve qu'un geste simple au quotidien suffit à ouvrir un horizon d'apprentissage. Chaque participation compte pleinement dans notre engagement pour la scolarité des enfants.",
          emphasis: "Chaque geste trace une voie d'avenir.",
        }
      : {
          level: 1,
          editionName: "إصدار نور الفجر",
          sealTitle: "شهادة مبادرة تضامنية",
          title: "بكل امتنان لهذه الخطوة المضيئة",
          message:
            "تثبت مساهمتك الطوعية عند الصندوق أن لفتة يومية بسيطة قادرة على فتح آفاق جديدة للتعلّم. كل مشاركة تحمل قيمة كاملة في مسيرتنا لدعم تمدرس الأطفال.",
          emphasis: "كل خطوة ترسم طريقًا للمستقبل.",
        };
  }
  if (amount <= 5) {
    return lang === "fr"
      ? {
          level: 2,
          editionName: "Édition Chemin d'Azur",
          sealTitle: "Certificat de Solidarité Active",
          title: "Merci pour votre généreux soutien sur le chemin",
          message:
            "Votre contribution renforce la mobilisation collective autour de la continuité scolaire des enfants accompagnés par SOS Villages d'Enfants Tunisie. Grâce à votre confiance, la route vers l'école reste ouverte et sûre.",
          emphasis: "Votre solidarité accompagne chaque rentrée.",
        }
      : {
          level: 2,
          editionName: "إصدار درب السماء",
          sealTitle: "شهادة تضامن فاعل",
          title: "شكرًا لدعمك الكريم على طريق العلم",
          message:
            "تعزز مساهمتك التعبئة الجماعية من أجل استمرارية تعليم الأطفال الذين ترافقهم قرى الأطفال SOS تونس. بفضل ثقتكم، يبقى الطريق نحو المدرسة آمنًا ومفتوحًا.",
          emphasis: "تضامنك يرافق كل موسم دراسي.",
        };
  }
  if (amount <= 15) {
    return lang === "fr"
      ? {
          level: 3,
          editionName: "Édition Jardin des Savoirs",
          sealTitle: "Certificat d'Engagement Éducatif",
          title: "Un engagement précieux pour la réussite scolaire",
          message:
            "Votre geste à la caisse nourrit durablement l'action collective contre le décrochage scolaire. Au nom des équipes et des familles accompagnées, nous vous remercions chaleureusement de préserver la place de chaque enfant en classe.",
          emphasis: "Votre générosité éclaire l'année scolaire.",
        }
      : {
          level: 3,
          editionName: "إصدار حديقة المعارف",
          sealTitle: "شهادة التزام تربوي",
          title: "دعم قيّم لمسيرة النجاح المدرسي",
          message:
            "تغذي لفتتك العمل الجماعي المستدام لحماية الأطفال من الانقطاع المدرسي. باسم الفرق التربوية والعائلات المرافَقة، نشكركم بعمق على صون مكان كل طفل في القسم.",
          emphasis: "عطاؤك ينير السنة الدراسية.",
        };
  }
  return lang === "fr"
    ? {
        level: 4,
        editionName: "Édition Grande Mosaïque d'Or",
        sealTitle: "Haut Certificat de Reconnaissance",
        title: "Merci infiniment pour cette impulsion exceptionnelle",
        message:
          "Votre contribution remarquable donne un souffle majeur à l'accompagnement éducatif, des fournitures quotidiennes jusqu'au chemin vers l'école. Aux côtés de toute la communauté, vous bâtissez un avenir digne et serein.",
        emphasis: "Ensemble, bâtissons la réussite de demain.",
      }
    : {
        level: 4,
        editionName: "إصدار الفسيفساء الذهبية الكبرى",
        sealTitle: "شهادة تقدير رفيعة",
        title: "شكرًا جزيلاً لهذا الزخم الاستثنائي",
        message:
          "تمنح مساهمتك السخية دفعًا كبيرًا للمرافقة التربوية، من اللوازم اليومية إلى تأمين الطريق نحو المدرسة. إلى جانب كامل المجتمع، تساهم في بناء مستقبل كريم ومشرق.",
        emphasis: "معًا، نصنع نجاح الغد.",
      };
}

export const COPY = {
  brand: {
    name: {
      fr: "SOS Villages d'Enfants Tunisie",
      ar: "قرى الأطفال SOS تونس",
    },
    campaignTag: {
      fr: "Prototype Code for a Cause · Opération 1 DT",
      ar: "نموذج Code for a Cause · عملية 1 دينار",
    },
    charterStrip: {
      fr: "Code for a Cause · Prototype Hackathon SOS SUP'COM · Ce site n'est pas le site officiel de SOS Villages d'Enfants Tunisie (sosve.tn)",
      ar: "Code for a Cause · نموذج هاكاثون SOS SUP'COM · هذا الموقع غير رسمي لقرى الأطفال SOS تونس (sosve.tn)",
    },
  },
  disclaimer: {
    fr: "Prototype Hackathon « Code for a Cause » (SOS SUP'COM) — Ce site n'est pas le site officiel de SOS Villages d'Enfants Tunisie (sosve.tn). Les chiffres collectifs marqués DEMO sont simulés ; aucune donnée bancaire ni image de reçu n'est conservée.",
    ar: "نموذج هاكاثون «Code for a Cause» (SOS SUP'COM) — هذا الموقع ليس الموقع الرسمي لقرى الأطفال SOS تونس (sosve.tn). الأرقام الجماعية الموسومة بـ DEMO تجريبية، ولا يتم حفظ أي بيانات بنكية أو صور للوصولات.",
  },
  nav: {
    checkin: { fr: "Accueil & Ticket", ar: "الاستقبال والتذكرة" },
    journey: { fr: "Le Voyage 3D", ar: "الرحلة ثلاثية الأبعاد" },
    mosaic: { fr: "Mosaïque Collective", ar: "الفسيفساء الجماعية" },
    destination: { fr: "Certificat", ar: "شهادة الشكر" },
  },
  hero: {
    tagline: {
      fr: "Un petit geste ouvre un grand chemin.",
      ar: "خطوة صغيرة تفتح طريقًا نحو النجاح.",
    },
    headline: {
      fr: "Votre reçu est votre billet pour un voyage qui compte.",
      ar: "وصلك هو تذكرتك لرحلة تصنع الفرق.",
    },
    supporting: {
      fr: "Vous avez ajouté un « Don volontaire SOS » lors de vos courses. Scannez votre ticket de caisse pour émettre votre titre de parcours, le détacher et suivre en 3D l'élan collectif pour l'éducation.",
      ar: "لقد أضفت «تبرعًا طوعيًا SOS» أثناء تسوّقك. امسح وصل الشراء لإصدار تذكرتك، وفصلها للانطلاق في رحلة ثلاثية الأبعاد تكتشف فيها أثر التضامن الجماعي في دعم التعليم.",
    },
    primaryCta: {
      fr: "Scanner mon ticket de caisse",
      ar: "مسح وصل الشراء",
    },
    secondaryLink: {
      fr: "Voir la mosaïque collective",
      ar: "اكتشف الفسيفساء الجماعية",
    },
    noDonationNotice: {
      fr: "Prototype de remerciement uniquement — aucune collecte ni paiement en ligne (dons officiels sur sosve.tn).",
      ar: "نموذج شكر وتثمين فقط — لا توجد أي عمليات دفع أو تبرع عبر الموقع (التبرعات الرسمية عبر sosve.tn).",
    },
    operationTitle: {
      fr: "Comment fonctionne l'opération « 1 Dinar » en caisse ?",
      ar: "كيف تعمل مبادرة «1 دينار» عند صندوق الدفع؟",
    },
    operationLead: {
      fr: "Autorisée dans les enseignes partenaires en Tunisie (MG, Carrefour, Monoprix, Géant), l'opération finance l'éducation et la lutte contre le décrochage scolaire auprès de SOS Villages d'Enfants Tunisie (4 villages : Gammarth, Akouda, Siliana et Mahrès).",
      ar: "تُنفَّذ المبادرة بالمتاجر الشريكة في تونس (MG، كارفور، مونوبري، جيان) لدعم تمدرس الأطفال ومقاومة الانقطاع المدرسي لدى قرى الأطفال SOS تونس (في قمرت وأكودة وسليانة والمحرس).",
    },
  },
  scanner: {
    title: {
      fr: "Lecture optique du ticket de caisse",
      ar: "القراءة الضوئية لوصل الشراء",
    },
    subtitle: {
      fr: "Importez ou photographiez votre ticket pour identifier automatiquement la ligne « Don volontaire SOS ».",
      ar: "قم بتحميل أو تصوير وصل الشراء للتعرّف التلقائي على سطر «Don volontaire SOS».",
    },
    dropLabel: {
      fr: "Déposez la photo de votre reçu ici ou choisissez un fichier",
      ar: "أسقط صورة الوصل هنا أو اختر ملفًا",
    },
    formatsHint: {
      fr: "Formats JPG, PNG, WEBP (max 8 Mo) · Lecture instantanée sans conservation d'image",
      ar: "صيغ JPG و PNG و WEBP (بحد أقصى 8 ميغابايت) · قراءة فورية دون حفظ الصورة",
    },
    uploadBtn: {
      fr: "Importer un ticket",
      ar: "تحميل صورة الوصل",
    },
    cameraBtn: {
      fr: "Photographier",
      ar: "التقاط صورة",
    },
    replaceBtn: {
      fr: "Changer de ticket",
      ar: "تغيير الصورة",
    },
    scanningStatus: {
      fr: "Analyse optique en cours — recherche de « Don volontaire SOS »…",
      ar: "جارٍ الفحص الضوئي والبحث عن سطر «Don volontaire SOS»…",
    },
    detectedLabel: {
      fr: "Contribution vérifiée sur le reçu",
      ar: "المساهمة المؤكدة في الوصل",
    },
    matchedLinePrefix: {
      fr: "Mention relevée",
      ar: "السطر المرصود",
    },
    confirmBtn: {
      fr: "Émettre mon titre de parcours",
      ar: "إصدار تذكرة الرحلة",
    },
    retryBtn: {
      fr: "Relancer la lecture",
      ar: "إعادة الفحص",
    },
    errors: {
      not_found: {
        title: {
          fr: "Aucune ligne « Don volontaire SOS » relevée",
          ar: "لم يتم رصد سطر «Don volontaire SOS»",
        },
        desc: {
          fr: "Le ticket a été analysé sans confusion avec le total des achats, mais aucune ligne de don volontaire SOS n'est lisible. Vérifiez que la mention apparaît bien sur la photo.",
          ar: "تم فحص الوصل بدقة دون الخلط مع مجموع المشتريات، ولم يظهر أي سطر تبرع طوعي. يرجى التأكد من وضوح السطر في الصورة.",
        },
      },
      unreadable: {
        title: {
          fr: "Image insuffisamment nette pour la lecture",
          ar: "الصورة غير واضحة بما يكفي للقراءة",
        },
        desc: {
          fr: "Le contraste ou l'éclairage ne permet pas d'authentifier le montant du don. Reprenez la photo bien à plat sous une lumière uniforme.",
          ar: "التباين أو الإضاءة لا يسمحان بقراءة المبلغ بدقة. يرجى التقاط صورة أوضح للوصل بشكل مستوٍ.",
        },
      },
      multiple: {
        title: {
          fr: "Lecture incertaine du reçu",
          ar: "قراءة غير حاسمة للوصل",
        },
        desc: {
          fr: "Relancez la lecture ou importez une vue plus rapprochée de la zone des articles.",
          ar: "يرجى إعادة الفحص أو تحميل صورة أقرب للسطور.",
        },
      },
      unsupported_file: {
        title: {
          fr: "Format de fichier non pris en charge",
          ar: "صيغة الملف غير مدعومة",
        },
        desc: {
          fr: "Veuillez sélectionner une image au format JPG, PNG ou WEBP.",
          ar: "يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.",
        },
      },
      file_too_large: {
        title: {
          fr: "Fichier trop volumineux",
          ar: "حجم الصورة يتجاوز الحد المسموح",
        },
        desc: {
          fr: "La taille maximale autorisée par ticket est de 8 Mo.",
          ar: "الحد الأقصى لحجم الصورة هو 8 ميغابايت.",
        },
      },
      ocr_failed: {
        title: {
          fr: "Service de lecture momentanément indisponible",
          ar: "تعذّرت قراءة الوصل مؤقتًا",
        },
        desc: {
          fr: "La reconnaissance automatique n'a pas abouti pour cette tentative. Vous pouvez relancer l'analyse ou charger une autre prise de vue.",
          ar: "تعذّر إتمام القراءة الآلية في هذه المحاولة. يمكنك إعادة الفحص أو اختيار صورة أخرى.",
        },
      },
    },
  },
  boarding: {
    kicker: {
      fr: "BILLET DE PARCOURS SOLIDAIRE",
      ar: "تذكرة المسار التضامني",
    },
    title: {
      fr: "Titre d'embarquement vers l'école",
      ar: "بطاقة العبور نحو المدرسة",
    },
    carrierLabel: { fr: "INSTITUTION", ar: "المؤسسة" },
    carrierValue: { fr: "SOS Villages d'Enfants", ar: "قرى الأطفال SOS" },
    departureLabel: { fr: "ORIGINE", ar: "نقطة الانطلاق" },
    departureValue: { fr: "Passage en caisse", ar: "عند الصندوق" },
    destinationLabel: { fr: "DESTINATION", ar: "الوجهة" },
    destinationValue: { fr: "Chemin de l'école", ar: "طريق المدرسة" },
    contributionLabel: { fr: "DON VÉRIFIÉ", ar: "المساهمة المثبتة" },
    receiptRefLabel: { fr: "STATUT", ar: "الحالة" },
    receiptRefValue: { fr: "Ticket authentifié", ar: "وصل مثبّت" },
    mainThank: {
      fr: "Merci pour votre geste de solidarité.",
      ar: "شكرًا لمبادرتك التضامنية.",
    },
    subThank: {
      fr: "Détachez la souche ci-dessous pour emprunter la route 3D de la campagne.",
      ar: "افصل الجزء السفلي أدناه للانطلاق عبر المسار ثلاثي الأبعاد للحملة.",
    },
    slashInstruction: {
      fr: "Glissez les ciseaux le long du pointillé pour détacher votre billet",
      ar: "اسحب المقص على طول الخط المتقطّع لفصل التذكرة",
    },
    slashCta: {
      fr: "Détacher et embarquer",
      ar: "فصل التذكرة والانطلاق",
    },
    metaphorNote: {
      fr: "Votre titre symbolise la continuité entre votre geste en magasin et le soutien éducatif collectif.",
      ar: "ترمز تذكرتك إلى الصلة بين مساهمتك في المتجر والدعم التربوي الجماعي.",
    },
  },
  journey: {
    hudTitle: {
      fr: "Parcours sur la route de l'école",
      ar: "مسار الرحلة نحو المدرسة",
    },
    prevBtn: { fr: "Étape précédente", ar: "المحطة السابقة" },
    nextBtn: { fr: "Étape suivante", ar: "المحطة التالية" },
    dragHint: {
      fr: "Faites glisser pour explorer la scène 3D ou cliquez sur un monument",
      ar: "اسحب لاستكشاف المشهد ثلاثي الأبعاد أو انقر على إحدى المحطات",
    },
    toggleHudHide: { fr: "Vue panoramique 3D", ar: "إخفاء اللوحة" },
    toggleHudShow: { fr: "Afficher l'étape", ar: "إظهار الدليل" },
    scenes: {
      departure: {
        label: { fr: "00 · Le Départ", ar: "00 · الانطلاق" },
        title: {
          fr: "Prévenir le décrochage scolaire dès la rentrée",
          ar: "حماية الأطفال من الانقطاع المدرسي منذ البداية",
        },
        body: {
          fr: "En Tunisie, SOS Villages d'Enfants accompagne durablement les enfants et les familles vulnérables afin que les difficultés matérielles n'interrompent jamais une scolarité. Chaque dinar volontaire déposé en caisse renforce cet élan national.",
          ar: "في تونس، ترافق قرى الأطفال SOS الأطفال والعائلات الهشة بشكل مستدام حتى لا توقف الصعوبات المادية المسار الدراسي لأي طفل. كل دينار طوعي يُضاف عند الصندوق يعزز هذا الزخم الوطني.",
        },
        stepsTitle: {
          fr: "L'opération 1 DT en trois temps",
          ar: "كيف تعمل عملية 1 دينار؟",
        },
        steps: [
          {
            num: "01",
            title: { fr: "Passage en caisse", ar: "التسوّق اليومي" },
            desc: {
              fr: "Lors de vos achats dans les enseignes partenaires.",
              ar: "أثناء التسوّق في المتاجر الشريكة.",
            },
          },
          {
            num: "02",
            title: { fr: "Don volontaire", ar: "لفتة طوعية" },
            desc: {
              fr: "Ajout de 1 DT ou plus sur votre ticket (« Don volontaire SOS »).",
              ar: "إضافة 1 د.ت أو أكثر على الوصل («Don volontaire SOS»).",
            },
          },
          {
            num: "03",
            title: { fr: "Mobilisation collective", ar: "الأثر الجماعي" },
            desc: {
              fr: "L'ensemble des contributions soutient la continuité éducative.",
              ar: "تجتمع المساهمات لدعم استمرارية التعليم.",
            },
          },
        ],
      },
      "stop-supplies": {
        label: { fr: "01 · Les Fournitures", ar: "01 · الأدوات المدرسية" },
        title: {
          fr: "Escale 1 — Cahiers, stylos et matériel scolaire",
          ar: "المحطة 1 — الدفاتر والأدوات المدرسية",
        },
        body: {
          fr: "Disposer de fournitures complètes dès le premier jour permet à chaque élève d'entrer en classe avec confiance, fierté et sérénité.",
          ar: "توفّر المستلزمات المدرسية الكاملة منذ اليوم الأول يمنح كل تلميذ الثقة والاعتزاز والطمأنينة في القسم.",
        },
        badge: {
          fr: "Équipement essentiel de la classe",
          ar: "تجهيز أساسي للدراسة",
        },
      },
      "stop-books": {
        label: { fr: "02 · Les Livres", ar: "02 · الكتب المدرسية" },
        title: {
          fr: "Escale 2 — Manuels, lecture et soutien pédagogique",
          ar: "المحطة 2 — الكتب والمرافقة التربوية",
        },
        body: {
          fr: "L'accès aux livres scolaires, aux ouvrages de lecture et à l'accompagnement pédagogique nourrit la curiosité et prévient les fragilités dès le primaire.",
          ar: "الوصول إلى الكتب المدرسية ومراجع القراءة والمرافقة التربوية يغذّي الفضول المعرفي ويحمي من التعثر الدراسي.",
        },
        badge: {
          fr: "Ouverture au savoir et réussite",
          ar: "انفتاح على المعرفة والنجاح",
        },
      },
      "stop-bus": {
        label: { fr: "03 · Le Transport", ar: "03 · النقل المدرسي" },
        title: {
          fr: "Escale 3 — Un chemin régulier et sûr vers l'école",
          ar: "المحطة 3 — طريق آمن ومنتظم نحو المدرسة",
        },
        body: {
          fr: "Réduire l'obstacle de la distance garantit une présence assidue en classe toute l'année, quelles que soient la saison et la région.",
          ar: "تذليل عائق المسافة يضمن الحضور المنتظم في الفصول الدراسية طوال السنة وفي مختلف المناطق.",
        },
        badge: {
          fr: "Continuité vers l'établissement",
          ar: "استمرارية الوصول إلى المدرسة",
        },
      },
    },
  },
  mosaic: {
    title: {
      fr: "La Mosaïque Vivante de Zellige",
      ar: "فسيفساء الزليج الحيّة",
    },
    subtitle: {
      fr: "Inspirée du zellige tunisien, cette fresque se vernit tesselle par tesselle à chaque reçu « Don volontaire SOS » vérifié ici. Ensemble, les dons débloquent fournitures, livres, transport et réussite scolaire.",
      ar: "مستلهمة من الزليج التونسي، تتلوّن هذه الجدارية قطعة بقطعة مع كل وصل «تبرع طوعي SOS» يتم التحقق منه هنا. معًا، تفتح التبرعات الأدوات والكتب والنقل والنجاح المدرسي.",
    },
    raisedOf: { fr: "réunis sur", ar: "تم جمعها من أصل" },
    receiptsLabel: { fr: "reçus vérifiés", ar: "وصلًا مثبّتًا" },
    loadingTotal: { fr: "Chargement du total collectif…", ar: "جارٍ تحميل المجموع الجماعي…" },
    totalUnavailable: {
      fr: "Le total collectif est indisponible pour le moment.",
      ar: "المجموع الجماعي غير متاح حاليًا.",
    },
    duplicateBanner: {
      fr: "Ce reçu est déjà compté dans la mosaïque. Merci encore pour votre geste !",
      ar: "هذا الوصل محتسب مسبقًا في الفسيفساء. شكرًا مجددًا على مبادرتك!",
    },
    notCountedBanner: {
      fr: "Merci ! La date, l'heure ou le numéro du reçu étaient illisibles, ou le reçu a plus de 60 jours : il n'a donc pas été ajouté au total collectif.",
      ar: "شكرًا! تعذّرت قراءة تاريخ الوصل أو وقته أو رقمه، أو أن الوصل أقدم من 60 يومًا، لذلك لم يُضف إلى المجموع الجماعي.",
    },
    joinedBanner: {
      fr: "Votre contribution prend place dans la mosaïque collective.",
      ar: "مساهمتك تأخذ مكانها الآن داخل الفسيفساء الجماعية.",
    },
    progressLabel: {
      fr: "de l'objectif collectif",
      ar: "من الهدف الجماعي",
    },
    tilesColoredLabel: {
      fr: "Tesselles vernies",
      ar: "قطع الزليج الملوّنة",
    },
    tilesRuleNote: {
      fr: "Chaque reçu vérifié vernit au moins une tesselle · un reçu ne compte qu'une fois",
      ar: "كل وصل مثبّت يلوّن قطعة زليج واحدة على الأقل · يُحتسب الوصل مرة واحدة فقط",
    },
    honestyNote: {
      fr: "Total des reçus vérifiés sur ce site, chaque reçu compté une seule fois. Les dons eux-mêmes sont reçus par SOS Villages d'Enfants Tunisie en caisse (sosve.tn).",
      ar: "مجموع الوصولات المثبّتة على هذا الموقع، ويُحتسب كل وصل مرة واحدة فقط. أما التبرعات نفسها فتتسلّمها قرى الأطفال SOS تونس عند الصندوق (sosve.tn).",
    },
    exploreHint: {
      fr: "Cliquez sur un médaillon ou un pilier ci-dessous pour voir ce qu'il débloque.",
      ar: "انقر على أحد الميداليات أو الركائز أدناه لمعرفة ما تفتحه.",
    },
    unlockedTag: { fr: "Débloqué", ar: "مفتوح" },
    lockedTag: { fr: "À débloquer", ar: "قيد الفتح" },
    statusTiers: {
      intended: { fr: "À débloquer prochainement", ar: "سيُفتح في المرحلة القادمة" },
      pursued: { fr: "En cours de déblocage", ar: "قيد الفتح الجماعي" },
      verified: { fr: "Débloqué collectivement", ar: "تم فتحه جماعيًا" },
    },
    regions: {
      supplies: {
        title: { fr: "Fournitures Scolaires", ar: "الأدوات المدرسية" },
        threshold: 25,
        desc: {
          fr: "Cahiers, stylos, trousses et matériel de géométrie pour permettre à chaque enfant d'aborder la classe sereinement.",
          ar: "الدفاتر والأقلام والمستلزمات الأساسية لبدء كل ثلاثي دراسي بثقة واستعداد.",
        },
      },
      books: {
        title: { fr: "Livres & Pédagogie", ar: "الكتب والمرافقة" },
        threshold: 55,
        desc: {
          fr: "Manuels scolaires, bibliothèques jeunesse et ateliers de soutien pour consolider les acquis fondamentaux.",
          ar: "الكتب المدرسية ومطالعة الناشئة وحلقات الدعم لترسيخ المكتسبات الأساسية.",
        },
      },
      bus: {
        title: { fr: "Transport Scolaire", ar: "النقل المدرسي" },
        threshold: 80,
        desc: {
          fr: "Solutions de mobilité quotidienne reliant les villages et quartiers aux établissements scolaires en toute sécurité.",
          ar: "حلول تنقّل يومية آمنة تربط القرى والأحياء بالمؤسسات التربوية.",
        },
      },
      school: {
        title: { fr: "Réussite à l'École", ar: "النجاح المدرسي" },
        threshold: 100,
        desc: {
          fr: "L'aboutissement du chemin collectif : offrir à chaque enfant les conditions durables de son épanouissement scolaire.",
          ar: "ثمرة المسار الجماعي: توفير الظروف المستدامة لتفوّق كل طفل وتفتّح قدراته.",
        },
      },
    } satisfies Record<MosaicRegionId, { title: BilingualText; threshold: number; desc: BilingualText }>,
    continueToFinishBtn: {
      fr: "Recevoir mon certificat de remerciement",
      ar: "استلام شهادة الشكر والتقدير",
    },
  },
  destination: {
    certificateHeader: {
      fr: "CERTIFICAT DE RECONNAISSANCE SOLIDAIRE",
      ar: "شهادة تقدير وامتنان تضامني",
    },
    stamp: {
      fr: "MERCI POUR VOTRE CONFIANCE",
      ar: "شكرًا لثقتكم وعطائكم",
    },
    headline: {
      fr: "Avec toute notre gratitude.",
      ar: "مع خالص شكرنا وامتناننا.",
    },
    verifiedAmountLabel: {
      fr: "Contribution solidaire enregistrée",
      ar: "المساهمة التضامنية المسجّلة",
    },
    editionLabel: {
      fr: "Distinction",
      ar: "الوسام التقديري",
    },
    shareBtn: {
      fr: "Partager ce remerciement",
      ar: "مشاركة رسالة الشكر",
    },
    downloadCardBtn: {
      fr: "Télécharger le certificat (PNG)",
      ar: "تحميل الشهادة التذكارية (PNG)",
    },
    copiedMsg: {
      fr: "Message copié dans le presse-papiers",
      ar: "تم نسخ رسالة الشكر",
    },
    privacyCardNote: {
      fr: "Votre certificat téléchargeable exclut toute donnée personnelle ou image de ticket — il reflète uniquement votre geste et l'hommage de la campagne.",
      ar: "تخلو الشهادة المحمّلة من أي بيانات شخصية أو صور للوصولات — وتقتصر على قيمة مبادرتكم ورسالة التقدير.",
    },
    restartBtn: {
      fr: "Enregistrer un autre ticket",
      ar: "تسجيل تذكرة جديدة",
    },
  },
  footer: {
    aboutTitle: {
      fr: "À propos de SOS Villages d'Enfants Tunisie",
      ar: "حول قرى الأطفال SOS تونس",
    },
    aboutDesc: {
      fr: "Fondée en 1981 en Tunisie, l'association protège, accueille et accompagne les enfants via quatre villages (Gammarth, Akouda, Siliana et Mahrès) et des programmes de scolarité.",
      ar: "تأسست الجمعية في تونس سنة 1981 لحماية واحتضان ومرافقة الأطفال عبر أربع قرى (قمرت، أكودة، سليانة والمحرس) وبرامج دعم التمدرس.",
    },
    officialLinkLabel: {
      fr: "Site officiel : sosve.tn",
      ar: "الموقع الرسمي: sosve.tn",
    },
  },
  chat: {
    launcherLabel: {
      fr: "Parler avec SOS",
      ar: "تحدّث مع SOS",
    },
    title: {
      fr: "Découvrir SOS Villages d'Enfants Tunisie",
      ar: "التعرّف على قرى الأطفال SOS تونس",
    },
    subtitle: {
      fr: "Assistant d'information basé sur sosve.tn · Prototype Code for a Cause",
      ar: "مساعد تعريفي مستند إلى sosve.tn · نموذج Code for a Cause",
    },
    welcome: {
      fr: "Bonjour et merci pour votre attention. Posez-moi vos questions sur SOS Villages d'Enfants Tunisie, ses quatre villages ou l'opération « Don volontaire 1 DT ».",
      ar: "مرحبًا وشكرًا لاهتمامك. يمكنك سؤالي حول قرى الأطفال SOS تونس، القرى الأربع في تونس، أو كيفية عمل مبادرة «التبرع الطوعي 1 دينار».",
    },
    placeholder: {
      fr: "Posez une question sur SOS ou l'opération 1 DT…",
      ar: "اطرح سؤالاً حول SOS أو عملية 1 دينار…",
    },
    sendBtn: {
      fr: "Envoyer",
      ar: "إرسال",
    },
    thinking: {
      fr: "Recherche des informations sosve.tn…",
      ar: "جارٍ تحضير الإجابة من معطيات sosve.tn…",
    },
    errorMsg: {
      fr: "L'assistant est momentanément indisponible. Vous pouvez consulter directement sosve.tn.",
      ar: "المساعد غير متاح حاليًا. يمكنك الاطلاع مباشرة على موقع sosve.tn.",
    },
    suggestions: [
      {
        fr: "Comment fonctionne l'opération « 1 Dinar » en magasin ?",
        ar: "كيف تعمل عملية «1 دينار» في المتاجر؟",
      },
      {
        fr: "Où se trouvent les villages SOS en Tunisie ?",
        ar: "أين تقع قرى الأطفال SOS في تونس؟",
      },
      {
        fr: "À quoi servent les dons pour la scolarité des enfants ?",
        ar: "في ماذا تُستثمر التبرعات لدعم تمدرس الأطفال؟",
      },
    ],
  },
} as const;

export const SCENE_ORDER: JourneySceneId[] = [
  "checkin",
  "boarding",
  "departure",
  "stop-supplies",
  "stop-books",
  "stop-bus",
  "mosaic",
  "destination",
];

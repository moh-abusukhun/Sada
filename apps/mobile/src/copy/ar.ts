/**
 * Every Arabic string in the app. Text marked PROTOTYPE is verbatim from
 * sada-prototype.html; text marked NEW (🆕 in DESIGN.md) is drafted in the
 * prototype's voice and awaits the owner's approval.
 */
import type { Phase } from '../domain/time';

export const ar = {
  /** PROTOTYPE */
  brand: 'صدى',
  /** PROTOTYPE: tab bar and its accessible name. */
  tabs: { today: 'اليوم', journal: 'الدفتر', coach: 'المدرّب', insight: 'البصيرة' },
  tabsLabel: 'أقسام التطبيق',
  /** PROTOTYPE: `PH` (segment label, greeting line). */
  phases: {
    morning: { label: 'صباح', hello: 'صباح الخير. ثلاث دقائق تضبط يومك.' },
    day: { label: 'نهار', hello: 'وسط اليوم. سجّل ما تفعله وما يخطر لك.' },
    evening: { label: 'مساء', hello: 'نهاية اليوم. فرّغ رأسك واترك سؤالًا لنومك.' },
  } satisfies Record<Phase, { label: string; hello: string }>,
  /** PROTOTYPE: accessible name of the Today segmented control. */
  phaseSegLabel: 'جلسة اليوم',
  /** PROTOTYPE: الدفتر (F-15). */
  journal: {
    emptyTitle: 'لا أيام مسجلة بعد',
    emptyBody: 'ابدأ من تبويب «اليوم». كل ما تكتبه هناك يُحفظ هنا مرتّبًا بالأيام.',
    evidenceChip: (n: number) => `الأدلة: ${n}`,
    onlyEvidence: 'سُجّلت أدلة فقط في هذا اليوم.',
    rows: {
      wake: 'جواب الصباح',
      wish: 'الأمنية',
      outcome: 'أفضل نتيجة',
      obstacle: 'العقبة',
      plan: 'الخطة',
      incubProblem: 'مشكلة الحضانة',
      incubPrep: 'التحضير',
      incubBack: 'ما ظهر بعد الترك',
      napQuestion: 'سؤال الغفوة',
      napNote: 'ما ظهر في الغفوة',
      captures: 'التقاطات',
      writing: 'الكتابة الحرة',
      dream: 'حلم اليقظة',
      selfTalk: 'كلمة لنفسي',
      question: 'سؤال قبل النوم',
    },
    plan: (cue: string, action: string | null) => `إذا ${cue}، فسوف ${action ?? ''}`,
    open: 'افتح',
    close: 'أغلق',
  },
  /** PROTOTYPE: البصيرة (F-17), without the AI pattern analysis until Phase 4. */
  insight: {
    week: {
      title: 'آخر 7 أيام',
      why: 'الأعمدة عدد الأدلة المسجلة. النقطتان تحت كل يوم: جلسة الصباح ثم جلسة المساء.',
      practiceDays: 'يوم ممارسة',
      evidence: 'دليل مسجل',
      habits: 'عادة جارية',
      /** NEW: screen-reader summary of a column. */
      columnLabel: (day: string, n: number, m: boolean, e: boolean) =>
        `${day}: ${n} دليل، جلسة الصباح ${m ? 'تمّت' : 'لم تتم'}، جلسة المساء ${e ? 'تمّت' : 'لم تتم'}`,
    },
    curve: {
      title: 'منحنى العادات',
      why: 'عدد الأيام التي نفّذت فيها كل عادة، قياسًا إلى نحو 66 يومًا يحتاجها الفعل ليصير تلقائيًا في المتوسط.',
      meta: (n: number, started: string) => `${n} من 66 · بدأت ${started}`,
      empty: 'لا عادات بعد. أنشئ أول عادة من خطة الصباح.',
    },
    calibration: {
      title: 'معايرة الحدس',
      why: 'كم مرة صدق حدسك، مقسومة على درجة ثقتك حين سجّلته.',
      overall: 'صدق إجمالًا',
      high: 'بثقة 80% فأكثر',
      low: 'بثقة أقل من 80%',
      rate: (hits: number, total: number) => (total ? `${hits} من ${total}` : 'لا بيانات'),
      empty: 'لم تُحسم أي توقعات بعد. سجّل حدسك من جلسة النهار ثم عد لتحدد إن صدق.',
    },
    patterns: {
      title: 'الأنماط في كتاباتك',
      why: 'بالضغط تُرسل عاداتك وكتابات آخر 7 أيام إلى Claude لتحليلها. لا شيء يُرسل قبل أن تضغط.',
      last: (d: string) => `آخر تحليل: ${d}`,
      /** NEW: when the coach is not connected. */
      notYet: 'التحليل يحتاج الاتصال بـ Claude. فعّل المدرّب من الإعدادات.',
    },
  },
  /** PROTOTYPE: `saving`. NEW: `ok` and `err` (the prototype's mention cloud or connection). */
  save: {
    ok: 'محفوظ على جهازك',
    saving: 'جارٍ الحفظ…',
    err: 'تعذّر الحفظ. أعد المحاولة.',
  },
  /** NEW */
  settings: { title: 'الإعدادات', open: 'افتح الإعدادات', back: 'رجوع' },
  /** NEW: shown on screens whose tools arrive in later phases. */
  comingSoon: 'هذا القسم قيد البناء.',
  /** NEW: shown if the database cannot open. */
  dbError: 'تعذّر فتح دفترك على هذا الجهاز. أغلق التطبيق وافتحه من جديد.',

  /** PROTOTYPE: shared controls. */
  /** PROTOTYPE: المدرّب (F-16), `STARTERS`, `aiErr` and the AI buttons. NEW lines are marked. */
  coach: {
    title: 'حوار مع المدرّب',
    /** PROTOTYPE, with «الصفحة» → «التطبيق» (NEW wording). */
    why: 'رسائلك هنا تُرسل إلى Claude ليجيبك، ولا تُحفظ بعد إغلاق التطبيق. دفترك لا يُرسل إلا إذا فعّلت الخيار أدناه.',
    starters: [
      'ساعدني أصوغ خطة «إذا… فسوف» لعادة جديدة',
      'اقترح سؤالًا أتركه لعقلي الليلة',
      'لماذا لا ألتزم بما أنويه؟',
    ],
    field: 'رسالتك',
    fieldPh: 'اكتب رسالتك…',
    send: 'أرسل',
    newChat: 'محادثة جديدة',
    typing: 'يكتب…',
    share: 'اسمح للمدرّب بقراءة عاداتي وكتابات آخر 3 أيام',
    noReply: 'لم يصل رد. أعد المحاولة.',
    you: 'أنت',
    coachName: 'المدرّب',
    /** NEW: shown until the coach is connected in Settings. */
    unsetTitle: 'المدرّب غير مفعّل بعد',
    unsetBody: 'يحتاج المدرّب خادمًا صغيرًا ورمز دعوة. فعّله من الإعدادات، وباقي الأدوات تعمل كاملة من دونه.',
    errors: {
      rate_limited: 'طلبات كثيرة. انتظر دقيقة ثم حاول.',
      upstream: 'تعذّر الوصول إلى المدرّب الآن. حاول بعد قليل.',
      bad_request: 'تعذّر الوصول إلى المدرّب الآن. حاول بعد قليل.',
      too_large: 'النص طويل جدًا على المدرّب. اختصره ثم حاول.',
      /** NEW */
      not_set_up: 'المدرّب غير مفعّل بعد. فعّله من الإعدادات. باقي الأدوات تعمل من دونه.',
      /** NEW (DESIGN.md) */
      offline: 'المدرّب يحتاج اتصالًا بالإنترنت. باقي الأدوات تعمل من دونه.',
      /** NEW */
      unauthorized: 'انتهى ربط هذا الهاتف بالمدرّب. أدخل رمز الدعوة من جديد في الإعدادات.',
      /** NEW */
      refused: 'لم يستطع المدرّب الرد على هذا الطلب. جرّب صياغة أخرى.',
      /** NEW (Phase 6) */
      no_voice: 'لم تُنشئ صوتك بعد. أنشئه من الإعدادات.',
      /** NEW (Phase 6) */
      voice_off: 'لم يُضبط مزوّد الصوت على الخادم بعد.',
    },
    /** PROTOTYPE: appended when a template replaces a failed suggestion. */
    usedTemplate: ' استخدمنا النص الجاهز.',
    /** NEW: Settings → coach. */
    settings: {
      title: 'المدرّب',
      why: 'المدرّب والاقتراحات تمر عبر خادم صغير لك يحمل مفتاح Claude. أدخل عنوانه ورمز الدعوة مرة واحدة.',
      url: 'عنوان الخادم',
      urlPh: 'https://sada-proxy.example.workers.dev',
      invite: 'رمز الدعوة',
      connect: 'فعّل المدرّب',
      connected: 'المدرّب مفعّل على هذا الهاتف.',
      disconnect: 'افصل المدرّب',
      badUrl: 'اكتب عنوانًا يبدأ بـ https://',
      wrongInvite: 'رمز الدعوة غير صحيح.',
    },
  },
  /** PROTOTYPE: the AI buttons' labels and notes. */
  ai: {
    plan: 'اقترح الخطة',
    planNeedWish: 'اكتب الأمنية أولًا.',
    planDone: 'هذا اقتراح. عدّله بكلماتك قبل الحفظ.',
    planNone: 'لم يصل اقتراح. اكتب الخطة بنفسك.',
    affirm: 'اقترح من أمنيتي',
    affirmNone: 'لم يصل اقتراح. جرّب بعد كتابة أمنيتك في خطة اليوم.',
    suggestions: 'اقتراحات',
    question: 'اقترح سؤالًا من يومي',
    questionDone: 'هذا اقتراح. عدّله بكلماتك.',
    questionNone: 'لم يصل اقتراح. اكتب سؤالك بنفسك.',
    patterns: 'استخرج الأنماط',
    patternsEmpty: 'اكتب في جلساتك بضعة أيام أولًا ليكون هناك ما يُحلَّل.',
    patternsNone: 'لم يصل تحليل. أعد المحاولة.',
    wait: 'لحظة…',
  },
  common: {
    start: 'ابدأ',
    stop: 'إيقاف',
    cancel: 'إلغاء',
    add: 'أضف',
    del: 'حذف',
    confirmDelete: 'تأكيد الحذف',
    undo: 'تراجع',
    doneToday: 'تمّ اليوم',
    examples: 'أمثلة',
    minutes: (n: number) => (n === 15 ? '15 دقيقة' : `${n} دقائق`),
  },

  morning: {
    wake: {
      title: 'جواب الصباح',
      why: 'سؤال الأمس حضنه نومك. دوّن أول ما يخطر لك قبل أن يتبخر.',
      noQuestion: 'لم تترك سؤالًا أمس. اكتب واحدًا في جلسة المساء لتجد مكانه هنا غدًا.',
      field: 'ما أول ما خطر لك عند الاستيقاظ؟',
    },
    plan: {
      title: 'خطة اليوم',
      why: 'أمنية واضحة، ثم العقبة التي بداخلك، ثم خطة مربوطة بموقف. هذا الترتيب يرفع احتمال التنفيذ أكثر من التفاؤل وحده.',
      wish: 'الأمنية: ما أهم ما تريد إنجازه اليوم؟',
      outcome: 'أفضل نتيجة: ماذا يتغير لو أنجزته؟',
      obstacle: 'العقبة: ما الذي بداخلك قد يوقفك؟',
      obstaclePh: 'مثال: أفتح الهاتف كلما صعبت المهمة',
      cue: 'إذا',
      cuePh: 'ظهرت العقبة…',
      action: 'فسوف',
      actionPh: 'أفعل كذا…',
      save: 'احفظها عادة يومية',
      needBoth: 'املأ خانتَي «إذا» و«فسوف» أولًا.',
      saved: 'أُضيفت إلى عاداتك. سجّل تنفيذها من جلسة النهار.',
    },
    viz: {
      title: 'تخيّل الخطوات',
      why: 'تخيّل نفسك تنفّذ وتتجاوز العقبة. دقيقة واحدة تكفي.',
      prepare: 'جهّز التخيل',
      prepareNew: 'جهّز تخيلًا جديدًا',
    },
    aff: {
      title: 'توكيدات اليوم',
      why: 'اكتب عباراتك بنفسك. العبارة المحددة التي تصدّقها تعمل أفضل من العامة، وإن ضايقتك عبارة فبدّلها بأخرى أقرب لواقعك.',
      empty: 'لا توكيدات بعد. اكتب واحدة أو اختر من الأمثلة.',
      field: 'توكيد جديد',
      fieldPh: 'بصيغة الحاضر، عن شيء تفعله فعلًا',
      sessionWhy: 'جلسة الترديد: تظهر كل عبارة وحدها. ردّدها بصوتك أو في سرّك.',
      done: 'ردّدتها اليوم',
    },
  },

  day: {
    evidence: {
      title: 'أدلة اليوم',
      why: 'كل تنفيذ دليل يراه عقلك. التلقائية تحتاج نحو 66 تكرارًا في المتوسط، وأكبر القفزات تأتي من التكرارات الأولى.',
      habit: (cue: string, action: string) => `إذا ${cue}، فسوف ${action}`,
      progress: (n: number) => `نُفّذت في ${n} يومًا من نحو 66`,
      did: 'نفّذتها',
      minus: '−',
      minusLabel: 'أنقص واحدًا',
      empty: 'لا عادات بعد. أنشئ واحدة من خطة الصباح، أو ابدأ بمثال:',
    },
    incub: {
      title: 'اشحن ثم اترك',
      why: 'حضّر المشكلة بتركيز ثم ابتعد عنها. الحضانة تفيد الأفكار الجديدة، وتزيد فائدتها كلما كان التحضير أعمق والاستراحة أخف.',
      problem: 'ما المشكلة التي علقت فيها؟',
      start: 'ابدأ التحضير (10 دقائق)',
      needProblem: 'اكتب المشكلة أولًا.',
      prepOver: 'انتهى وقت التحضير. اتركها الآن.',
      prepField: 'اكتب كل ما تعرفه عن المشكلة وما جرّبته',
      leave: 'انتهيت، اتركها الآن',
      breakOver: 'انتهت الاستراحة. عد إلى المشكلة.',
      breakText: 'اتركها تمامًا. امشِ قليلًا، رتّب مكتبك، أو اغسل كوبًا. لا هاتف ولا مهام تحتاج تفكيرًا.',
      back: 'عدت',
      backField: 'ما الجديد الذي ظهر؟',
      newProblem: 'مشكلة جديدة',
    },
    nap: {
      title: 'غفوة الإبداع',
      /** PROTOTYPE, minus "keep the screen open" (DESIGN.md); the last sentence is NEW (Phase 3). */
      why: 'الدقائق الأولى من النعاس خصبة للأفكار. اجلس وأمسك مفتاحًا في يدك: حين يسقط أو يرنّ المنبّه، دوّن فورًا. يصلك إشعار عند انتهاء الغفوة ولو أقفلت الشاشة، ما لم يكن الهاتف على الصامت أو في وضع التركيز.',
      /** NEW */
      notifyOff: 'التنبيهات متوقفة، فلن يصلك إشعار والشاشة مقفلة.',
      question: 'السؤال الذي تأخذه معك',
      length: 'مدة الغفوة',
      start: 'ابدأ الغفوة',
      over: 'دوّن الآن ما كان في ذهنك، ولو بدا غريبًا.',
      note: 'ما الذي ظهر؟',
    },
    hunch: {
      title: 'سجل الحدس',
      why: 'الحدس يصدق في ما خبرته وتلقيت عنه نتائج. سجّل توقعك ودرجة ثقتك، ثم النتيجة، لتعرف متى تثق به.',
      field: 'ما الذي يقوله حدسك؟',
      fieldPh: 'مثال: هذا الاجتماع سيتأجل',
      confidence: (n: number) => `درجة ثقتي: ${n}%`,
      confidenceLabel: 'درجة ثقتي',
      log: 'سجّل الحدس',
      meta: (conf: number, date: string) => `ثقة ${conf}% · ${date}`,
      hit: 'صدق',
      miss: 'لم يصدق',
    },
    capture: {
      title: 'التقاط سريع',
      field: 'فكرة أو ملاحظة عابرة',
      add: 'التقط',
    },
  },

  evening: {
    freewrite: {
      title: 'كتابة حرة',
      why: 'اكتب بلا توقف ولا تصحيح حتى ينتهي الوقت. ما يخرج هنا هو ما كان يدور في الخلفية.',
      length: 'مدة الكتابة',
      start: 'ابدأ المؤقّت',
      stop: 'إيقاف المؤقّت',
      over: 'انتهى الوقت. أكمل جملتك الأخيرة ثم توقف.',
      field: 'صفحتك',
      words: (n: number) => `${n} كلمة`,
    },
    dream: {
      title: 'حلم اليقظة',
      why: 'عش أمنيتك كأنها تحققت، بكل تفاصيلها. ولتحويل الحلم إلى فعل، اكتب عقبته وخطته في جلسة الصباح.',
      field: 'صف المستقبل الذي تتمناه',
      fieldPh: 'مثال: أقدّم مشروعي أمام الفريق بثقة وهدوء',
      draw: 'ارسم لي المشهد',
      drawNew: 'ارسم مشهدًا جديدًا',
    },
    selfTalk: {
      title: 'كلمة لنفسك بالاسم',
      why: 'خاطب نفسك باسمك كما تخاطب صديقًا. هذه المسافة تهدّئ الانفعال وتوضّح الصورة.',
      name: 'اسمك كما تحب أن تُنادى',
      label: (name: string) => `يا ${name.trim() || '…'}،`,
      ph: 'مثال: أنهيت الأصعب اليوم. غدًا ابدأ بالتقرير قبل البريد.',
    },
    harvest: {
      title: 'حصاد اليوم',
      wish: (w: string) => `أمنية اليوم: ${w}`,
      evidence: (n: number) => `الأدلة المسجلة: ${n}`,
      captures: (n: number) => `الالتقاطات: ${n}`,
      back: (b: string) => `ما ظهر بعد الترك: ${b}`,
    },
    question: {
      title: 'سؤال قبل النوم',
      why: 'سؤال واحد واضح عن شيء يشغلك. جوابه مكانه جلسة الصباح.',
      field: 'السؤال الذي تتركه لعقلك الليلة',
    },
  },

  /** NEW: settings → your data (F-23 export, moved to Phase 1). */
  data: {
    title: 'بياناتك',
    why: 'كل ما تكتبه محفوظ على هذا الهاتف داخل تطبيق Expo Go. إن حذفت Expo Go حُذف دفترك معه، فاحفظ نسخة بين حين وآخر.',
    export: 'صدّر نسخة من بياناتك',
    exporting: 'لحظة…',
    lastExport: (d: string) => `آخر نسخة: ${d}`,
    never: 'لم تحفظ نسخة بعد.',
    exportFailed: 'تعذّر تصدير النسخة. أعد المحاولة.',
    shareTitle: 'نسخة من دفتر صدى',
    weekly: 'ذكّرني كل أسبوع بحفظ نسخة',
    weeklyWhen: 'يصلك التذكير كل جمعة الساعة 10 صباحًا.',
    weeklyDenied: 'التنبيهات غير مسموحة. فعّلها لـ Expo Go من إعدادات الهاتف.',
    reminderTitle: 'صدى',
    reminderBody: 'حان وقت حفظ نسخة من دفترك. افتح الإعدادات ثم «صدّر نسخة من بياناتك».',
    /** NEW (Phase 3): import and delete everything. */
    import: 'استورد نسخة',
    importing: 'جارٍ الاستيراد…',
    importWhy: 'يدمج ملف نسخة مع ما على هذا الجهاز. لا يُحذف شيء: يُضاف الجديد، ويُحدَّث ما تغيّر بعد آخر تعديل هنا.',
    imported: (added: number, updated: number) => `تم الاستيراد: ${added} جديد، ${updated} محدَّث.`,
    importErrors: {
      not_json: 'هذا الملف ليس نسخة من صدى.',
      wrong_format: 'هذا الملف ليس نسخة من صدى.',
      newer_schema: 'هذه النسخة من إصدار أحدث من صدى. حدّث التطبيق أولًا.',
      bad_rows: 'الملف تالف أو ناقص، ولم يتغير شيء.',
      too_big: 'الملف أكبر من أن يكون نسخة من صدى.',
      failed: 'تعذّر فتح الملف. أعد المحاولة.',
    },
    deleteTitle: 'احذف كل شيء',
    deleteWhy: 'يمحو كل ما كتبته وسجّلته على هذا الجهاز ويلغي التذكيرات. لا يمكن التراجع، فصدّر نسخة أولًا.',
    deleteWord: 'احذف',
    deleteConfirm: 'للتأكيد اكتب: احذف',
    deleteNow: 'احذف نهائيًا',
    /** NEW (Phase 6) */
    deleteVoiceToo: 'واحذف صوتي عند مزوّد الصوت أيضًا',
    deleted: 'حُذف كل شيء من هذا الجهاز.',
    deleteFailed: 'تعذّر الحذف، ولم يتغير شيء.',
  },
  /** NEW (Phase 3): F-18 daily reminders. Their text reuses the greeting of each session. */
  reminders: {
    title: 'التذكيرات',
    why: 'تذكير يومي يفتح الجلسة مباشرة، بصوت الإشعار المعتاد.',
    morning: 'تذكير الصباح',
    evening: 'تذكير المساء',
    time: (label: string) => `وقت ${label}`,
  },
  /** NEW (Phase 3): Android notification channel names. */
  notify: { channelReminders: 'تذكيرات الجلسات', channelTimers: 'المؤقتات' },
  /** NEW (Phase 3): F-23 app lock. */
  lock: {
    title: 'قفل التطبيق',
    why: 'يطلب بصمة الوجه أو رمز الجهاز عند فتح صدى، وبعد دقيقة في الخلفية.',
    unavailable: 'فعّل بصمة الوجه أو رمز القفل في إعدادات الجهاز أولًا.',
    locked: 'دفترك مقفل.',
    unlock: 'افتح',
    prompt: 'افتح صدى',
    failed: 'لم يتم التحقق. حاول مرة أخرى.',
  },
  /** NEW: settings → name. */
  profile: { title: 'اسمك', field: 'اسمك كما تحب أن تُنادى' },
  /** PROTOTYPE `soundPanel` (F-19), except lines marked NEW (Phase 5). */
  sound: {
    title: 'صوت الجلسة',
    chip: { off: 'متوقف', beat: (hz: number) => `نبضات ثنائية ${hz} هرتز`, noise: 'ضجيج بنّي' },
    why: 'خلفية صوتية اختيارية. النبضات الثنائية تحتاج سماعات لأن كل أذن تسمع نغمة مختلفة. الدراسات تجد لها أثرًا متوسطًا على الاسترخاء والتركيز، أما مزامنة موجات الدماغ فغير مثبتة. أبقِ الصوت منخفضًا.',
    type: 'نوع الصوت',
    types: { off: 'بلا صوت', beat: 'نبضات ثنائية', noise: 'ضجيج بنّي' },
    beat: 'تردد النبضة',
    beats: { 6: 'ثيتا 6 هرتز', 10: 'ألفا 10 هرتز' },
    carrier: 'النغمة الحاملة',
    carriers: { 200: '200 هرتز', 432: '432 هرتز', 528: '528 هرتز' },
    /** NEW (Phase 7): honest label for the 432/528 Hz options (principle 2). */
    carrierNote: 'لا دليل على أن 432 أو 528 هرتز تعمل أفضل من غيرها. اختر النغمة التي ترتاح لها.',
    volume: 'مستوى الصوت',
    /** NEW */
    open: 'افتح صوت الجلسة',
    /** NEW: headphone notice before binaural beats. */
    headphones:
      'ضع السماعات أولًا، فكل أذن تسمع نغمة مختلفة. صدى يُبقي الصوت منخفضًا لكنه لا يتحكم في مستوى صوت جهازك، فاخفضه قبل البدء.',
    /** NEW */
    headphonesOk: 'السماعات جاهزة، ابدأ',
    /** NEW: sleep-off timer. */
    sleepOff: 'يتوقف تلقائيًا بعد (بالدقائق)',
    /** NEW */
    endsIn: (mmss: string) => `يتوقف الصوت بعد ${mmss}`,
    /** NEW */
    failed: 'تعذّر تشغيل الصوت.',
    /** NEW: why the sound stopped when the app left the screen. */
    stoppedAway: 'توقف الصوت لأن التطبيق خرج من الشاشة.',
  },
  /** NEW (Phase 6): F-20 your cloned voice, except lines marked PROTOTYPE. */
  voice: {
    title: 'صوتك',
    why: 'تسمع جلساتك بصوتك أنت: تخيّل الخطوات والتوكيدات وأحلام اليقظة. تُصنع نسخة صوتك عند مزوّد الصوت، وتُحفظ المقاطع على هاتفك لتعمل من دون إنترنت.',
    unset: 'يعمل صوتك عبر خادم المدرّب نفسه. فعّل المدرّب أولًا.',
    off: 'لم يُضبط مزوّد الصوت على الخادم بعد (خطوات «اختبار الصوت» في المستودع).',
    none: 'لم تُنشئ صوتك بعد.',
    ready: (provider: string) => `صوتك جاهز (${provider}).`,
    offlineReady: 'صوتك محفوظ. المقاطع المحفوظة تعمل من دون إنترنت.',
    checking: 'يتحقق…',
    error: 'تعذّر التحقق من صوتك الآن.',
    retry: 'أعد المحاولة',
    providers: { elevenlabs: 'ElevenLabs', cartesia: 'Cartesia' },
    create: 'أنشئ صوتي',
    test: 'استمع لصوتك',
    testLine: 'أنا أبدأ يومي بخطوة صغيرة أقدر عليها.',
    delete: 'احذف صوتي',
    deleteWhy: 'يُحذف صوتك عند المزوّد وتُمسح مقاطعه المحفوظة على هاتفك. لا يمكن التراجع.',
    deleteConfirm: 'نعم، احذفه نهائيًا',
    deleted: 'حُذف صوتك.',
    /** PROTOTYPE: the player button. */
    listen: 'استمع',
    preparing: 'يُحضّر صوتك…',
    /** PROTOTYPE `listenPl` failure line. */
    listenFailed: 'تعذّر تشغيل الصوت. اضغط «ابدأ» واقرأ الخطوات على مهلك.',
    onboarding: {
      title: 'أنشئ صوتك',
      intro:
        'يصنع صدى نسخة من صوتك ليقرأ لك جلساتك. يكفي دقيقة إلى ثلاث دقائق من كلامك الواضح في مكان هادئ: سجّلها هنا أو اختر تسجيلات موجودة.',
      privacy:
        'تُرسل التسجيلات مرة واحدة إلى مزوّد الصوت عبر خادمك، ثم تُمحى من هاتفك. يمكنك حذف صوتك متى شئت من الإعدادات.',
      consent: 'هذا صوتي أنا، وأوافق على صنع نسخة منه',
      readThis: 'اقرأ بصوتك الطبيعي وبهدوء، مثلًا توكيداتك أو صفحة من كتاب تحبه.',
      record: 'سجّل',
      stop: 'أوقف التسجيل',
      recording: (mmss: string) => `يسجّل… ${mmss}`,
      import: 'اختر تسجيلات',
      count: (n: number) => `التسجيلات الجاهزة: ${n}`,
      recordingName: (n: number) => `تسجيل ${n}`,
      remove: 'احذف',
      tooMany: 'خمس تسجيلات على الأكثر.',
      tooBig: 'التسجيلات أكبر من 10 ميغابايت. اختر أقل.',
      micDenied: 'لم يُسمح باستخدام الميكروفون. اسمح به لـ Expo Go من إعدادات الجهاز، أو اختر تسجيلات موجودة.',
      needConsent: 'أكّد أولًا أن هذا صوتك.',
      creating: 'يُصنع صوتك… قد يستغرق دقيقة.',
      made: 'صوتك جاهز. استمع للسطر التجريبي ثم اعتمده.',
      approve: 'اعتمده',
      redo: 'احذفه وأعد المحاولة',
    },
  },
  /** PROTOTYPE F-21 hidden messages (affirmations card), except lines marked NEW (Phase 5). */
  hidden: {
    toggle: 'الرسائل الخفية: اعرض توكيداتي لجزء من الثانية أثناء استخدامي التطبيق',
    countBefore: 'عُرضت ',
    countAfter: ' رسالة في هذه الجلسة.',
    experiment: 'التجارب المحكمة لم تجد لهذه الطريقة أثرًا يتجاوز الإيحاء، فتعامل معها كتجربة شخصية.',
    /** NEW: the daily total kept in the counter table. */
    today: (n: number) => `واليوم كله: ${n}.`,
    /** NEW: settings card. */
    title: 'الرسائل الخفية',
    /** NEW (Phase 6): F-22 audio hidden messages. */
    audioToggle: 'الرسائل الخفية بصوتك: كرّر توكيداتي بصوت خافت جدًا تحت الضجيج البنّي',
    /** NEW (Phase 6) */
    audioWhy: (n: number) => `تعمل فقط أثناء تشغيل الضجيج البنّي في «صوت الجلسة». سُمعت ${n} رسالة اليوم.`,
  },
} as const;

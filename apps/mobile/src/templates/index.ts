/**
 * Offline templates and examples, ported verbatim from sada-prototype.html
 * (`vizTemplate`, `dreamTemplate`, `EX_HABITS`, `EX_AFF`).
 */

export const EX_HABITS: readonly (readonly [cue: string, action: string])[] = [
  ['جلست على مكتبي صباحًا', 'أبدأ بأصعب مهمة قبل فتح البريد'],
  ['شعرت بالتشتت', 'آخذ ثلاثة أنفاس وأعود لمهمة واحدة'],
  ['وضعت رأسي على الوسادة', 'أستحضر شيئًا واحدًا أنجزته اليوم'],
];

export const EX_AFF: readonly string[] = [
  'أنجز مهمة واحدة صعبة قبل الظهر',
  'أتعلم من أخطائي أسرع من السنة الماضية',
  'أعود لتركيزي كلما تشتّت',
];

const blank = (s: string | null | undefined) => !(s ?? '').trim();

/** F-03: six visualisation lines built from the morning plan. */
export function vizTemplate(w: { wish?: string | null; obstacle?: string | null; action?: string | null }): string[] {
  const t = blank(w.wish) ? 'مهمتك اليوم' : w.wish!;
  return [
    'اجلس مرتاحًا، وخذ ثلاثة أنفاس بطيئة.',
    'تخيّل المكان الذي ستعمل فيه على «' + t + '»، بتفاصيله وأصواته.',
    'شاهد نفسك تبدأ أول خطوة صغيرة، بهدوء ومن دون استعجال.',
    !blank(w.obstacle)
      ? 'الآن تظهر العقبة: «' + w.obstacle + '». لاحظها كما هي.'
      : 'الآن تظهر عقبة تعرفها جيدًا. لاحظها كما هي.',
    !blank(w.action) ? 'شاهد نفسك تنفّذ خطتك: ' + w.action + '.' : 'شاهد نفسك تتجاوزها وتعود إلى العمل.',
    'تابع خطوة بعد خطوة حتى تنتهي، ثم افتح عينيك وابدأ الخطوة الأولى الآن.',
  ];
}

/** F-11: six daydream lines from the evening dream, or the morning wish. */
export function dreamTemplate(d: { dream?: string | null; wish?: string | null }): string[] {
  const t = !blank(d.dream) ? d.dream! : !blank(d.wish) ? d.wish! : 'ما تتمناه';
  return [
    'أغمض عينيك، وخذ نفسًا عميقًا، ودع كتفيك يرتخيان.',
    'تخيّل أن «' + t + '» قد تحقق تمامًا كما تتمنى.',
    'أين أنت الآن؟ انظر حولك، ولاحظ الألوان والأصوات.',
    'من معك في هذه اللحظة؟ وماذا يقولون لك؟',
    'دع شعور الراحة والفخر يملأ صدرك، وابقَ معه قليلًا.',
    'احتفظ بهذه الصورة، وعد إليها متى شئت.',
  ];
}

/** Player pace per line (ms), from the prototype. */
export const PACE = { viz: 9_000, aff: 6_000, dream: 20_000 } as const;

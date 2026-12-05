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
  /** PROTOTYPE: journal empty state. */
  journal: {
    emptyTitle: 'لا أيام مسجلة بعد',
    emptyBody: 'ابدأ من تبويب «اليوم». كل ما تكتبه هناك يُحفظ هنا مرتّبًا بالأيام.',
  },
  /** NEW: save status now that everything lives on the phone (DESIGN.md §1). */
  saved: 'محفوظ على جهازك',
  /** NEW */
  settings: { title: 'الإعدادات', open: 'افتح الإعدادات', back: 'رجوع' },
  /** NEW: shown on screens whose tools arrive in later phases. */
  comingSoon: 'هذا القسم قيد البناء.',
  /** NEW: shown if the database cannot open. */
  dbError: 'تعذّر فتح دفترك على هذا الجهاز. أغلق التطبيق وافتحه من جديد.',
} as const;

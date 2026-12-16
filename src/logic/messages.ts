/** All user-facing Persian messages produced by the logic layer. */

const fa = (n: number): string => n.toLocaleString('fa-IR');
/** Wraps user text in FSI…PDI, the plain-text <bdi>, so it can't reorder the Persian sentence around it. */
const isolate = (s: string): string => `\u2068${s}\u2069`;

export const messages = {
  deckNameEmpty: 'نام مجموعه نمی‌تواند خالی باشد.',
  deckNameDuplicate: 'مجموعه‌ای با این نام وجود دارد.',
  deckNotFound: 'مجموعه پیدا نشد.',
  questionEmpty: 'سوال نمی‌تواند خالی باشد.',
  answerEmpty: 'پاسخ نمی‌تواند خالی باشد.',
  cardNotFound: 'کارت پیدا نشد.',
  cardNotBasic: 'این کارت از نوع جای خالی است و این‌جا ویرایش نمی‌شود.',

  noDueCards: 'کارت سررسیده‌ای برای مرور وجود ندارد.',
  sessionAlreadyOpen: 'یک جلسه نیمه‌تمام وجود دارد. اول آن را ادامه دهید یا کنار بگذارید.',
  noOpenSession: 'جلسه مطالعه بازی وجود ندارد.',
  notCurrentCard: 'این کارت، کارت فعلی جلسه نیست یا قبلاً پاسخ داده شده است.',
  timeoutNotTimed: 'پایان زمان فقط در حالت زمان‌دار معنی دارد.',
  undoNotInTimed: 'بازگردانی در حالت زمان‌دار ممکن نیست.',
  nothingToUndo: 'پاسخی برای بازگردانی وجود ندارد.',
  nothingToRedo: 'پاسخی برای انجام دوباره وجود ندارد.',
  redoMismatch: 'وضعیت کارت تغییر کرده است و انجام دوباره ممکن نیست.',

  clozeNoBlank: 'متن باید دست‌کم یک جای خالی با [[ ]] داشته باشد.',
  clozeUnclosed: '«[[» بسته نشده است.',
  clozeStrayClose: '«]]» بدون «[[» آمده است.',
  clozeEmptyBlank: 'جای خالی نمی‌تواند خالی باشد.',
  clozeNested: 'جای خالی تودرتو مجاز نیست.',
  clozeDuplicate: (blank: string) => `جای خالی «${isolate(blank)}» دو بار آمده است.`,
  noteNotFound: 'متن این کارت جای خالی پیدا نشد.',

  quizFinished: 'آزمون تمام شده است.',
  quizNotCurrentCard: 'این سوال، سوال فعلی آزمون نیست یا قبلاً پاسخ داده شده است.',

  storageUnavailable: 'دسترسی به حافظه مرورگر ممکن نیست. داده‌ها ذخیره نمی‌شوند.',
  storageSaveFailed: 'ذخیره در حافظه مرورگر انجام نشد.',
  storedJsonBroken: 'داده ذخیره‌شده خراب بود. برنامه با داده خالی شروع شد.',
  storedShapeInvalid: 'ساختار داده ذخیره‌شده نامعتبر بود. برنامه با داده خالی شروع شد.',

  droppedDecks: (n: number) => `${fa(n)} مجموعه نامعتبر یا تکراری کنار گذاشته شد.`,
  droppedCards: (n: number) => `${fa(n)} کارت نامعتبر، تکراری یا بدون مجموعه کنار گذاشته شد.`,
  settingsReset: 'تنظیمات نامعتبر بود و به حالت پیش‌فرض برگشت.',
  sessionDropped: 'جلسه نیمه‌تمام نامعتبر بود و کنار گذاشته شد.',
  sessionQueueFiltered: (n: number) =>
    `${fa(n)} کارت ناموجود از جلسه نیمه‌تمام حذف شد.`,

  importReadFailed: 'فایل خوانده نشد.',
  importJsonBroken: 'فایل JSON معتبر نیست.',
  importShapeInvalid: 'ساختار فایل نامعتبر است (باید شامل decks و cards باشد).',
  importVersionMismatch: (v: unknown) => `نسخه فایل (${isolate(String(v))}) پشتیبانی نمی‌شود. نسخه باید 1 باشد.`,
  importDeckInvalid: (i: number) => `مجموعه شماره ${fa(i + 1)} نامعتبر است.`,
  importCardInvalid: (i: number) => `کارت شماره ${fa(i + 1)} نامعتبر است.`,
  importDuplicateDeckId: (id: string) => `شناسه مجموعه تکراری است: ${isolate(id)}`,
  importDuplicateCardId: (id: string) => `شناسه کارت تکراری است: ${isolate(id)}`,
  importDuplicateDeckName: (name: string) => `نام مجموعه تکراری است: «${isolate(name)}»`,
  importClozeNoteMismatch: (i: number) =>
    `کارت شماره ${fa(i + 1)} با کارت‌های دیگرِ همان متن جای خالی سازگار نیست.`,
  importCardDeckMissing: (i: number) => `مجموعه کارت شماره ${fa(i + 1)} در فایل وجود ندارد.`,
} as const;

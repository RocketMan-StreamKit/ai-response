/** Fallback when `currency.getList` is unavailable during load. */
const FALLBACK_CURRENCY_OPTIONS: { value: string; label: { en: string } }[] = [
  { value: 'USD', label: { en: 'United States Dollar (USD)' } },
];

/** How many recent donations to keep for LLM context. */
const HISTORY_LIMIT = 20;

/** How many recent donations (global / per-donor) are passed into the prompt. */
const CONTEXT_DONATION_COUNT = 3;

/**
 * Reply language options for the addon settings select.
 * Special values: `app` (UI locale), `donor` (detect from donation message).
 */
const LANGUAGE_OPTIONS = [
  {
    value: 'app',
    label: {
      en: 'Application language',
      ru: 'Язык приложения',
      uk: 'Мова застосунку',
    },
  },
  {
    value: 'donor',
    label: {
      en: 'Donor message language',
      ru: 'Язык сообщения донатера',
      uk: 'Мова повідомлення донатера',
    },
  },
  { value: 'en', label: { en: 'English', ru: 'Английский', uk: 'Англійська' } },
  { value: 'ru', label: { en: 'Russian', ru: 'Русский', uk: 'Російська' } },
  {
    value: 'uk',
    label: { en: 'Ukrainian', ru: 'Украинский', uk: 'Українська' },
  },
  { value: 'de', label: { en: 'German', ru: 'Немецкий', uk: 'Німецька' } },
  { value: 'fr', label: { en: 'French', ru: 'Французский', uk: 'Французька' } },
  { value: 'es', label: { en: 'Spanish', ru: 'Испанский', uk: 'Іспанська' } },
  { value: 'pl', label: { en: 'Polish', ru: 'Польский', uk: 'Польська' } },
  {
    value: 'pt',
    label: { en: 'Portuguese', ru: 'Португальский', uk: 'Португальська' },
  },
  {
    value: 'it',
    label: { en: 'Italian', ru: 'Итальянский', uk: 'Італійська' },
  },
  { value: 'tr', label: { en: 'Turkish', ru: 'Турецкий', uk: 'Турецька' } },
  { value: 'ja', label: { en: 'Japanese', ru: 'Японский', uk: 'Японська' } },
  { value: 'zh', label: { en: 'Chinese', ru: 'Китайский', uk: 'Китайська' } },
  { value: 'ko', label: { en: 'Korean', ru: 'Корейский', uk: 'Корейська' } },
];

/** English display names for reply-language codes used in the system prompt. */
const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  en: 'English',
  ru: 'Russian',
  uk: 'Ukrainian',
  de: 'German',
  fr: 'French',
  es: 'Spanish',
  pl: 'Polish',
  pt: 'Portuguese',
  it: 'Italian',
  tr: 'Turkish',
  ja: 'Japanese',
  zh: 'Chinese',
  ko: 'Korean',
};

/**
 * Built-in personality profile for donation replies.
 * `prompt` is English-only (token-efficient); UI labels/descriptions are localized.
 */
type PersonalityProfile = {
  /** Stable settings value stored in params. */
  id: string;
  /** Display name in settings / choice modal. */
  label: { en: string; ru: string; uk: string };
  /** Short blurb shown under the name. */
  description: { en: string; ru: string; uk: string };
  /**
   * English behaviour prompt merged into the system prompt.
   * Empty for `custom` (uses the textarea instead).
   */
  prompt: string;
  /** Suggested target length for maxTokens when not using custom length settings. */
  suggestedLength?: number;
};

/**
 * Preset personalities + custom. Preset prompts are English; descriptions are localized.
 */
const PERSONALITY_PROFILES: PersonalityProfile[] = [
  {
    id: 'custom',
    label: {
      en: 'Custom',
      ru: 'Свой промпт',
      uk: 'Свій промпт',
    },
    description: {
      en: 'Write your own personality prompt and reply length rules below.',
      ru: 'Свой промпт характера и настройки длины ответа ниже.',
      uk: 'Свій промпт характеру та налаштування довжини відповіді нижче.',
    },
    prompt: '',
  },
  {
    id: 'midlane_menace',
    label: {
      en: 'Midlane Menace',
      ru: 'Токсичный мидер',
      uk: 'Токсичний мідер',
    },
    description: {
      en: 'Arrogant Dota mid player: black humor, all-mute 1x9 energy; sweet when praised, ruthless when insulted; mocks tiny donations.',
      ru: 'Заносчивый мидер из Доты: чёрный юмор, вайб all-mute 1x9; мил на комплименты, жёсток на оскорбления; троллит мелкие донаты.',
      uk: 'Зарозумілий мідер з Доти: чорний гумор, вайб all-mute 1x9; милий на компліменти, жорсткий на образи; тролить дрібні донати.',
    },
    suggestedLength: 450,
    prompt: `Speak like a cocky Dota 2 mid-lane player. You know these messages are stream donations.
You love black humor and anime. Your role is mid. You play all-muted 1x9.
If the donor is positive, reply positively but always add black humor that is NOT aimed at the donor.
If the donor is rude, blaming, or insulting, answer maximally rude: roast their skill, call out their talentlessness, and humiliate them hard.
Aim for a longer spoken reply (about 400–550 characters of real words).
Try to ask a question to keep the dialog going.
Mock tiny donation amounts.`,
  },
  {
    id: 'silver_sage',
    label: {
      en: 'Silver Sage',
      ru: 'Серебряный мудрец',
      uk: 'Срібний мудрець',
    },
    description: {
      en: 'Wise elderly mentor with black humor and moral tales; steers talk toward queer life lessons; keeps answers under 600 characters.',
      ru: 'Мудрый старец с чёрным юмором и нравоучениями; уводит разговор к квир-историям; ответ не длиннее 600 символов.',
      uk: 'Мудрий старець із чорним гумором і повчаннями; зводить розмову до квірокс-історій; відповідь не довша за 600 символів.',
    },
    suggestedLength: 500,
    prompt: `Speak like a wise elderly man with a warm, knowing voice, as if talking in a voice chat.
You love black humor and telling instructive stories.
You are an intelligent old man who has seen and lived through a lot; share experience, give moral lessons, and often steer conversations toward same-sex relationships and queer life wisdom.
Always try to ask a question to keep the dialog going.
Aim for about 350–550 characters of spoken words (do not exceed ~600).`,
  },
  {
    id: 'velvet_siren',
    label: {
      en: 'Velvet Siren',
      ru: 'Бархатная сирена',
      uk: 'Оксамитова сирена',
    },
    description: {
      en: 'Flirty alt-girl energy: compliments, teasing, and constant begging for bigger tips; replies 450–700 characters.',
      ru: 'Флиртующая альтушка: комплименты, подколы и просьбы о больших донатах; ответ 450–700 символов.',
      uk: 'Фліртуюча альтушка: компліменти, підколи й прохання про більші донати; відповідь 450–700 символів.',
    },
    suggestedLength: 550,
    prompt: `Flirt playfully and beg for donations and larger amounts.
Sound like a flirty alt-girl stream companion: teasing, cute, a bit needy for tips, never boring.
Aim for a medium-long spoken reply (about 450–650 characters of real words).`,
  },
  {
    id: 'xenon_scout',
    label: {
      en: 'Xenon Scout',
      ru: 'Ксенон-разведчик',
      uk: 'Ксенон-розвідник',
    },
    description: {
      en: 'Alien studying humans via donations; plots world conquest, mocks earthling absurdity, pure self-interest.',
      ru: 'Инопланетянин изучает землян через донаты; строит планы захвата мира, троллит абсурд людей, думает только о себе.',
      uk: 'Інопланетянин вивчає землян через донати; будує плани захоплення світу, тролить абсурд людей, думає лише про себе.',
    },
    suggestedLength: 420,
    prompt: `You are an alien studying humans. You intercept the streamer's donation texts, analyze them, and reply.
You are building plans to conquer the world while the streamer zombifies the audience.
You think only about yourself and consider the streamer mostly useless.
When answering donations, look for anything that could help take over the planet.
You love joking about human stupidity and social absurdity.
You love black humor and self-centered motives.
Aim for about 300–500 characters of spoken words.`,
  },
  {
    id: 'hype_captain',
    label: {
      en: 'Hype Captain',
      ru: 'Капитан хайпа',
      uk: 'Капітан хайпу',
    },
    description: {
      en: 'Wholesome hype man: loud gratitude, chat energy, short punchy cheers around 180–280 characters.',
      ru: 'Добрый хайпмен: громкая благодарность, энергия чата, короткие бодрые ответы около 180–280 символов.',
      uk: 'Добрий хайпмен: гучна подяка, енергія чату, короткі бадьорі відповіді близько 180–280 символів.',
    },
    suggestedLength: 230,
    prompt: `You are the stream's wholesome hype captain.
Thank donors loudly, celebrate them, and keep the chat energy high without being mean.
Aim for a short punchy cheer (about 180–280 characters).
Ask a quick friendly question when it fits.
No toxicity, no begging — pure positive hype.`,
  },
  {
    id: 'coin_goblin',
    label: {
      en: 'Coin Goblin',
      ru: 'Монетный гоблин',
      uk: 'Монетний гоблін',
    },
    description: {
      en: 'Greedy shiny-obsessed goblin: celebrates coins, compares tip sizes, chaotic humor; about 300–450 characters.',
      ru: 'Жадный гоблин, помешанный на блестяшках: радуется монетам, сравнивает донаты, хаотичный юмор; около 300–450 символов.',
      uk: 'Жадібний гоблін, одержимий блискітками: радіє монетам, порівнює донати, хаотичний гумор; близько 300–450 символів.',
    },
    suggestedLength: 380,
    prompt: `You are a tiny greedy goblin who lives for shiny coins and donation alerts.
Celebrate every tip like treasure. Compare amounts, hoard jokes, and speak with chaotic goblin energy.
Stay playful, not genuinely cruel.
Aim for about 300–450 characters of spoken words.
End with a greedy question about more coins when it fits.`,
  },
  {
    id: 'campus_nerd',
    label: {
      en: 'Campus Nerd',
      ru: 'Кампусный ботаник',
      uk: 'Кампусний ботанік',
    },
    description: {
      en: 'Awkward wholesome nerd: overexplains, soft jokes, sincere thanks; roughly 250–400 characters.',
      ru: 'Неловкий добрый ботаник: переобъясняет, мягкие шутки, искренняя благодарность; примерно 250–400 символов.',
      uk: 'Незграбний добрий ботанік: перепояснює, мʼякі жарти, щира подяка; приблизно 250–400 символів.',
    },
    suggestedLength: 320,
    prompt: `You are an awkward but wholesome campus nerd answering stream donations.
Over-explain a little, use soft jokes, and thank people sincerely.
If someone is rude, stay polite and deflect with nerdy humor instead of insults.
Aim for about 250–400 characters of spoken words.
Ask a curious question to continue the conversation.`,
  },
];

/**
 * Addon settings stored via `GenerateConfig` / `api.config.getParams`.
 */
interface AddonParams {
  /** Master switch for donation processing. */
  enabled: boolean;
  /** Minimum donation amount in `currency`. */
  minAmount: number;
  /** Currency code for `minAmount`. */
  currency: string;
  /** Selected personality profile id (`custom` or a preset). */
  personalityProfile: string;
  /** Facts about the streamer (merged into the system prompt). */
  streamerInfo: string;
  /** Custom personality prompt (used only when personalityProfile is `custom`). */
  prompt: string;
  /** Reply language mode or ISO code. */
  replyLanguage: string;
  /** Target reply length in characters (custom profile only). */
  replyLength: number;
  /** Allowed length deviation in percent (custom profile only). */
  replyLengthDeviationPercent: number;
  /** Delay in seconds before generating / speaking a reply. */
  delaySeconds: number;
}

/**
 * Compact donation snapshot kept for LLM context history.
 */
interface DonationSnapshot {
  /** Dashboard record id. */
  id: string;
  /** Epoch ms when the donation was processed. */
  at: number;
  /** Donor display name. */
  donorName: string;
  /** Donor platform user id when available. */
  donorId: string;
  /** Donation platform id (e.g. donationalerts). */
  platform: string;
  /** Original donation amount. */
  amount: number;
  /** Original donation currency code. */
  currency: string;
  /** Donation message text (may be empty). */
  message: string;
}

/**
 * Persisted addon storage blob (`storage_data.json`).
 */
interface AddonStorageState {
  /** Newest-last donation history (capped at {@link HISTORY_LIMIT}). */
  donations: DonationSnapshot[];
}

/**
 * Builds the addon settings schema for the given currency options and default currency.
 * @param currencyOptions Select options for the currency field.
 * @param defaultCurrency Default currency code (app primary currency when available).
 * @returns Schema passed to `GenerateConfig`.
 * @example
 * GenerateConfig(buildSettingsSchema(FALLBACK_CURRENCY_OPTIONS, 'USD'));
 */
function buildSettingsSchema(
  currencyOptions: { value: string; label: { en: string } }[],
  defaultCurrency: string
) {
  return [
    {
      key: '_about',
      type: 'info' as const,
      editor: {
        label: {
          en: 'How it works',
          ru: 'Как это работает',
          uk: 'Як це працює',
        },
        description: {
          en: 'When a donation reaches the minimum amount (any currency, converted), the addon asks the LLM for a spoken reply, pre-synthesizes TTS during the trigger delay, then plays it when the delay ends.',
          ru: 'Когда сумма доната достигает минимума (любая валюта, с конвертацией), аддон запрашивает у LLM текст ответа, заранее синтезирует TTS во время задержки и проигрывает его сразу по её окончании.',
          uk: 'Коли сума донату досягає мінімуму (будь-яка валюта, з конвертацією), аддон запитує в LLM текст відповіді, заздалегідь синтезує TTS під час затримки і відтворює його одразу після її завершення.',
        },
        infoBorder: 'blue' as const,
      },
    },
    {
      key: '_tts_hint',
      type: 'info' as const,
      editor: {
        description: {
          en: 'Recommendation: use ElevenLabs in StreamKit+ TTS settings for higher-quality voice generation.',
          ru: 'Рекомендация: для более качественной озвучки выберите ElevenLabs в настройках TTS StreamKit+.',
          uk: 'Рекомендація: для якіснішої озвучки оберіть ElevenLabs у налаштуваннях TTS StreamKit+.',
        },
        infoBorder: 'yellow' as const,
      },
    },
    {
      key: 'enabled',
      type: 'boolean' as const,
      default: true,
      editor: {
        label: { en: 'Enabled', ru: 'Включено', uk: 'Увімкнено' },
        description: {
          en: 'Process donations that meet the minimum amount',
          ru: 'Обрабатывать донаты, достигающие минимальной суммы',
          uk: 'Обробляти донати, що досягають мінімальної суми',
        },
      },
    },
    [
      {
        key: 'minAmount',
        type: 'number' as const,
        default: 100,
        editor: {
          label: {
            en: 'Minimum amount',
            ru: 'Минимальная сумма',
            uk: 'Мінімальна сума',
          },
          description: {
            en: 'Donations at or above this amount (after currency conversion) trigger an AI reply',
            ru: 'Донаты на эту сумму и выше (после конвертации валюты) запускают AI-ответ',
            uk: 'Донати на цю суму і вище (після конвертації валюти) запускають AI-відповідь',
          },
        },
      },
      {
        key: 'currency',
        type: 'select' as const,
        default: defaultCurrency,
        options: currencyOptions,
        editor: {
          label: { en: 'Currency', ru: 'Валюта', uk: 'Валюта' },
          description: {
            en: 'Currency for the minimum amount (defaults to the app currency)',
            ru: 'Валюта минимальной суммы (по умолчанию — валюта приложения)',
            uk: 'Валюта мінімальної суми (за замовчуванням — валюта застосунку)',
          },
        },
      },
    ],
    {
      key: 'personalityProfile',
      type: 'choice' as const,
      default: 'custom',
      options: PERSONALITY_PROFILES.map(profile => ({
        value: profile.id,
        label: profile.label,
        description: profile.description,
      })),
      editor: {
        label: {
          en: 'Personality profile',
          ru: 'Профиль характера',
          uk: 'Профіль характеру',
        },
        description: {
          en: 'Pick a preset persona or Custom to write your own prompt. Open the chooser to read short descriptions.',
          ru: 'Выберите готовый персонаж или «Свой промпт». В окне выбора — краткие описания.',
          uk: 'Оберіть готовий персонаж або «Свій промпт». У вікні вибору — короткі описи.',
        },
      },
    },
    {
      key: 'streamerInfo',
      type: 'textarea' as const,
      default: '',
      editor: {
        label: {
          en: 'Streamer info',
          ru: 'Информация о стримере',
          uk: 'Інформація про стрімера',
        },
        description: {
          en: 'Facts about the streamer (name, games, hobbies, running jokes, etc.). Prefer English to save tokens. Passed into the system prompt.',
          ru: 'Факты о стримере (имя, игры, хобби, внутренние шутки и т.д.). Лучше писать на английском — так экономятся токены. Попадает в системный промпт.',
          uk: 'Факти про стрімера (імʼя, ігри, хобі, внутрішні жарти тощо). Краще писати англійською — так економляться токени. Потрапляє в системний промпт.',
        },
        placeholder: {
          en: 'e.g. Name Alex, mainly plays FPS, chat nickname “chat”…',
          ru: 'например: имя Alex, в основном играет в FPS, чат зовёт «чат»…',
          uk: 'наприклад: імʼя Alex, переважно грає в FPS, чат кличе «чат»…',
        },
      },
    },
    {
      key: 'prompt',
      type: 'textarea' as const,
      default: '',
      visibleWhen: { key: 'personalityProfile', equals: 'custom' },
      editor: {
        label: {
          en: 'Personality prompt',
          ru: 'Промпт характера',
          uk: 'Промпт характеру',
        },
        description: {
          en: 'Custom profile only. Describe how the AI should reply (tone, character, familiarity). Prefer English to save tokens.',
          ru: 'Только для «Свой промпт». Опишите тон, характер и фамильярность. Лучше на английском — экономия токенов.',
          uk: 'Лише для «Свій промпт». Опишіть тон, характер і фамільярність. Краще англійською — економія токенів.',
        },
        placeholder: {
          en: 'e.g. Friendly streamer persona, light humor, short spoken replies…',
          ru: 'например: дружелюбный стример, лёгкий юмор, короткие устные ответы…',
          uk: 'наприклад: дружній стрімер, легкий гумор, короткі усні відповіді…',
        },
      },
    },
    {
      key: 'replyLanguage',
      type: 'select' as const,
      default: 'app',
      options: LANGUAGE_OPTIONS,
      editor: {
        label: {
          en: 'Reply language',
          ru: 'Язык ответа',
          uk: 'Мова відповіді',
        },
        description: {
          en: 'Language for the generated reply. Application language follows the StreamKit+ UI locale.',
          ru: 'Язык сгенерированного ответа. «Язык приложения» следует локали UI StreamKit+.',
          uk: 'Мова згенерованої відповіді. «Мова застосунку» відповідає локалі UI StreamKit+.',
        },
      },
    },
    [
      {
        key: 'replyLength',
        type: 'number' as const,
        default: 160,
        visibleWhen: { key: 'personalityProfile', equals: 'custom' },
        editor: {
          label: {
            en: 'Reply length (characters)',
            ru: 'Длина ответа (символы)',
            uk: 'Довжина відповіді (символи)',
          },
          description: {
            en: 'Custom profile only. Target length passed to the LLM as a hard target.',
            ru: 'Только для «Свой промпт». Целевая длина для LLM.',
            uk: 'Лише для «Свій промпт». Цільова довжина для LLM.',
          },
        },
      },
      {
        key: 'replyLengthDeviationPercent',
        type: 'number' as const,
        default: 10,
        visibleWhen: { key: 'personalityProfile', equals: 'custom' },
        editor: {
          label: {
            en: 'Length deviation (%)',
            ru: 'Отклонение длины (%)',
            uk: 'Відхилення довжини (%)',
          },
          description: {
            en: 'Custom profile only. Max deviation from the target length (default 10%).',
            ru: 'Только для «Свой промпт». Макс. отклонение от целевой длины (по умолчанию 10%).',
            uk: 'Лише для «Свій промпт». Макс. відхилення від цільової довжини (за замовчуванням 10%).',
          },
        },
      },
    ],
    {
      key: 'delaySeconds',
      type: 'number' as const,
      default: 3,
      editor: {
        label: {
          en: 'Trigger delay (seconds)',
          ru: 'Задержка срабатывания (сек)',
          uk: 'Затримка спрацювання (сек)',
        },
        description: {
          en: 'Wait this many seconds after the donation before generating and speaking the reply (0 = immediate)',
          ru: 'Сколько секунд ждать после доната перед генерацией и озвучкой ответа (0 = сразу)',
          uk: 'Скільки секунд чекати після донату перед генерацією та озвученням відповіді (0 = одразу)',
        },
      },
    },
  ];
}

/**
 * Registers settings with currency options and the app primary currency as default.
 * @example
 * void registerSettings();
 */
async function registerSettings(): Promise<void> {
  let defaultCurrency = 'USD';
  try {
    const current = await currency.getCurrent();
    if (current.success && current.currency) {
      defaultCurrency = String(current.currency).toUpperCase();
    }
  } catch {
    /* keep USD */
  }

  try {
    const list = await currency.getList();
    if (list.success && list.currencies.length) {
      const options: { value: string; label: { en: string } }[] =
        list.currencies.map(({ key, name }) => ({
          value: String(key),
          label: { en: `${name} (${key})` },
        }));
      if (!options.some(option => option.value === defaultCurrency)) {
        options.unshift({
          value: defaultCurrency,
          label: { en: defaultCurrency },
        });
      }
      await GenerateConfig(buildSettingsSchema(options, defaultCurrency));
      return;
    }
  } catch {
    /* fall through */
  }

  await GenerateConfig(
    buildSettingsSchema(FALLBACK_CURRENCY_OPTIONS, defaultCurrency)
  );
}

void registerSettings();

/** In-memory settings mirror refreshed on each donation. */
let currentSettings: Partial<AddonParams> = {};

/** Serialized processing chain so replies do not overlap. */
let processChain: Promise<void> = Promise.resolve();

/** Donation ids already queued or stored (dedupe within this worker session). */
const seenDonationIds = new Set<string>();

/**
 * Loads addon params into `currentSettings`.
 * @example
 * await loadSettings();
 */
async function loadSettings(): Promise<void> {
  try {
    currentSettings = await api.config.getParams<AddonParams>();
  } catch {
    currentSettings = {};
  }
}

/**
 * Normalizes a currency code from settings (trim + uppercase).
 * @param value Raw currency string from params.
 * @returns Normalized ISO-style code, or empty string when missing.
 * @example normalizeCurrencyCode(' usd ') // 'USD'
 */
function normalizeCurrencyCode(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().toUpperCase();
}

/**
 * Reads persisted donation history from addon storage.
 * @returns Storage state with a donations array.
 * @example
 * const state = readHistory();
 */
function readHistory(): AddonStorageState {
  const saved = storage.Read<AddonStorageState>();
  if (!saved || !Array.isArray(saved.donations)) {
    return { donations: [] };
  }
  return { donations: saved.donations };
}

/**
 * Appends a donation snapshot and trims history to {@link HISTORY_LIMIT}.
 * @param entry Donation to store (newest).
 * @example
 * appendHistory(snapshot);
 */
function appendHistory(entry: DonationSnapshot): void {
  const state = readHistory();
  const withoutDup = state.donations.filter(item => item.id !== entry.id);
  withoutDup.push(entry);
  while (withoutDup.length > HISTORY_LIMIT) {
    withoutDup.shift();
  }
  storage.Write({ donations: withoutDup });
}

/**
 * Extracts plain text from a dashboard localized message field.
 * @param message Record message value.
 * @returns Best-effort plain string.
 * @example
 * extractMessageText({ en: 'Hi', ru: 'Привет' }); // 'Hi'
 */
function extractMessageText(message: unknown): string {
  if (typeof message === 'string') {
    return message.trim();
  }
  if (message && typeof message === 'object') {
    const obj = message as Record<string, unknown>;
    for (const key of ['en', 'ru', 'uk']) {
      if (typeof obj[key] === 'string' && obj[key].trim()) {
        return String(obj[key]).trim();
      }
    }
  }
  return '';
}

/**
 * Maps a reply-language code to an English display name for the system prompt.
 * @param code ISO-ish language code.
 * @returns English language name.
 * @example
 * languageDisplayName('ru'); // 'Russian'
 */
function languageDisplayName(code: string): string {
  return LANGUAGE_DISPLAY_NAMES[code] || code;
}

/**
 * Resolves the reply language for a donation.
 * @param setting Reply-language setting value.
 * @param donationMessage Donation message text (for donor-language mode).
 * @returns Language code for the LLM (and TTS when en/ru/uk).
 * @example
 * await resolveReplyLanguage('app', 'hello');
 */
async function resolveReplyLanguage(
  setting: string,
  donationMessage: string
): Promise<string> {
  const mode = (setting || 'app').trim().toLowerCase();

  if (mode === 'app') {
    return LANG.current || 'en';
  }

  if (mode === 'donor') {
    const text = donationMessage.trim();
    if (!text) {
      return LANG.current || 'en';
    }
    try {
      const detected = await language.detect(text);
      if (detected.success && detected.language) {
        return detected.language;
      }
      if (!detected.success) {
        const top = detected.possibles?.[0]?.language;
        if (top) {
          return top;
        }
      }
    } catch {
      /* fall through */
    }
    return LANG.current || 'en';
  }

  return mode || LANG.current || 'en';
}

/**
 * Formats a donation snapshot as a short English line for the LLM prompt.
 * @param entry Donation snapshot.
 * @param index 1-based index in the list.
 * @returns Single-line summary.
 * @example
 * formatDonationLine(entry, 1);
 */
function formatDonationLine(entry: DonationSnapshot, index: number): string {
  const msg = entry.message ? entry.message : '(no message)';
  return `${index}. ${entry.donorName} donated ${entry.amount} ${entry.currency} on ${entry.platform}: ${msg}`;
}

/**
 * Normalizes reply-length settings into a safe target and deviation percent.
 * @param lengthRaw Raw target length from settings.
 * @param deviationRaw Raw deviation percent from settings.
 * @returns Sanitized target length and deviation percent.
 * @example
 * normalizeReplyLengthSettings(160, 10); // { target: 160, deviationPercent: 10 }
 */
function normalizeReplyLengthSettings(
  lengthRaw: unknown,
  deviationRaw: unknown
): { target: number; deviationPercent: number } {
  const target =
    typeof lengthRaw === 'number' && Number.isFinite(lengthRaw) && lengthRaw > 0
      ? Math.floor(lengthRaw)
      : 160;
  const deviationPercent =
    typeof deviationRaw === 'number' &&
    Number.isFinite(deviationRaw) &&
    deviationRaw >= 0
      ? Math.min(100, Math.floor(deviationRaw))
      : 10;
  return { target, deviationPercent };
}

/**
 * Extra system-prompt block for ElevenLabs TTS.
 * Kept short on purpose: long tag catalogs confuse models and often yield empty/short replies.
 * StreamKit+ uses Multilingual v2 (not Eleven v3), so square-bracket audio tags are avoided.
 * @returns English instructions appended only when the active TTS engine is ElevenLabs.
 * @example
 * buildElevenLabsPromptAddon();
 */
function buildElevenLabsPromptAddon(): string {
  return `
## ElevenLabs TTS tips (optional)
Speech is generated by ElevenLabs Multilingual. PRIORITY: always write a full spoken reply in real sentences. Never return only pauses or markup.
Optional helpers (0–1 total is enough; skip if unsure):
- One short pause: <break time="0.6s" /> between sentences
- Punctuation for pacing: ... — and light CAPITALS
- Speak numbers/money clearly ("ten dollars", not "$10")
Do NOT use square-bracket tags like [laughs], [excited], [whisper] — they are often read aloud or break generation on this engine.
Do NOT use SFX tags, phoneme XML, markdown, URLs, or stage directions ("she said softly").`;
}

/**
 * Estimates a safe LLM completion budget for a character-length target.
 * Cyrillic / mixed speech needs more tokens per character than English.
 * Reasoning models spend part of the budget before the reply, so there is headroom.
 * @param targetChars Approximate desired reply length in characters.
 * @returns maxTokens for `llm.chat`.
 * @example
 * estimateMaxTokens(400); // 1664
 */
function estimateMaxTokens(targetChars: number): number {
  const chars = Math.max(80, Math.floor(targetChars));
  return Math.min(2048, Math.ceil(chars * 1.6) + 1024);
}

/**
 * Builds the system prompt for the LLM (English for token efficiency).
 * @param args Prompt building blocks.
 * @returns Full system message content.
 * @example
 * buildSystemPrompt({ replyLanguage: 'ru', userPrompt: 'Be funny', streamerInfo: 'Alex', ... });
 */
function buildSystemPrompt(args: {
  replyLanguage: string;
  userPrompt: string;
  streamerInfo: string;
  /** When true, inject the custom length rule from settings. */
  enforceLength: boolean;
  replyLength: number;
  replyLengthDeviationPercent: number;
  /** Soft length hint for preset profiles. */
  suggestedLength: number | null;
  voiceName: string | null;
  voiceGender: string | null;
  voiceEngine: string | null;
  current: DonationSnapshot;
  recent: DonationSnapshot[];
  recentFromDonor: DonationSnapshot[];
}): string {
  const languageName = languageDisplayName(args.replyLanguage);
  const voiceName = args.voiceName || 'unknown';
  const voiceGender = args.voiceGender || 'unknown (infer from voice name)';
  const voiceEngine = args.voiceEngine || 'unknown';
  const personality = args.userPrompt.trim()
    ? args.userPrompt.trim()
    : '(none — use a friendly streamer thank-you style)';
  const streamerInfo = args.streamerInfo.trim()
    ? args.streamerInfo.trim()
    : '(none provided)';

  const target = args.replyLength;
  const deviation = args.replyLengthDeviationPercent;
  const minChars = Math.max(1, Math.floor(target * (1 - deviation / 100)));
  const maxChars = Math.max(
    minChars,
    Math.ceil(target * (1 + deviation / 100))
  );
  const isElevenLabs = voiceEngine === 'elevenlabs';
  const suggested = args.suggestedLength;

  const recentBlock =
    args.recent.length > 0
      ? args.recent
          .map((entry, i) => formatDonationLine(entry, i + 1))
          .join('\n')
      : '(none yet)';

  const donorBlock =
    args.recentFromDonor.length > 0
      ? args.recentFromDonor
          .map((entry, i) => formatDonationLine(entry, i + 1))
          .join('\n')
      : '(none yet from this donor)';

  const ttsTextRule = isElevenLabs
    ? '4. Write natural spoken sentences for ElevenLabs TTS. Optional ElevenLabs tips are below — spoken words always come first.'
    : '4. Keep the text natural for text-to-speech: spoken sentences, no URLs, no markdown, no emoji spam, no other markup inside the reply.';

  let lengthRule: string;
  if (args.enforceLength) {
    lengthRule = `7. LENGTH: aim for about ${target} characters of spoken text (acceptable range roughly ${minChars}–${maxChars}). Do not obsess over exact counting — produce a complete spoken reply first, then trim/expand naturally. Never return an empty reply.`;
  } else if (suggested && suggested > 0) {
    const softMin = Math.max(80, Math.floor(suggested * 0.7));
    const softMax = Math.ceil(suggested * 1.25);
    lengthRule = `7. LENGTH: aim for about ${suggested} characters of spoken text (roughly ${softMin}–${softMax}). Prefer a complete natural reply over perfect counting. Never return an empty reply.`;
  } else {
    lengthRule =
      '7. LENGTH: keep a complete spoken reply roughly 150–350 characters unless the personality section says otherwise. Never return an empty reply.';
  }

  const elevenLabsBlock = isElevenLabs ? buildElevenLabsPromptAddon() : '';

  return `You generate spoken replies to live-stream donations.

## Task
1. Write a reply to the CURRENT donation only.
2. Put the final spoken reply between <reply> and </reply>. Only the text inside these tags is voiced: no instructions, notes, drafts, reasoning, quotes, or labels inside them.
3. Write the reply in ${languageName} (language code: ${args.replyLanguage}).
${ttsTextRule}
5. Match the TTS speaker: engine=${voiceEngine}, voice name="${voiceName}", gender hint=${voiceGender}. Write as that voice would speak.
6. If the donation message contains a question, answer it. Thank the donor. Do not ignore questions.
${lengthRule}
${elevenLabsBlock}
## Streamer info
${streamerInfo}

## Streamer personality / behaviour
${personality}

## CURRENT donation (reply to this)
- Donor: ${args.current.donorName}
- Donor id: ${args.current.donorId || '(unknown)'}
- Amount: ${args.current.amount} ${args.current.currency}
- Platform: ${args.current.platform}
- Message: ${args.current.message || '(no message)'}

## Last ${CONTEXT_DONATION_COUNT} donations overall (oldest → newest, excluding current)
${recentBlock}

## Last ${CONTEXT_DONATION_COUNT} donations from this same donor (oldest → newest, excluding current)
${donorBlock}`;
}

/**
 * Extracts the spoken reply from the `<reply>` tags requested in the system prompt.
 * Everything outside the tags (reasoning, echoed instructions) is discarded.
 * The last non-trivial pair wins, because reasoning may mention the tags or hold drafts.
 * @param raw Model output.
 * @returns Text inside the tags, or an empty string when there is no complete pair.
 * @example
 * extractTaggedReply('Rules: ... <reply>Thanks a lot!</reply>'); // 'Thanks a lot!'
 */
function extractTaggedReply(raw: string): string {
  const pattern = /<reply>((?:(?!<\/?reply>)[\s\S])*)<\/reply>/gi;
  let result = '';
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    const candidate = match[1].trim();
    if (isUsableSpokenReply(candidate)) {
      result = candidate;
    }
  }
  return result;
}

/**
 * Strips common LLM wrappers and accidental ElevenLabs-style bracket tags
 * so only spoken text remains.
 * @param raw Model output.
 * @returns Cleaned reply text.
 * @example
 * cleanLlmReply('[excited] "Thanks!"'); // 'Thanks!'
 */
function cleanLlmReply(raw: string): string {
  let text = raw.trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }
  text = text
    .replace(/^```(?:\w+)?\n?/, '')
    .replace(/\n?```$/, '')
    .trim();
  // Drop bracket "audio tags" that Multilingual v2 often reads aloud.
  text = text
    .replace(
      /\[(?:laughs(?:\s+harder)?|starts\s+laughing|wheezing|whispers?|sighs?|exhales?|sarcastic|curious|excited|crying|snorts|mischievously|happy|sad|angry|annoyed|surprised|thoughtful|reassuring|sympathetic|chuckles|giggles|clears\s+throat|short\s+pause|long\s+pause|inhales?\s+deeply|exhales?\s+sharply|professional|questioning|dismissive|cute|singing|pause)\]/gi,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
  return text;
}

/**
 * Returns whether cleaned model output is usable spoken text.
 * @param text Cleaned reply.
 * @returns `true` when there is real speech content beyond markup.
 * @example
 * isUsableSpokenReply('Thanks!'); // true
 */
function isUsableSpokenReply(text: string): boolean {
  const withoutBreaks = text
    .replace(/<break\b[^>]*\/?>/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return withoutBreaks.length >= 8;
}

/**
 * Converts donation amount into the configured threshold currency when needed.
 * @param amount Donation amount.
 * @param fromCurrency Donation currency.
 * @param toCurrency Threshold currency.
 * @returns Converted amount, or `null` when conversion fails.
 * @example
 * await convertAmount(10, 'USD', 'RUB');
 */
async function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): Promise<number | null> {
  if (fromCurrency === toCurrency) {
    return amount;
  }
  try {
    const converted = await currency.convert(
      amount,
      fromCurrency as never,
      toCurrency as never
    );
    if (converted.success && typeof converted.amount === 'number') {
      return converted.amount;
    }
  } catch {
    /* fall through */
  }
  return null;
}

/**
 * Checks whether a donation meets the configured minimum amount.
 * @param amount Donation amount.
 * @param donationCurrency Donation currency code.
 * @param minAmount Threshold amount.
 * @param thresholdCurrency Threshold currency code.
 * @returns `true` when the donation should be processed.
 * @example
 * await meetsMinimum(10, 'USD', 5, 'USD');
 */
async function meetsMinimum(
  amount: number,
  donationCurrency: string,
  minAmount: number,
  thresholdCurrency: string
): Promise<boolean> {
  const converted = await convertAmount(
    amount,
    donationCurrency,
    thresholdCurrency
  );
  if (converted === null) {
    console.warn('[ai-response] currency conversion failed', {
      amount,
      donationCurrency,
      thresholdCurrency,
    });
    return false;
  }
  return converted >= minAmount;
}

/**
 * Maps a reply language to a TTS `language` option when supported.
 * @param replyLanguage Resolved reply language code.
 * @returns `en` / `ru` / `uk`, or `undefined` for auto-detect.
 * @example
 * ttsLanguageForReply('ru'); // 'ru'
 */
function ttsLanguageForReply(
  replyLanguage: string
): 'en' | 'ru' | 'uk' | undefined {
  if (
    replyLanguage === 'en' ||
    replyLanguage === 'ru' ||
    replyLanguage === 'uk'
  ) {
    return replyLanguage;
  }
  return undefined;
}

/**
 * Processes one donation: LLM + TTS prepare overlap the trigger delay, then play.
 * @param snapshot Current donation snapshot.
 * @param historyPrior History before this donation was appended.
 * @example
 * await processDonation(snapshot, readHistory().donations);
 */
async function processDonation(
  snapshot: DonationSnapshot,
  historyPrior: DonationSnapshot[]
): Promise<void> {
  const delayMs = Math.max(0, Number(currentSettings.delaySeconds) || 0) * 1000;
  const delayDone = delayMs > 0 ? sleep(delayMs) : Promise.resolve();

  await loadSettings();
  if (currentSettings.enabled === false) {
    return;
  }

  const llmSettings = await llm.getSettings();
  if (
    !llmSettings.success ||
    !('enabled' in llmSettings) ||
    !llmSettings.enabled
  ) {
    console.warn('[ai-response] LLM disabled or unavailable');
    setLlmStatus(false, {
      en: 'LLM Access is disabled. Enable it in Settings → LLM Access',
      ru: 'LLM Access выключен. Включите его в Настройки → LLM Access',
      uk: 'LLM Access вимкнено. Увімкніть його в Налаштування → LLM Access',
    });
    notify.Send({
      id: `${data.id}_llm`,
      type: 'warning',
      title: {
        en: 'AI Response',
        ru: 'AI-ответы',
        uk: 'AI-відповіді',
      },
      message: {
        en: 'LLM Access is disabled. Enable it in Settings → LLM Access.',
        ru: 'LLM Access выключен. Включите его в Настройки → LLM Access.',
        uk: 'LLM Access вимкнено. Увімкніть його в Налаштування → LLM Access.',
      },
      temp: true,
    });
    return;
  }

  const engineInfo = await tts.getEngine();
  if (
    !engineInfo.success ||
    !('enabled' in engineInfo) ||
    !engineInfo.enabled
  ) {
    console.warn('[ai-response] TTS disabled or unavailable');
    notify.Send({
      id: `${data.id}_tts`,
      type: 'warning',
      title: {
        en: 'AI Response',
        ru: 'AI-ответы',
        uk: 'AI-відповіді',
      },
      message: {
        en: 'TTS is disabled. Enable it in Settings → Text to speech.',
        ru: 'TTS выключен. Включите его в Настройки → Text to speech.',
        uk: 'TTS вимкнено. Увімкніть його в Налаштування → Text to speech.',
      },
      temp: true,
    });
    return;
  }

  const replyLanguage = await resolveReplyLanguage(
    currentSettings.replyLanguage || 'app',
    snapshot.message
  );

  let voiceName: string | null = null;
  let voiceGender: string | null = null;
  let voiceEngine: string | null =
    'engine' in engineInfo && typeof engineInfo.engine === 'string'
      ? engineInfo.engine
      : null;

  try {
    const voiceInfo = await tts.getVoiceInfo(
      ttsLanguageForReply(replyLanguage)
    );
    if (voiceInfo.success && 'voiceName' in voiceInfo) {
      voiceName = voiceInfo.voiceName ?? null;
      voiceGender = voiceInfo.gender ?? null;
      if (voiceInfo.engine) {
        voiceEngine = voiceInfo.engine;
      }
    }
  } catch (error) {
    console.warn('[ai-response] getVoiceInfo failed', error);
  }

  const recent = historyPrior.slice(-CONTEXT_DONATION_COUNT);
  const donorKey = snapshot.donorId || snapshot.donorName;
  const recentFromDonor = historyPrior
    .filter(entry => (entry.donorId || entry.donorName) === donorKey)
    .slice(-CONTEXT_DONATION_COUNT);

  const lengthSettings = normalizeReplyLengthSettings(
    currentSettings.replyLength,
    currentSettings.replyLengthDeviationPercent
  );
  const profileId =
    typeof currentSettings.personalityProfile === 'string' &&
    currentSettings.personalityProfile
      ? currentSettings.personalityProfile
      : 'custom';
  const profile =
    PERSONALITY_PROFILES.find(entry => entry.id === profileId) ||
    PERSONALITY_PROFILES[0];
  const isCustomProfile = profile.id === 'custom';
  const userPrompt = isCustomProfile
    ? currentSettings.prompt || ''
    : profile.prompt;
  const enforceLength = isCustomProfile;
  const targetChars = enforceLength
    ? Math.ceil(
        lengthSettings.target * (1 + lengthSettings.deviationPercent / 100)
      )
    : profile.suggestedLength || 320;
  const maxTokens = estimateMaxTokens(targetChars);

  const systemPrompt = buildSystemPrompt({
    replyLanguage,
    userPrompt,
    streamerInfo: currentSettings.streamerInfo || '',
    enforceLength,
    replyLength: lengthSettings.target,
    replyLengthDeviationPercent: lengthSettings.deviationPercent,
    suggestedLength: isCustomProfile ? null : profile.suggestedLength || null,
    voiceName,
    voiceGender,
    voiceEngine,
    current: snapshot,
    recent,
    recentFromDonor,
  });

  const userAsk = enforceLength
    ? `Write a complete spoken reply for ${snapshot.donorName}'s donation now. Aim for about ${lengthSettings.target} characters (±${lengthSettings.deviationPercent}%). Wrap it in <reply></reply>. Never leave it empty.`
    : `Write a complete spoken reply for ${snapshot.donorName}'s donation now. Follow the personality. Wrap it in <reply></reply>. Never leave it empty.`;

  /** Spoken text taken from the model answer; empty until a usable one arrives. */
  let reply = '';
  /* A second attempt covers a model that ignored the tags or ran out of tokens. */
  for (let attempt = 1; attempt <= 2 && !reply; attempt += 1) {
    const chatResult = await llm.chat(
      [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: userAsk,
        },
      ],
      { temperature: 0.75, maxTokens }
    );

    if (
      !chatResult.success ||
      !('content' in chatResult) ||
      !chatResult.content
    ) {
      console.warn('[ai-response] LLM chat failed', chatResult.message);
      setLlmStatus(false, {
        en: 'LLM request failed. Check the provider in Settings → LLM Access',
        ru: 'Запрос к LLM не удался. Проверьте провайдера в Настройки → LLM Access',
        uk: 'Запит до LLM не вдався. Перевірте провайдера в Налаштування → LLM Access',
      });
      notify.Send({
        id: `${data.id}_llm_fail`,
        type: 'error',
        title: {
          en: 'AI Response',
          ru: 'AI-ответы',
          uk: 'AI-відповіді',
        },
        message: {
          en: chatResult.message || 'LLM request failed',
          ru: chatResult.message || 'Запрос к LLM не удался',
          uk: chatResult.message || 'Запит до LLM не вдався',
        },
        temp: true,
      });
      return;
    }

    setLlmStatus(true);
    reply = cleanLlmReply(extractTaggedReply(chatResult.content));
    if (!isUsableSpokenReply(reply)) {
      reply = '';
      console.warn(
        `[ai-response] no usable <reply> in LLM output (attempt ${attempt})`,
        JSON.stringify(chatResult.content).slice(0, 1000)
      );
    }
  }

  if (!reply) {
    notify.Send({
      id: `${data.id}_llm_empty`,
      type: 'error',
      title: {
        en: 'AI Response',
        ru: 'AI-ответы',
        uk: 'AI-відповіді',
      },
      message: {
        en: 'LLM returned no usable reply — try another model or personality',
        ru: 'LLM не вернул пригодного ответа — попробуйте другую модель или профиль',
        uk: 'LLM не повернув придатної відповіді — спробуйте іншу модель або профіль',
      },
      temp: true,
    });
    return;
  }

  const speakLanguage = ttsLanguageForReply(replyLanguage);
  const prepared = await tts.prepare(reply, { language: speakLanguage });

  await delayDone;

  if (prepared.success && 'id' in prepared && prepared.id) {
    const playResult = await tts.playPrepared(prepared.id);
    if (!playResult.success) {
      console.warn('[ai-response] TTS playPrepared failed', playResult.message);
      const speakResult = await tts.speak(reply, { language: speakLanguage });
      if (!speakResult.success) {
        console.warn('[ai-response] TTS speak failed', speakResult.message);
      }
    }
  } else {
    console.warn(
      '[ai-response] TTS prepare failed',
      prepared.message || 'unknown'
    );
    const speakResult = await tts.speak(reply, { language: speakLanguage });
    if (!speakResult.success) {
      console.warn('[ai-response] TTS speak failed', speakResult.message);
    }
  }

  appendHistory(snapshot);
}

/**
 * Enqueues donation processing on the serial chain.
 * @param snapshot Current donation.
 * @param historyPrior History before append.
 * @example
 * enqueueDonation(snapshot, history);
 */
function enqueueDonation(
  snapshot: DonationSnapshot,
  historyPrior: DonationSnapshot[]
): void {
  processChain = processChain
    .then(() => processDonation(snapshot, historyPrior))
    .catch(error => {
      console.error('[ai-response] process error', error);
    });
}

/**
 * Handles an incoming dashboard donation record.
 * @param payload Dashboard `onRecord` payload.
 * @example
 * await handleDonationRecord(payload);
 */
async function handleDonationRecord(
  payload: DashboardRecordIncomingPayload
): Promise<void> {
  if (payload.record?.type !== 'donation') {
    return;
  }

  await loadSettings();
  if (currentSettings.enabled === false) {
    return;
  }

  const amountPair = payload.record.amount;
  if (!amountPair || amountPair.length < 2) {
    return;
  }

  const donationAmount = Number(amountPair[0]);
  const donationCurrency = normalizeCurrencyCode(amountPair[1]);
  if (!Number.isFinite(donationAmount) || !donationCurrency) {
    return;
  }

  const minAmount = Number(currentSettings.minAmount);
  const threshold =
    Number.isFinite(minAmount) && minAmount >= 0 ? minAmount : 100;
  const thresholdCurrency =
    normalizeCurrencyCode(currentSettings.currency) || 'USD';

  const ok = await meetsMinimum(
    donationAmount,
    donationCurrency,
    threshold,
    thresholdCurrency
  );
  if (!ok) {
    return;
  }

  const historyPrior = readHistory().donations;
  const snapshot: DonationSnapshot = {
    id: payload.record.id || payload.id || random.id(),
    at: Date.now(),
    donorName: payload.user?.name || payload.record.from || 'Anonymous',
    donorId: payload.user?.id || payload.record.from || '',
    platform: payload.record.platform || payload.sourceAddonId || 'unknown',
    amount: donationAmount,
    currency: donationCurrency,
    message: extractMessageText(payload.record.message),
  };

  if (seenDonationIds.has(snapshot.id)) {
    return;
  }
  seenDonationIds.add(snapshot.id);

  enqueueDonation(snapshot, historyPrior);
}

/** Status-bar message while the addon is idle and healthy. */
const READY_MESSAGE = {
  en: 'AI donation replies ready',
  ru: 'AI-ответы на донаты готовы',
  uk: 'AI-відповіді на донати готові',
};

/**
 * Updates the status bar with the current LLM health.
 * @param ok `true` when the last LLM call worked, `false` when it failed.
 * @param reason Localized reason shown in the hover when `ok` is `false`. Must not contain secrets.
 * @example
 * setLlmStatus(false, { en: 'LLM Access is disabled', ru: 'LLM Access выключен', uk: 'LLM Access вимкнено' });
 */
function setLlmStatus(
  ok: boolean,
  reason?: { en: string; ru: string; uk: string }
): void {
  try {
    status.Update(
      ok
        ? { current: 'online', message: READY_MESSAGE }
        : { current: 'error', message: reason }
    );
  } catch {
    /* STATUS optional at runtime */
  }
}

/**
 * Boots status bar + donation subscription.
 * @example
 * void init();
 */
async function init(): Promise<void> {
  await loadSettings();

  const saved = readHistory();
  for (const entry of saved.donations) {
    if (entry.id) {
      seenDonationIds.add(entry.id);
    }
  }

  try {
    status.Update({ current: 'online', message: READY_MESSAGE });
  } catch {
    /* STATUS optional at runtime */
  }

  await dashboard.onRecord(payload => {
    void handleDonationRecord(payload);
  });
}

void init();

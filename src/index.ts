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
  { value: 'it', label: { en: 'Italian', ru: 'Итальянский', uk: 'Італійська' } },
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
 * Addon settings stored via `GenerateConfig` / `api.config.getParams`.
 */
interface AddonParams {
  /** Master switch for donation processing. */
  enabled: boolean;
  /** Minimum donation amount in `currency`. */
  minAmount: number;
  /** Currency code for `minAmount`. */
  currency: string;
  /** Facts about the streamer (merged into the system prompt). */
  streamerInfo: string;
  /** Streamer personality / behaviour prompt (merged into the system prompt). */
  prompt: string;
  /** Reply language mode or ISO code. */
  replyLanguage: string;
  /** Target reply length in characters (passed to the LLM). */
  replyLength: number;
  /** Allowed length deviation in percent (default 10). */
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
          en: 'When a donation reaches the minimum amount (any currency, converted), the addon asks the LLM for a spoken reply and plays it with the app TTS engine after the configured delay.',
          ru: 'Когда сумма доната достигает минимума (любая валюта, с конвертацией), аддон запрашивает у LLM текст ответа и озвучивает его через TTS приложения после заданной задержки.',
          uk: 'Коли сума донату досягає мінімуму (будь-яка валюта, з конвертацією), аддон запитує в LLM текст відповіді та озвучує його через TTS застосунку після заданої затримки.',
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
      editor: {
        label: {
          en: 'Personality prompt',
          ru: 'Промпт характера',
          uk: 'Промпт характеру',
        },
        description: {
          en: 'Describe how the AI should reply (tone, character, familiarity). Prefer English to save tokens. Merged with the built-in system prompt.',
          ru: 'Опишите, как AI должен отвечать (тон, характер, фамильярность). Лучше писать на английском — так экономятся токены. Дополняется системным промптом.',
          uk: 'Опишіть, як AI має відповідати (тон, характер, фамільярність). Краще писати англійською — так економляться токени. Доповнюється системним промптом.',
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
        editor: {
          label: {
            en: 'Reply length (characters)',
            ru: 'Длина ответа (символы)',
            uk: 'Довжина відповіді (символи)',
          },
          description: {
            en: 'Target length of the spoken reply in characters. Passed to the LLM as a hard target.',
            ru: 'Целевая длина устного ответа в символах. Передаётся в LLM как жёсткая цель.',
            uk: 'Цільова довжина усної відповіді в символах. Передається в LLM як жорстка ціль.',
          },
        },
      },
      {
        key: 'replyLengthDeviationPercent',
        type: 'number' as const,
        default: 10,
        editor: {
          label: {
            en: 'Length deviation (%)',
            ru: 'Отклонение длины (%)',
            uk: 'Відхилення довжини (%)',
          },
          description: {
            en: 'Maximum allowed deviation from the target length (default 10%). The LLM must stay within this range.',
            ru: 'Максимально допустимое отклонение от целевой длины (по умолчанию 10%). LLM должен уложиться в этот диапазон.',
            uk: 'Максимально допустиме відхилення від цільової довжини (за замовчуванням 10%). LLM має вкластися в цей діапазон.',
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
 * Extra system-prompt block for ElevenLabs TTS (breaks, audio tags, spoken normalization).
 * Based on https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices
 * @returns English instructions appended only when the active TTS engine is ElevenLabs.
 * @example
 * buildElevenLabsPromptAddon();
 */
function buildElevenLabsPromptAddon(): string {
  return `
## ElevenLabs TTS markup (engine=elevenlabs)
The reply will be spoken by ElevenLabs. You MAY embed ElevenLabs markup in the reply text itself. Output still must be ONLY the spoken reply (plus allowed tags below) — no explanations.

### Allowed tags
1. Pauses (prefer these): \`<break time="1.0s" />\` — natural pause up to 3.0 seconds. Use sparingly (0–2 per reply). Too many breaks cause unstable speech. Example: Thanks! <break time="0.8s" /> Really appreciate it.
2. Voice audio tags in square brackets (expressive delivery): place immediately before/after the words they affect.
   - Delivery / emotion: [happy], [sad], [excited], [angry], [annoyed], [surprised], [curious], [sarcastic], [thoughtful], [whisper], [whispers], [reassuring], [sympathetic]
   - Non-verbal voice sounds: [laughs], [chuckles], [sighs], [exhales], [clears throat], [short pause], [long pause], [giggles]
   - Example: [excited] Wow, thank you so much! [laughs] That made my day.
3. Punctuation for pacing/emphasis (no tags needed): ellipses (...) for hesitation, dashes (— or -) for short beats, CAPITALS for light emphasis.

### Do NOT use
- Narrative stage directions that would be spoken aloud (e.g. "she said sadly", "he exclaimed").
- Non-voice / SFX tags: [gunshot], [applause], [clapping], [explosion], [music], [standing], [grinning], etc.
- SSML phoneme / pronunciation-dictionary XML — not available in this path.
- Markdown, URLs, emoji spam.

### Spoken text normalization
Write numbers, money, dates, and abbreviations the way a human should hear them:
- "$10" → "ten dollars"; "100%" → "one hundred percent"
- Expand abbreviations when clearer aloud ("Dr." → "Doctor") unless they are meant to be spelled.
- Prefer clear spoken forms over symbols and compact notation.

### Tag + length interaction
Keep tags short. The LENGTH RULE still applies to the entire final string (including tags and break markup). Prefer 1–3 well-chosen tags max; never let tags dominate the reply.`;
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
  replyLength: number;
  replyLengthDeviationPercent: number;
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
  const maxChars = Math.max(minChars, Math.ceil(target * (1 + deviation / 100)));
  const isElevenLabs = voiceEngine === 'elevenlabs';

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
    ? '4. Keep the text natural for ElevenLabs text-to-speech. You may use the ElevenLabs markup listed below; otherwise no URLs, no markdown, no emoji spam.'
    : '4. Keep the text natural for text-to-speech: short spoken sentences, no URLs, no markdown, no emoji spam, no markup/tags.';

  const elevenLabsBlock = isElevenLabs ? buildElevenLabsPromptAddon() : '';

  return `You generate spoken replies to live-stream donations.

## Task
1. Write a reply to the CURRENT donation only.
2. Output ONLY the reply text — no quotes, labels, markdown, prefixes, or explanations.
3. Write the reply in ${languageName} (language code: ${args.replyLanguage}).
${ttsTextRule}
5. Match the TTS speaker: engine=${voiceEngine}, voice name="${voiceName}", gender hint=${voiceGender}. Write as that voice would speak (pronouns / tone fitting the gender when clear from the name).
6. If the donation message contains a question (or several), answer it clearly in the reply. Thank the donor and address their question(s) — do not ignore questions.
7. LENGTH RULE (strict): the reply MUST be about ${target} characters (spaces included). Allowed deviation is at most ${deviation}% — final length MUST be between ${minChars} and ${maxChars} characters inclusive. Count characters carefully and adjust wording to fit; do not undershoot or overshoot this range.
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
 * Strips common LLM wrappers so only spoken text remains.
 * @param raw Model output.
 * @returns Cleaned reply text.
 * @example
 * cleanLlmReply('"Thanks!"'); // 'Thanks!'
 */
function cleanLlmReply(raw: string): string {
  let text = raw.trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }
  text = text.replace(/^```(?:\w+)?\n?/, '').replace(/\n?```$/, '').trim();
  return text;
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
  if (replyLanguage === 'en' || replyLanguage === 'ru' || replyLanguage === 'uk') {
    return replyLanguage;
  }
  return undefined;
}

/**
 * Processes one donation: delay → LLM → TTS → history update.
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
  if (delayMs > 0) {
    await sleep(delayMs);
  }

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
  const maxAllowedChars = Math.ceil(
    lengthSettings.target * (1 + lengthSettings.deviationPercent / 100)
  );
  const maxTokens = Math.max(64, Math.ceil(maxAllowedChars / 2) + 32);

  const systemPrompt = buildSystemPrompt({
    replyLanguage,
    userPrompt: currentSettings.prompt || '',
    streamerInfo: currentSettings.streamerInfo || '',
    replyLength: lengthSettings.target,
    replyLengthDeviationPercent: lengthSettings.deviationPercent,
    voiceName,
    voiceGender,
    voiceEngine,
    current: snapshot,
    recent,
    recentFromDonor,
  });

  const chatResult = await llm.chat(
    [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Write the spoken reply for ${snapshot.donorName}'s donation now. Target length: ${lengthSettings.target} characters (±${lengthSettings.deviationPercent}%).`,
      },
    ],
    { temperature: 0.7, maxTokens }
  );

  if (
    !chatResult.success ||
    !('content' in chatResult) ||
    !chatResult.content
  ) {
    console.warn('[ai-response] LLM chat failed', chatResult.message);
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

  const reply = cleanLlmReply(chatResult.content);
  if (!reply) {
    console.warn('[ai-response] empty LLM reply');
    return;
  }

  const speakResult = await tts.speak(reply, {
    language: ttsLanguageForReply(replyLanguage),
  });
  if (!speakResult.success) {
    console.warn('[ai-response] TTS speak failed', speakResult.message);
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
    status.Update({
      current: 'online',
      message: {
        en: 'AI donation replies ready',
        ru: 'AI-ответы на донаты готовы',
        uk: 'AI-відповіді на донати готові',
      },
    });
  } catch {
    /* STATUS optional at runtime */
  }

  await dashboard.onRecord(payload => {
    void handleDonationRecord(payload);
  });
}

void init();

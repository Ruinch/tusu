export type ChachErrorLanguage = 'ru' | 'kk' | 'en';

export type ChachErrorCategory =
  | 'network'
  | 'authentication'
  | 'privacy_consent'
  | 'rate_limit'
  | 'configuration'
  | 'temporary_service'
  | 'timeout'
  | 'provider_unavailable'
  | 'session_unavailable'
  | 'unsafe_response'
  | 'incomplete_response'
  | 'empty_response'
  | 'invalid_response'
  | 'request_refused'
  | 'request_too_large'
  | 'invalid_request'
  | 'provider_rejected'
  | 'provider_quota'
  | 'output_limit'
  | 'internal_service'
  | 'unknown';

export type ChachErrorAction = 'retry' | 'sign_in' | 'accept_privacy' | 'edit_request' | 'contact_support';

export type ChachErrorPresentation = {
  category: ChachErrorCategory;
  message: string;
  requestId?: string;
  retryAfterSeconds?: number;
  retryable: boolean;
  action: ChachErrorAction;
};

type ErrorMetadata = {
  status?: unknown;
  code?: unknown;
  retryable?: unknown;
  requestId?: unknown;
  retryAfterSeconds?: unknown;
};

const MAX_RETRY_AFTER_SECONDS = 300;
const SAFE_CODE = /^[a-z0-9_.-]{1,80}$/i;
const SAFE_REQUEST_ID = /^[a-z0-9_:.-]{1,160}$/i;

const COPY = {
  ru: {
    network: 'Не удалось связаться с TYSU.AI. Проверьте интернет и повторите запрос.',
    authentication: 'Сессия истекла. Войдите снова и повторите запрос.',
    privacyConsent: 'Политика конфиденциальности обновилась. Подтвердите согласие и повторите запрос.',
    rateLimit: (seconds?: number) => seconds
      ? `Слишком много запросов. Повторите через ${seconds} с.`
      : 'Слишком много запросов. Подождите немного и повторите.',
    configuration: 'AI-функции пока не настроены владельцем проекта. Обратитесь в поддержку.',
    temporaryService: 'AI-сервис временно недоступен. Повторите запрос через несколько секунд.',
    timeout: 'AI не успел ответить за отведённое время. Повторите запрос.',
    providerUnavailable: 'OpenAI временно не ответил на запрос. Подождите несколько секунд и повторите.',
    sessionUnavailable: 'Не удалось проверить активную сессию из-за временной ошибки сервиса входа. Повторите запрос; повторный вход пока не требуется.',
    unsafeResponse: 'Некоторые утверждения в ответе не удалось подтвердить переданными данными, поэтому ответ был заблокирован. Повторите или уточните запрос.',
    incompleteResponse: 'AI начал ответ, но не завершил его. Неполный ответ не показан; повторите запрос.',
    emptyResponse: 'AI вернул пустой ответ. Повторите запрос.',
    invalidResponse: 'Ответ AI пришёл в неожиданном формате и не прошёл проверку. Повторите запрос.',
    requestRefused: 'AI не смог обработать этот запрос. Переформулируйте его и не добавляйте чувствительные данные.',
    requestTooLarge: 'Запрос слишком большой. Сократите текст и повторите.',
    invalidRequest: 'Не удалось подготовить запрос. Обновите страницу и попробуйте ещё раз.',
    providerRejected: 'AI-сервис не смог обработать запрос. Если ошибка повторится, обратитесь в поддержку.',
    providerQuota: 'Лимит AI-проекта исчерпан или заблокирован, даже если на аккаунте есть баланс. Владельцу проекта нужно проверить бюджет и квоту проекта OpenAI.',
    outputLimit: 'Ответ достиг внутреннего лимита длины и не был показан. Сократите запрос или разделите его на части.',
    internalService: 'Внутренняя ошибка TYSU.AI. Повторите позже; если ошибка сохранится, обратитесь в поддержку.',
    unknown: 'Не удалось получить ответ Chach. Повторите запрос; если ошибка сохранится, обратитесь в поддержку.',
    requestId: 'Код запроса',
  },
  kk: {
    network: 'TYSU.AI сервисімен байланысу мүмкін болмады. Интернетті тексеріп, сұрауды қайталаңыз.',
    authentication: 'Сессияның мерзімі аяқталды. Қайта кіріп, сұрауды қайталаңыз.',
    privacyConsent: 'Құпиялылық саясаты жаңартылды. Келісімді қайта растаңыз да, сұрауды қайталаңыз.',
    rateLimit: (seconds?: number) => seconds
      ? `Сұрау тым көп. ${seconds} секундтан кейін қайталаңыз.`
      : 'Сұрау тым көп. Біраз күтіп, қайталаңыз.',
    configuration: 'AI функцияларын жоба иесі әлі баптамаған. Қолдау қызметіне хабарласыңыз.',
    temporaryService: 'AI сервисі уақытша қолжетімсіз. Бірнеше секундтан кейін сұрауды қайталаңыз.',
    timeout: 'AI белгіленген уақыт ішінде жауап бермеді. Сұрауды қайталаңыз.',
    providerUnavailable: 'OpenAI сұрауға уақытша жауап бермеді. Бірнеше секунд күтіп, қайталаңыз.',
    sessionUnavailable: 'Кіру сервисінің уақытша қатесіне байланысты белсенді сессияны тексеру мүмкін болмады. Сұрауды қайталаңыз; әзірге қайта кіру қажет емес.',
    unsafeResponse: 'Жауаптағы кейбір тұжырымдарды берілген деректермен растау мүмкін болмады, сондықтан жауап бұғатталды. Сұрауды қайталаңыз немесе нақтылаңыз.',
    incompleteResponse: 'AI жауапты бастады, бірақ аяқтамады. Толық емес жауап көрсетілмеді; сұрауды қайталаңыз.',
    emptyResponse: 'AI бос жауап қайтарды. Сұрауды қайталаңыз.',
    invalidResponse: 'AI жауабы күтпеген форматта келіп, тексеруден өтпеді. Сұрауды қайталаңыз.',
    requestRefused: 'AI бұл сұрауды өңдей алмады. Оны басқаша тұжырымдап, құпия деректерді қоспаңыз.',
    requestTooLarge: 'Сұрау тым үлкен. Мәтінді қысқартып, қайталаңыз.',
    invalidRequest: 'Сұрауды дайындау мүмкін болмады. Бетті жаңартып, қайта көріңіз.',
    providerRejected: 'AI сервисі сұрауды өңдей алмады. Қате қайталанса, қолдау қызметіне хабарласыңыз.',
    providerQuota: 'Аккаунтта баланс болса да, AI жобасының лимиті таусылған немесе бұғатталған. Жоба иесі OpenAI жобасының бюджеті мен квотасын тексеруі керек.',
    outputLimit: 'Жауап ішкі ұзындық шегіне жетіп, көрсетілмеді. Сұрауды қысқартыңыз немесе бірнеше бөлікке бөліңіз.',
    internalService: 'TYSU.AI ішінде қате орын алды. Кейінірек қайталаңыз; қате сақталса, қолдау қызметіне хабарласыңыз.',
    unknown: 'Chach жауабын алу мүмкін болмады. Сұрауды қайталаңыз; қате сақталса, қолдау қызметіне хабарласыңыз.',
    requestId: 'Сұрау коды',
  },
  en: {
    network: 'Could not reach TYSU.AI. Check your connection and try again.',
    authentication: 'Your session expired. Sign in again and resend the request.',
    privacyConsent: 'The Privacy Policy changed. Confirm consent again, then resend the request.',
    rateLimit: (seconds?: number) => seconds
      ? `Too many requests. Try again in ${seconds}s.`
      : 'Too many requests. Wait a moment and try again.',
    configuration: 'AI features have not been configured by the project owner yet. Contact support.',
    temporaryService: 'The AI service is temporarily unavailable. Try again in a few seconds.',
    timeout: 'AI did not answer within the allowed time. Please try again.',
    providerUnavailable: 'OpenAI temporarily did not respond to the request. Wait a few seconds and try again.',
    sessionUnavailable: 'The active session could not be verified because the sign-in service had a temporary error. Try again; you do not need to sign in again yet.',
    unsafeResponse: 'Some claims in the answer could not be verified against the supplied data, so the answer was blocked. Retry or clarify the request.',
    incompleteResponse: 'AI started an answer but did not finish it. The incomplete answer was not shown; please try again.',
    emptyResponse: 'AI returned an empty answer. Please try again.',
    invalidResponse: 'The AI answer arrived in an unexpected format and failed validation. Please try again.',
    requestRefused: 'AI could not process this request. Rephrase it and do not include sensitive data.',
    requestTooLarge: 'The request is too large. Shorten the text and try again.',
    invalidRequest: 'The request could not be prepared. Refresh the page and try again.',
    providerRejected: 'The AI service could not process the request. Contact support if this keeps happening.',
    providerQuota: 'The AI project quota is exhausted or blocked even if the account has credit. The project owner must check the OpenAI project budget and quota.',
    outputLimit: 'The answer reached the internal length limit and was not shown. Shorten the request or split it into smaller parts.',
    internalService: 'TYSU.AI encountered an internal error. Try again later; contact support if it continues.',
    unknown: 'Chach could not return an answer. Try again; contact support if the error continues.',
    requestId: 'Request ID',
  },
} as const;

const INVALID_REQUEST_CODES = new Set([
  'diagnostics_required',
  'document_required',
  'invalid_action',
  'invalid_context',
  'invalid_document',
  'invalid_messages',
  'invalid_request',
  'json_required',
  'method_not_allowed',
]);

function asMetadata(error: unknown): ErrorMetadata {
  return error !== null && typeof error === 'object' ? error as ErrorMetadata : {};
}

function readStatus(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 599
    ? value
    : undefined;
}

function readCode(value: unknown) {
  return typeof value === 'string' && SAFE_CODE.test(value) ? value.toLowerCase() : undefined;
}

export function sanitizeChachRequestId(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return SAFE_REQUEST_ID.test(normalized) ? normalized : undefined;
}

function clampRetryAfter(value: number) {
  if (!Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(MAX_RETRY_AFTER_SECONDS, Math.max(1, Math.ceil(value)));
}

export function parseRetryAfterSeconds(value: unknown, now = Date.now()) {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  if (/^\d{1,10}$/.test(normalized)) return clampRetryAfter(Number(normalized));
  const date = Date.parse(normalized);
  if (!Number.isFinite(date)) return undefined;
  return clampRetryAfter((date - now) / 1_000);
}

function readRetryAfterSeconds(value: unknown) {
  return typeof value === 'number' ? clampRetryAfter(value) : undefined;
}

function withRequestId(message: string, requestId: string | undefined, language: ChachErrorLanguage) {
  return requestId ? `${message} ${COPY[language].requestId}: ${requestId}.` : message;
}

export function describeChachError(
  error: unknown,
  language: ChachErrorLanguage,
): ChachErrorPresentation {
  const metadata = asMetadata(error);
  const status = readStatus(metadata.status);
  const code = readCode(metadata.code);
  const requestId = sanitizeChachRequestId(metadata.requestId);
  const retryAfterSeconds = readRetryAfterSeconds(metadata.retryAfterSeconds);
  const serverMarkedRetryable = metadata.retryable === true;
  const copy = COPY[language];

  let category: ChachErrorCategory;
  let message: string;
  let retryable = serverMarkedRetryable;
  let action: ChachErrorAction = 'retry';

  if (code === 'network_error' || (status === 0 && code !== 'session_error')) {
    category = 'network';
    message = copy.network;
    retryable = true;
  } else if (code === 'provider_quota_exhausted') {
    category = 'provider_quota';
    message = copy.providerQuota;
    retryable = false;
    action = 'contact_support';
  } else if (code === 'output_limit_reached') {
    category = 'output_limit';
    message = copy.outputLimit;
    retryable = false;
    action = 'edit_request';
  } else if (status === 401 || code === 'unauthorized') {
    category = 'authentication';
    message = copy.authentication;
    retryable = false;
    action = 'sign_in';
  } else if (code === 'privacy_consent_required' || status === 403) {
    category = 'privacy_consent';
    message = copy.privacyConsent;
    retryable = false;
    action = 'accept_privacy';
  } else if (status === 429 || code === 'rate_limited') {
    category = 'rate_limit';
    message = copy.rateLimit(retryAfterSeconds);
    retryable = true;
  } else if (code === 'service_not_configured') {
    category = 'configuration';
    message = copy.configuration;
    retryable = false;
    action = 'contact_support';
  } else if (status === 413 || code === 'request_too_large') {
    category = 'request_too_large';
    message = copy.requestTooLarge;
    retryable = false;
    action = 'edit_request';
  } else if (code === 'request_refused') {
    category = 'request_refused';
    message = copy.requestRefused;
    retryable = false;
    action = 'edit_request';
  } else if (code === 'timeout') {
    category = 'timeout';
    message = copy.timeout;
    retryable = true;
  } else if (code === 'provider_unavailable') {
    category = 'provider_unavailable';
    message = copy.providerUnavailable;
    retryable = true;
  } else if (code === 'auth_unavailable' || code === 'session_error') {
    category = 'session_unavailable';
    message = copy.sessionUnavailable;
    retryable = true;
  } else if (code === 'unsafe_grounded_response') {
    category = 'unsafe_response';
    message = copy.unsafeResponse;
    retryable = true;
  } else if (code === 'incomplete_response') {
    category = 'incomplete_response';
    message = copy.incompleteResponse;
    retryable = true;
  } else if (code === 'empty_response') {
    category = 'empty_response';
    message = copy.emptyResponse;
    retryable = true;
  } else if (code === 'invalid_structured_response' || code === 'invalid_response') {
    category = 'invalid_response';
    message = copy.invalidResponse;
    retryable = true;
  } else if (code === 'provider_error') {
    category = 'provider_rejected';
    message = copy.providerRejected;
    retryable = false;
    action = 'contact_support';
  } else if ((code && INVALID_REQUEST_CODES.has(code)) || (status !== undefined && status >= 400 && status < 500)) {
    category = 'invalid_request';
    message = copy.invalidRequest;
    retryable = false;
    action = 'edit_request';
  } else if ((status !== undefined && status >= 500) || code === 'function_error' || code === 'platform_error') {
    category = 'internal_service';
    message = copy.internalService;
    retryable = true;
  } else if (serverMarkedRetryable) {
    category = 'temporary_service';
    message = copy.temporaryService;
    retryable = true;
  } else {
    category = 'unknown';
    message = copy.unknown;
    retryable = false;
    action = 'contact_support';
  }

  return {
    category,
    message: withRequestId(message, requestId, language),
    ...(requestId ? { requestId } : {}),
    ...(category === 'rate_limit' && retryAfterSeconds ? { retryAfterSeconds } : {}),
    retryable,
    action,
  };
}

import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Database, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useLanguage, type AppLanguage } from '../../context/LanguageContext';

const policyVersion = '1.0';
const effectiveDate = '22 сентября 2026 года';
const operatorName = import.meta.env.VITE_TYSU_OPERATOR_NAME?.trim();
const operatorAddress = import.meta.env.VITE_TYSU_OPERATOR_ADDRESS?.trim();
const privacyEmail = import.meta.env.VITE_TYSU_PRIVACY_EMAIL?.trim();
const kzResidencyConfirmed = import.meta.env.VITE_TYSU_PERSONAL_DATA_RESIDENCY === 'KZ';
const supportTelegramUrl = 'https://t.me/Chach_ruina';

function ContactValue() {
  if (!privacyEmail) return <span className="text-amber-200">будет указан оператором до публичного запуска</span>;
  return <a className="text-emerald-400 hover:text-emerald-300" href={`mailto:${privacyEmail}`}>{privacyEmail}</a>;
}

export const PrivacyPolicyModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { language } = useLanguage();

  useEffect(() => {
    const open = () => setIsOpen(true);
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsOpen(false); };
    window.addEventListener('open-privacy-policy', open);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('open-privacy-policy', open);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!isOpen) return null;
  if (language !== 'ru') return <LocalizedPrivacyPolicy language={language} onClose={() => setIsOpen(false)} />;

  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="privacy-policy-title">
    <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-700 bg-[#101114] p-5 shadow-2xl sm:p-8">
      <button type="button" onClick={() => setIsOpen(false)} className="absolute right-4 top-4 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white" aria-label="Закрыть политику конфиденциальности"><X className="h-5 w-5" /></button>

      <div className="pr-10">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-emerald-400"><ShieldCheck className="h-4 w-4" /> TYSU.AI · PRIVACY</div>
        <h1 id="privacy-policy-title" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Политика конфиденциальности</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400">Простым языком о том, какие данные нужны TYSU.AI для построения маршрута поступления, куда они попадают и как ими управлять. Версия {policyVersion}, действует с {effectiveDate}.</p>
      </div>

      {(!operatorName || !operatorAddress || !privacyEmail || !kzResidencyConfirmed) && <aside className="mt-6 rounded-xl border border-amber-700/50 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-100" aria-label="Статус подготовки к публикации">
        <strong className="block font-semibold">Статус перед публикацией в Казахстане</strong>
        В сборке ещё не заполнены все реквизиты оператора или не подтверждено размещение базы персональных данных в РК. Регистрация новых аккаунтов в production будет заблокирована, пока это не настроят. Это защита пользователя, а не скрытое ограничение.
      </aside>}

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4"><ClipboardCheck className="h-5 w-5 text-emerald-400" /><strong className="mt-3 block text-sm">Только необходимое</strong><p className="mt-1 text-xs leading-relaxed text-zinc-400">Мы не просим ИИН, реквизиты карты, паспорт или загруженные документы.</p></div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4"><Database className="h-5 w-5 text-emerald-400" /><strong className="mt-3 block text-sm">Понятное хранение</strong><p className="mt-1 text-xs leading-relaxed text-zinc-400">Маршрут сохраняется на устройстве; при аккаунте — также в подключённой базе.</p></div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4"><CheckCircle2 className="h-5 w-5 text-emerald-400" /><strong className="mt-3 block text-sm">Контроль у пользователя</strong><p className="mt-1 text-xs leading-relaxed text-zinc-400">Можно отозвать согласие и запросить доступ, исправление или удаление данных.</p></div>
      </div>

      <div className="mt-8 space-y-7 text-sm leading-relaxed text-zinc-300">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Кто отвечает за данные</h2>
          <p className="mt-2">Оператор сервиса: <strong className="text-zinc-100">{operatorName || 'реквизиты оператора ещё не опубликованы'}</strong>{operatorAddress ? `, адрес: ${operatorAddress}.` : '.'} По вопросам персональных данных: <ContactValue />.</p>
          <p className="mt-2 text-zinc-400">Техническая поддержка: <a className="text-emerald-400 hover:text-emerald-300" href={supportTelegramUrl} target="_blank" rel="noreferrer">Рамазан · @Chach_ruina</a>. Для запроса на удаление или доступ к персональным данным используйте контакт оператора выше, а не отправляйте чувствительные данные в Telegram.</p>
          <p className="mt-2 text-zinc-400">Если реквизиты не заполнены, сервис находится в режиме подготовки к публичному запуску; не используйте его для передачи чувствительной информации.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">2. Какие данные обрабатываются</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-emerald-400">
            <li><strong>Аккаунт:</strong> имя, фамилия, никнейм, возраст и email. Пароль обрабатывает сервис аутентификации; TYSU.AI не хранит его в браузере.</li>
            <li><strong>Маршрут поступления:</strong> образование, баллы, интересующие страны, бюджет, направления и список задач. Выбор для сравнения — временная подборка и не сохраняется в аккаунте.</li>
            <li><strong>По желанию:</strong> результаты профориентационных опросов, текст портфолио, названия выбранных на устройстве файлов и сообщения Chach.</li>
            <li><strong>Технические данные:</strong> сессия и настройки, нужные для работы сервиса на вашем устройстве.</li>
          </ul>
          <p className="mt-2 text-zinc-400">Файлы портфолио не загружаются на сервер: приложение сохраняет только их названия в браузере. Поиск TYSU.AI Кампусы отправляет название вуза, а не данные профиля.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">3. Зачем это нужно и на каком основании</h2>
          <p className="mt-2">Данные используются, чтобы создать аккаунт, сохранить профиль и прогресс маршрута между устройствами, подобрать варианты поступления, сформировать CV на вашем устройстве и ответить через Chach. Основание — ваше отдельное согласие при регистрации и действия, которые вы сами инициируете в сервисе. Профориентационные тесты и рекомендации — ориентир, а не медицинская, психологическая или юридическая диагностика.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">4. Где данные хранятся и кому могут передаваться</h2>
          <p className="mt-2">До входа часть данных хранится локально в браузере. При создании аккаунта email и профиль могут сохраняться в подключённом сервисе аутентификации и базе данных (в текущей архитектуре — Supabase). Вопросы, которые вы отправляете Chach, передаются серверному AI‑провайдеру только для формирования ответа. Не указывайте в чате ИИН, реквизиты карт, пароли, сведения о здоровье или чужие персональные данные.</p>
          <p className="mt-2">{kzResidencyConfirmed ? 'Оператор подтвердил, что основная база персональных данных для этой публикации размещается в Республике Казахстан.' : 'Размещение основной базы персональных данных в Республике Казахстан для этой сборки ещё не подтверждено. Обработка новых аккаунтов в production заблокирована до подтверждения.'} Мы не продаём данные и не передаём их рекламным сетям.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">5. Срок хранения и защита</h2>
          <p className="mt-2">Локальные данные остаются на устройстве до очистки данных браузера или сброса маршрута. Данные аккаунта хранятся, пока аккаунт нужен для сервиса, либо до отзыва согласия/обоснованного запроса на удаление, если иной срок не требуется законодательством. Оператор ограничивает доступ, использует разграничение прав в базе и защищённое соединение. Абсолютную безопасность в интернете гарантировать нельзя, поэтому важные документы и секреты в сервис не загружайте.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">6. Ваши права</h2>
          <p className="mt-2">Вы можете запросить сведения об обработке, доступ к данным, исправление неточных данных, прекращение обработки и удаление, а также отозвать согласие. Напишите оператору: <ContactValue />. В обращении укажите email аккаунта, суть запроса и удобный способ ответа. Мы можем попросить подтвердить, что запрос отправлен владельцем аккаунта. Ответ даётся в сроки, установленные законодательством Республики Казахстан.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white">7. Дети и изменения политики</h2>
          <p className="mt-2">Сервис рассчитан на пользователей от 12 лет. Если по применимому праву требуется согласие законного представителя, его должен предоставить родитель или опекун. При существенном изменении политики мы обновим дату и версию здесь; новые цели обработки не будут скрыты в старом согласии.</p>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
          <h2 className="text-base font-semibold text-white">8. Применимое право</h2>
          <p className="mt-1 text-zinc-400">Для пользователей в Казахстане политика применяется с учётом Закона РК «О персональных данных и их защите» и иных применимых норм. Официальный текст закона доступен в <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href="https://adilet.zan.kz/rus/docs/Z1300000094" target="_blank" rel="noreferrer">ИПС «Әділет» <ExternalLink className="h-3.5 w-3.5" /></a>.</p>
        </section>
      </div>

      <div className="mt-8 flex justify-end border-t border-zinc-800 pt-5"><button type="button" onClick={() => setIsOpen(false)} className="rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white">Понятно</button></div>
    </div>
  </div>;
};

function LocalizedPrivacyPolicy({ language, onClose }: { language: Exclude<AppLanguage, 'ru'>; onClose: () => void }) {
  const copy = language === 'kk' ? {
    close: 'Құпиялылық саясатын жабу', label: 'TYSU.AI · ҚҰПИЯЛЫЛЫҚ', title: 'Құпиялылық саясаты',
    intro: `TYSU.AI оқуға түсу бағытын құру үшін қандай деректер керек екенін, олардың қайда сақталатынын және оларды қалай басқаруға болатынын қарапайым тілмен түсіндіреді. ${policyVersion} нұсқасы.`,
    warningTitle: 'Қазақстанда жариялауға дайындық мәртебесі', warning: 'Оператор деректері немесе ҚР аумағында деректерді сақтау расталмаған болса, production ортасында жаңа аккаунттарды тіркеу қауіпсіздік үшін бұғатталады.',
    cards: [['Тек қажетті деректер', 'Біз ЖСН, карта деректері, паспорт немесе жүктелген құжаттарды сұрамаймыз.'], ['Түсінікті сақтау', 'Бағыт құрылғыда, ал аккаунт болғанда қосылған деректер базасында да сақталады.'], ['Бақылау сізде', 'Келісімді қайтарып, деректерге қолжетімділік, түзету немесе жоюды сұрай аласыз.']],
    sections: [
      ['1. Деректерге кім жауап береді', 'Сервис операторының атауы мен мекенжайы жария іске қосылғанға дейін көрсетіледі. Жеке деректер мәселелері бойынша төмендегі оператор контактісін пайдаланыңыз. Telegram-ға құпия деректер жібермеңіз.'],
      ['2. Қандай деректер өңделеді', 'Аккаунтта аты-жөні, никнейм, жас және email; бағытта білім, балл, елдер, бюджет, мамандықтар мен міндеттер өңделеді. Қалау бойынша тест нәтижелері, портфолио мәтіні, құрылғыда таңдалған файл атаулары және Chach хабарламалары сақталады. Портфолио файлдарының өзі серверге жүктелмейді.'],
      ['3. Мақсаты және негізі', 'Деректер аккаунт құруға, профиль мен прогресті сақтауға, оқу нұсқаларын таңдауға, CV құруға және Chach жауабын алуға қолданылады. Негізі — тіркелу кезіндегі келісім және өзіңіз бастаған әрекеттер. Ұсынымдар медициналық, психологиялық немесе заңдық диагностика емес.'],
      ['4. Сақтау және үшінші тараптар', 'Кіруге дейін деректердің бір бөлігі браузерде сақталады. Аккаунт деректері аутентификация сервисі мен қосылған базаға сақталуы мүмкін. Chach-қа жіберілген сұрақ жауап дайындау үшін серверлік AI провайдеріне беріледі. ЖСН, карта деректері, пароль, денсаулық немесе басқа адамдардың деректерін чатқа жазбаңыз.'],
      ['5. Сақтау мерзімі және қорғау', 'Жергілікті деректер браузер тазаланғанша немесе бағыт өшірілгенше қалады. Аккаунт деректері сервиске қажет болғанша немесе жою туралы негізді сұрау түскенше сақталады. Қолжетімділік шектеледі және қорғалған байланыс қолданылады, бірақ интернетте абсолют қауіпсіздікке кепілдік берілмейді.'],
      ['6. Құқықтарыңыз', 'Өңдеу туралы ақпарат, деректерге қолжетімділік, түзету, өңдеуді тоқтату, жою және келісімді қайтаруды сұрай аласыз. Сұрауда аккаунт email-ін және өтініш мазмұнын көрсетіңіз; оператор тұлғаны растауды сұрауы мүмкін.'],
      ['7. Балалар және өзгерістер', 'Сервис 12 жастан бастап қолданылады. Заңды өкілдің келісімі қажет болса, оны ата-ана немесе қамқоршы береді. Маңызды өзгерістер кезінде күн мен нұсқа жаңартылады.'],
      ['8. Қолданылатын құқық', 'Қазақстандағы пайдаланушылар үшін саясат ҚР «Дербес деректер және оларды қорғау туралы» Заңын және басқа қолданылатын нормаларды ескере отырып қолданылады.'],
    ],
    operator: 'Оператор контактісі:', pending: 'жария іске қосылғанға дейін көрсетіледі', understood: 'Түсінікті', law: '«Әділет» құқықтық жүйесі',
  } : {
    close: 'Close privacy policy', label: 'TYSU.AI · PRIVACY', title: 'Privacy Policy',
    intro: `A plain-language explanation of what TYSU.AI needs to build an admissions route, where the data goes and how you can control it. Version ${policyVersion}.`,
    warningTitle: 'Readiness for public launch in Kazakhstan', warning: 'If operator details or Kazakhstan data residency have not been confirmed, new account registration in production is blocked as a user-protection measure.',
    cards: [['Only what is needed', 'We do not ask for a national ID number, payment-card details, a passport or uploaded documents.'], ['Clear storage', 'Your route is stored on the device and, with an account, in the connected database.'], ['You stay in control', 'You can withdraw consent and request access, correction or deletion.']],
    sections: [
      ['1. Who is responsible for the data', 'The service operator’s name and address must be published before public launch. Use the operator contact below for personal-data requests. Do not send sensitive information through Telegram.'],
      ['2. Data that is processed', 'Account data includes name, nickname, age and email. Route data includes education, scores, countries, budget, fields and tasks. Optional data includes questionnaire results, portfolio text, names of locally selected files and Chach messages. Portfolio files themselves are not uploaded to the server.'],
      ['3. Purpose and legal basis', 'Data is used to create an account, keep the profile and route progress, suggest admission options, generate a CV on your device and answer through Chach. The basis is your registration consent and actions you initiate. Guidance is not medical, psychological or legal diagnosis.'],
      ['4. Storage and service providers', 'Before sign-in, some data stays in the browser. Account data may be stored by the authentication service and connected database. Questions sent to Chach go to a server-side AI provider only to produce a response. Do not enter national IDs, card details, passwords, health information or another person’s data.'],
      ['5. Retention and protection', 'Local data remains until browser data or the route is cleared. Account data remains while needed for the service or until a valid deletion request, unless law requires longer retention. Access controls and encrypted connections are used, but absolute internet security cannot be guaranteed.'],
      ['6. Your rights', 'You can request processing information, access, correction, an end to processing, deletion and withdrawal of consent. Include the account email and request details; the operator may verify account ownership.'],
      ['7. Children and policy changes', 'The service is intended for users aged 12 and over. Where applicable law requires a guardian’s consent, a parent or guardian must provide it. Material changes update the date and version shown here.'],
      ['8. Applicable law', 'For users in Kazakhstan, this policy is applied with regard to Kazakhstan’s Law on Personal Data and its Protection and other applicable rules.'],
    ],
    operator: 'Operator contact:', pending: 'will be published before public launch', understood: 'Understood', law: 'Adilet legal information system',
  };

  const icons = [ClipboardCheck, Database, CheckCircle2];
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-labelledby="privacy-policy-title-localized">
    <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-700 bg-[#101114] p-5 shadow-2xl sm:p-8">
      <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white" aria-label={copy.close}><X className="h-5 w-5" /></button>
      <div className="pr-10"><div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-emerald-400"><ShieldCheck className="h-4 w-4" />{copy.label}</div><h1 id="privacy-policy-title-localized" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{copy.title}</h1><p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400">{copy.intro}</p></div>
      {(!operatorName || !operatorAddress || !privacyEmail || !kzResidencyConfirmed) && <aside className="mt-6 rounded-xl border border-amber-700/50 bg-amber-950/30 p-4 text-sm leading-relaxed text-amber-100"><strong className="block font-semibold">{copy.warningTitle}</strong>{copy.warning}</aside>}
      <div className="mt-7 grid gap-3 sm:grid-cols-3">{copy.cards.map(([title, text], index) => { const Icon = icons[index]; return <div key={title} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4"><Icon className="h-5 w-5 text-emerald-400" /><strong className="mt-3 block text-sm">{title}</strong><p className="mt-1 text-xs leading-relaxed text-zinc-400">{text}</p></div>; })}</div>
      <div className="mt-8 space-y-7 text-sm leading-relaxed text-zinc-300">{copy.sections.map(([title, text], index) => <section key={title} className={index === 7 ? 'rounded-xl border border-zinc-800 bg-zinc-950/50 p-4' : ''}><h2 className="text-lg font-semibold text-white">{title}</h2><p className="mt-2">{text}</p>{index === 0 && <p className="mt-2 text-zinc-400">{copy.operator} {privacyEmail ? <a className="text-emerald-400" href={`mailto:${privacyEmail}`}>{privacyEmail}</a> : copy.pending}.</p>}{index === 7 && <a className="mt-2 inline-flex items-center gap-1 text-emerald-400" href="https://adilet.zan.kz/rus/docs/Z1300000094" target="_blank" rel="noreferrer">{copy.law}<ExternalLink className="h-3.5 w-3.5" /></a>}</section>)}</div>
      <div className="mt-8 flex justify-end border-t border-zinc-800 pt-5"><button type="button" onClick={onClose} className="rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white">{copy.understood}</button></div>
    </div>
  </div>;
}

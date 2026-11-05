import { useEffect, useState } from 'react';
import { FileCheck2, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { TERMS_OF_SERVICE_VERSION } from '../../config/terms';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';

const COPY = {
  ru: {
    label: 'TYSU · Условия', title: 'Условия использования', close: 'Закрыть условия использования', understood: 'Понятно',
    date: '5 ноября 2026 года', version: 'Версия',
    intro: 'Эти условия описывают использование TYSU. Перед созданием аккаунта прочитайте их и политику конфиденциальности. Права, которые предоставляет применимый закон, сохраняются.',
    sections: [
      ['1. Что делает TYSU', 'Сервис помогает изучать направления и учебные заведения, организовывать план поступления и готовить свои материалы. TYSU не является приёмной комиссией и не подаёт заявление от вашего имени. Рекомендации и оценки совпадения носят информационный характер. Они не определяют допуск, не являются профессиональным заключением и не гарантируют поступление, грант или визу. Проверяйте требования и сроки в официальных источниках для своего года подачи.'],
      ['2. Аккаунт и участие несовершеннолетних', 'Берегите пароль, указывайте свой email и отвечайте за действия в своём аккаунте. Не создавайте аккаунт от чужого имени. Если применимый закон требует участия родителя или опекуна для заключения соглашения или согласия на обработку данных, используйте сервис с их участием. Универсальное возрастное ограничение этими условиями не устанавливается.'],
      ['3. Уважительное использование', 'Не используйте сервис для незаконных действий, дискриминации, травли, угроз, обмана при поступлении, подделки документов или нарушения чужих прав. Не загружайте чужие персональные данные и секретные документы. Не обходите ограничения доступа и частоты запросов и не пытайтесь получать данные других пользователей. Материалы о странах и учебных заведениях приводятся для ориентации и не выражают политической поддержки.'],
      ['4. Ваши тексты и AI', 'Вы сохраняете свои права на предоставленные тексты. Вы разрешаете обработать их только в объёме, необходимом для запрошенной функции. AI-анализ запускается по вашему действию и может ошибаться. Проверяйте факты и сохраняйте собственное авторство эссе. TYSU не использует ваши данные для обучения собственных моделей и не разрешает обучение сторонним провайдерам по умолчанию. Для внешнего AI действуют настройки и договоры оператора; store: false не означает отсутствие защитных журналов. Подробности и получатели указаны в политике конфиденциальности.'],
      ['5. Данные и ваши запросы', 'Необязательные поля можно пропустить. Не добавляйте документы, сведения о здоровье или иные данные, которые не нужны для выбранной задачи. В кабинете есть доступ к своим данным и подготовка запроса на удаление аккаунта. Отправка запроса не означает, что облачные данные уже удалены. Очистка браузера удаляет локальные материалы и не заменяет удаление облачного аккаунта.'],
      ['6. Изображения, названия и код', 'Права на TYSU и сторонние материалы принадлежат их правообладателям. Названия учебных заведений используются для их обозначения; это не означает партнёрства или одобрения. Не копируйте и не публикуйте чужие логотипы, фото, шрифты или тексты без подходящего разрешения или лицензии. Открытые компоненты распространяются по собственным лицензиям; сведения о происхождении материалов сохраняются в проекте.'],
      ['7. Доступность и изменения', 'Функции могут временно не работать или изменяться. Сохраняйте важные тексты отдельно. Ограничение аккаунта возможно при обоснованном нарушении безопасности или этих условий с учётом применимого закона. Новую версию условий публикуем с датой; при существенных изменениях попросим принять её снова. Эти условия не исключают ответственность и права, которые нельзя исключить по закону.'],
      ['8. Оператор и обращения', 'Юридические реквизиты оператора и контакт для обращений приведены в политике конфиденциальности. Если они не заполнены или необходимые условия обработки не подтверждены, публичная регистрация блокируется. Вопросы о данных и удалении направляйте оператору с email аккаунта; пароль или паспорт в обращении не нужны. Применяются обязательные нормы права, действующие для вас, в том числе законодательство Казахстана, когда оно применимо.'],
    ],
    policy: 'Открыть политику конфиденциальности',
  },
  kk: {
    label: 'TYSU · Шарттар', title: 'Пайдалану шарттары', close: 'Пайдалану шарттарын жабу', understood: 'Түсінікті',
    date: '2026 жылғы 5 қараша', version: 'Нұсқа',
    intro: 'Бұл шарттар TYSU қолдануды сипаттайды. Аккаунт ашпас бұрын оларды және құпиялылық саясатын оқыңыз. Қолданылатын заң берген құқықтарыңыз сақталады.',
    sections: [
      ['1. TYSU не істейді', 'Сервис бағыттар мен оқу орындарын зерттеуге, оқуға түсу жоспарын ұйымдастыруға және өз материалдарыңызды дайындауға көмектеседі. TYSU қабылдау комиссиясы емес және атыңыздан өтініш бермейді. Ұсынымдар мен сәйкестік бағалары ақпараттық сипатта. Олар қабылдау шешімі немесе кәсіби қорытынды емес әрі оқуға түсуге, грантқа не визаға кепілдік бермейді. Өз қабылдау жылыңыздың талаптары мен мерзімдерін ресми дереккөзден тексеріңіз.'],
      ['2. Аккаунт және кәмелетке толмағандар', 'Парольді қорғаңыз, өз email-іңізді көрсетіңіз және аккаунттағы әрекеттерге жауап беріңіз. Басқа адамның атынан аккаунт ашпаңыз. Егер қолданылатын заң шарт жасасуға немесе деректерді өңдеуге келісім беру үшін ата-ананың не қамқоршының қатысуын талап етсе, сервисті солармен бірге қолданыңыз. Бұл шарттар жалпыға бірдей жас шектеуін белгілемейді.'],
      ['3. Құрметпен пайдалану', 'Сервисті заңсыз әрекеттерге, кемсітуге, қудалауға, қорқытуға, оқуға түсу кезінде алдауға, құжат қолдан жасауға немесе басқа адамның құқықтарын бұзуға қолданбаңыз. Өзгенің дербес деректері мен құпия құжаттарын жібермеңіз. Қолжетімділік пен сұрау шектеулерін айналып өтпеңіз және басқа пайдаланушылардың деректерін алуға тырыспаңыз. Елдер мен оқу орындары туралы материалдар ақпарат үшін берілген және саяси қолдауды білдірмейді.'],
      ['4. Сіздің мәтіндеріңіз және AI', 'Берген мәтіндеріңізге құқықтарыңыз сақталады. Оларды тек сұраған функцияға қажет көлемде өңдеуге рұқсат бересіз. AI талдауы сіздің әрекетіңізбен іске қосылады және қателесуі мүмкін. Фактілерді тексеріп, эссенің өз авторлығыңызды сақтаңыз. TYSU деректеріңізді өз моделін оқытуға қолданбайды және әдепкіде сыртқы провайдерлерге оқытуға рұқсат бермейді. Сыртқы AI үшін оператордың баптаулары мен шарттары қолданылады; store: false қауіпсіздік журналдары жоқ дегенді білдірмейді. Алушылар мен мәліметтер құпиялылық саясатында көрсетілген.'],
      ['5. Деректер және сұраулар', 'Міндетті емес өрістерді өткізіп жіберуге болады. Таңдалған тапсырмаға қажет емес құжаттарды, денсаулық туралы не өзге деректерді қоспаңыз. Кабинетте өз деректеріңізге қол жеткізу және аккаунтты жою сұрауын дайындау мүмкіндігі бар. Сұрауды жіберу бұлттағы деректер жойылды дегенді білдірмейді. Браузерді тазалау жергілікті материалдарды жояды, бірақ бұлттағы аккаунтты жоюды алмастырмайды.'],
      ['6. Суреттер, атаулар және код', 'TYSU мен сыртқы материалдардың құқықтары олардың құқық иелеріне тиесілі. Оқу орындарының атаулары оларды белгілеу үшін қолданылады; бұл серіктестік немесе мақұлдау емес. Басқаның логотипін, фотосын, қарпін не мәтінін тиісті рұқсатсыз немесе лицензиясыз көшірмеңіз және жарияламаңыз. Ашық компоненттер өз лицензияларымен таратылады; материалдардың шығу тегі жобада сақталады.'],
      ['7. Қолжетімділік және өзгерістер', 'Функциялар уақытша істемеуі немесе өзгеруі мүмкін. Маңызды мәтіндерді бөлек сақтаңыз. Қауіпсіздік не осы шарттар негізді түрде бұзылғанда, қолданылатын заңды ескеріп аккаунтты шектеуге болады. Жаңа шарттар нұсқасын күнімен жариялаймыз; елеулі өзгеріс болса, қайта қабылдауды сұраймыз. Заң бойынша алып тастауға болмайтын жауапкершілік пен құқықтар бұл шарттармен шектелмейді.'],
      ['8. Оператор және өтініштер', 'Оператордың заңды деректемелері мен байланысы құпиялылық саясатында берілген. Олар толтырылмаса немесе қажетті өңдеу шарттары расталмаса, жария тіркелу бұғатталады. Деректер мен жою туралы өтінішті операторға аккаунт email-інен жіберіңіз; пароль не паспорт қажет емес. Сізге қолданылатын міндетті құқық нормалары, соның ішінде тиісті жағдайда Қазақстан заңнамасы қолданылады.'],
    ],
    policy: 'Құпиялылық саясатын ашу',
  },
  en: {
    label: 'TYSU · Terms', title: 'Terms of service', close: 'Close terms of service', understood: 'Understood',
    date: '5 November 2026', version: 'Version',
    intro: 'These terms describe use of TYSU. Read them and the privacy policy before creating an account. Rights provided by applicable law are preserved.',
    sections: [
      ['1. What TYSU provides', 'The service helps you explore fields and institutions, organise an admissions plan and prepare your own materials. TYSU is not an admissions office and does not submit applications for you. Recommendations and match estimates are informational. They do not determine eligibility or constitute professional advice and do not guarantee admission, a scholarship or a visa. Verify requirements and deadlines with official sources for your application year.'],
      ['2. Accounts and minors', 'Keep your password secure, use your own email and take responsibility for actions in your account. Do not impersonate another person. If applicable law requires a parent or guardian to enter an agreement or consent to data processing, use the service with their involvement. These terms do not impose a universal age threshold.'],
      ['3. Respectful use', 'Do not use the service for unlawful activities, discrimination, harassment, threats, admissions fraud, forged documents or infringement of others’ rights. Do not submit other people’s personal data or confidential documents. Do not bypass access or request limits or try to obtain other users’ data. Country and institution information is provided for orientation and does not express political endorsement.'],
      ['4. Your content and AI', 'You retain your rights to content you submit. You authorise processing only as needed for the feature you request. AI analysis starts on your action and may be incorrect. Check facts and preserve your own authorship of essays. TYSU does not train its own models on your data and does not authorise third-party training by default. External AI is subject to the operator’s settings and contracts; store: false does not mean there are no abuse-monitoring logs. Recipients and details are described in the privacy policy.'],
      ['5. Data and your requests', 'You can skip optional fields. Do not provide documents, health information or other data unnecessary for your chosen task. Your account provides access to your data and preparation of an account-deletion request. Submitting a request does not mean cloud data has already been deleted. Clearing the browser removes local materials and is not a substitute for cloud-account deletion.'],
      ['6. Images, names and code', 'Rights in TYSU and third-party materials remain with their respective owners. Institution names identify the institutions and do not imply partnership or endorsement. Do not reproduce or publish others’ logos, photographs, fonts or text without an appropriate licence or permission. Open-source components have their own licences; material provenance is retained in the project.'],
      ['7. Availability and changes', 'Features may change or be temporarily unavailable. Keep separate copies of important texts. An account may be restricted for substantiated security or terms violations, subject to applicable law. Revised terms are published with a date; material changes require renewed acceptance. These terms do not exclude liability or rights that cannot legally be excluded.'],
      ['8. Operator and requests', 'The operator’s legal identity and contact details appear in the privacy policy. Public registration is blocked if they are incomplete or required processing conditions are unconfirmed. Send data and deletion requests to the operator from your account email; a password or passport is not required. Mandatory laws applicable to you apply, including Kazakhstan law where relevant.'],
    ],
    policy: 'Open privacy policy',
  },
};

export function TermsOfServiceModal() {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const copy = COPY[language];
  useModalAccessibility(isOpen, () => setIsOpen(false));

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener('open-terms-of-service', open);
    return () => window.removeEventListener('open-terms-of-service', open);
  }, []);

  if (!isOpen) return null;
  return (
    <div className="tool-modal terms-of-service-modal mobile-modal-backdrop fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-3 sm:p-5" role="dialog" aria-modal="true" aria-labelledby="terms-of-service-title" onMouseDown={event => { if (event.target === event.currentTarget) setIsOpen(false); }}>
      <article className="mobile-modal-panel mobile-modal-panel--fullscreen relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-zinc-700 bg-zinc-950 p-5 sm:p-8">
        <div className="pointer-events-none sticky top-0 z-20 flex h-0 justify-end">
          <button type="button" className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 text-zinc-300 hover:text-white" onClick={() => setIsOpen(false)} aria-label={copy.close}><X size={20} aria-hidden="true" /></button>
        </div>
        <header className="pr-12">
          <p className="flex items-center gap-2 text-xs text-emerald-400"><FileCheck2 size={16} aria-hidden="true" />{copy.label}</p>
          <h1 id="terms-of-service-title" className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{copy.title}</h1>
          <p className="mt-2 text-xs text-zinc-400">{copy.version} {TERMS_OF_SERVICE_VERSION} · {copy.date}</p>
          <p className="mt-4 text-sm leading-relaxed text-zinc-300">{copy.intro}</p>
        </header>
        <div className="mt-7 space-y-6 text-sm leading-relaxed text-zinc-300">
          {copy.sections.map(([title, body]) => <section key={title}><h2 className="font-semibold text-zinc-100">{title}</h2><p className="mt-2">{body}</p></section>)}
          <button type="button" className="min-h-11 text-left font-medium text-emerald-400 underline underline-offset-4" onClick={() => { setIsOpen(false); window.setTimeout(() => window.dispatchEvent(new Event('open-privacy-policy')), 0); }}>{copy.policy}</button>
        </div>
        <footer className="mt-7 flex justify-end border-t border-zinc-800 pt-5"><button type="button" onClick={() => setIsOpen(false)} className="min-h-11 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-white">{copy.understood}</button></footer>
      </article>
    </div>
  );
}

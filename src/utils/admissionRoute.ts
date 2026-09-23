import type { AppLanguage } from '../context/LanguageContext';
import type { AdmissionRoute, UniversityProgram } from '../types';

type RouteCopy = { title: string; steps: string; disclaimer: string };

const routeCopy: Record<AppLanguage, Record<AdmissionRoute, RouteCopy>> = {
  ru: {
    nu_internal: { title: 'Внутренний конкурс NU', steps: 'Заявка подаётся в личном кабинете NU. Нужны документы и международный языковой тест; путь зависит от категории абитуриента. ЕНТ не заменяет внутренний конкурс NU.', disclaimer: 'Минимальные баллы — допуск к конкурсу, а не гарантия зачисления.' },
    kz_direct: { title: 'Прямое платное поступление в вуз', steps: 'Подайте документы в приёмную комиссию выбранного вуза. Учитываются ЕНТ и внутренние условия программы.', disclaimer: 'Порог ЕНТ не равен проходному баллу на грант.' },
    kz_grant: { title: 'Конкурс государственных грантов РК', steps: 'Сначала сдаётся основное ЕНТ, затем подаётся заявление на государственный конкурс через eGov или приёмную комиссию. В заявлении выбираются группы программ и вузы.', disclaimer: 'Указанный балл — ориентир или минимум. Реальный проходной меняется ежегодно.' },
    military_service: { title: 'Поступление в военный институт МО РК', steps: 'Заявление подаётся через eGov. Помимо ЕНТ проходят медицинское освидетельствование, профессионально-психологический отбор и проверку физической подготовки.', disclaimer: 'Действуют отдельные требования к гражданству, возрасту, здоровью и полу.' },
    international_direct: { title: 'Прямая международная заявка', steps: 'Заявка подаётся в собственный портал университета; требования зависят от программы, страны, тестов и пакета документов.', disclaimer: 'Минимальные требования не показывают вероятность оффера или стипендии.' },
  },
  kk: {
    nu_internal: { title: 'NU ішкі конкурсы', steps: 'Өтінім NU жеке кабинетінде беріледі. Құжаттар мен халықаралық тіл тесті қажет; жол талапкер санатына байланысты. ҰБТ NU ішкі конкурсын алмастырмайды.', disclaimer: 'Ең төменгі балл конкурсқа қатысуға мүмкіндік береді, бірақ қабылдауға кепілдік емес.' },
    kz_direct: { title: 'Университетке тікелей ақылы түсу', steps: 'Құжаттарды таңдалған университеттің қабылдау комиссиясына беріңіз. ҰБТ мен бағдарламаның ішкі шарттары ескеріледі.', disclaimer: 'ҰБТ шегі гранттың өту балына тең емес.' },
    kz_grant: { title: 'ҚР мемлекеттік гранттар конкурсы', steps: 'Алдымен негізгі ҰБТ тапсырылады, кейін eGov немесе қабылдау комиссиясы арқылы мемлекеттік конкурсқа өтінім беріледі. Өтінімде бағдарлама топтары мен ЖОО таңдалады.', disclaimer: 'Көрсетілген балл — бағдар немесе минимум. Нақты өту балы жыл сайын өзгереді.' },
    military_service: { title: 'ҚР ҚМ әскери институтына түсу', steps: 'Өтінім eGov арқылы беріледі. ҰБТ-дан бөлек медициналық тексеру, кәсіби-психологиялық іріктеу және дене дайындығы тексеріледі.', disclaimer: 'Азаматтық, жас, денсаулық және жыныс бойынша бөлек талаптар бар.' },
    international_direct: { title: 'Тікелей халықаралық өтінім', steps: 'Өтінім университеттің өз порталында беріледі; талаптар бағдарламаға, елге, тесттерге және құжаттар жинағына байланысты.', disclaimer: 'Ең төменгі талаптар оффер немесе шәкіртақы ықтималдығын көрсетпейді.' },
  },
  en: {
    nu_internal: { title: 'NU internal competition', steps: 'Apply through the NU applicant portal. Documents and an international language test are required; the route depends on applicant category. The UNT does not replace NU’s internal competition.', disclaimer: 'Minimum scores grant eligibility for the competition, not guaranteed admission.' },
    kz_direct: { title: 'Direct tuition-based university admission', steps: 'Submit documents to the selected university’s admissions office. The UNT and programme-specific conditions apply.', disclaimer: 'The UNT threshold is not the state-grant cut-off.' },
    kz_grant: { title: 'Kazakhstan state-grant competition', steps: 'First take the main UNT, then apply for the state competition through eGov or an admissions office. The application lists programme groups and universities.', disclaimer: 'The shown score is a benchmark or minimum. Actual cut-offs change each year.' },
    military_service: { title: 'Admission to a Kazakhstan Ministry of Defence institute', steps: 'Apply through eGov. In addition to the UNT, candidates complete medical, professional-psychological and physical-fitness selection.', disclaimer: 'Separate citizenship, age, health and sex eligibility rules apply.' },
    international_direct: { title: 'Direct international application', steps: 'Apply through the university’s own portal. Requirements depend on the programme, country, tests and document package.', disclaimer: 'Minimum requirements do not indicate the probability of an offer or scholarship.' },
  },
};

export function getAdmissionRoute(university: UniversityProgram, language: AppLanguage = 'ru') {
  const route = university.admissionRoute ?? (university.country === 'kz' ? 'kz_grant' : 'international_direct');
  return routeCopy[language][route];
}

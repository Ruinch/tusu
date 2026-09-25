import type { UniversityProgram } from '../types/index.js';
import type { AppLanguage } from '../i18n/messages.js';

export type AdmissionChecklist = { summary: string; documents: string[]; note: string };

const kzBase = ['Удостоверение личности', 'Аттестат с приложением', 'Сертификат ЕНТ', 'Цифровое фото 3×4', 'Медицинская справка 075/у', 'Свидетельство о гранте — если получено'];

/** Requirements visible in the roadmap. The final source of truth remains the linked admissions page. */
export function getAdmissionChecklist(uni: UniversityProgram, language: AppLanguage = 'ru'): AdmissionChecklist {
  if (language === 'en') {
    if (uni.admissionRoute === 'military_service') return { summary: 'Separate military selection through eGov', documents: ['Identity document or passport', 'School certificate', 'UNT certificate', 'Military registration documents', 'Eligibility documents, if applicable', 'Medical and psychophysiological selection documents'], note: 'Check citizenship, age, health and fitness rules before applying.' };
    if (uni.id === 'nu-cs') return { summary: 'Application through the NU applicant portal', documents: ['Passport or identity document', 'School transcript or certificate', 'English-language evidence for the selected route', 'Standardised test results, if applicable', 'Route-specific documents'], note: 'NU runs its own competition; the UNT does not replace it.' };
    if (uni.country !== 'kz') return { summary: 'International application through the university portal', documents: ['International passport', 'Transcript and school certificate', 'Translations or certifications if required', 'Language certificate', 'Financial documents if required', 'Essay, references or portfolio only when requested'], note: 'Verify document format, deadlines and the final checklist on the official programme portal.' };
    const documents = ['Identity document', 'School certificate and transcript', 'UNT certificate', 'Digital ID photo', 'Medical certificate 075/u', 'Grant certificate, if awarded'];
    if (uni.field === 'creative_arts' || uni.field === 'design_media') documents.push('Portfolio', 'University creative exam');
    if (uni.field === 'sports_tourism') documents.push('Additional medical clearance if required', 'Evidence of sport achievements, if available');
    if (uni.field === 'aviation_transport') documents.push('Specialist medical or psychophysiological clearance for relevant programmes');
    if (uni.id.startsWith('kimep')) documents.push('KIMEP online application and admissions-office file formats');
    return { summary: uni.admissionRoute === 'kz_direct' ? 'Direct application to the university admissions office' : 'Kazakhstan state-grant competition and university enrolment', documents, note: 'Creative, sport, aviation and medical programmes may have additional selection stages.' };
  }

  if (language === 'kk') {
    if (uni.admissionRoute === 'military_service') return { summary: 'eGov арқылы бөлек әскери іріктеу', documents: ['Жеке куәлік немесе паспорт', 'Аттестат', 'ҰБТ сертификаты', 'Әскери есеп құжаттары', 'Жеңілдік құжаттары, бар болса', 'Медициналық және психофизиологиялық іріктеу құжаттары'], note: 'Өтінімге дейін азаматтық, жас, денсаулық және дене дайындығы талаптарын тексеріңіз.' };
    if (uni.id === 'nu-cs') return { summary: 'NU талапкер порталындағы өтінім', documents: ['Паспорт немесе жеке куәлік', 'Мектеп транскрипті немесе аттестат', 'Таңдалған бағытқа сай ағылшын тілін растау', 'Қажет болса стандартталған тест нәтижелері', 'Қабылдау санатына сай құжаттар'], note: 'NU жеке конкурс өткізеді; ҰБТ ішкі рәсімді алмастырмайды.' };
    if (uni.country !== 'kz') return { summary: 'Университет порталы арқылы халықаралық өтінім', documents: ['Шетел паспорты', 'Транскрипт және аттестат', 'Қажет болса аударма немесе растау', 'Тіл сертификаты', 'Қажет болса қаржылық құжаттар', 'Бағдарлама сұраса ғана эссе, ұсыным немесе портфолио'], note: 'Құжат форматын, мерзімді және соңғы тізімді бағдарламаның ресми порталынан тексеріңіз.' };
    const documents = ['Жеке куәлік', 'Аттестат және қосымшасы', 'ҰБТ сертификаты', 'Цифрлық 3×4 фото', '075/у медициналық анықтамасы', 'Берілсе, грант куәлігі'];
    if (uni.field === 'creative_arts' || uni.field === 'design_media') documents.push('Портфолио', 'Университеттің шығармашылық емтиханы');
    if (uni.field === 'sports_tourism') documents.push('Бағдарлама талап етсе қосымша медқорытынды', 'Бар болса спорт жетістіктерін растау');
    if (uni.field === 'aviation_transport') documents.push('Тиісті бағдарламалар үшін арнайы медициналық немесе психофизиологиялық рұқсат');
    if (uni.id.startsWith('kimep')) documents.push('KIMEP онлайн өтінімі және қабылдау комиссиясы көрсеткен форматтағы құжаттар');
    return { summary: uni.admissionRoute === 'kz_direct' ? 'Университет қабылдау комиссиясына тікелей өтінім' : 'ҚР мемлекеттік грант конкурсы және университетке қабылдану', documents, note: 'Шығармашылық, спорт, авиация және медицина бағдарламаларында қосымша кезеңдер болуы мүмкін.' };
  }

  if (uni.admissionRoute === 'military_service') {
    return { summary: 'Отдельный военный отбор через eGov', documents: ['Удостоверение личности / паспорт', 'Аттестат', 'Сертификат ЕНТ', 'Приписное свидетельство / воинский учет', 'Документы о льготах — при наличии', 'Документы для медицинского и психофизиологического отбора'], note: 'Проверьте критерии гражданства, возраста, здоровья и физической подготовки до подачи.' };
  }
  if (uni.id === 'nu-cs') {
    return { summary: 'Заявка в личном кабинете NU', documents: ['Паспорт или удостоверение личности', 'Школьный транскрипт / аттестат', 'Подтверждение английского — по выбранной категории', 'Результаты стандартизированных тестов — если применимы к выбранному маршруту', 'Документы по категории поступления'], note: 'NU использует собственный конкурс; ЕНТ не заменяет внутреннюю процедуру.' };
  }
  if (uni.country !== 'kz') {
    return { summary: 'Международная заявка через портал университета', documents: ['Загранпаспорт', 'Транскрипт и аттестат', 'Переводы / заверения — если требует вуз', 'Языковой сертификат', 'Финансовые документы — если требуются', 'Эссе, рекомендации или портфолио — только если запрошены программой'], note: 'Формат переводов, дедлайны и состав пакета проверяйте на официальном портале программы.' };
  }
  const documents = [...kzBase];
  if (uni.field === 'creative_arts' || uni.field === 'design_media') documents.push('Портфолио', 'Творческий экзамен по расписанию вуза');
  if (uni.field === 'sports_tourism') documents.push('Дополнительное медзаключение — если его требует программа', 'Подтверждение спортивного разряда — при наличии');
  if (uni.field === 'aviation_transport') documents.push('Профильное медзаключение / психофизиологический допуск — для соответствующих программ');
  if (uni.id.startsWith('kimep')) documents.push('Онлайн-заявка KIMEP и документы в формате, указанном приемной комиссией');
  return { summary: uni.admissionRoute === 'kz_direct' ? 'Прямая подача в приемную комиссию' : 'Конкурс грантов РК и зачисление в вуз', documents, note: 'Творческие, спортивные, авиационные и медицинские программы могут иметь дополнительные этапы.' };
}

import type {
  TvetAdmissionAssessment,
  UniversityProgram,
  UniversityRouteVariant,
  UserProfile,
} from '../types/index.js';

type AppLanguage = 'ru' | 'kk' | 'en';

const AITU_AFTER_COLLEGE = 'https://astanait.edu.kz/admission-after-college';
export const AITU_AET_SOURCE = 'https://astanait.edu.kz/en/aitu-excellence-test';
const KZ_ADMISSION_SERVICE = 'https://www.gov.kz/services/3098';
const NU_ADMISSIONS = 'https://nu.edu.kz/admissions/how-to-apply/foundation-undergraduate/regular-admissions/';

const localized = <Value,>(language: AppLanguage, values: Record<AppLanguage, Value>) => values[language];

const AITU_PROGRAMMES: Record<string, { group: string; tvetUntThreshold: number }> = {
  'aitu-se': { group: 'B057 · Information Technology', tvetUntThreshold: 45 },
  'aitu-cybersecurity': { group: 'B058 · Information Security', tvetUntThreshold: 45 },
};

export function isTvetUniversityApplicant(profile: UserProfile) {
  return (profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.educationGoal ?? 'university') === 'university'
    && (profile.universityRouteVariant ?? 'full') !== 'full';
}

export function getAituIeltsBenefit(profile: UserProfile, language: AppLanguage) {
  const hasExemption = (profile.ielts ?? 0) >= 5.5;
  return hasExemption
    ? localized(language, {
      ru: `IELTS ${profile.ielts?.toFixed(1)} освобождает от английского модуля AET. Это не добавляет баллы ЕНТ и не гарантирует грант.`,
      kk: `IELTS ${profile.ielts?.toFixed(1)} AET ағылшын модулінен босатады. Бұл ҰБТ ұпайын қоспайды және грантқа кепілдік бермейді.`,
      en: `IELTS ${profile.ielts?.toFixed(1)} exempts you from the AET English module. It does not add UNT points or guarantee a grant.`,
    })
    : localized(language, {
      ru: 'В AITU IELTS 5.5+ освобождает от английского модуля AET. Без сертификата можно пройти сам модуль AET.',
      kk: 'AITU-да IELTS 5.5+ AET ағылшын модулінен босатады. Сертификат болмаса, AET модулін тапсыруға болады.',
      en: 'At AITU, IELTS 5.5+ exempts the AET English module. Without it, you can take the AET module itself.',
    });
}

function relatedness(profile: UserProfile, university: UniversityProgram) {
  if (!profile.tvetField) return 'unknown' as const;
  return profile.tvetField === university.field ? 'preliminary_match' as const : 'different_field' as const;
}

const routeName = (route: UniversityRouteVariant, language: AppLanguage) => route === 'shortened_grant'
  ? localized(language, { ru: 'Сокращённый маршрут + государственный грант', kk: 'Қысқартылған оқу + мемлекеттік грант', en: 'Shortened route + state grant' })
  : localized(language, { ru: 'Сокращённый маршрут + платное обучение', kk: 'Қысқартылған оқу + ақылы оқу', en: 'Shortened route + paid study' });

export function getTvetAdmissionAssessment(
  profile: UserProfile,
  university: UniversityProgram,
  language: AppLanguage,
): TvetAdmissionAssessment {
  const relation = relatedness(profile, university);
  const route = profile.universityRouteVariant ?? 'shortened_grant';
  const aitu = AITU_PROGRAMMES[university.id];

  if (relation === 'different_field') {
    return {
      routeStatus: 'full_route_only',
      relatedness: relation,
      studyMode: 'full',
      title: localized(language, { ru: 'Полный бакалавриат — безопасный базовый сценарий', kk: 'Толық бакалавриат — қауіпсіз негізгі сценарий', en: 'Full bachelor route is the safe baseline' }),
      summary: localized(language, {
        ru: 'Направление диплома колледжа не совпадает с программой по крупной группе. Сокращённый срок нельзя обещать; проверьте полный маршрут и обычное ЕНТ.',
        kk: 'Колледж дипломының бағыты бағдарлама тобымен сәйкес келмейді. Қысқартылған мерзімге уәде беруге болмайды; толық бағыт пен жалпы ҰБТ-ны тексеріңіз.',
        en: 'The broad diploma field differs from this programme. A shortened duration cannot be assumed; verify the full route and regular UNT.',
      }),
      selectionSteps: [
        localized(language, { ru: 'Уточнить у приёмной комиссии, возможен ли перезачёт дисциплин', kk: 'Пәндерді қайта есептеу мүмкіндігін қабылдау комиссиясынан нақтылау', en: 'Ask admissions whether any prior credits can be recognised' }),
        localized(language, { ru: 'Проверить обычное ЕНТ и требования полного бакалавриата', kk: 'Жалпы ҰБТ мен толық бакалавриат талаптарын тексеру', en: 'Check regular UNT and full bachelor requirements' }),
      ],
      sourceLabel: localized(language, { ru: 'Национальные правила поступления', kk: 'Ұлттық қабылдау ережелері', en: 'National admission rules' }),
      sourceUrl: KZ_ADMISSION_SERVICE,
      sourceCycle: 2026,
    };
  }

  if (university.id === 'nu-cs') {
    return {
      routeStatus: 'full_route_only',
      relatedness: relation,
      studyMode: 'full',
      title: localized(language, { ru: 'У NU нет общего сокращённого маршрута после колледжа', kk: 'NU-де колледжден кейінгі жалпы қысқартылған бағыт жоқ', en: 'NU has no general shortened college route' }),
      summary: localized(language, {
        ru: 'Рассматривайте обычный четырёхлетний бакалавриат. Перевод — отдельный платный сценарий и не равен сокращённому поступлению после ТиПО.',
        kk: 'Кәдімгі төрт жылдық бакалавриатты қарастырыңыз. Ауысу — бөлек ақылы сценарий және ТжКБ-дан кейінгі қысқартылған оқуға тең емес.',
        en: 'Treat the regular four-year bachelor route as the baseline. Transfer is a separate fee-paying route, not general shortened admission after TVET.',
      }),
      selectionSteps: [localized(language, { ru: 'Проверить обычные требования бакалавриата NU', kk: 'NU бакалавриатының жалпы талаптарын тексеру', en: 'Review NU regular undergraduate requirements' })],
      sourceLabel: 'Nazarbayev University admissions',
      sourceUrl: NU_ADMISSIONS,
      sourceCycle: 2026,
    };
  }

  if (aitu) {
    const grant = route === 'shortened_grant';
    return {
      routeStatus: 'source_backed',
      relatedness: relation,
      programmeGroup: aitu.group,
      requiredTvetUntScore: grant ? aitu.tvetUntThreshold : undefined,
      studyMode: relation === 'preliminary_match' ? 'shortened' : 'to_confirm',
      title: routeName(route, language),
      summary: relation === 'unknown'
        ? localized(language, {
          ru: 'AITU публикует маршрут после колледжа, но сначала вуз должен сопоставить точное название и квалификацию вашего диплома с группой программы.',
          kk: 'AITU колледжден кейінгі бағытты жариялайды, бірақ алдымен университет диплом атауы мен біліктілігін бағдарлама тобымен салыстыруы керек.',
          en: 'AITU publishes an after-college route, but the university must first map your exact diploma specialty and qualification to the programme group.',
        })
        : localized(language, {
          ru: 'Крупная группа диплома предварительно совпадает. Это ещё не официальный допуск: подтвердите родственность специальности у AITU.',
          kk: 'Дипломның кең бағыты алдын ала сәйкес келеді. Бұл ресми рұқсат емес: мамандық туыстығын AITU-дан растаңыз.',
          en: 'The broad diploma field is a preliminary match. This is not formal eligibility; confirm relatedness with AITU.',
        }),
      selectionSteps: grant
        ? [
          localized(language, { ru: `Подтвердить родственность диплома к ${aitu.group}`, kk: `Дипломның ${aitu.group} тобына туыстығын растау`, en: `Confirm diploma relatedness to ${aitu.group}` }),
          localized(language, { ru: `Сдать ЕНТ ТиПО: опубликованный порог AITU — ${aitu.tvetUntThreshold}/70`, kk: `ТжКБ ҰБТ тапсыру: AITU жариялаған шек — ${aitu.tvetUntThreshold}/70`, en: `Take the TVET UNT: AITU's published threshold is ${aitu.tvetUntThreshold}/70` }),
          localized(language, { ru: 'Пройти AET и подать документы через приёмную комиссию', kk: 'AET тапсырып, құжаттарды қабылдау комиссиясына беру', en: 'Complete AET and submit documents through admissions' }),
        ]
        : [
          localized(language, { ru: `Подтвердить родственность диплома к ${aitu.group}`, kk: `Дипломның ${aitu.group} тобына туыстығын растау`, en: `Confirm diploma relatedness to ${aitu.group}` }),
          localized(language, { ru: 'Пройти вступительное собеседование приёмной комиссии', kk: 'Қабылдау комиссиясының сұхбатынан өту', en: 'Complete the admissions-office entrance interview' }),
          localized(language, { ru: 'Пройти AET и сверить договор, срок и перезачёт дисциплин', kk: 'AET тапсырып, шартты, мерзімді және пәндерді қайта есептеуді тексеру', en: 'Complete AET and verify contract, duration and credit recognition' }),
        ],
      languageBenefit: getAituIeltsBenefit(profile, language),
      sourceLabel: localized(language, { ru: 'AITU · поступление после колледжа', kk: 'AITU · колледжден кейін түсу', en: 'AITU · admission after college' }),
      sourceUrl: AITU_AFTER_COLLEGE,
      sourceCycle: 2026,
    };
  }

  return {
    routeStatus: 'institution_check',
    relatedness: relation,
    studyMode: 'to_confirm',
    title: localized(language, { ru: 'Кандидат для проверки с приёмной комиссией', kk: 'Қабылдау комиссиясымен тексерілетін нұсқа', en: 'Candidate to verify with admissions' }),
    summary: relation === 'preliminary_match'
      ? localized(language, {
        ru: 'Направление диплома предварительно совпадает, но вуз не имеет подтверждённой в TYSU карточки сокращённого маршрута. Срок и перезачёт дисциплин нужно получить письменно.',
        kk: 'Диплом бағыты алдын ала сәйкес келеді, бірақ TYSU-де қысқартылған маршруттың расталған картасы жоқ. Мерзім мен пәндерді қайта есептеуді жазбаша алыңыз.',
        en: 'The broad diploma field is a preliminary match, but TYSU has no verified shortened-route record for this university. Obtain written confirmation of duration and credit recognition.',
      })
      : localized(language, {
        ru: 'Без направления диплома система не может даже предварительно оценить родственность. Добавьте специальность колледжа и запросите подтверждение у вуза.',
        kk: 'Диплом бағытынсыз жүйе туыстықты алдын ала бағалай алмайды. Колледж мамандығын қосып, ЖОО-дан растау сұраңыз.',
        en: 'Without the diploma field, even preliminary relatedness cannot be assessed. Add the college specialty and request confirmation from the university.',
      }),
    selectionSteps: [
      localized(language, { ru: 'Отправить вузу название специальности и квалификации из диплома', kk: 'ЖОО-ға дипломдағы мамандық пен біліктілік атауын жіберу', en: 'Send admissions the exact diploma specialty and qualification' }),
      route === 'shortened_grant'
        ? localized(language, { ru: 'Уточнить группу программы, дисциплины и порог ЕНТ ТиПО', kk: 'Бағдарлама тобын, пәндер мен ТжКБ ҰБТ шегін нақтылау', en: 'Confirm programme group, subjects and TVET UNT threshold' })
        : localized(language, { ru: 'Уточнить собеседование/внутренний экзамен и стоимость', kk: 'Сұхбатты/ішкі емтиханды және оқу құнын нақтылау', en: 'Confirm interview/internal exam and tuition' }),
      localized(language, { ru: 'Получить подтверждение срока и перезачёта дисциплин', kk: 'Оқу мерзімі мен пәндерді қайта есептеу туралы растау алу', en: 'Obtain confirmation of duration and recognised credits' }),
    ],
    sourceLabel: localized(language, { ru: 'Национальная рамка; детали подтверждает вуз', kk: 'Ұлттық ереже; егжей-тегжейін ЖОО растайды', en: 'National framework; university confirms details' }),
    sourceUrl: KZ_ADMISSION_SERVICE,
    sourceCycle: 2026,
  };
}

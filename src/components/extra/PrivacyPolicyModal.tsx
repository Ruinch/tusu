import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Database, ExternalLink, ShieldCheck, X } from 'lucide-react';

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

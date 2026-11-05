import { useEffect, useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import './KeyboardHelpModal.css';

const COPY = {
  ru: {
    title: 'Управление с клавиатуры', close: 'Закрыть справку по клавиатуре',
    intro: 'Все основные действия доступны с клавиатуры. Текущий элемент выделяется рамкой.',
    navigation: 'Переходы между разделами', overview: 'Обзор', profile: 'Анкета', choices: 'Выбор программы', plan: 'План поступления', account: 'Кабинет', essay: 'Студия эссе',
    controls: 'Обычное управление', next: 'Следующий элемент', previous: 'Предыдущий элемент', activate: 'Открыть ссылку или нажать кнопку', space: 'Нажать кнопку или изменить флажок', escape: 'Закрыть доступное для закрытия окно или меню',
    note: 'Сочетания Alt + Shift не срабатывают при вводе текста и в открытых окнах. Если анкета ещё не заполнена, переход к выбору программы или плану откроет анкету. Браузер или система могут перехватывать сочетания; обычная навигация остаётся доступной.',
    skip: 'Первая ссылка при нажатии Tab позволяет перейти к основному содержимому.',
  },
  kk: {
    title: 'Пернетақтамен басқару', close: 'Пернетақта анықтамасын жабу',
    intro: 'Негізгі әрекеттер пернетақтамен қолжетімді. Ағымдағы элемент жиекпен белгіленеді.',
    navigation: 'Бөлімдерге өту', overview: 'Шолу', profile: 'Сауалнама', choices: 'Бағдарлама таңдау', plan: 'Оқуға түсу жоспары', account: 'Жеке кабинет', essay: 'Эссе студиясы',
    controls: 'Қалыпты басқару', next: 'Келесі элемент', previous: 'Алдыңғы элемент', activate: 'Сілтемені ашу немесе түймені басу', space: 'Түймені басу немесе құсбелгіні өзгерту', escape: 'Жабуға болатын терезені немесе мәзірді жабу',
    note: 'Alt + Shift тіркесімдері мәтін тергенде және ашық терезелерде жұмыс істемейді. Сауалнама толтырылмаса, бағдарламаға немесе жоспарға өту сауалнаманы ашады. Браузер немесе жүйе тіркесімдерді ұстап қалуы мүмкін; қалыпты навигация қолжетімді болып қалады.',
    skip: 'Tab басқандағы бірінші сілтеме негізгі мазмұнға өтуге мүмкіндік береді.',
  },
  en: {
    title: 'Keyboard navigation', close: 'Close keyboard help',
    intro: 'The main actions are available from the keyboard. A visible outline marks the focused element.',
    navigation: 'Move between sections', overview: 'Overview', profile: 'Profile form', choices: 'Programme choices', plan: 'Admissions plan', account: 'Account', essay: 'Essay studio',
    controls: 'Standard controls', next: 'Next element', previous: 'Previous element', activate: 'Open a link or activate a button', space: 'Activate a button or toggle a checkbox', escape: 'Close a dismissible window or menu',
    note: 'Alt + Shift shortcuts are suspended while typing and while a dialog is open. If your profile is incomplete, choices and plan shortcuts open the profile form. Your browser or operating system may intercept shortcuts; ordinary navigation remains available.',
    skip: 'The first link reached with Tab lets you skip to the main content.',
  },
};

export function KeyboardHelpModal() {
  const { language } = useLanguage();
  const copy = COPY[language];
  const [isOpen, setOpen] = useState(false);
  useModalAccessibility(isOpen, () => setOpen(false));
  useEffect(() => {
    const open = () => setOpen(true);
    window.addEventListener('open-keyboard-help', open);
    return () => window.removeEventListener('open-keyboard-help', open);
  }, []);
  if (!isOpen) return null;
  const destinations = [
    ['1', copy.overview], ['2', copy.profile], ['3', copy.choices], ['4', copy.plan], ['K', copy.account], ['E', copy.essay],
  ];
  const controls = [
    [['Tab'], copy.next], [['Shift', 'Tab'], copy.previous], [['Enter'], copy.activate], [['Space'], copy.space], [['Esc'], copy.escape],
  ] as const;
  return (
    <div className="keyboard-help-backdrop" onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="keyboard-help-dialog" role="dialog" aria-modal="true" aria-labelledby="keyboard-help-title" aria-describedby="keyboard-help-intro">
        <header className="keyboard-help-header"><Keyboard aria-hidden="true" /><h2 id="keyboard-help-title">{copy.title}</h2><button type="button" aria-label={copy.close} onClick={() => setOpen(false)}><X aria-hidden="true" /></button></header>
        <p id="keyboard-help-intro">{copy.intro}</p>
        <h3>{copy.navigation}</h3>
        <dl className="keyboard-help-list">{destinations.map(([key, label]) => <div key={key}><dt><kbd>Alt</kbd><span aria-hidden="true">+</span><kbd>Shift</kbd><span aria-hidden="true">+</span><kbd>{key}</kbd></dt><dd>{label}</dd></div>)}</dl>
        <h3>{copy.controls}</h3>
        <dl className="keyboard-help-list">{controls.map(([keys, label]) => <div key={label}><dt>{keys.map((key, index) => <span className="keyboard-help-key-group" key={key}>{index > 0 && <span aria-hidden="true">+</span>}<kbd>{key}</kbd></span>)}</dt><dd>{label}</dd></div>)}</dl>
        <p className="keyboard-help-note">{copy.skip}</p><p className="keyboard-help-note">{copy.note}</p>
      </section>
    </div>
  );
}

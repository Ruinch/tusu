import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, EyeOff,
  ExternalLink, FileSearch, ImageOff, LoaderCircle, MapPin, MessageCircleQuestion,
  RefreshCw, Scale, Search, ShieldCheck, X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

type CampusInstitution = {
  ror_id: string;
  name: string;
  city?: string;
  country?: string;
  country_name?: string;
};

type CampusAsset = {
  id: string;
  title?: string;
  thumbnail_url?: string;
  image_url?: string;
  source_url?: string;
  author?: string;
  license?: string;
  category?: string;
  status?: string;
  evidence_level?: string | number;
  uploaded_at?: string;
  captured_at?: string;
  reliability?: { level?: 'high' | 'medium' | 'low'; supporting?: number; disputed?: boolean };
  evidence?: Array<{ label?: string; title?: string; url?: string; kind?: string; detail?: string; supports?: boolean }>;
};

type CampusProfile = {
  institution: CampusInstitution & Record<string, unknown>;
  assets: CampusAsset[];
  coverage?: Record<string, number>;
  category_status?: Record<string, string>;
  profile_status?: 'complete' | 'partial';
  warnings?: string[];
  timings?: Record<string, number>;
  candidate_count?: number;
  license_eligible_count?: number;
  duplicate_count?: number;
  rejected_license_count?: number;
  unclassified_count?: number;
  rejected_by_vision?: Array<{ title?: string; source_url?: string; scene?: string }>;
  source_events?: Array<{ source?: string; provider?: string; count?: number; outcome?: string }>;
};

const API_BASE = (import.meta.env.VITE_TYSU_CAMPUS_API_URL || import.meta.env.VITE_CAMPUS_TRACE_API_URL || 'https://campustraceapp.vercel.app').replace(/\/$/, '');
const CATEGORY_LABELS: Record<string, string> = {
  all: 'Все кадры', campus: 'Кампус', dormitory: 'Общежития', classroom: 'Аудитории',
  library: 'Библиотека', sports: 'Спорт', laboratories: 'Лаборатории',
  student_life: 'Студенческая жизнь', city: 'Город', unknown: 'Требует проверки'
};
const CATEGORY_ORDER = ['all', 'campus', 'dormitory', 'classroom', 'library', 'sports', 'laboratories', 'student_life', 'city', 'unknown'];

const TRUST_COPY = {
  high: { label: 'Сильные основания', detail: 'Три или больше независимых подтверждений.', className: 'border-emerald-900 bg-emerald-950/70 text-emerald-200', Icon: CheckCircle2 },
  medium: { label: 'Есть основания', detail: 'Два независимых подтверждения.', className: 'border-sky-900 bg-sky-950/60 text-sky-200', Icon: ShieldCheck },
  low: { label: 'Нужна проверка', detail: 'Одно или меньше оснований; кадр стоит оценивать осторожно.', className: 'border-amber-900 bg-amber-950/60 text-amber-200', Icon: CircleAlert }
} as const;

async function campusApi<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || payload.error || 'Сервис TYSU.AI Кампусы временно недоступен');
  return payload as T;
}

function getInstitutions(data: unknown): CampusInstitution[] {
  const record = data as Record<string, unknown>;
  const items = (record.items || record.results || record.institutions || []) as Array<Record<string, unknown>>;
  return items.map(item => ({
    ror_id: String(item.ror_id || item.id || ''), name: String(item.name || item.title || 'Университет'),
    city: typeof item.city === 'string' ? item.city : undefined,
    country: typeof item.country === 'string' ? item.country : undefined,
    country_name: typeof item.country_name === 'string' ? item.country_name : undefined
  })).filter(item => item.ror_id);
}

function userFacingError(reason: unknown, fallback: string) {
  const detail = reason instanceof Error ? reason.message : '';
  if (/failed to fetch|network|unavailable|502|503|504/i.test(detail)) {
    return 'Не получилось связаться с исследовательским сервисом. Попробуйте обновить профиль немного позже.';
  }
  if (/not found|не найден/i.test(detail)) {
    return 'Университет не найден в открытом реестре. Попробуйте полное название или другую транслитерацию.';
  }
  return fallback;
}

function profileNotice(profile: CampusProfile) {
  if (profile.assets.length === 0) {
    return {
      title: 'Открытых материалов пока не найдено',
      detail: 'Это не характеристика университета: сейчас сервис не может показать достаточно проверенных кадров. Попробуйте обновить данные позже или исследуйте другой вариант.'
    };
  }
  if (profile.profile_status === 'partial') {
    return {
      title: 'Показаны доступные проверенные материалы',
      detail: 'Часть открытых источников временно не ответила. Мы не заполняем пропуски неподтверждёнными фото.'
    };
  }
  return null;
}

function getTrust(asset: CampusAsset): keyof typeof TRUST_COPY {
  if (asset.reliability?.level) return asset.reliability.level;
  const level = typeof asset.evidence_level === 'number' ? asset.evidence_level : 0;
  if (asset.category === 'unknown' || asset.category === 'city') return 'low';
  return level >= 3 ? 'high' : level === 2 ? 'medium' : 'low';
}

function AssetCard({ asset, onOpen }: { asset: CampusAsset; onOpen: () => void }) {
  const image = asset.thumbnail_url || asset.image_url;
  const trust = TRUST_COPY[getTrust(asset)];
  const TrustIcon = trust.Icon;
  return <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 text-left">
    <button type="button" onClick={onOpen} className="group relative block aspect-[4/3] w-full overflow-hidden bg-zinc-950">
      {image ? <img src={image} alt={asset.title || 'Материал кампуса'} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <ImageOff className="absolute inset-0 m-auto h-7 w-7 text-zinc-700" />}
      <span className="absolute left-3 top-3 rounded-md border border-zinc-700 bg-zinc-950/80 px-2 py-1 text-[10px] font-mono text-zinc-200">{CATEGORY_LABELS[asset.category || 'unknown'] || asset.category || 'Материал'}</span>
      <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold ${trust.className}`}><TrustIcon className="h-3 w-3" />{trust.label}</span>
    </button>
    <div className="p-3">
      <p className="line-clamp-2 min-h-10 text-sm font-semibold text-zinc-100">{asset.title || 'Материал из открытого источника'}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-400"><span className="truncate">{asset.author || 'Автор не указан'}</span><span>{asset.license || 'Лицензия уточняется'}</span></div>
      <button type="button" onClick={onOpen} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300">Проверить источник <ChevronRight className="h-3.5 w-3.5" /></button>
    </div>
  </article>;
}

export const CampusExplorer: React.FC = () => {
  const { setCampusExplorerOpen, campusTarget } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CampusInstitution[]>([]);
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [preview, setPreview] = useState<CampusAsset[]>([]);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<CampusAsset | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const [compareQuery, setCompareQuery] = useState('');
  const [compareResults, setCompareResults] = useState<CampusInstitution[]>([]);
  const [comparison, setComparison] = useState<Record<string, unknown> | null>(null);
  const [showLowConfidence, setShowLowConfidence] = useState(false);
  const busyRef = useRef(busy);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (busyRef.current) return;
      if (query.trim().length < 2) { setResults([]); return; }
      try { setResults(getInstitutions(await campusApi(`/api/search/suggest?q=${encodeURIComponent(query.trim())}`))); setError(''); }
      catch (reason) { setError(userFacingError(reason, 'Не удалось выполнить поиск. Попробуйте ещё раз.')); }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (compareQuery.trim().length < 2) { setCompareResults([]); return; }
      try { setCompareResults(getInstitutions(await campusApi(`/api/search/suggest?q=${encodeURIComponent(compareQuery.trim())}`))); }
      catch { setCompareResults([]); }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [compareQuery]);

  const allFilteredAssets = useMemo(() => (profile?.assets || preview).filter(asset => filter === 'all' || (asset.category || 'unknown') === filter), [profile, preview, filter]);
  const visibleAssets = useMemo(() => allFilteredAssets.filter(asset => showLowConfidence || getTrust(asset) !== 'low'), [allFilteredAssets, showLowConfidence]);
  const hiddenLowConfidenceCount = allFilteredAssets.length - visibleAssets.length;
  const coverage = profile?.coverage || {};

  const chooseInstitution = async (institution: CampusInstitution, refresh = false) => {
    setBusy(true); setError(''); setProfile(null); setPreview([]); setResults([]); setQuery(institution.name); setFilter('all'); setComparison(null); setAnswer('');
    const profilePath = `/api/profiles/${encodeURIComponent(institution.ror_id)}${refresh ? '?refresh=true' : ''}`;
    const previewRequest = campusApi<{ assets?: CampusAsset[] }>(`/api/profiles/${encodeURIComponent(institution.ror_id)}/preview`)
      .then(data => setPreview(data.assets || [])).catch(() => undefined);
    try {
      const data = await campusApi<CampusProfile>(profilePath);
      setProfile(data);
    } catch (reason) {
      setError(userFacingError(reason, 'Не удалось собрать профиль университета. Попробуйте ещё раз.'));
    } finally { await previewRequest; setBusy(false); }
  };

  useEffect(() => {
    if (!campusTarget?.name) return;
    let cancelled = false;
    setBusy(true);
    setQuery(campusTarget.name);
    campusApi(`/api/search/suggest?q=${encodeURIComponent(campusTarget.name)}`)
      .then(data => {
        if (cancelled) return;
        const candidates = getInstitutions(data);
        const normalizedName = campusTarget.name.trim().toLocaleLowerCase();
        const matching = candidates.find(item => item.name.trim().toLocaleLowerCase() === normalizedName && (!campusTarget.city || item.city?.toLocaleLowerCase() === campusTarget.city.toLocaleLowerCase())) || candidates[0];
        if (matching) void chooseInstitution(matching);
        else { setResults(candidates); setBusy(false); }
      })
      .catch(reason => { if (!cancelled) { setError(userFacingError(reason, 'Не удалось найти университет в открытом реестре.')); setBusy(false); } });
    return () => { cancelled = true; };
  // The target changes only when navigation explicitly opens the TYSU.AI campus view for a programme.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campusTarget?.name, campusTarget?.city]);

  const openAsset = async (asset: CampusAsset) => {
    setSelectedAsset(asset);
    if (!profile || !asset.id) return;
    try { setSelectedAsset(await campusApi<CampusAsset>(`/api/assets/${encodeURIComponent(asset.id)}?ror_id=${encodeURIComponent(profile.institution.ror_id)}`)); }
    catch { /* The card still keeps its safe, already loaded metadata. */ }
  };

  const ask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile || question.trim().length < 3) return;
    setAsking(true); setAnswer('');
    try {
      const data = await campusApi<{ answer?: string; text?: string }>(`/api/profiles/${encodeURIComponent(profile.institution.ror_id)}/ask?q=${encodeURIComponent(question.trim())}`);
      setAnswer(data.answer || data.text || 'В собранных источниках ответа нет.');
    } catch (reason) { setAnswer(userFacingError(reason, 'Не удалось получить ответ из собранных источников.')); }
    finally { setAsking(false); }
  };

  const compareWith = async (institution: CampusInstitution) => {
    if (!profile) return;
    setBusy(true); setError(''); setCompareQuery(''); setCompareResults([]);
    try {
      await campusApi(`/api/profiles/${encodeURIComponent(institution.ror_id)}`);
      setComparison(await campusApi<Record<string, unknown>>(`/api/compare?left=${encodeURIComponent(profile.institution.ror_id)}&right=${encodeURIComponent(institution.ror_id)}`));
    } catch (reason) { setError(userFacingError(reason, 'Сравнение сейчас недоступно. Попробуйте ещё раз.')); }
    finally { setBusy(false); }
  };

  const comparedProfiles = (comparison?.profiles || []) as Array<{ institution: CampusInstitution; coverage: Record<string, number>; profile_status: string }>;
  const availabilityNotice = profile ? profileNotice(profile) : null;
  const filteredOutCount = profile ? (profile.rejected_license_count || 0) + (profile.duplicate_count || 0) + (profile.rejected_by_vision?.length || 0) : 0;
  const selectedTrust = selectedAsset ? TRUST_COPY[getTrust(selectedAsset)] : null;
  const SelectedTrustIcon = selectedTrust?.Icon;
  const changeSearchQuery = (value: string) => {
    setQuery(value);
    setProfile(null);
    setPreview([]);
    setResults([]);
    setError('');
    setComparison(null);
  };

  return <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
    <section className="punch-card overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/50">
      <div className="border-b border-zinc-800 px-5 py-4 sm:px-7"><button type="button" onClick={() => setCampusExplorerOpen(false)} className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100"><ArrowLeft className="h-4 w-4" />К маршруту поступления</button></div>
      <div className="grid gap-8 px-5 py-9 sm:px-8 lg:grid-cols-[1.08fr_.92fr] lg:py-12">
        <div><p className="punch-kicker">// TYSU.AI · КАМПУСЫ</p><h1 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-zinc-100 sm:text-5xl">Университет — не только требования. Посмотри, где ты будешь учиться.</h1><p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">Проверяемый визуальный профиль: кампус, общежития и студенческая жизнь — с первоисточником и лицензией у каждого кадра.</p><div className="mt-7 flex flex-wrap gap-3 text-xs text-zinc-400"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" />Открытые лицензии</span><span className="inline-flex items-center gap-2"><FileSearch className="h-4 w-4 text-emerald-400" />Основания видны</span></div></div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 sm:p-5"><label htmlFor="campus-search" className="text-xs font-mono text-zinc-400">НАЙТИ УНИВЕРСИТЕТ</label><div className="relative mt-3"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" /><input id="campus-search" value={query} onChange={event => changeSearchQuery(event.target.value)} placeholder="NU, MIT, КазНУ, Kyoto University…" className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-10 pr-4 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500" />{results.length > 0 && !busy && <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">{results.map(item => <button type="button" key={item.ror_id} onClick={() => chooseInstitution(item)} className="block w-full rounded-lg px-3 py-3 text-left hover:bg-zinc-900"><span className="block text-sm font-semibold text-zinc-100">{item.name}</span><span className="mt-0.5 block text-xs text-zinc-500">{[item.city, item.country_name || item.country].filter(Boolean).join(' · ')}</span></button>)}</div>}</div><p className="mt-3 text-xs leading-relaxed text-zinc-500">Выберите вуз вручную: у организаций могут совпадать названия.</p></div>
      </div>
    </section>

    {error && <div role="alert" className="mt-5 rounded-xl border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-200">{error}</div>}
    {busy && <section className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6"><div className="flex items-center gap-3"><LoaderCircle className="h-5 w-5 animate-spin text-emerald-400" /><div><p className="font-semibold">Собираем проверяемый профиль</p><p className="mt-1 text-xs text-zinc-400">Ищем лицензированные материалы и не подменяем отсутствующие данные догадками.</p></div></div>{preview.length > 0 && <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">{preview.slice(0, 6).map(asset => <div key={asset.id} className="aspect-square overflow-hidden rounded-lg bg-zinc-950">{(asset.thumbnail_url || asset.image_url) && <img src={asset.thumbnail_url || asset.image_url} alt="Предпросмотр кампуса" className="h-full w-full object-cover" />}</div>)}</div>}</section>}

    {profile && <>
      <section className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7"><div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between"><div><p className="punch-kicker">// ВИЗУАЛЬНЫЙ ПРОФИЛЬ</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">{profile.institution.name}</h2><p className="mt-2 flex items-center gap-1.5 text-sm text-zinc-400"><MapPin className="h-4 w-4" />{[profile.institution.city, profile.institution.country_name || profile.institution.country].filter(Boolean).join(', ')}</p></div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-lg border px-3 py-2 text-xs font-semibold ${profile.profile_status === 'partial' ? 'border-amber-800 bg-amber-950/40 text-amber-200' : 'border-emerald-900 bg-emerald-950/30 text-emerald-300'}`}>{profile.profile_status === 'partial' ? 'Профиль собран частично' : 'Профиль собран'}</span><button type="button" onClick={() => chooseInstitution(profile.institution, true)} className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500"><RefreshCw className="h-3.5 w-3.5" />Обновить</button></div></div>{availabilityNotice && <div className="mt-5 rounded-xl border border-amber-900/60 bg-amber-950/20 p-4"><p className="text-sm font-semibold text-amber-100">{availabilityNotice.title}</p><p className="mt-1 text-xs leading-relaxed text-amber-200/80">{availabilityNotice.detail}</p></div>}</section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
          <p className="px-2 pb-2 text-xs font-mono text-zinc-500">РАЗДЕЛЫ ПРОФИЛЯ</p>
          <div className="space-y-1">{CATEGORY_ORDER.map(category => <button type="button" key={category} onClick={() => setFilter(category)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${filter === category ? 'bg-zinc-100 font-semibold text-zinc-950' : 'text-zinc-300 hover:bg-zinc-800'}`}><span>{CATEGORY_LABELS[category]}</span>{category !== 'all' && <span className="text-xs opacity-70">{coverage[category] || 0}</span>}</button>)}</div>
          <p className="mt-4 px-2 text-xs leading-relaxed text-zinc-500">Городские кадры не считаются фотографиями кампуса. Пустой раздел и недоступный источник — разные состояния.</p>
        </aside>
        <div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="punch-kicker">// КАДРЫ И КОНТЕКСТ</p><h3 className="mt-1 text-xl font-bold">{CATEGORY_LABELS[filter]}</h3></div><div className="flex flex-wrap items-center gap-3"><button type="button" onClick={() => setShowLowConfidence(value => !value)} aria-pressed={showLowConfidence} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${showLowConfidence ? 'border-amber-800 bg-amber-950/50 text-amber-100' : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500'}`}><EyeOff className="h-3.5 w-3.5" />{showLowConfidence ? 'Скрыть слабые основания' : `Показать слабые (${hiddenLowConfidenceCount})`}</button><span className="text-xs text-zinc-500">{visibleAssets.length} материалов</span></div></div>
          {!showLowConfidence && hiddenLowConfidenceCount > 0 && <p className="mb-4 rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs leading-relaxed text-zinc-400">Слабые кадры скрыты по умолчанию: у них недостаточно независимых оснований. Их можно открыть вручную.</p>}
          {visibleAssets.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleAssets.map(asset => <AssetCard key={asset.id} asset={asset} onOpen={() => openAsset(asset)} />)}</div> : <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 p-10 text-center"><ImageOff className="mx-auto h-7 w-7 text-zinc-600" /><p className="mt-3 font-semibold text-zinc-300">В этом разделе нет подтверждённых кадров</p><p className="mt-1 text-sm text-zinc-500">Можно включить материалы со слабыми основаниями или выбрать другой раздел.</p>{hiddenLowConfidenceCount > 0 && <button type="button" onClick={() => setShowLowConfidence(true)} className="mt-4 text-sm font-semibold text-emerald-400 hover:text-emerald-300">Показать слабые основания →</button>}</div>}
        </div>
      </section>

      <section className="mt-6 grid gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">// ПОЛНОТА ИСТОЧНИКОВ</p><h3 className="mt-2 text-xl font-bold">Что удалось найти</h3><div className="mt-5 space-y-3">{CATEGORY_ORDER.slice(1, -1).map(category => <div key={category} className="grid grid-cols-[130px_1fr_32px] items-center gap-3 text-xs"><span className="text-zinc-400">{CATEGORY_LABELS[category]}</span><div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (coverage[category] || 0) * 15)}%` }} /></div><span className="text-right font-mono text-zinc-300">{coverage[category] || 0}</span></div>)}</div></article><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><p className="punch-kicker">// КАК ОТОБРАНЫ КАДРЫ</p><h3 className="mt-2 text-xl font-bold">Воронка проверки</h3><div className="mt-5 grid grid-cols-2 gap-3 text-sm">{[['Кандидаты', profile.candidate_count], ['С лицензией', profile.license_eligible_count], ['Повторы исключены', profile.duplicate_count], ['Требуют проверки', profile.unclassified_count]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="block text-xs text-zinc-500">{label}</span><span className="mt-1 block text-xl font-bold">{typeof value === 'number' ? value : '—'}</span></div>)}</div></article></section>

      {filteredOutCount > 0 && <details className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/30"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left"><span><span className="punch-kicker">// ПРОЗРАЧНОСТЬ ОТБОРА</span><span className="mt-1 block text-lg font-bold">Не показано в галерее: {filteredOutCount}</span><span className="mt-1 block text-xs text-zinc-400">Не прячем отсев: фото без лицензии, повторы и нерелевантные кадры не попадают в подборку.</span></span><ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180" /></summary><div className="grid gap-3 border-t border-zinc-800 p-5 sm:grid-cols-3"><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">Без открытой лицензии</span><strong className="mt-1 block text-xl">{profile.rejected_license_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">Повторы</span><strong className="mt-1 block text-xl">{profile.duplicate_count || 0}</strong></div><div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-3"><span className="text-xs text-zinc-500">Сняты визуальной проверкой</span><strong className="mt-1 block text-xl">{profile.rejected_by_vision?.length || 0}</strong></div></div>{profile.rejected_by_vision?.length ? <ul className="space-y-2 border-t border-zinc-800 p-5 text-sm text-zinc-300">{profile.rejected_by_vision.slice(0, 6).map((item, index) => <li key={`${item.source_url || item.title}-${index}`} className="flex items-center justify-between gap-3"><span className="truncate">{item.title || 'Кадр без названия'}</span>{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-emerald-400 hover:text-emerald-300">Источник <ExternalLink className="ml-1 inline h-3 w-3" /></a>}</li>)}</ul> : null}</details>}

      <section className="mt-6 grid gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><MessageCircleQuestion className="mt-0.5 h-5 w-5 text-emerald-400" /><div><p className="punch-kicker">// СПРОСИТЕ О ВУЗЕ</p><h3 className="mt-1 text-xl font-bold">Ответ только из собранных источников</h3></div></div><form onSubmit={ask} className="mt-5 flex gap-2"><input value={question} onChange={event => setQuestion(event.target.value)} minLength={3} placeholder="Например: есть ли общежитие?" className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /><button type="submit" disabled={asking} className="rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 disabled:opacity-60">{asking ? '…' : 'Спросить'}</button></form>{answer && <p className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 text-sm leading-relaxed text-zinc-300">{answer}</p>}</article><article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"><div className="flex items-start gap-3"><Scale className="mt-0.5 h-5 w-5 text-emerald-400" /><div><p className="punch-kicker">// СРАВНЕНИЕ ПОКРЫТИЯ</p><h3 className="mt-1 text-xl font-bold">Сравнить ещё один вуз</h3></div></div><div className="relative mt-5"><input value={compareQuery} onChange={event => setCompareQuery(event.target.value)} placeholder="Введите другой университет" className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" />{compareResults.length > 0 && <div className="absolute z-20 mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-1 shadow-2xl">{compareResults.map(item => <button type="button" key={item.ror_id} onClick={() => compareWith(item)} className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-zinc-900"><span className="block text-sm font-semibold">{item.name}</span><span className="text-xs text-zinc-500">{[item.city, item.country_name || item.country].filter(Boolean).join(' · ')}</span></button>)}</div>}</div>{comparison && <div className="mt-4 overflow-auto"><p className="mb-2 text-xs text-zinc-500">{comparison.comparable === false ? 'Сравнивайте осторожно: один из профилей собран неполностью.' : 'Оба профиля собраны одной методикой.'}</p><table className="w-full text-left text-xs"><thead><tr className="border-b border-zinc-800"><th className="pb-2 text-zinc-500">Раздел</th>{comparedProfiles.map(item => <th key={item.institution.ror_id} className="pb-2 px-2 text-zinc-300">{item.institution.name}</th>)}</tr></thead><tbody>{CATEGORY_ORDER.slice(1, -1).map(category => <tr key={category} className="border-b border-zinc-900"><td className="py-2 text-zinc-400">{CATEGORY_LABELS[category]}</td>{comparedProfiles.map(item => <td key={item.institution.ror_id} className="px-2 py-2 font-mono">{item.coverage[category] || 0}</td>)}</tr>)}</tbody></table></div>}</article></section>
    </>}

    {selectedAsset && <div role="dialog" aria-modal="true" aria-label="Источник материала" className="fixed inset-0 z-50 flex items-end bg-black/75 p-3 backdrop-blur-sm sm:items-center sm:justify-center"><div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="punch-kicker">// ПАСПОРТ МАТЕРИАЛА</p><h3 className="mt-2 text-lg font-bold">{selectedAsset.title || 'Источник изображения'}</h3></div><button type="button" onClick={() => setSelectedAsset(null)} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100" aria-label="Закрыть"><X className="h-5 w-5" /></button></div>{(selectedAsset.image_url || selectedAsset.thumbnail_url) && <img src={selectedAsset.image_url || selectedAsset.thumbnail_url} alt={selectedAsset.title || 'Материал'} className="mt-5 max-h-[45vh] w-full rounded-xl object-contain bg-zinc-900" />}{selectedTrust && SelectedTrustIcon && <div className={`mt-5 rounded-xl border p-3 ${selectedTrust.className}`}><div className="flex items-center gap-2 text-sm font-semibold"><SelectedTrustIcon className="h-4 w-4" />{selectedTrust.label}</div><p className="mt-1 text-xs opacity-85">{selectedTrust.detail} Это уровень оснований, а не вероятность поступления или доказательство точного места съёмки.</p></div>}<dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-zinc-500">Автор</dt><dd className="mt-1 text-zinc-200">{selectedAsset.author || 'Не указан источником'}</dd></div><div><dt className="text-xs text-zinc-500">Лицензия</dt><dd className="mt-1 text-zinc-200">{selectedAsset.license || 'Уточняется'}</dd></div><div><dt className="text-xs text-zinc-500">Категория</dt><dd className="mt-1 text-zinc-200">{CATEGORY_LABELS[selectedAsset.category || 'unknown'] || selectedAsset.category}</dd></div><div><dt className="text-xs text-zinc-500">Независимых оснований</dt><dd className="mt-1 text-zinc-200">{selectedAsset.reliability?.supporting ?? selectedAsset.evidence_level ?? 'Не указано'}</dd></div></dl>{selectedAsset.evidence?.length ? <div className="mt-5"><p className="text-xs font-mono text-zinc-500">ОСНОВАНИЯ</p><ul className="mt-2 space-y-2">{selectedAsset.evidence.map((evidence, index) => <li key={index} className={evidence.supports === false ? 'text-sm text-amber-200' : 'text-sm text-zinc-300'}>{evidence.url ? <a className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300" href={evidence.url} target="_blank" rel="noreferrer">{evidence.label || evidence.title || evidence.detail || 'Открыть основание'} <ExternalLink className="h-3.5 w-3.5" /></a> : evidence.label || evidence.title || evidence.detail || 'Основание'}</li>)}</ul></div> : null}{selectedAsset.source_url && <a href={selectedAsset.source_url} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950">Открыть первоисточник <ArrowUpRight className="h-4 w-4" /></a>}</div></div>}
  </div>;
};

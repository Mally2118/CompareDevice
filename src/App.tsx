import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowRight,
  BarChart3,
  CircleHelp,
  GitCompare,
  LayoutDashboard,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  Tablet,
  Tags,
  X,
} from 'lucide-react'
import {
  catalog,
  criteria,
  defaults,
  evaluate,
  fmt,
  fullName,
  money,
  normalizeSettings,
  weightsOf,
  type Result,
  type Settings,
} from './model'
import { Charts, PricePlot } from './Charts'
import { DeviceSelect, Offers, Weights } from './Controls'
import { Compare, Premium, Specs } from './Compare'
import { Filters, blankFilters } from './Filters'
import './App.css'

const pages = [
  ['overview', 'Обзор', LayoutDashboard],
  ['charts', 'Графики', BarChart3],
  ['compare', 'Сравнение', GitCompare],
  ['premium', 'Анализ переплаты', Activity],
  ['offers', 'Условия покупки', Tags],
  ['reliability', 'Надёжность', Shield],
  ['settings', 'Предпочтения', SlidersHorizontal],
  ['sources', 'Источники и методика', CircleHelp],
] as const
const titles: Record<string, string> = {
  overview: 'Сравнение планшетов',
  charts: 'Графики',
  compare: 'Детальное сравнение',
  premium: 'Анализ переплаты',
  offers: 'Цены и гарантии',
  reliability: 'Надёжность и долговечность',
  settings: 'Предпочтения',
  sources: 'Источники и методика',
}
const route = () =>
  location.hash.slice(1) in titles ? location.hash.slice(1) : 'overview'
const key = 'tablet-analytics-v1'
function read() {
  try {
    const saved = localStorage.getItem(key)
    return saved ? normalizeSettings(JSON.parse(saved)) : defaults
  } catch {
    return defaults
  }
}
function Photo({ r }: { r: Result }) {
  return r.image ? (
    <img
      className="device-image"
      src={import.meta.env.BASE_URL + r.image}
      alt=""
      loading="lazy"
    />
  ) : (
    <span className="device-placeholder">
      <Tablet />
    </span>
  )
}
function Winner({
  label,
  r,
  metric,
  onOpen,
}: {
  label: string
  r?: Result
  metric: string
  onOpen: () => void
}) {
  return (
    <button className="winner" onClick={onOpen} disabled={!r}>
      <span>{label}</span>
      <b>{r?.model ?? 'Нет данных'}</b>
      <small>{r ? metric : '—'}</small>
    </button>
  )
}
function Details({
  r,
  onClose,
  s,
}: {
  r: Result
  onClose: () => void
  s: Settings
}) {
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose])
  const fields = weightsOf(s.weights)
  const sorted = criteria
    .map((label, i) => ({ label, value: r.scores[i], weight: fields[i] }))
    .filter((x) => x.value !== null)
    .sort((a, b) => b.value! * b.weight - a.value! * a.weight)
  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="panel dialog"
        role="dialog"
        aria-modal="true"
        aria-label={fullName(r)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="section-head">
          <h2>
            {fullName(r)} · {r.ram}/{r.storage} ГБ
          </h2>
          <button autoFocus aria-label="Закрыть" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="detail-intro">
          <Photo r={r} />
          <div>
            <h3>{fmt(r.score, 1)} балла полезности</h3>
            <p>
              Покрытие {fmt(r.coverage * 100)}% · диапазон {fmt(r.low, 1)}–
              {fmt(r.high, 1)}
            </p>
            {sorted.length > 0 && (
              <p>
                Наибольший вклад ·{' '}
                {sorted
                  .slice(0, 3)
                  .map((x) => x.label)
                  .join(', ')}
              </p>
            )}
          </div>
        </div>
        <div className="fields">
          {criteria.map((label, i) => (
            <div className="setting-item" key={label}>
              <span>{label}</span>
              <b>{fmt(r.scores[i], 1)}</b>
            </div>
          ))}
        </div>
        <Specs rows={[r]} />
      </section>
    </div>
  )
}
function Method() {
  return (
    <>
      <section className="panel prose">
        <h2>Как рассчитывается рейтинг</h2>
        <p>
          Веса делятся на сумму ползунков. При всех нулевых значениях
          применяются исходные веса. Для известных критериев используется S =
          Σ(w × x) / Σ(w). Покрытие показывает сумму весов известных критериев.
          Нижняя и верхняя границы показывают, как изменится результат, если
          неизвестные оценки окажутся 0 или 100.
        </p>
        <p>
          Экономическая эффективность равна S / (полная стоимость / 1 000). При
          неизвестной или нулевой цене эффективность отсутствует. Граница Парето
          исключает точки, для которых есть устройство с такой же или меньшей
          ценой и такой же или большей оценкой, с преимуществом хотя бы по одной
          оси.
        </p>
        <h3>Правила баллов</h3>
        <p>
          Количественные показатели линейно переводятся в 0–100 с ограничением
          по краям. Диагональ 9–13,2″, плотность 180–345 ppi, ОЗУ 4–12 ГБ,
          частота 60–144 Гц, Geekbench Multi-Core 1 100–11 000, Wi-Fi 6–22 ч,
          гарантия 0–36 мес., поддержка 0–72 мес. Низкая цена, время зарядки и
          вес считаются преимуществом в сравнении.
        </p>
        <p>
          Документный экран — среднее баллов диагонали, плотности и формата (65
          для 16:10, 95 для более широкого рабочего поля в портретной
          ориентации). Экран для фильмов — диагональ, OLED 100 или LCD 65,
          подтверждённый Dolby Vision 100 и формат 16:10 (95) либо прочий (75).
          Частота обновления учитывается для прокрутки. Видео 24 кадра/с
          сохраняет исходную частоту кадров.
        </p>
        <p>
          Рабочее оснащение — среднее ОЗУ и известных признаков: фирменная
          клавиатура 90, рабочий режим 95, внешний экран 95. Word = 55% экран +
          25% оснащение + 16 баллов базовых функций. Excel = 50% экран + 30%
          оснащение + 14 баллов. Для интернета усредняются плавность,
          документный экран и CPU. Запас мощности = 80% CPU + 20% ОЗУ.
        </p>
        <p>
          Индекс надёжности — среднее доступных показателей. Металлический
          корпус получает 80, IP68 — 100, мощность, поддержка и подтверждённая
          покупателем гарантия берутся по описанным шкалам. Достоверность низкая
          до пяти заполненных составляющих, средняя при пяти–восьми, высокая от
          девяти. Срок комфортной эксплуатации — ориентир 2 + 0,025 × запас
          мощности, в годах.
        </p>
        <h3>Ограничения источников</h3>
        <p>
          Geekbench 6.7 используется в общей шкале CPU. Другие сборки Geekbench
          6 указаны отдельно, без включения в эту шкалу. Результаты CPU разных
          ОС отражают синтетическую нагрузку и ограниченно переносятся на
          реальную работу в приложениях. Тест другой конфигурации помечается в
          источнике. Для автономности в рейтинге используется Wi-Fi по протоколу
          Notebookcheck. Гарантия по конкретной покупке зависит от документов и
          региона.
        </p>
        <p>
          Мобильные Word и Excel имеют ограничения по автоматизации,
          расширенному форматированию и работе с данными. Для редактирования на
          экранах таких планшетов и ряда функций может потребоваться подходящая
          подписка Microsoft 365.{' '}
          <a
            href="https://support.microsoft.com/en-us/microsoft-365-activation-licensing/when-do-i-need-a-microsoft-365-subscription"
            target="_blank"
            rel="noreferrer"
          >
            Условия Microsoft
          </a>
        </p>
      </section>
      <section className="panel">
        <h2>Источники по моделям</h2>
        <p>
          Проверено 23 декабря 2026 года. В карточках устройств ссылки привязаны
          к значениям.
        </p>
        {catalog
          .filter((d, i) => catalog.findIndex((x) => x.model === d.model) === i)
          .map((d) => (
            <div className="setting-item source-row" key={d.id}>
              <b>{fullName(d)}</b>
              <div className="actions">
                <a href={d.source} target="_blank" rel="noreferrer">
                  Производитель
                </a>
                {d.test && (
                  <a href={d.test.source} target="_blank" rel="noreferrer">
                    Тест
                  </a>
                )}
                {d.securitySource && (
                  <a href={d.securitySource} target="_blank" rel="noreferrer">
                    Обновления
                  </a>
                )}
                {d.imageSource && (
                  <a href={d.imageSource} target="_blank" rel="noreferrer">
                    Фото
                  </a>
                )}
              </div>
            </div>
          ))}
      </section>
    </>
  )
}
export default function App() {
  const [s, change] = useState<Settings>(read)
  const [page, setPage] = useState(route)
  const [filters, setFilters] = useState(blankFilters)
  const [sort, setSort] = useState('score')
  const [detail, setDetail] = useState('')
  const [offer, setOffer] = useState('')
  const [reliable, setReliable] = useState('s10fe')
  const [menu, setMenu] = useState(false)
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s))
      queueMicrotask(() => setStorageError(false))
    } catch {
      queueMicrotask(() => setStorageError(true))
    }
    document.documentElement.dataset.theme = s.dark ? 'dark' : 'light'
  }, [s])
  useEffect(() => {
    const f = () => {
      setPage(route())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const rows = catalog.map((d) => evaluate(d, s))
  const enabled = rows.filter((r) => !s.excluded.includes(r.id))
  const active = enabled.filter(
    (r) =>
      (!filters.brand || r.brand === filters.brand) &&
      (!filters.os || r.os === filters.os) &&
      (!filters.ram || r.ram >= Number(filters.ram)) &&
      (!filters.storage || r.storage >= Number(filters.storage)) &&
      (!filters.inch || r.inch >= Number(filters.inch)) &&
      [filters.price ? Number(filters.price) : null, s.max].every(
        (limit) => limit === null || (r.total !== null && r.total <= limit),
      ),
  )
  const sorted = [...active].sort((a, b) =>
    sort === 'price'
      ? (a.total ?? Infinity) - (b.total ?? Infinity)
      : sort === 'eff'
        ? (b.eff ?? -1) - (a.eff ?? -1)
        : (b.score ?? -1) - (a.score ?? -1),
  )
  const selected = s.selected.filter((id) => enabled.some((r) => r.id === id))
  const chartRows = selected.length
    ? active.filter((r) => selected.includes(r.id))
    : active
  const top = (
    get: (r: Result) => number | null | undefined,
    inBudget = false,
  ) =>
    active
      .filter(
        (r) =>
          get(r) != null &&
          (!inBudget ||
            s.budget === null ||
            (r.total !== null && r.total <= s.budget)),
      )
      .sort((a, b) => get(b)! - get(a)!)[0]
  const leader = top((r) => r.score, true),
    value = top((r) => r.eff, true),
    power = top((r) => r.cpu),
    word = top((r) => r.scores[0]),
    film = top((r) => r.scores[3]),
    battery = top((r) =>
      r.test?.wifiMethod === 'Notebookcheck Wi-Fi 1.3' ? r.test.wifi : null,
    ),
    support = top((r) => r.support)
  const r = rows.find((x) => x.id === reliable)!
  const detailRow = rows.find((x) => x.id === detail)
  const wins: [string, Result | undefined, string][] = [
    ['Выгодная покупка', value, fmt(value?.eff, 2) + ' балла / 1 000 ₽'],
    [
      'Производительность',
      power,
      fmt(power?.test?.multi) + ' · Geekbench Multi',
    ],
    ['Работа с документами', word, fmt(word?.scores[0], 1) + ' балла · Word'],
    ['Просмотр фильмов', film, fmt(film?.filmScreen, 1) + ' балла'],
    ['Автономность', battery, fmt(battery?.test?.wifi, 1) + ' ч · Wi-Fi'],
    [
      'Программная поддержка',
      support,
      fmt(support?.support) + ' мес. · безопасность',
    ],
  ]
  function selection(ids: string[]) {
    change((x) => ({ ...x, selected: ids }))
  }
  function openOffer(id: string) {
    setOffer(id)
    location.hash = 'offers'
  }
  return (
    <div className="shell">
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <a href="#overview" className="brand">
          <span>
            <Tablet />
          </span>
          Tablet Analytics
        </a>
        <nav aria-label="Разделы">
          {pages.map(([id, label, Icon]) => (
            <a
              key={id}
              href={'#' + id}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => setMenu(false)}
            >
              <Icon />
              {label}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={() => change((v) => ({ ...v, dark: !v.dark }))}>
            {s.dark ? <Sun /> : <Moon />}
            {s.dark ? 'Светлая тема' : 'Тёмная тема'}
          </button>
          <small>{catalog.length} конфигураций в базе</small>
        </div>
      </aside>
      <div className="workspace">
        <header className="top">
          <button
            className="mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
          >
            Меню
          </button>
          <span>
            Анализ устройств <span className="crumb">/</span>{' '}
            {pages.find((x) => x[0] === page)?.[1]}
          </span>
          <a href="#settings" className="top-action">
            <SlidersHorizontal /> <span>Мои настройки</span>
          </a>
        </header>
        <main>
          <div className="heading">
            <div>
              <h1>{titles[page]}</h1>
              {page === 'overview' && (
                <p>
                  Выбор планшета для документов, веба и видео с учётом полной
                  стоимости
                </p>
              )}
            </div>
            {page === 'overview' && (
              <a className="button primary" href="#compare">
                <GitCompare /> Сравнить
                {selected.length ? ' · ' + selected.length : ''}
              </a>
            )}
          </div>
          {storageError && (
            <p role="status">
              Браузер заблокировал сохранение. Настройки можно экспортировать в
              JSON.
            </p>
          )}
          {page === 'overview' && (
            <>
              <div className="dashboard-grid">
                <section className="panel featured">
                  <span className="feature-label">
                    <i /> Лидер по вашим критериям
                  </span>
                  {leader ? (
                    <>
                      <div className="feature-body">
                        <div>
                          <button
                            className="text-button"
                            onClick={() => setDetail(leader.id)}
                          >
                            <h2>{fullName(leader)}</h2>
                          </button>
                          <p>
                            {leader.ram} ГБ / {leader.storage} ГБ ·{' '}
                            {fmt(leader.inch, 1)}″
                          </p>
                          <div className="hero-score">
                            {fmt(leader.score, 1)}
                            <small> / 100</small>
                          </div>
                          <small>
                            Покрытие данных {fmt(leader.coverage * 100)}%
                          </small>
                        </div>
                        <Photo r={leader} />
                      </div>
                      <div className="feature-footer">
                        <b>{money(leader.total)}</b>
                        <button onClick={() => setDetail(leader.id)}>
                          Почему он <ArrowRight />
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="empty">
                      В выбранном бюджете нет оценённых моделей
                    </p>
                  )}
                </section>
                <section className="panel dashboard-chart">
                  <div className="section-head">
                    <div>
                      <h2>Цена и полезность</h2>
                      <p>Полная стоимость покупки, ₽</p>
                    </div>
                    <a
                      href="#charts"
                      className="icon-link"
                      aria-label="Открыть графики"
                    >
                      <ArrowRight />
                    </a>
                  </div>
                  <PricePlot rows={chartRows} />
                  <div className="plot-label">
                    <i /> Граница Парето <span>·</span> Выгодные сочетания цены
                    и полезности
                  </div>
                </section>
              </div>
              <div className="winners">
                {wins.map(([label, device, metric]) => (
                  <Winner
                    key={label}
                    label={label}
                    r={device}
                    metric={metric}
                    onOpen={() => device && setDetail(device.id)}
                  />
                ))}
              </div>
              <section className="panel ranking">
                <div className="section-head">
                  <div>
                    <h2>Рейтинг планшетов</h2>
                    <p>
                      {active.length} из {catalog.length} конфигураций · до 4
                      для сравнения
                    </p>
                  </div>
                  <select
                    aria-label="Сортировка"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="score">По полезности</option>
                    <option value="eff">По эффективности</option>
                    <option value="price">По полной цене</option>
                  </select>
                </div>
                <Filters value={filters} onChange={setFilters} />
                {sorted.length ? (
                  <div className="table-wrap">
                    <table className="ranking-table">
                      <thead>
                        <tr>
                          <th scope="col">№</th>
                          <th scope="col">Планшет</th>
                          <th scope="col">Экран</th>
                          <th scope="col">ОЗУ / диск</th>
                          <th scope="col">Полная цена</th>
                          <th scope="col">
                            Полезность <ArrowDown />
                          </th>
                          <th scope="col">Эффективность</th>
                          <th scope="col">Из анализа</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((r, i) => (
                          <tr
                            key={r.id}
                            className={selected.includes(r.id) ? 'picked' : ''}
                          >
                            <td>{i + 1}</td>
                            <td>
                              <div className="device-cell">
                                <input
                                  type="checkbox"
                                  aria-label={
                                    'Сравнить ' +
                                    fullName(r) +
                                    ' ' +
                                    r.ram +
                                    '/' +
                                    r.storage
                                  }
                                  checked={selected.includes(r.id)}
                                  disabled={
                                    selected.length >= 4 &&
                                    !selected.includes(r.id)
                                  }
                                  onChange={() =>
                                    selection(
                                      selected.includes(r.id)
                                        ? selected.filter((x) => x !== r.id)
                                        : [...selected, r.id],
                                    )
                                  }
                                />
                                <Photo r={r} />
                                <button
                                  className="text-button"
                                  onClick={() => setDetail(r.id)}
                                >
                                  <b>{fullName(r)}</b>
                                  <small>{r.processor}</small>
                                </button>
                              </div>
                            </td>
                            <td>
                              {fmt(r.inch, 1)}″
                              <small>
                                {r.panel} · {r.hz} Гц
                              </small>
                            </td>
                            <td>
                              {r.ram} / {r.storage} ГБ
                            </td>
                            <td>
                              <button
                                className="price-link"
                                onClick={() => openOffer(r.id)}
                                aria-label={'Изменить цену ' + fullName(r)}
                              >
                                {money(r.total)}
                              </button>
                            </td>
                            <td>
                              <b className="score">{fmt(r.score, 1)}</b>
                              <small>{fmt(r.coverage * 100)}% данных</small>
                            </td>
                            <td>{fmt(r.eff, 2)}</td>
                            <td>
                              <button
                                className="icon-link"
                                title="Исключить из анализа"
                                aria-label={'Исключить ' + fullName(r)}
                                onClick={() =>
                                  change((v) => ({
                                    ...v,
                                    selected: v.selected.filter(
                                      (x) => x !== r.id,
                                    ),
                                    excluded: [...v.excluded, r.id],
                                  }))
                                }
                              >
                                <X />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="empty">
                    По заданным фильтрам планшеты не найдены
                  </p>
                )}
              </section>
            </>
          )}
          {page === 'charts' && <Charts rows={chartRows} />}
          {page === 'compare' && (
            <Compare rows={enabled} selected={selected} onSelect={selection} />
          )}
          {page === 'premium' && <Premium rows={rows} s={s} />}
          {page === 'offers' && (
            <Offers key={offer} rows={rows} change={change} initial={offer} />
          )}
          {page === 'settings' && <Weights s={s} change={change} />}
          {page === 'sources' && <Method />}
          {page === 'reliability' && (
            <div className="settings">
              <section className="panel">
                <DeviceSelect
                  label="Планшет"
                  value={reliable}
                  onChange={setReliable}
                />
                <div className="section-head">
                  <h2>Состав индекса</h2>
                  <strong className="score">
                    {fmt(r.reliability, 1)} / 100
                  </strong>
                </div>
                <p>
                  Достоверность · {r.confidence.toLowerCase()} · {r.evidence} из{' '}
                  {r.durability.length} факторов
                </p>
                {r.durability.map((x) => (
                  <div className="setting-item" key={x.label}>
                    <span>{x.label}</span>
                    <b>{fmt(x.value, 1)}</b>
                  </div>
                ))}
              </section>
              <section className="panel">
                <h2>Сроки и гарантии</h2>
                <div className="setting-item">
                  <span>Гарантия по документам</span>
                  <b>{fmt(r.warranty)} мес.</b>
                </div>
                <div className="setting-item">
                  <span>Обновления безопасности</span>
                  <b>{fmt(r.support)} мес.</b>
                </div>
                <div className="setting-item">
                  <span>Комфортная эксплуатация, оценка</span>
                  <b>{fmt(r.age, 1)} лет</b>
                </div>
                <p>
                  Индекс строится по доступным данным. Для расчёта вероятности
                  поломки нужны сопоставимые данные о частоте отказов.
                </p>
                <a href="#sources">
                  Правила расчёта <ArrowRight />
                </a>
              </section>
            </div>
          )}
        </main>
      </div>
      {detailRow && (
        <Details r={detailRow} s={s} onClose={() => setDetail('')} />
      )}
    </div>
  )
}

import { useState } from 'react'
import { DeviceSelect } from './Controls'
import {
  catalog,
  criteria,
  fmt,
  fullName,
  money,
  weightsOf,
  type Result,
  type Settings,
} from './model'
type Value = number | string | boolean | null | undefined
type Metric = {
  label: string
  read: (r: Result) => Value
  unit?: string
  lower?: boolean
  kind?: 'test' | 'expert' | 'user' | 'support'
  group: string
}
const metrics: Metric[] = []
function add(
  group: string,
  items: [string, (r: Result) => Value, string?, Metric['kind']?, boolean?][],
) {
  for (const [label, read, unit, kind, lower] of items)
    metrics.push({ group, label, read, unit, kind, lower })
}
add('Покупка', [
  ['Цена планшета', (r) => r.price, '₽', 'user', true],
  ['Полная стоимость', (r) => r.total, '₽', 'user', true],
  ['Гарантия по документам', (r) => r.warranty, 'мес.', 'user'],
  ['Тип гарантии', (r) => r.o.type, undefined, 'user'],
  ['Магазин', (r) => r.o.shop, undefined, 'user'],
  ['Итоговая полезность', (r) => r.score, 'балла', 'expert'],
  ['Покрытие критериев', (r) => r.coverage * 100, '%', 'expert'],
  ['Эффективность', (r) => r.eff, 'балла / 1 000 ₽', 'expert'],
])
add('Производительность', [
  ['Процессор', (r) => r.processor],
  ['Графический процессор', (r) => r.gpu],
  ['Техпроцесс', (r) => r.nm, 'нм'],
  ['Ядра процессора', (r) => r.cores],
  ['ОЗУ', (r) => r.ram, 'ГБ'],
  ['Тип ОЗУ', (r) => r.ramType],
  ['Накопитель', (r) => r.storage, 'ГБ'],
  ['Тип накопителя', (r) => r.storageType],
  ['microSD, до', (r) => r.sd, 'ГБ'],
  ['Geekbench 6 Single-Core', (r) => r.test?.single, 'баллов', 'test'],
  ['Geekbench 6 Multi-Core', (r) => r.test?.multi, 'баллов', 'test'],
  ['Версия Geekbench', (r) => r.test?.version, undefined, 'test'],
  ['AnTuTu v10', (r) => r.test?.antutu, 'баллов', 'test'],
  ['3DMark Wild Life', (r) => r.test?.wildStandard, 'баллов', 'test'],
  ['3DMark Wild Life Extreme', (r) => r.test?.wild, 'баллов', 'test'],
])
add('Экран', [
  ['Диагональ', (r) => r.inch, '″'],
  ['Разрешение', (r) => r.width + ' × ' + r.height],
  ['Матрица', (r) => r.panel],
  ['Частота обновления', (r) => r.hz, 'Гц'],
  ['Плотность пикселей', (r) => r.ppi, 'ppi', 'expert'],
  ['Типичная яркость', (r) => r.nits, 'нит'],
  ['Пиковая яркость / HBM', (r) => r.peakNits, 'нит'],
  ['HDR', (r) => r.hdr],
  ['Dolby Vision', (r) => r.dv],
  ['Соотношение сторон', (r) => r.ratio],
  ['Антибликовое покрытие', (r) => r.glare],
  ['Фильмы', (r) => r.filmScreen, 'балла', 'expert'],
  ['Документы', (r) => r.documentScreen, 'балла', 'expert'],
])
add('Аккумулятор', [
  ['Ёмкость', (r) => r.mah, 'мА·ч'],
  ['Мощность зарядки', (r) => r.watts, 'Вт'],
  ['Зарядка 0–100%', (r) => r.test?.charge, 'мин.', 'test', true],
  [
    'Зарядка 0–100%, заявлено',
    (r) => r.officialCharge,
    'мин.',
    undefined,
    true,
  ],
  ['Зарядка 0–50%', (r) => r.test?.chargeHalf, 'мин.', 'test', true],
  ['Видео H.264', (r) => r.test?.video, 'ч', 'test'],
  ['Веб-сёрфинг по Wi-Fi', (r) => r.test?.wifi, 'ч', 'test'],
  ['Смешанный режим', () => null, 'ч', 'test'],
])
add('Оснащение', [
  ['Операционная система', (r) => r.os],
  ['Bluetooth-клавиатура', (r) => r.btInput],
  ['Bluetooth-мышь', (r) => r.btInput],
  ['USB-аксессуары', (r) => r.usb],
  ['Фирменная клавиатура', (r) => r.keyboard],
  ['Стилус', (r) => r.pen],
  ['Внешний монитор', (r) => r.monitor],
  ['Рабочий режим', (r) => r.desktop],
  ['Многооконность', (r) => r.windows],
  ['Динамики', (r) => r.speakers],
  ['Dolby Atmos', (r) => r.atmos],
  ['Защита корпуса', (r) => r.ip],
  ['Корпус', (r) => r.material],
  ['Вес', (r) => r.grams, 'г', undefined, true],
  ['Толщина', (r) => r.mm, 'мм', undefined, true],
  ['Отпечаток пальца', (r) => r.fingerprint],
])
add('Долговечность', [
  ['Обновления ОС, обещанный срок', (r) => r.osPolicy, undefined, 'support'],
  ['Поддержка безопасности до', (r) => r.security, undefined, 'support'],
  ['Осталось поддержки', (r) => r.support, 'мес.', 'support'],
  ['Индекс надёжности', (r) => r.reliability, 'балла', 'expert'],
  ['Достоверность', (r) => r.confidence, undefined, 'expert'],
  ['Комфортная эксплуатация', (r) => r.age, 'лет', 'expert'],
  ['Стоимость года эксплуатации', (r) => r.yearCost, '₽', 'expert', true],
])
const shown = (v: Value, unit?: string) =>
  v == null || v === ''
    ? '—'
    : typeof v === 'number'
      ? fmt(v, Number.isInteger(v) ? 0 : 1) + (unit ? ' ' + unit : '')
      : typeof v === 'boolean'
        ? v
          ? 'Да'
          : 'Нет'
        : v
export function SourceMark({ r, m }: { r: Result; m: Metric }) {
  const url = m.label.includes('заявлено')
    ? r.chargeSource
    : m.label.includes('Wi-Fi') && r.test?.wifiSource
      ? r.test.wifiSource
      : m.label === 'ОЗУ' && r.ramSource
        ? r.ramSource
        : m.kind === 'test'
          ? r.test?.source
          : m.kind === 'support'
            ? r.securitySource
            : m.kind
              ? null
              : r.source
  const kind =
    m.label === 'ОЗУ' && r.ramSource
      ? 'Независимые измерения'
      : m.kind === 'test'
        ? 'Независимые измерения'
        : m.kind === 'user'
          ? 'Пользовательские данные'
          : m.kind === 'expert'
            ? 'Расчёт или экспертная оценка'
            : 'Официальные характеристики'
  const tip =
    kind +
    (m.kind === 'test'
      ? ' · ' +
        (m.label.includes('Wi-Fi')
          ? (r.test?.wifiVariant ?? r.test?.variant)
          : r.test?.variant) +
        (m.label.includes('Wi-Fi') ? ' · ' + r.test?.wifiMethod : '')
      : '') +
    (url ? ' · проверено ' + r.retrieved : '')
  return url ? (
    <a
      className="source-mark"
      href={url}
      target="_blank"
      rel="noreferrer"
      title={tip}
      aria-label={tip}
    >
      ?
    </a>
  ) : (
    <span className="source-mark" title={tip} tabIndex={0} aria-label={tip}>
      ?
    </span>
  )
}
export function Specs({ rows }: { rows: Result[] }) {
  return (
    <div className="table-wrap">
      <table className="specs">
        <thead>
          <tr>
            <th>Характеристика</th>
            {rows.map((r) => (
              <th key={r.id}>
                {fullName(r)}
                <small>
                  {r.ram}/{r.storage} ГБ
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map((m, i) => {
            const values = rows.map(m.read)
            const comparable =
              !m.label.startsWith('Geekbench') ||
              new Set(
                rows
                  .filter((r) => m.read(r) != null)
                  .map((r) => r.test?.version),
              ).size <= 1
            const nums = comparable
              ? values.filter((x): x is number => typeof x === 'number')
              : []
            const min = Math.min(...nums),
              max = Math.max(...nums)
            return [
              i === 0 || metrics[i - 1].group !== m.group ? (
                <tr className="group" key={m.group}>
                  <th colSpan={rows.length + 1}>{m.group}</th>
                </tr>
              ) : null,
              <tr key={m.label}>
                <th scope="row">{m.label}</th>
                {rows.map((r, j) => {
                  const v = values[j]
                  const color =
                    min === max || typeof v !== 'number'
                      ? ''
                      : v === (m.lower ? min : max)
                        ? 'best'
                        : v === (m.lower ? max : min)
                          ? 'worst'
                          : ''
                  return (
                    <td key={r.id} className={color}>
                      {shown(v, m.unit)}{' '}
                      {v != null && v !== '' && <SourceMark r={r} m={m} />}
                    </td>
                  )
                })}
              </tr>,
            ]
          })}
        </tbody>
      </table>
    </div>
  )
}
export function Compare({
  rows,
  selected,
  onSelect,
}: {
  rows: Result[]
  selected: string[]
  onSelect: (ids: string[]) => void
}) {
  const picks = selected
    .map((id) => rows.find((r) => r.id === id))
    .filter((r): r is Result => !!r)
  return (
    <>
      <section className="panel">
        <div className="fields four">
          {Array.from({ length: 4 }, (_, i) => (
            <DeviceSelect
              key={i}
              label={'Планшет ' + (i + 1)}
              value={selected[i] ?? ''}
              options={catalog.filter(
                (d) =>
                  rows.some((r) => r.id === d.id) &&
                  (!selected.includes(d.id) || selected[i] === d.id),
              )}
              blank
              onChange={(id) => {
                const next = [...selected]
                next[i] = id
                onSelect(next.filter(Boolean))
              }}
            />
          ))}
        </div>
      </section>
      {picks.length >= 2 ? (
        <>
          <section className="panel">
            <Specs rows={picks} />
          </section>
          <section className="panel">
            <h2>Преимущества и ограничения</h2>
            {picks.map((r) => {
              const extremes = (sign: number) =>
                criteria.filter(
                  (_, i) =>
                    r.scores[i] != null &&
                    picks.filter((x) => x.id !== r.id && x.scores[i] != null)
                      .length > 0 &&
                    picks
                      .filter((x) => x.id !== r.id && x.scores[i] != null)
                      .every((x) => sign * (r.scores[i]! - x.scores[i]!) > 0),
                )
              return (
                <div className="comparison-note" key={r.id}>
                  <h3>
                    {fullName(r)} · {r.ram}/{r.storage}
                  </h3>
                  <p>Преимущества · {extremes(1).join(', ') || '—'}</p>
                  <p>Уступает · {extremes(-1).join(', ') || '—'}</p>
                </div>
              )
            })}
          </section>
        </>
      ) : (
        <section className="panel empty">
          Выберите от двух до четырёх планшетов
        </section>
      )}
    </>
  )
}
export function Premium({ rows, s }: { rows: Result[]; s: Settings }) {
  const [first, setFirst] = useState('redmi-2-pro-8')
  const [second, setSecond] = useState('pad-8')
  const a = rows.find((r) => r.id === first)!,
    b = rows.find((r) => r.id === second)!
  const diff = (x: number | null | undefined, y: number | null | undefined) =>
    x == null || y == null ? null : y - x
  const cost = diff(a.total, b.total),
    gain = diff(a.score, b.score)
  const w = weightsOf(s.weights)
  const impacts = criteria
    .flatMap((label, i) => {
      const d = diff(a.scores[i], b.scores[i])
      return d === null ? [] : [{ label, d, weighted: d * w[i] }]
    })
    .sort((a, b) => Math.abs(b.weighted) - Math.abs(a.weighted))
  return (
    <>
      <section className="panel fields">
        <DeviceSelect
          label="Базовый планшет"
          value={first}
          onChange={setFirst}
          options={catalog.filter((d) => d.id !== second)}
        />
        <DeviceSelect
          label="Сравнить с"
          value={second}
          onChange={setSecond}
          options={catalog.filter((d) => d.id !== first)}
        />
      </section>
      <div className="premium-grid">
        {[
          ['Разница полной стоимости', money(cost)],
          ['Разница полезности', fmt(gain, 1)],
          [
            'Цена дополнительного балла',
            money(
              cost !== null && cost > 0 && gain !== null && gain > 0
                ? cost / gain
                : null,
            ),
          ],
        ].map(([label, value]) => (
          <section className="panel summary" key={label}>
            <h2>{label}</h2>
            <strong>{value}</strong>
          </section>
        ))}
      </div>
      <section className="panel">
        <h2>Что меняется при выборе {b.model}</h2>
        <div className="table-wrap">
          <table>
            <tbody>
              {[
                ['Цена планшета', money(diff(a.price, b.price))],
                [
                  'Geekbench Multi-Core',
                  fmt(
                    a.test?.version === b.test?.version
                      ? diff(a.test?.multi, b.test?.multi)
                      : null,
                  ),
                ],
                [
                  'Автономность Wi-Fi, ч',
                  fmt(
                    a.test?.wifiMethod === b.test?.wifiMethod
                      ? diff(a.test?.wifi, b.test?.wifi)
                      : null,
                    1,
                  ),
                ],
                ['Гарантия, мес.', fmt(diff(a.warranty, b.warranty))],
                ['Диагональ, ″', fmt(diff(a.inch, b.inch), 2)],
                ['Плотность экрана, ppi', fmt(diff(a.ppi, b.ppi))],
                ['ОЗУ, ГБ', fmt(diff(a.ram, b.ram))],
                [
                  'Накопитель',
                  a.storageType && b.storageType
                    ? a.storageType + ' → ' + b.storageType
                    : '—',
                ],
              ].map(([label, value]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Вклад критериев с вашими весами</h3>
        {impacts.map(({ label, d, weighted }) => (
          <div className="setting-item" key={label}>
            <span>{label}</span>
            <b className={d > 0 ? 'best' : d < 0 ? 'worst' : ''}>
              {d > 0 ? '+' : ''}
              {fmt(d, 1)} · {fmt(weighted, 1)} взв. балла
            </b>
          </div>
        ))}
        <p>
          Сравниваются только общие известные критерии. Итоговый балл может
          иметь разное покрытие.
        </p>
      </section>
    </>
  )
}

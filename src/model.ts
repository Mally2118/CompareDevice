import devices from './devices.json'

export const catalog = devices
export type Device = (typeof catalog)[number]
export const criteria = [
  'Работа с Word',
  'Работа с Excel',
  'Клавиатура и многозадачность',
  'Просмотр фильмов',
  'Интернет',
  'Надёжность и гарантия',
  'Запас производительности',
  'Автономность',
  'Программная поддержка',
]
export const defaultWeights = [15, 10, 10, 15, 10, 15, 15, 5, 5]
export const extras = [
  'keyboard',
  'mouse',
  'charger',
  'case',
  'extraWarranty',
] as const
export const extraLabels = [
  'Клавиатура',
  'Мышь',
  'Зарядное устройство',
  'Чехол',
  'Дополнительная гарантия',
]
export type Offer = Partial<
  Record<(typeof extras)[number] | 'price' | 'warranty', number | null>
> & { type?: string; shop?: string; url?: string; confirmed?: boolean }
export type Settings = {
  weights: number[]
  offers: Record<string, Offer>
  excluded: string[]
  selected: string[]
  budget: number | null
  max: number | null
  dark: boolean
}
export const defaults: Settings = {
  weights: defaultWeights,
  offers: {},
  excluded: [],
  selected: [],
  budget: null,
  max: null,
  dark: false,
}
const numeric = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
export function normalizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object')
    throw new Error('Ожидается объект настроек')
  const s = raw as Partial<Settings>
  const ids = (v: unknown) =>
    Array.isArray(v)
      ? ([
          ...new Set(v.filter((x) => catalog.some((d) => d.id === x))),
        ] as string[])
      : []
  const offers: Record<string, Offer> = {}
  for (const d of catalog) {
    const x = s.offers?.[d.id]
    if (!x || typeof x !== 'object') continue
    const o: Offer = {}
    for (const key of ['price', 'warranty', ...extras] as const)
      if (numeric(x[key]) || x[key] === null) o[key] = x[key]
    for (const key of ['type', 'shop', 'url'] as const)
      if (typeof x[key] === 'string') o[key] = x[key]
    o.confirmed = x.confirmed === true
    offers[d.id] = o
  }
  return {
    offers,
    weights:
      Array.isArray(s.weights) &&
      s.weights.length === 9 &&
      s.weights.every((x) => numeric(x) && x <= 100)
        ? s.weights
        : defaultWeights,
    selected: ids(s.selected).slice(0, 4),
    excluded: ids(s.excluded),
    budget: numeric(s.budget) ? s.budget : null,
    max: numeric(s.max) ? s.max : null,
    dark: s.dark === true,
  }
}
export const weightsOf = (w: number[]) => {
  const sum = w.reduce((a, b) => a + b, 0)
  return sum ? w.map((x) => x / sum) : defaultWeights.map((x) => x / 100)
}
export const scale = (x: number, lo: number, hi: number) =>
  100 * Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
export const mean = (values: (number | null | undefined)[]) => {
  const known = values.filter((x): x is number => typeof x === 'number')
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null
}
export function monthsLeft(date: string | null) {
  if (!date) return null
  const [year, month] = date.split('-').map(Number)
  const now = new Date()
  return Math.max(
    0,
    (year - now.getFullYear()) * 12 + month - 1 - now.getMonth(),
  )
}
export function evaluate(d: Device, s: Settings) {
  const o = s.offers[d.id] ?? {}
  const price = o.price === undefined ? d.price : o.price
  const total =
    price === null
      ? null
      : price + extras.reduce((sum, key) => sum + (o[key] ?? 0), 0)
  const warranty = o.confirmed ? (o.warranty ?? null) : null
  const support = monthsLeft(d.security)
  const ppi = Math.round(Math.hypot(d.width, d.height) / d.inch)
  const cpu =
    d.test?.version === '6.7' && d.test.multi != null
      ? scale(d.test.multi, 1100, 11000)
      : null
  const performance =
    cpu === null ? null : cpu * 0.8 + scale(d.ram, 4, 12) * 0.2
  const documentScreen = mean([
    scale(d.inch, 9, 13.2),
    scale(ppi, 180, 345),
    d.ratio ? (d.ratio === '16:10' ? 65 : 95) : null,
  ])!
  const filmScreen = mean([
    scale(d.inch, 9, 13.2),
    d.panel.includes('AMOLED') ? 100 : 65,
    d.dv ? 100 : null,
    d.ratio ? (d.ratio === '16:10' ? 95 : 75) : null,
  ])!
  const work = mean([
    d.keyboard ? 90 : null,
    d.desktop ? 95 : null,
    d.monitor ? 95 : null,
    scale(d.ram, 4, 12),
  ])!
  const durability = [
    { label: 'Материал корпуса', value: d.material ? 80 : null },
    { label: 'Защита IP', value: d.ip === 'IP68' ? 100 : null },
    { label: 'Запас производительности', value: performance },
    {
      label: 'Гарантия по документам',
      value: warranty === null ? null : scale(warranty, 0, 36),
    },
    {
      label: 'Оставшиеся обновления безопасности',
      value: support === null ? null : scale(support, 0, 72),
    },
    ...[
      'Качество конструкции',
      'Энергоэффективность',
      'Сервисные центры',
      'Ремонтопригодность',
      'Запасные части',
      'Распространённые проблемы',
    ].map((label) => ({ label, value: null })),
  ]
  const reliability = mean(durability.map((x) => x.value))
  const evidence = durability.filter((x) => x.value !== null).length
  const confidence =
    evidence >= 9 ? 'Высокая' : evidence >= 5 ? 'Средняя' : 'Низкая'
  const age = performance === null ? null : 2 + performance * 0.025
  const scores = [
    documentScreen * 0.55 + work * 0.25 + 16,
    documentScreen * 0.5 + work * 0.3 + 14,
    work,
    filmScreen,
    mean([scale(d.hz, 60, 144), documentScreen, cpu]),
    reliability,
    performance,
    d.test?.wifiMethod === 'Notebookcheck Wi-Fi 1.3' && d.test.wifi != null
      ? scale(d.test.wifi, 6, 22)
      : null,
    support === null ? null : scale(support, 0, 72),
  ]
  const weights = weightsOf(s.weights)
  const coverage = scores.reduce<number>(
    (sum, x, i) => sum + (x === null ? 0 : weights[i]),
    0,
  )
  const rated = scores.reduce<number>(
    (sum, x, i) => sum + (x === null ? 0 : x * weights[i]),
    0,
  )
  const score = coverage > 0 ? rated / coverage : null
  return {
    ...d,
    o,
    price,
    total,
    warranty,
    support,
    ppi,
    cpu,
    performance,
    documentScreen,
    filmScreen,
    durability,
    reliability,
    confidence,
    evidence,
    age,
    yearCost: age && total !== null ? total / age : null,
    scores,
    coverage,
    score,
    low: rated,
    high: rated + (1 - coverage) * 100,
    eff: total && score !== null ? score / (total / 1000) : null,
  }
}
export type Result = ReturnType<typeof evaluate>
export const fmt = (n: number | null | undefined, digits = 0) =>
  n == null
    ? '—'
    : new Intl.NumberFormat('ru-RU', {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      }).format(n)
export const money = (n: number | null | undefined) =>
  n == null ? '—' : fmt(n) + ' ₽'
export const fullName = (d: Device) => d.brand + ' ' + d.model
export const findFrontier = <T extends { x: number; y: number }>(points: T[]) =>
  points
    .filter(
      (a) =>
        !points.some(
          (b) => b.x <= a.x && b.y >= a.y && (b.x < a.x || b.y > a.y),
        ),
    )
    .sort((a, b) => a.x - b.x)

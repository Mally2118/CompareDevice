import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  Scatter,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { findFrontier, fmt, fullName, type Result } from './model'
import { useState } from 'react'
const colors = ['#008475', '#687bb2', '#b87945', '#94719d']
const metrics: {
  title: string
  units: string
  series: [string, (r: Result) => number | null | undefined][]
}[] = [
  {
    title: 'Цена и полная стоимость',
    units: '₽',
    series: [
      ['Планшет', (r) => r.price],
      ['Полная стоимость', (r) => r.total],
    ],
  },
  {
    title: 'Производительность процессора',
    units: 'баллы Geekbench 6.7',
    series: [
      ['Одно ядро', (r) => (r.test?.version === '6.7' ? r.test.single : null)],
      ['Все ядра', (r) => (r.test?.version === '6.7' ? r.test.multi : null)],
    ],
  },
  { title: 'Оперативная память', units: 'ГБ', series: [['ОЗУ', (r) => r.ram]] },
  {
    title: 'Накопитель',
    units: 'ГБ',
    series: [['Накопитель', (r) => r.storage]],
  },
  {
    title: 'Качество экрана',
    units: 'баллы',
    series: [
      ['Документы', (r) => r.documentScreen],
      ['Фильмы', (r) => r.filmScreen],
    ],
  },
  {
    title: 'Предполагаемая надёжность',
    units: 'баллы',
    series: [['Индекс', (r) => r.reliability]],
  },
  {
    title: 'Подтверждённая гарантия',
    units: 'мес.',
    series: [['Гарантия', (r) => r.warranty]],
  },
  {
    title: 'Оставшаяся поддержка',
    units: 'мес.',
    series: [['Обновления безопасности', (r) => r.support]],
  },
  {
    title: 'Время полной зарядки',
    units: 'мин.',
    series: [
      ['Независимый тест', (r) => r.test?.charge],
      ['Заявлено производителем', (r) => r.officialCharge],
    ],
  },
  {
    title: 'Время автономной работы',
    units: 'ч',
    series: [
      [
        'Wi-Fi',
        (r) =>
          r.test?.wifiMethod === 'Notebookcheck Wi-Fi 1.3' ? r.test.wifi : null,
      ],
      ['Видео H.264', (r) => r.test?.video],
    ],
  },
  {
    title: 'Работа с Word и Excel',
    units: 'баллы',
    series: [
      ['Word', (r) => r.scores[0]],
      ['Excel', (r) => r.scores[1]],
    ],
  },
  {
    title: 'Эффективность покупки',
    units: 'баллы / 1 000 ₽',
    series: [['Эффективность', (r) => r.eff]],
  },
  {
    title: 'Комфортная эксплуатация',
    units: 'лет, оценка',
    series: [['Срок', (r) => r.age]],
  },
  {
    title: 'Стоимость года эксплуатации',
    units: '₽ / год, оценка',
    series: [['Стоимость', (r) => r.yearCost]],
  },
]
const tooltip = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--ink)',
}
export function PricePlot({
  rows,
  performance = false,
}: {
  rows: Result[]
  performance?: boolean
}) {
  const points = rows.flatMap((r) => {
    const y = performance
      ? r.test?.version === '6.7'
        ? r.test.multi
        : null
      : r.score
    return r.total !== null && y !== null
      ? [{ x: r.total, y, name: fullName(r) + ' ' + r.ram + '/' + r.storage }]
      : []
  })
  const frontier = findFrontier(points)
  if (!points.length)
    return <p className="empty">Нет пар с известной стоимостью и оценкой</p>
  return (
    <div className="plot">
      <ResponsiveContainer>
        <ComposedChart
          data={points}
          margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" />
          <XAxis
            type="number"
            dataKey="x"
            domain={['dataMin - 1500', 'dataMax + 1500']}
            tickFormatter={(x) => fmt(x / 1000, 0) + ' тыс.'}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            domain={performance ? [0, 'dataMax + 500'] : [0, 100]}
            width={performance ? 52 : 34}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
          />
          <Tooltip
            content={({ payload }) => {
              const p = payload?.[0]?.payload
              return p?.name ? (
                <div className="chart-tip">
                  {p.name}
                  <br />
                  {fmt(p.x)} ₽ · {fmt(p.y, 1)} балла
                </div>
              ) : null
            }}
          />
          <Line
            data={frontier}
            dataKey="y"
            name="Граница Парето"
            stroke={colors[0]}
            strokeDasharray="5 4"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Scatter data={points} fill={colors[0]} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
export function Charts({ rows }: { rows: Result[] }) {
  const [mode, setMode] = useState('radar')
  const metric = metrics[Number(mode)]
  const radarLabels = [
    'Word',
    'Excel',
    'Рабочий режим',
    'Фильмы',
    'Интернет',
    'Надёжность',
    'Мощность',
    'Автономность',
    'Поддержка',
  ]
  const radar = radarLabels.map((criterion, i) =>
    Object.fromEntries([
      ['criterion', criterion],
      ...rows.slice(0, 4).map((r) => [r.id, r.scores[i]]),
    ]),
  )
  const seriesData =
    metric &&
    rows.map((r) =>
      Object.fromEntries([
        ['name', r.model + ' ' + r.ram + '/' + r.storage],
        ...metric.series.map(([label, read]) => [label, read(r)]),
      ]),
    )
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <h2>Графики сравнения</h2>
          <p>{rows.length} устройств в выборке</p>
        </div>
        <select
          aria-label="График"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="radar">Радар критериев</option>
          <option value="cpuplot">Цена — производительность</option>
          <option value="scoreplot">Цена — полезность</option>
          {metrics.map((m, i) => (
            <option key={m.title} value={i}>
              {m.title}
            </option>
          ))}
        </select>
      </div>
      {mode.endsWith('plot') ? (
        <PricePlot rows={rows} performance={mode === 'cpuplot'} />
      ) : mode === 'radar' ? (
        rows.length ? (
          <>
            <p>
              До четырёх устройств. Пробелы соответствуют критериям без оценки.
            </p>
            <div className="plot tall">
              <ResponsiveContainer>
                <RadarChart data={radar} outerRadius="62%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis
                    dataKey="criterion"
                    tick={{ fill: 'var(--muted)', fontSize: 10 }}
                  />
                  <PolarRadiusAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: 'var(--muted)' }}
                  />
                  <Legend />
                  <Tooltip
                    contentStyle={tooltip}
                    formatter={(v) => fmt(Number(v), 1)}
                  />
                  {rows.slice(0, 4).map((r, i) => (
                    <Radar
                      key={r.id}
                      name={r.model + ' ' + r.ram + '/' + r.storage}
                      dataKey={r.id}
                      stroke={colors[i]}
                      fill={colors[i]}
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <p className="empty">Нет устройств в выборке</p>
        )
      ) : metric &&
        seriesData &&
        metric.series.some(([, read]) => rows.some((r) => read(r) != null)) ? (
        <div
          className="plot bars"
          style={{ height: Math.max(300, rows.length * 32 + 76) }}
        >
          <ResponsiveContainer>
            <BarChart
              data={seriesData}
              layout="vertical"
              margin={{ right: 20 }}
            >
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" />
              <XAxis
                type="number"
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={143}
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
              />
              <Tooltip
                contentStyle={tooltip}
                formatter={(v) => fmt(Number(v), 1) + ' ' + metric.units}
              />
              <Legend />
              {metric.series.map(([label], i) => (
                <Bar
                  key={label}
                  dataKey={label}
                  fill={colors[i]}
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="empty">
          Нет подтверждённых значений для выбранных устройств
        </p>
      )}
    </section>
  )
}

import { useState } from 'react'
import { Download, Upload, Undo2 } from 'lucide-react'
import {
  catalog,
  criteria,
  defaultWeights,
  extras,
  extraLabels,
  fmt,
  fullName,
  money,
  normalizeSettings,
  weightsOf,
  type Offer,
  type Result,
  type Settings,
} from './model'
export type Change = (update: (s: Settings) => Settings) => void
export function Num({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | null | undefined
  onChange: (n: number | null) => void
}) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        min="0"
        step="1"
        value={value ?? ''}
        placeholder="—"
        onChange={(e) => {
          const n = e.target.valueAsNumber
          onChange(e.target.value && Number.isFinite(n) ? Math.max(0, n) : null)
        }}
      />
    </label>
  )
}
export function Weights({ s, change }: { s: Settings; change: Change }) {
  const weights = weightsOf(s.weights)
  const [status, setStatus] = useState('')
  function save() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'tablet-analytics.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="settings">
      <section className="panel">
        <div className="section-head">
          <h2>Веса критериев</h2>
          <button
            onClick={() => change((v) => ({ ...v, weights: defaultWeights }))}
          >
            <Undo2 /> Сбросить веса
          </button>
        </div>
        <p>
          Ползунки задают относительную важность. Проценты автоматически
          приводятся к 100%.
        </p>
        {criteria.map((label, i) => (
          <label className="weight" key={label}>
            <span>{label}</span>
            <input
              type="range"
              min="0"
              max="100"
              value={s.weights[i]}
              onChange={(e) =>
                change((v) => ({
                  ...v,
                  weights: v.weights.map((x, j) =>
                    i === j ? Number(e.target.value) : x,
                  ),
                }))
              }
            />
            <b>{fmt(weights[i] * 100, 1)}%</b>
          </label>
        ))}
      </section>
      <div className="stack">
        <section className="panel">
          <h2>Бюджет на покупку</h2>
          <p>
            Лимиты применяются к полной стоимости. При заданном лимите модели
            без цены скрываются.
          </p>
          <div className="fields">
            <Num
              label="Желаемый бюджет, ₽"
              value={s.budget}
              onChange={(budget) => change((v) => ({ ...v, budget }))}
            />
            <Num
              label="Максимальная стоимость, ₽"
              value={s.max}
              onChange={(max) => change((v) => ({ ...v, max }))}
            />
          </div>
        </section>
        <section className="panel">
          <h2>Настройки</h2>
          <div className="actions">
            <button onClick={save}>
              <Download /> Экспорт JSON
            </button>
            <label className="button">
              <Upload /> Импорт JSON
              <input
                hidden
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    const next = normalizeSettings(
                      JSON.parse(await file.text()),
                    )
                    change(() => next)
                    setStatus('Настройки загружены')
                  } catch {
                    setStatus('Не удалось прочитать файл настроек')
                  }
                }}
              />
            </label>
          </div>
          <p role="status">{status}</p>
        </section>
        <section className="panel">
          <h2>Исключённые модели</h2>
          {s.excluded.length ? (
            catalog
              .filter((d) => s.excluded.includes(d.id))
              .map((d) => (
                <div className="setting-item" key={d.id}>
                  <span>
                    {fullName(d)} {d.ram}/{d.storage}
                  </span>
                  <button
                    onClick={() =>
                      change((v) => ({
                        ...v,
                        excluded: v.excluded.filter((x) => x !== d.id),
                      }))
                    }
                  >
                    Вернуть
                  </button>
                </div>
              ))
          ) : (
            <p>Все модели участвуют в анализе</p>
          )}
        </section>
      </div>
    </div>
  )
}
export function DeviceSelect({
  label,
  value,
  onChange,
  options = catalog,
  blank = false,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  options?: typeof catalog
  blank?: boolean
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {blank && <option value="">Не выбрано</option>}
        {options.map((d) => (
          <option key={d.id} value={d.id}>
            {fullName(d)} · {d.ram}/{d.storage} ГБ
          </option>
        ))}
      </select>
    </label>
  )
}
export function Offers({
  rows,
  change,
  initial,
}: {
  rows: Result[]
  change: Change
  initial: string
}) {
  const [id, setId] = useState(initial || 'redmi-2-pro-8')
  const r = rows.find((x) => x.id === id) ?? rows[0]
  const update = (patch: Offer) =>
    change((s) => ({
      ...s,
      offers: { ...s.offers, [id]: { ...s.offers[id], ...patch } },
    }))
  const validUrl = /^https?:\/\//i.test(r.o.url ?? '')
  return (
    <div className="settings">
      <section className="panel">
        <h2>Условия покупки</h2>
        <DeviceSelect label="Планшет" value={id} onChange={setId} />
        <div className="fields">
          <Num
            label="Цена планшета, ₽"
            value={r.price}
            onChange={(price) => update({ price })}
          />
          {extras.map((key, i) => (
            <Num
              key={key}
              label={extraLabels[i] + ' · ₽'}
              value={r.o[key]}
              onChange={(n) => update({ [key]: n })}
            />
          ))}
          <Num
            label="Срок гарантии, мес."
            value={r.o.warranty}
            onChange={(warranty) => update({ warranty })}
          />
          <label className="field">
            Тип гарантии
            <select
              value={r.o.type ?? ''}
              onChange={(e) => update({ type: e.target.value })}
            >
              <option value="">Не указан</option>
              <option>Производитель</option>
              <option>Продавец</option>
              <option>Импортёр</option>
            </select>
          </label>
          <label className="field">
            Магазин
            <input
              value={r.o.shop ?? ''}
              onChange={(e) => update({ shop: e.target.value })}
            />
          </label>
          <label className="field">
            Ссылка на товар
            <input
              type="url"
              value={r.o.url ?? ''}
              onChange={(e) => update({ url: e.target.value })}
            />
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={r.o.confirmed ?? false}
            onChange={(e) => update({ confirmed: e.target.checked })}
          />{' '}
          Срок подтверждён документом продавца или производителя
        </label>
        {validUrl && (
          <a href={r.o.url} target="_blank" rel="noreferrer">
            Открыть товар
          </a>
        )}
      </section>
      <section className="panel summary">
        <h2>Полная стоимость</h2>
        <strong>{money(r.total)}</strong>
        <p>
          Сумма цены планшета и указанных расходов. Пустые поля аксессуаров не
          включаются в расчёт.
        </p>
        <p>
          Полезность зависит от критериев, эффективность — от полной стоимости.
        </p>
        <div className="setting-item">
          <span>Эффективность</span>
          <b>{fmt(r.eff, 2)}</b>
        </div>
      </section>
    </div>
  )
}

import { catalog } from './model'
export const blankFilters = {
  brand: '',
  os: '',
  ram: '',
  storage: '',
  inch: '',
  price: '',
}
export type FilterState = typeof blankFilters
const fields = [
  ['brand', 'Бренд', [...new Set(catalog.map((d) => d.brand))]],
  ['os', 'ОС', ['Android', 'iPadOS']],
  ['ram', 'ОЗУ от, ГБ', ['6', '8', '12']],
  ['storage', 'Накопитель от, ГБ', ['128', '256', '512']],
  ['inch', 'Диагональ от, ″', ['11', '12', '13']],
  ['price', 'Стоимость до, ₽', ['26000', '30000', '35000', '40000', '45000']],
] as const
export function Filters({
  value,
  onChange,
}: {
  value: FilterState
  onChange: (value: FilterState) => void
}) {
  return (
    <div className="filters">
      {fields.map(([field, label, opts]) => (
        <select
          value={value[field]}
          aria-label={label}
          key={field}
          onChange={(e) => onChange({ ...value, [field]: e.target.value })}
        >
          <option value="">{label}</option>
          {opts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ))}
      {Object.values(value).some(Boolean) && (
        <button onClick={() => onChange(blankFilters)}>Сбросить</button>
      )}
    </div>
  )
}

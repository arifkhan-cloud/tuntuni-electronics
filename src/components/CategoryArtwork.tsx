import type { Category } from '../types/catalog'

function CategoryMark({ id }: { id: string }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

  switch (id) {
    case 'electronics':
    case 'electronic-solutions':
      return <>
        <rect x="25" y="25" width="50" height="50" rx="8" {...line} />
        <path d="M37 39h26v22H37zM18 37h7m-7 13h7m-7 13h7m50-26h7m-7 13h7m-7 13h7M37 18v7m13-7v7m13-7v7m-26 50v7m13-7v7m13-7v7" {...line} />
        <path d="m51 40-8 12h8l-3 9 10-14h-8l3-7Z" fill="#E31828" />
      </>
    case 'smart-automation':
      return <>
        <circle cx="50" cy="50" r="13" {...line} />
        <circle cx="24" cy="26" r="7" {...line} />
        <circle cx="76" cy="26" r="7" {...line} />
        <circle cx="24" cy="74" r="7" {...line} />
        <circle cx="76" cy="74" r="7" {...line} />
        <path d="m30 31 12 12m16 0 12-12M30 69l12-12m16 0 12 12" {...line} />
        <circle cx="50" cy="50" r="4" fill="#E31828" />
      </>
    case 'custom-solutions':
      return <>
        <path d="M26 32h19a10 10 0 1 1 20 0h9v15a10 10 0 1 0 0 20v1H57a10 10 0 1 0-20 0H26V53a10 10 0 1 0 0-20Z" {...line} />
        <path d="m44 48 6-7 6 7-6 7-6-7Z" fill="#E31828" />
      </>
    case 'bldc-fans':
      return <>
        <circle cx="50" cy="48" r="8" fill="#E31828" />
        <path d="M48 40c-8-19-3-27 4-27 8 0 10 9 3 28 17-11 26-8 26-1 0 8-9 10-29 3 11 17 8 26 1 26-8 0-10-9-3-29-17 11-26 8-26 1 0-8 9-10 29-3Z" {...line} />
        <path d="M50 57v22m-15 6h30l-5 5H40Z" {...line} />
      </>
    case 'lithium-batteries':
      return <>
        <rect x="29" y="26" width="42" height="53" rx="7" {...line} />
        <path d="M42 20h16v6H42z" {...line} />
        <path d="m54 35-13 18h10l-5 15 15-21H50l4-12Z" fill="#E31828" />
        <path d="M38 85h24" {...line} />
      </>
    case 'power-solutions':
      return <>
        <rect x="23" y="30" width="54" height="42" rx="8" {...line} />
        <path d="M36 22h28m-20 0v8m12-8v8m-20 53h32m-16-11v11" {...line} />
        <path d="m54 37-13 16h10l-5 13 15-19H50l4-10Z" fill="#E31828" />
        <circle cx="68" cy="62" r="2.5" fill="#0756C9" />
      </>
    case 'smart-devices':
      return <>
        <path d="M50 68a18 18 0 0 1 0-36m0 36a18 18 0 0 0 0-36M50 22v8m0 40v8M22 50h8m40 0h8M30 30l6 6m28 28 6 6m0-40-6 6m-28 28-6 6" {...line} />
        <circle cx="50" cy="50" r="7" fill="#E31828" />
      </>
    default:
      return <>
        <path d="M50 17v18m0 0 18 10v20L50 76 32 65V45l18-10Zm0 0 18-10M32 45 14 35m54 10 18-10M32 65 14 75m54-10 18 10M50 76v18" {...line} />
        <circle cx="50" cy="50" r="5" fill="#E31828" />
      </>
  }
}

export default function CategoryArtwork({ category }: { category: Category }) {
  return <span className={`category-art category-art-${category.id}`} aria-hidden="true">
    <svg viewBox="0 0 100 100" focusable="false"><CategoryMark id={category.id} /></svg>
  </span>
}

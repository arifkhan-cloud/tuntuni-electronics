import type { Product } from '../types/catalog'

type ArtworkKind = 'acdc-fan' | 'bldc-fan' | 'mini-ups' | 'battery' | 'ldr' | 'pir' | 'sensor-360' | 'pump' | 'backup' | 'light' | 'sensor' | 'plug' | 'switch' | 'component'

function artworkKind(product: Product): ArtworkKind {
  const text = `${product.name} ${product.subcategory} ${product.tags.join(' ')}`.toLowerCase()
  if (/ac.?dc fan/.test(text)) return 'acdc-fan'
  if (/bldc fan/.test(text)) return 'bldc-fan'
  if (/mini ups/.test(text)) return 'mini-ups'
  if (/lithium|battery/.test(text)) return 'battery'
  if (/ldr|day night/.test(text)) return 'ldr'
  if (/motion.*360|360.*motion/.test(text)) return 'sensor-360'
  if (/pir/.test(text)) return 'pir'
  if (/water pump/.test(text)) return 'pump'
  if (/power backup/.test(text)) return 'backup'
  if (/led|light|bulb|lamp/.test(text)) return 'light'
  if (/sensor|motion|door|temperature/.test(text)) return 'sensor'
  if (/plug|adapter|charger|power supply/.test(text)) return 'plug'
  if (/switch|controller|automation|wifi|iot/.test(text)) return 'switch'
  return 'component'
}

export default function ProductArtwork({ product, compact = false }: { product: Product; compact?: boolean }) {
  const kind = artworkKind(product)

  return <div className={`product-artwork artwork-${kind}${compact ? ' artwork-compact' : ''}`} role="img" aria-label={`${product.name} illustration`}>
    <span className="artwork-orbit artwork-orbit-one" />
    <span className="artwork-orbit artwork-orbit-two" />
    <svg viewBox="0 0 400 300" aria-hidden="true" focusable="false">
      <ellipse cx="204" cy="247" rx="93" ry="15" fill="#263238" opacity=".1" />
      {kind === 'acdc-fan' && <>
        <circle cx="200" cy="139" r="96" fill="#fff" stroke="#176F8A" strokeWidth="7" />
        <circle cx="200" cy="139" r="79" fill="#EAF4F7" stroke="#9BBBC5" strokeWidth="3" />
        <g fill="#176F8A">
          <path d="M194 132c-27-49-12-71 3-74 17-3 27 21 9 75Z" />
          <path d="M207 142c49-27 71-12 74 3 3 17-21 27-75 9Z" />
          <path d="M196 146c27 49 12 71-3 74-17 3-27-21-9-75Z" />
          <path d="M193 137c-49 27-71 12-74-3-3-17 21-27 75-9Z" />
        </g>
        <circle cx="200" cy="139" r="17" fill="#E04444" stroke="#fff" strokeWidth="6" />
        <path d="M162 230h76l18 13H144Z" fill="#263238" />
        <path d="M171 230v-8m58 8v-8" stroke="#176F8A" strokeWidth="7" strokeLinecap="round" />
        <path d="M94 139h20m172 0h20M200 25v17m0 194v17" stroke="#E04444" strokeWidth="5" strokeLinecap="round" />
      </>}
      {kind === 'bldc-fan' && <>
        <path d="M200 38v43" stroke="#263238" strokeWidth="10" strokeLinecap="round" />
        <path d="M172 77h56l-8 20h-40Z" fill="#176F8A" />
        <circle cx="200" cy="113" r="21" fill="#E04444" stroke="#fff" strokeWidth="6" />
        <path d="M191 104c-21-41-10-60 2-63 14-4 23 14 15 57 29-34 51-32 58-21 8 13-7 29-48 38 44 8 53 27 45 39-8 13-28 9-58-23 13 43 2 59-12 58-15-1-20-20-4-60-30 32-51 29-57 17-7-13 9-29 50-35-43-10-51-29-42-41 9-11 29-7 51 24Z" fill="#176F8A" stroke="#0E526B" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="200" cy="113" r="12" fill="#fff" />
        <path d="M200 135v72" stroke="#263238" strokeWidth="8" />
        <path d="M157 220h86l16 18H141Z" fill="#263238" />
      </>}
      {kind === 'mini-ups' && <>
        <path d="m124 88 40-20h108l25 16v130l-39 19H124Z" fill="#D9E7EB" stroke="#263238" strokeWidth="5" strokeLinejoin="round" />
        <path d="m164 68 25 17v148l-25-18Z" fill="#B7CCD2" stroke="#263238" strokeWidth="4" />
        <path d="m189 85 108-1v130l-108 19Z" fill="#fff" stroke="#176F8A" strokeWidth="4" />
        <rect x="210" y="106" width="62" height="27" rx="5" fill="#172B36" />
        <circle cx="226" cy="119" r="4" fill="#5AD3A7" /><circle cx="240" cy="119" r="4" fill="#49C7E9" />
        <path d="m242 147-18 25h16l-7 27 24-34h-17l10-18Z" fill="#E04444" />
        <rect x="215" y="203" width="13" height="8" rx="2" fill="#263238" /><rect x="236" y="203" width="13" height="8" rx="2" fill="#263238" /><rect x="257" y="203" width="13" height="8" rx="2" fill="#263238" />
        <path d="M103 115h17m-17 25h17m180 25h18" stroke="#176F8A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="112" cy="191" r="5" fill="#E04444" /><circle cx="130" cy="191" r="5" fill="#176F8A" />
      </>}
      {kind === 'battery' && <>
        <g transform="translate(95 89)">
          <rect x="0" y="20" width="76" height="139" rx="16" fill="#fff" stroke="#263238" strokeWidth="5" />
          <rect x="24" y="5" width="28" height="20" rx="5" fill="#263238" />
          <rect x="12" y="41" width="52" height="65" rx="8" fill="#EAF4F7" />
          <path d="m43 52-17 27h15l-7 19 21-29H41Z" fill="#E04444" />
          <path d="M18 127h40" stroke="#176F8A" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g transform="translate(162 67)">
          <rect x="0" y="20" width="76" height="139" rx="16" fill="#F4F8F9" stroke="#176F8A" strokeWidth="5" />
          <rect x="24" y="5" width="28" height="20" rx="5" fill="#176F8A" />
          <rect x="12" y="41" width="52" height="65" rx="8" fill="#DCEEF2" />
          <path d="m43 52-17 27h15l-7 19 21-29H41Z" fill="#E04444" />
          <path d="M18 127h40" stroke="#263238" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g transform="translate(229 89)">
          <rect x="0" y="20" width="76" height="139" rx="16" fill="#fff" stroke="#263238" strokeWidth="5" />
          <rect x="24" y="5" width="28" height="20" rx="5" fill="#263238" />
          <rect x="12" y="41" width="52" height="65" rx="8" fill="#EAF4F7" />
          <path d="m43 52-17 27h15l-7 19 21-29H41Z" fill="#E04444" />
          <path d="M18 127h40" stroke="#176F8A" strokeWidth="6" strokeLinecap="round" />
        </g>
        <path d="M118 229h171" stroke="#176F8A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="140" cy="229" r="6" fill="#E04444" /><circle cx="267" cy="229" r="6" fill="#E04444" />
      </>}
      {kind === 'ldr' && <>
        <rect x="97" y="73" width="206" height="137" rx="17" fill="#176F8A" stroke="#263238" strokeWidth="5" />
        <path d="M112 92h36v22h-36zm141 80h34v20h-34zm-142 0h31v20h-31zm138-78h31v18h-31Z" fill="#2B91A9" />
        <circle cx="196" cy="138" r="48" fill="#DDE8E9" stroke="#263238" strokeWidth="5" />
        <circle cx="196" cy="138" r="31" fill="#F4F7F2" stroke="#9DAFB0" strokeWidth="4" />
        <path d="M177 138c0-10 8-18 18-18s18 8 18 18-8 18-18 18-18-8-18-18Z" fill="none" stroke="#E04444" strokeWidth="6" />
        <path d="M195 120v-20m0 76v-20m-18-18h-20m76 0h-20" stroke="#E04444" strokeWidth="4" />
        <path d="M80 109h17m-17 34h17m206-34h17m-17 34h17" stroke="#E04444" strokeWidth="5" strokeLinecap="round" />
        <circle cx="80" cy="109" r="5" fill="#E04444" /><circle cx="320" cy="143" r="5" fill="#E04444" />
      </>}
      {(kind === 'sensor' || kind === 'pir') && <>
        <path d="M153 125c0-31 22-53 50-53s50 22 50 53v39c0 25-18 44-42 44h-16c-24 0-42-19-42-44Z" fill="#fff" stroke="#263238" strokeWidth="5" />
        <path d="M174 116c7-15 17-22 29-22s22 7 29 22v20h-58Z" fill="#DDECEF" stroke="#176F8A" strokeWidth="4" />
        <path d="M184 126a19 19 0 0 1 38 0v8h-38Z" fill="#172B36" />
        <circle cx="203" cy="127" r="7" fill="#E04444" />
        <path d="M170 158h66m-37 16h8" stroke="#9BBBC5" strokeWidth="5" strokeLinecap="round" />
        <path d="M145 104c-13 12-20 27-20 45m136-45c13 12 20 27 20 45" fill="none" stroke="#176F8A" strokeWidth="5" strokeLinecap="round" />
        <path d="M116 95 99 78m191 17 17-17M116 173l-17 17m191-17 17 17" stroke="#E04444" strokeWidth="4" strokeLinecap="round" />
      </>}
      {kind === 'sensor-360' && <>
        <ellipse cx="200" cy="153" rx="99" ry="68" fill="#fff" stroke="#263238" strokeWidth="5" />
        <ellipse cx="200" cy="147" rx="73" ry="48" fill="#EAF4F7" stroke="#176F8A" strokeWidth="4" />
        <path d="M158 149c8-24 23-37 42-37s34 13 42 37" fill="#D5E5E9" stroke="#9BBBC5" strokeWidth="3" />
        <path d="M174 153a26 26 0 0 1 52 0v14h-52Z" fill="#172B36" />
        <circle cx="200" cy="153" r="8" fill="#E04444" />
        <path d="M108 153H80m240 0h-28M200 84V60m0 186v-24" stroke="#E04444" strokeWidth="5" strokeLinecap="round" />
        <path d="M126 102 108 84m166 18 18-18m-166 120-18 18m166-18 18 18" stroke="#176F8A" strokeWidth="4" strokeLinecap="round" />
        <circle cx="80" cy="153" r="5" fill="#176F8A" /><circle cx="320" cy="153" r="5" fill="#176F8A" />
      </>}
      {kind === 'pump' && <>
        <path d="M200 54v31m0-31h39m-39 0v-12" fill="none" stroke="#176F8A" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="125" y="91" width="150" height="123" rx="18" fill="#fff" stroke="#263238" strokeWidth="5" />
        <path d="M125 127h-28v50h28m150-50h28v50h-28" fill="#D7E8EC" stroke="#176F8A" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="200" cy="151" r="41" fill="#EAF4F7" stroke="#176F8A" strokeWidth="5" />
        <path d="M204 119c15 21 22 33 22 44a26 26 0 0 1-52 0c0-11 9-26 22-44" fill="#49C7E9" stroke="#176F8A" strokeWidth="4" />
        <path d="M177 222h46m-32 0v14m18-14v14" stroke="#263238" strokeWidth="6" strokeLinecap="round" />
        <circle cx="241" cy="112" r="6" fill="#E04444" /><circle cx="241" cy="112" r="2" fill="#fff" />
      </>}
      {kind === 'backup' && <>
        <path d="m127 87 36-20h105l29 18v134l-38 20H127Z" fill="#fff" stroke="#263238" strokeWidth="5" strokeLinejoin="round" />
        <path d="m163 67 29 18v154l-29-20Z" fill="#B9D2D8" stroke="#263238" strokeWidth="4" />
        <path d="m192 85 105 0v134l-105 20Z" fill="#EAF4F7" stroke="#176F8A" strokeWidth="4" />
        <rect x="212" y="104" width="59" height="34" rx="5" fill="#172B36" />
        <path d="M221 126h11m7 0h8m7 0h8" stroke="#49C7E9" strokeWidth="4" strokeLinecap="round" />
        <path d="m244 149-19 31h17l-7 28 28-38h-19l12-21Z" fill="#E04444" />
        <circle cx="218" cy="199" r="5" fill="#38AD7F" /><circle cx="235" cy="199" r="5" fill="#E04444" />
      </>}
      {kind === 'light' && <>
        <path d="M159 107a45 45 0 1 1 88 12c-5 15-18 21-20 38h-47c-2-17-15-23-20-38-2-4-3-8-3-12Z" fill="#fff" stroke="#176F8A" strokeWidth="5" />
        <path d="M180 164h45m-43 12h41m-36 12h31" stroke="#263238" strokeWidth="5" strokeLinecap="round" />
      </>}
      {kind === 'switch' && <>
        <rect x="145" y="60" width="112" height="174" rx="22" fill="#fff" stroke="#263238" strokeWidth="5" />
        <rect x="166" y="82" width="70" height="122" rx="15" fill="#EAF4F7" stroke="#9BBBC5" strokeWidth="4" />
        <rect x="181" y="106" width="40" height="69" rx="18" fill="#fff" stroke="#176F8A" strokeWidth="4" />
        <circle cx="201" cy="139" r="6" fill="#E04444" />
      </>}
      {(kind === 'plug' || kind === 'component') && <>
        <path d="m140 96 62-35 63 35v95l-63 35-62-35Z" fill="#D9E7EB" stroke="#263238" strokeWidth="5" />
        <path d="m202 61 63 35-63 37-62-37Z" fill="#fff" stroke="#176F8A" strokeWidth="4" />
        <rect x="179" y="95" width="47" height="63" rx="7" fill="#172B36" />
        <path d="m190 109 10-7v18l-10 7zm17 29 9-6v10l-9 5z" fill="#49C7E9" />
        <circle cx="202" cy="133" r="4" fill="#E04444" />
      </>}
    </svg>
    {!compact && <span className="artwork-caption">{product.subcategory || product.category}</span>}
  </div>
}

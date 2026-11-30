import type { Product } from '../types/catalog'

type ArtworkKind = 'switch' | 'light' | 'sensor' | 'plug' | 'component'

function artworkKind(product: Product): ArtworkKind {
  const text = `${product.name} ${product.subcategory} ${product.tags.join(' ')}`.toLowerCase()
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
      <defs>
        <linearGradient id="device-face" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dceae8" />
        </linearGradient>
        <linearGradient id="device-side" x1="0" x2="1">
          <stop offset="0" stopColor="#b8ceca" />
          <stop offset="1" stopColor="#8eaaa8" />
        </linearGradient>
        <radialGradient id="light-glow">
          <stop offset="0" stopColor="#fff8d9" stopOpacity=".95" />
          <stop offset="1" stopColor="#f4d36d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="204" cy="247" rx="93" ry="15" fill="#668c8a" opacity=".14" />
      {kind === 'light' && <>
        <circle cx="203" cy="132" r="95" fill="url(#light-glow)" />
        <path d="M159 107a45 45 0 1 1 88 12c-5 15-18 21-20 38h-47c-2-17-15-23-20-38-2-4-3-8-3-12Z" fill="url(#device-face)" stroke="#aac4bf" strokeWidth="4" />
        <path d="M180 164h45m-43 12h41m-36 12h31" stroke="#799b98" strokeWidth="5" strokeLinecap="round" />
        <path d="M188 200v13c0 8 6 14 14 14s14-6 14-14v-13" fill="#d0dfdc" stroke="#9cb8b3" strokeWidth="4" />
        <path d="M203 38V22m-59 35-11-11m130 11 11-11m-97 5-6-15m58 15 6-15" stroke="#dfbd61" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      </>}
      {kind === 'switch' && <>
        <path d="m151 77 103-19 42 23v137l-104 25-41-24Z" fill="url(#device-side)" opacity=".8" />
        <path d="m151 77 103-19 42 23-104 22Z" fill="#f8fbf8" stroke="#adc4c0" strokeWidth="3" />
        <path d="m151 77 41 26v140l-41-24Z" fill="#cadbd7" stroke="#adc4c0" strokeWidth="3" />
        <path d="m192 103 104-22v137l-104 25Z" fill="url(#device-face)" stroke="#9ebbb6" strokeWidth="3" />
        <rect x="216" y="115" width="57" height="103" rx="17" transform="skewY(-12)" fill="#eaf3f0" stroke="#bfd1cd" strokeWidth="3" />
        <rect x="228" y="134" width="33" height="51" rx="14" transform="skewY(-12)" fill="#fff" stroke="#a9c2bd" strokeWidth="3" />
        <circle cx="245" cy="160" r="5" fill="#57c29e" />
        <path d="m165 92 14 9v8l-14-9zm0 22 14 9v8l-14-9z" fill="#789995" />
        <path d="m209 91 14-3m-14 12 14-3" stroke="#72bda5" strokeWidth="4" strokeLinecap="round" />
      </>}
      {kind === 'sensor' && <>
        <path d="M199 55c-43 0-78 35-78 78s35 78 78 78 78-35 78-78-35-78-78-78Z" fill="#deebe8" opacity=".75" />
        <path d="M153 125c0-31 22-53 50-53s50 22 50 53v39c0 25-18 44-42 44h-16c-24 0-42-19-42-44Z" fill="url(#device-face)" stroke="#a9c2be" strokeWidth="4" />
        <path d="M174 116c7-15 17-22 29-22s22 7 29 22v20h-58Z" fill="#eaf4f1" stroke="#c3d6d1" strokeWidth="3" />
        <path d="M184 126a19 19 0 0 1 38 0v8h-38Z" fill="#234f59" />
        <circle cx="203" cy="127" r="7" fill="#5ed5b0" />
        <path d="M170 158h66" stroke="#c3d4d0" strokeWidth="4" strokeLinecap="round" />
        <path d="M199 174h8" stroke="#62bb9b" strokeWidth="5" strokeLinecap="round" />
        <path d="M145 104c-13 12-20 27-20 45m136-45c13 12 20 27 20 45" fill="none" stroke="#67b7a3" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      </>}
      {kind === 'plug' && <>
        <path d="M156 94c0-15 12-27 27-27h42c15 0 27 12 27 27v25h-96Z" fill="#edf4f2" stroke="#afc7c2" strokeWidth="4" />
        <path d="M178 68V47m52 21V47" stroke="#9aafac" strokeWidth="10" strokeLinecap="round" />
        <rect x="142" y="108" width="124" height="105" rx="23" fill="url(#device-face)" stroke="#a9c1bc" strokeWidth="4" />
        <rect x="163" y="128" width="82" height="59" rx="12" fill="#eaf3f0" stroke="#c3d5d1" strokeWidth="3" />
        <circle cx="204" cy="157" r="13" fill="#fff" stroke="#a8bfbb" strokeWidth="4" />
        <circle cx="204" cy="157" r="5" fill="#52bc97" />
        <path d="M167 201h74" stroke="#d4e0dd" strokeWidth="4" strokeLinecap="round" />
      </>}
      {kind === 'component' && <>
        <path d="m140 96 62-35 63 35v95l-63 35-62-35Z" fill="#dfece8" stroke="#a8c1bc" strokeWidth="4" />
        <path d="m202 61 63 35-63 37-62-37Z" fill="#f9fcfa" stroke="#a8c1bc" strokeWidth="4" />
        <path d="m140 96 62 37v93l-62-35Z" fill="#bcd1cc" stroke="#a8c1bc" strokeWidth="4" />
        <path d="m202 133 63-37v95l-63 35Z" fill="#cbdcd7" stroke="#a8c1bc" strokeWidth="4" />
        <rect x="179" y="95" width="47" height="63" rx="7" fill="#224c56" transform="skewY(-1)" />
        <path d="m190 109 10-7v18l-10 7zm17 29 9-6v10l-9 5z" fill="#63d2ae" />
        <path d="M153 174v15m17-5v15m64-28v15m17-27v14" stroke="#6b948e" strokeWidth="5" strokeLinecap="round" />
      </>}
    </svg>
    {!compact && <span className="artwork-caption">{product.subcategory || product.category}</span>}
  </div>
}

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ChevronDown, ChevronRight, House, Lightbulb, Menu, MessageCircle, PackageSearch, Search, ShoppingCart, Store, X } from 'lucide-react'
import publishedInventory from './data/inventory.json'
import publishedCategories from './data/categories.json'
import businessConfig from './data/businessConfig'
import type { Category, CartLine, Product } from './types/catalog'
import ProductArtwork from './components/ProductArtwork'
import CategoryArtwork from './components/CategoryArtwork'
import {
  CART_KEY, initialCategories, initialInventory, readWorking, writeWorking,
  WORKING_CATEGORIES_KEY, WORKING_INVENTORY_KEY, csvToProducts, downloadFile,
  formatPrice, toCsv, validateProducts,
} from './utils/inventory'
import './App.css'
import './theme.css'

const published = publishedInventory as Product[]
const publishedCategoryData = publishedCategories as Category[]
const blankProduct = (): Product => ({
  id: '', name: '', sku: '', category: '', subcategory: '', description: '', image: '',
  price: null, discountPrice: null, unit: 'piece', stockQuantity: null,
  minimumOrderQuantity: 1, availability: 'quote', features: [], specifications: {},
  warranty: '', tags: [], featured: false, relatedProducts: [], datasheet: null,
})
const money = formatPrice
const slug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const safeWhatsAppNumber = businessConfig.whatsappNumber.replace(/\D/g, '')
const assetUrl = (path: string) => /^(https?:|data:|blob:)/i.test(path)
  ? path
  : `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
const stockLabel = (product: Product) => product.availability === 'discontinued'
  ? 'Discontinued'
  : product.availability === 'unavailable'
    ? 'Unavailable'
  : product.availability === 'out-of-stock' || product.stockQuantity === 0
    ? 'Out of stock'
    : product.stockQuantity === null ? 'Availability on request' : `${product.stockQuantity} in stock`

function App() {
  const [route, setRoute] = useState(window.location.hash.slice(1) || '/')
  const [workingProducts, setWorkingProducts] = useState<Product[]>(() => readWorking(WORKING_INVENTORY_KEY, initialInventory))
  const [workingCategories, setWorkingCategories] = useState<Category[]>(() => readWorking(WORKING_CATEGORIES_KEY, initialCategories))
  const [savedProducts, setSavedProducts] = useState<Product[]>(() => readWorking(WORKING_INVENTORY_KEY, initialInventory))
  const [savedCategories, setSavedCategories] = useState<Category[]>(() => readWorking(WORKING_CATEGORIES_KEY, initialCategories))
  const [cart, setCart] = useState<CartLine[]>(() => readWorking(CART_KEY, []))
  const [query, setQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSubcategory, setFilterSubcategory] = useState('')
  const [filterAvailability, setFilterAvailability] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('featured')
  const [cartNotice, setCartNotice] = useState('')
  const [bookingItems, setBookingItemsState] = useState<Product[] | null>(null)
  const [bookingCartMode, setBookingCartMode] = useState(false)
  const [infoProduct, setInfoProduct] = useState<Product | null>(null)
  const [adminTab, setAdminTab] = useState('Overview')
  const [editor, setEditor] = useState<Product | null>(null)
  const [editorOriginalId, setEditorOriginalId] = useState<string | null>(null)
  const [editorError, setEditorError] = useState('')
  const [categoryDraft, setCategoryDraft] = useState<Category | null>(null)
  const [categoryError, setCategoryError] = useState('')
  const [importPreview, setImportPreview] = useState<{ products: Product[]; errors: string[]; warnings: string[] } | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [sessionImages, setSessionImages] = useState<Record<string, string>>({})
  const [automationSent, setAutomationSent] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null)
  const [searchFocused, setSearchFocused] = useState(false)

  useEffect(() => {
    const update = () => setRoute(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', update)
    window.addEventListener('popstate', update)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  useEffect(() => writeWorking(CART_KEY, cart), [cart])
  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.querySelector<HTMLElement>('.mobile-drawer button')?.focus()
    const handleDrawerKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const drawer = document.querySelector<HTMLElement>('.mobile-drawer')
      if (!drawer) return
      const focusable = drawer.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])')
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', handleDrawerKeys)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleDrawerKeys)
    }
  }, [menuOpen])

  const adminRequested = route.startsWith('/admin')
  const previewRequested = route === '/preview' || route.startsWith('/preview/product/')
  const adminRoute = adminRequested && import.meta.env.DEV
  const previewRoute = previewRequested && import.meta.env.DEV
  const publicProducts = previewRoute ? workingProducts : published
  const publicCategories = previewRoute ? workingCategories : publishedCategoryData
  const productPrefix = previewRoute ? '/preview/product/' : '/product/'
  const productId = route.startsWith(productPrefix) ? decodeURIComponent(route.slice(productPrefix.length)) : ''
  const selectedProduct = publicProducts.find((product) => product.id === productId)
  const cartProducts = cart.flatMap((line) => {
    const product = published.find((item) => item.id === line.productId)
    return product ? [{ product, quantity: line.quantity }] : []
  })
  const cartCount = cart.reduce((total, line) => total + line.quantity, 0)
  const headerMatches = query.trim()
    ? publicProducts.filter((product) => [product.name, product.sku, product.description, product.category, product.subcategory, ...product.tags]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)
    : []
  const localChanges = JSON.stringify(workingProducts) !== JSON.stringify(published)
    || JSON.stringify(workingCategories) !== JSON.stringify(publishedCategoryData)
  const unsaved = JSON.stringify(workingProducts) !== JSON.stringify(savedProducts)
    || JSON.stringify(workingCategories) !== JSON.stringify(savedCategories)

  const catalogProducts = useMemo(() => {
    const search = query.trim().toLowerCase()
    const results = publicProducts.filter((product) => {
      const matchesSearch = !search || [product.name, product.sku, product.description, product.category, product.subcategory, ...product.tags]
        .join(' ').toLowerCase().includes(search)
      const matchesCategory = !filterCategory || product.category === filterCategory
      const matchesSubcategory = !filterSubcategory || product.subcategory === filterSubcategory
      const currentPrice = product.discountPrice ?? product.price
      const matchesPrice = (!minPrice && !maxPrice) || (currentPrice !== null
        && (!minPrice || currentPrice >= Number(minPrice))
        && (!maxPrice || currentPrice <= Number(maxPrice)))
      const matchesAvailability = !filterAvailability
        || (filterAvailability === 'available' && product.availability === 'available' && product.stockQuantity !== 0)
        || (filterAvailability === 'out-of-stock' && (product.availability === 'unavailable' || product.availability === 'out-of-stock' || product.availability === 'discontinued' || product.stockQuantity === 0))
        || (filterAvailability === 'quote' && product.availability === 'quote')
      return matchesSearch && matchesCategory && matchesSubcategory && matchesAvailability && matchesPrice
    })
    return results.sort((a, b) => {
      if (sort === 'price-low') return (a.price ?? Infinity) - (b.price ?? Infinity)
      if (sort === 'price-high') return (b.price ?? -1) - (a.price ?? -1)
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'stock') return (b.stockQuantity ?? -1) - (a.stockQuantity ?? -1)
      return Number(b.featured) - Number(a.featured)
    })
  }, [publicProducts, query, filterCategory, filterSubcategory, filterAvailability, minPrice, maxPrice, sort])

  function navigate(path: string) {
    setMenuOpen(false)
    setSearchFocused(false)
    window.history.pushState(null, '', `#${path}`)
    setRoute(path)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
  function navigateSection(id: string) {
    setMenuOpen(false)
    if (route !== '/') {
      window.history.pushState(null, '', '#/')
      setRoute('/')
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 0)
      return
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }
  function navigateCategory(category: Category, subcategory = '') {
    setFilterCategory(category.name)
    setFilterSubcategory(subcategory)
    setFilterAvailability('')
    setMinPrice('')
    setMaxPrice('')
    setQuery('')
    navigate('/catalog')
  }
  function setWorking(nextProducts: Product[], nextCategories = workingCategories) {
    const ids = new Set<string>()
    const skus = new Set<string>()
    const uniqueProducts = nextProducts.map((product) => {
      let id = product.id
      let sku = product.sku
      let index = 2
      while (ids.has(id)) { id = `${product.id}-${index}`; index += 1 }
      index = 2
      while (skus.has(sku.toLowerCase())) { sku = `${product.sku}-${index}`; index += 1 }
      ids.add(id)
      skus.add(sku.toLowerCase())
      return id === product.id && sku === product.sku ? product : { ...product, id, sku }
    })
    setWorkingProducts(uniqueProducts)
    setWorkingCategories(nextCategories)
  }
  function saveWorking() {
    writeWorking(WORKING_INVENTORY_KEY, workingProducts)
    writeWorking(WORKING_CATEGORIES_KEY, workingCategories)
    setSavedProducts(workingProducts)
    setSavedCategories(workingCategories)
    setImportMessage('Working inventory saved in this browser.')
  }
  function resetWorking() {
    if (!window.confirm('Reset your local working inventory and categories to the published files?')) return
    setWorkingProducts(published)
    setWorkingCategories(publishedCategoryData)
    setSavedProducts(published)
    setSavedCategories(publishedCategoryData)
    localStorage.removeItem(WORKING_INVENTORY_KEY)
    localStorage.removeItem(WORKING_CATEGORIES_KEY)
    setImportMessage('Working inventory reset to published files.')
  }
  function addToCart(product: Product, quantity = product.minimumOrderQuantity) {
    if (product.availability === 'unavailable' || product.availability === 'out-of-stock' || product.availability === 'discontinued' || product.stockQuantity === 0) {
      setCartNotice('This product is not currently available to add.')
      return
    }
    const safeQuantity = Math.max(product.minimumOrderQuantity, quantity)
    const existing = cart.find((line) => line.productId === product.id)
    const nextQuantity = (existing?.quantity ?? 0) + safeQuantity
    if (product.stockQuantity !== null && nextQuantity > product.stockQuantity) {
      setCartNotice(`Only ${product.stockQuantity} unit(s) are currently listed as available.`)
      return
    }
    setCart(existing
      ? cart.map((line) => line.productId === product.id ? { ...line, quantity: nextQuantity } : line)
      : [...cart, { productId: product.id, quantity: safeQuantity }])
    setCartNotice(`${product.name} added to your cart.`)
    window.setTimeout(() => setCartNotice(''), 3500)
  }
  function updateCartQuantity(product: Product, quantity: number) {
    if (quantity <= 0) {
      setCart(cart.filter((line) => line.productId !== product.id))
      return
    }
    if (quantity < product.minimumOrderQuantity) {
      setCartNotice(`Minimum order quantity for ${product.name} is ${product.minimumOrderQuantity}.`)
      return
    }
    if (product.stockQuantity !== null && quantity > product.stockQuantity) {
      setCartNotice(`Only ${product.stockQuantity} unit(s) are currently listed as available.`)
      return
    }
    setCart(cart.map((line) => line.productId === product.id ? { ...line, quantity } : line))
  }
  function openWhatsApp(message: string) {
    if (!safeWhatsAppNumber) return false
    window.open(`https://wa.me/${safeWhatsAppNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
    return true
  }
  function openBooking(products: Product[], fromCart = false) {
    setBookingCartMode(fromCart)
    setBookingItems(products)
  }
  function setBookingItems(products: Product[] | null) {
    if (!products) setBookingCartMode(false)
    setBookingItemsState(products)
  }
  function productCard(product: Product, compact = false) {
    const unavailable = product.availability === 'unavailable' || product.availability === 'out-of-stock' || product.availability === 'discontinued' || product.stockQuantity === 0
    return <article className={`product-card${compact ? ' compact' : ''}`} key={product.id}>
      <button className="product-image" onClick={() => navigate(`${previewRoute ? '/preview/product/' : '/product/'}${encodeURIComponent(product.id)}`)} aria-label={`View ${product.name}`}>
        {product.image || sessionImages[product.id]
          ? <img src={sessionImages[product.id] || assetUrl(product.image)} alt={product.name} loading="lazy" />
          : <ProductArtwork product={product} />}
        {(product.sample || product.featured) && <span className={`badge ${product.sample ? 'badge-sample' : 'badge-featured'}`}>{product.sample ? 'Sample price' : 'Featured'}</span>}
      </button>
      <div className="product-content">
        <div className="product-kicker"><span>{product.category}</span><span>{product.sku}</span></div>
        <h3><button className="text-link product-title" onClick={() => navigate(`${previewRoute ? '/preview/product/' : '/product/'}${encodeURIComponent(product.id)}`)}>{product.name}</button></h3>
        <p className="product-description">{product.description || 'Product details available on request.'}</p>
        <div className="price-line">
          <strong>{product.discountPrice !== null ? money(product.discountPrice) : money(product.price)}</strong>
          {product.discountPrice !== null && product.price !== null && <del>{money(product.price)}</del>}
        </div>
        <div className="stock-line"><span className={`stock-dot ${unavailable ? 'off' : product.stockQuantity !== null && product.stockQuantity < 6 ? 'low' : ''}`} />{stockLabel(product)} <span>· MOQ {product.minimumOrderQuantity} {product.unit || 'piece'}{product.minimumOrderQuantity > 1 ? 's' : ''}</span></div>
        <div className="product-actions">
          <button className="button button-outline button-small" onClick={() => navigate(`${previewRoute ? '/preview/product/' : '/product/'}${encodeURIComponent(product.id)}`)}>Details</button>
          <button className="button button-primary button-small" disabled={unavailable} onClick={() => addToCart(product)}>Add to Cart</button>
          <button className="button button-outline button-small" disabled={unavailable} onClick={() => openBooking([product])}>Book</button>
        </div>
      </div>
    </article>
  }
  function productGrid(products: Product[], compact = false) {
    return products.length ? <div className={`product-grid${compact ? ' product-grid-compact' : ''}`}>{products.map((product) => productCard(product, compact))}</div>
      : <div className="empty-state"><span className="empty-icon">⌕</span><h3>No matching products</h3><p>Try another search or clear your filters.</p></div>
  }

  function header() {
    const categoryMatches = query.trim()
      ? publicCategories.flatMap((category) => [
        ...(category.name.toLowerCase().includes(query.trim().toLowerCase()) ? [{ category, subcategory: '' }] : []),
        ...category.subcategories.filter((subcategory) => subcategory.toLowerCase().includes(query.trim().toLowerCase()))
          .map((subcategory) => ({ category, subcategory })),
      ]).slice(0, 3)
      : []
    const searchMatches = searchFocused && query.trim().length > 0
    return <header className="site-header">
      <div className="header-inner">
        <div className="header-top-row">
          <button className="brand" onClick={() => navigate('/')} aria-label="Swift Pick home">
            <img className="brand-logo" src={`${import.meta.env.BASE_URL}swift-pick-logo-v9.svg`} alt="Swift Pick — pick with confidence" />
          </button>
          <form className="header-search" role="search" onSubmit={(event) => { event.preventDefault(); setFilterCategory(''); setFilterSubcategory(''); setFilterAvailability(''); setMinPrice(''); setMaxPrice(''); setSearchFocused(false); navigate('/catalog') }}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search products"
              aria-autocomplete="list"
              aria-expanded={searchMatches}
              placeholder="Search products, categories or SKU"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)}
            />
            {query && <button className="search-clear" type="button" aria-label="Clear search" onMouseDown={(event) => event.preventDefault()} onClick={() => setQuery('')}><X size={16} /></button>}
            <button type="submit" className="search-submit">Search</button>
            {searchMatches && <div className="search-suggestions" role="listbox" aria-label="Search suggestions">
              {headerMatches.map((product) => <button key={product.id} type="button" role="option" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSearchFocused(false); navigate(`${previewRoute ? '/preview/product/' : '/product/'}${encodeURIComponent(product.id)}`) }}>
                <PackageSearch size={17} /><span><b>{product.name}</b><small>{product.sku} · {product.category}</small></span><ChevronRight size={16} />
              </button>)}
              {categoryMatches.map(({ category, subcategory }) => <button key={`${category.id}-${subcategory}`} type="button" role="option" onMouseDown={(event) => event.preventDefault()} onClick={() => navigateCategory(category, subcategory)}>
                <Store size={17} /><span><b>{subcategory || category.name}</b><small>{subcategory ? category.name : `${category.subcategories.length} product types`}</small></span><ChevronRight size={16} />
              </button>)}
              {headerMatches.length === 0 && categoryMatches.length === 0 && <p className="search-no-results">No matches yet. Try another product name or keyword.</p>}
              <button type="submit" className="search-all" role="option" onMouseDown={(event) => event.preventDefault()}>View catalog results for “{query}” <ChevronRight size={15} /></button>
            </div>}
          </form>
          <div className="header-actions">
            <button className="header-cart" onClick={() => navigate('/cart')} aria-label={`Shopping cart, ${cartCount} items`}><ShoppingCart size={21} /><span className="cart-count">{cartCount}</span></button>
            <a className="button button-whatsapp button-small header-whatsapp" href={safeWhatsAppNumber ? `https://wa.me/${safeWhatsAppNumber}` : undefined} onClick={(event) => { if (!safeWhatsAppNumber) event.preventDefault() }} target="_blank" rel="noreferrer">WhatsApp</a>
            <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation menu" aria-expanded={menuOpen}><Menu size={23} /></button>
          </div>
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <a className={route === '/' ? 'active' : ''} href="#/" onClick={(event) => { event.preventDefault(); navigate('/') }}>Home</a>
          <a className={route === '/catalog' && !filterCategory ? 'active' : ''} href="#/catalog" onClick={(event) => { event.preventDefault(); setFilterCategory(''); setFilterSubcategory(''); setFilterAvailability(''); setMinPrice(''); setMaxPrice(''); setQuery(''); navigate('/catalog') }}>Shop all products</a>
          <a href="#about" onClick={(event) => { event.preventDefault(); navigateSection('about') }}>About</a>
          <a href="#contact" onClick={(event) => { event.preventDefault(); navigateSection('contact') }}>Contact</a>
        </nav>
      </div>
      {menuOpen && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMenuOpen(false) }}>
        <aside className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="drawer-heading"><img src={`${import.meta.env.BASE_URL}swift-pick-logo-inverse-v9.svg`} alt="Swift Pick — pick with confidence" /><button onClick={() => setMenuOpen(false)} aria-label="Close navigation menu"><X size={22} /></button></div>
          <nav className="drawer-links" aria-label="Mobile navigation">
            <button className={route === '/' ? 'active' : ''} onClick={() => navigate('/')}><House size={18} />Home</button>
            <button className={route === '/catalog' ? 'active' : ''} onClick={() => navigate('/catalog')}><Store size={18} />Shop all products</button>
            {publicCategories.map((category) => <section key={category.id} className="drawer-group">
              <button className={filterCategory === category.name ? 'active' : ''} aria-expanded={expandedMenu === category.id} onClick={() => setExpandedMenu(expandedMenu === category.id ? null : category.id)}>
                {category.id === 'smart-devices' ? <Lightbulb size={18} /> : <PackageSearch size={18} />}
                {category.name}{expandedMenu === category.id ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
              </button>
              {expandedMenu === category.id && <div className="drawer-submenu">
                <button onClick={() => navigateCategory(category)}>All {category.name}</button>
                {category.subcategories.map((subcategory) => <button key={subcategory} className={filterCategory === category.name && filterSubcategory === subcategory ? 'active' : ''} onClick={() => navigateCategory(category, subcategory)}>{subcategory}</button>)}
              </div>}
            </section>)}
            <button onClick={() => navigateSection('about')}><House size={18} />About Swift Pick</button>
            <button onClick={() => navigateSection('contact')}><MessageCircle size={18} />Contact details</button>
          </nav>
          <button className="button button-primary drawer-contact" disabled={!safeWhatsAppNumber} onClick={() => { setMenuOpen(false); openWhatsApp(`Hello ${businessConfig.name}, I would like to know more about your products.`) }}><MessageCircle size={18} />Contact us</button>
          <p className="drawer-note">Direct support from Swift Pick</p>
        </aside>
      </div>}
    </header>
  }
  function footer() {
    const socials = Object.entries(businessConfig.socialLinks).filter(([, url]) => Boolean(url))
    return <footer className="site-footer"><div className="footer-main">
      <div className="footer-brand"><img className="footer-logo" src={`${import.meta.env.BASE_URL}swift-pick-logo-v9.svg`} alt="Swift Pick — pick with confidence" /><b className="footer-tagline">{businessConfig.qualityNote}</b><p>Led by {businessConfig.founderName}, {businessConfig.founderRole.toLowerCase()}. Browse our product categories and contact us for details.</p><button className="button button-primary footer-whatsapp" disabled={!safeWhatsAppNumber} onClick={() => openWhatsApp(`Hello ${businessConfig.name}, I would like to know more about your products.`)}><MessageCircle size={18} />Chat with us on WhatsApp</button></div>
      <div className="footer-links"><h4>Quick links</h4><button onClick={() => { setFilterCategory(''); setFilterSubcategory(''); setFilterAvailability(''); setMinPrice(''); setMaxPrice(''); setQuery(''); navigate('/catalog') }}>All Products <ChevronRight size={16} /></button><button onClick={() => navigateSection('about')}>About Swift Pick <ChevronRight size={16} /></button><button onClick={() => navigateSection('contact')}>Contact <ChevronRight size={16} /></button><button onClick={() => navigate('/automation')}>Product enquiry <ChevronRight size={16} /></button></div>
      <div className="footer-contact" id="contact"><h4>Contact</h4><a href={`tel:${businessConfig.phone.replace(/\s/g, '')}`}><span className="contact-label">Phone</span><span className="contact-value">{businessConfig.phone}</span></a>{businessConfig.email && <a href={`mailto:${businessConfig.email}`}><span className="contact-label">Email</span><span className="contact-value">{businessConfig.email}</span></a>}{safeWhatsAppNumber && <a href={`https://wa.me/${safeWhatsAppNumber}?text=${encodeURIComponent(`Hello ${businessConfig.name}, I have an enquiry.`)}`} target="_blank" rel="noreferrer"><span className="contact-label">WhatsApp</span><span className="contact-value">{businessConfig.phone}</span></a>}{businessConfig.website && <a href={businessConfig.website}><span className="contact-label">Website</span><span className="contact-value">www.swiftpick.co.in</span></a>}{businessConfig.address && <p><span className="contact-label">Address</span><span className="contact-value">{businessConfig.address}</span></p>}{socials.length > 0 && <div className="footer-socials" aria-label="Social media">{socials.map(([network, url]) => <a key={network} href={url} target="_blank" rel="noopener noreferrer" aria-label={network}>{network.slice(0, 1).toUpperCase()}</a>)}</div>}</div>
    </div><div className="footer-bottom"><span>© {new Date().getFullYear()} Swift Pick. T&amp;C: Product information is subject to confirmation.</span><span>Designed and developed by <a className="footer-credit" href="https://arifkhan-cloud.github.io/rif-portfolio/" target="_blank" rel="noreferrer">@rif</a></span></div></footer>
  }
  function mobileBottomNav() {
    const shopActive = route === '/catalog' || route.startsWith('/product/')
    const powerCategory = publicCategories.find((category) => category.id === 'power-solutions')
    const powerActive = route === '/catalog' && filterCategory === powerCategory?.name
    return <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
      <button className={route === '/' ? 'active' : ''} onClick={() => navigate('/')} aria-current={route === '/' ? 'page' : undefined}><House size={20} /><span>Home</span></button>
      <button className={shopActive && !powerActive ? 'active' : ''} onClick={() => { setFilterCategory(''); setFilterSubcategory(''); setFilterAvailability(''); setMinPrice(''); setMaxPrice(''); setQuery(''); navigate('/catalog') }} aria-current={shopActive && !powerActive ? 'page' : undefined}><Store size={20} /><span>Shop</span></button>
      <button className={powerActive ? 'active' : ''} onClick={() => { if (powerCategory) navigateCategory(powerCategory); else navigate('/catalog') }} aria-current={powerActive ? 'page' : undefined}><Lightbulb size={20} /><span>Power</span></button>
      <button className={route === '/cart' ? 'active' : ''} onClick={() => navigate('/cart')} aria-current={route === '/cart' ? 'page' : undefined}><span className="bottom-cart-icon"><ShoppingCart size={20} />{cartCount > 0 && <i>{cartCount > 99 ? '99+' : cartCount}</i>}</span><span>Cart</span></button>
      <button className={route === '/automation' ? 'active' : ''} onClick={() => navigate('/automation')} aria-current={route === '/automation' ? 'page' : undefined}><MessageCircle size={20} /><span>Enquire</span></button>
    </nav>
  }
  function homePage() {
    const markedFeatured = publicProducts.filter((product) => product.featured)
    const featured = (markedFeatured.length ? markedFeatured : publicProducts).slice(0, 3)
    return <>
      <section className="hero-section"><div className="hero-inner">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" />ELECTRONICS & SMART AUTOMATION</div>
          <h1>Smart electronics.<br /><span>Reliable solutions.</span></h1>
          <p>Explore electronics, smart automation products and practical solutions for your home, business and projects.</p>
          <div className="hero-actions"><button className="button button-primary" onClick={() => navigate('/catalog')}>Explore products <span>↗</span></button><button className="button button-outline" onClick={() => { setFilterCategory('Smart Devices'); navigate('/catalog') }}>Explore smart automation</button></div>
          <div className="hero-proof"><span><i>✓</i> QUALITY PRODUCTS</span><span><i>✓</i> TRUSTED SERVICE</span></div>
        </div>
        <div className="hero-visual"><div className="hero-grid" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-device"><div className="device-top"><span /><span /><span /></div><div className="device-screen"><div className="screen-line" /><div className="screen-core"><span>↯</span></div><div className="screen-caption">SWIFT PICK</div><div className="screen-bars"><i /><i /><i /><i /><i /></div></div><div className="device-label">SWIFT <b>·</b> PICK</div></div><div className="floating-chip chip-one"><span className="chip-icon">⌁</span><span><b>Quality products</b><small>Selected essentials</small></span></div><div className="floating-chip chip-two"><span className="chip-icon green">◉</span><span><b>Trusted service</b><small>Here to help</small></span></div><div className="visual-caption">pick with confidence <span>—</span></div></div>
      </div><div className="hero-bottom"><span>Explore practical technology</span><span className="scroll-mark">↓</span><span>Browse our catalog</span></div></section>
      <section className="trust-strip"><div><span className="trust-symbol">◇</span><span><b>Quality products</b><small>Carefully selected essentials</small></span></div><div><span className="trust-symbol">⌘</span><span><b>Trusted service</b><small>Direct product support</small></span></div><div><span className="trust-symbol">₹</span><span><b>Request pricing</b><small>Ask us for current prices</small></span></div><div><span className="trust-symbol">↗</span><span><b>Product guidance</b><small>Get help choosing</small></span></div></section>
      <section className="section-wrap about-section" id="about"><div className="section-heading"><div><div className="eyebrow">ABOUT SWIFT PICK</div><h2>Quality products. Trusted service.</h2></div></div><div className="about-copy"><p>Swift Pick makes it easy to browse fans, batteries, power solutions, smart devices and electronic solutions. Contact us to confirm product details, pricing and availability before booking.</p><p><strong>{businessConfig.founderName}</strong><span> · {businessConfig.founderRole}</span></p></div></section>
      <section className="section-wrap category-section"><div className="section-heading"><div><div className="eyebrow">FIND WHAT YOU NEED</div><h2>Explore by category</h2></div><button className="text-link" onClick={() => navigate('/catalog')}>View all products <span>↗</span></button></div><div className="category-grid">{publicCategories.map((category, index) => <button className={`category-tile category-tile-${index}`} key={category.id} onClick={() => { setFilterCategory(category.name); setFilterSubcategory(''); navigate('/catalog') }}><span className="category-number">0{index + 1}</span><CategoryArtwork category={category} /><span className="category-name">{category.name}</span><span className="category-meta">{category.subcategories.length} product types <span>↗</span></span></button>)}</div></section>
      <section className="section-wrap featured-section"><div className="section-heading"><div><div className="eyebrow">HANDPICKED FOR YOU</div><h2>Featured products</h2><p>A few useful places to start exploring.</p></div><button className="button button-outline" onClick={() => navigate('/catalog')}>Browse full catalog <span>↗</span></button></div>{productGrid(featured, true)}</section>
      <div className="home-cta-grid">
        <section className="automation-cta product-cta">
          <div className="automation-cta-copy">
            <div className="eyebrow">QUALITY PRODUCTS. TRUSTED SERVICE.</div>
            <h2>Find the right<br />product for you.</h2>
            <p>Explore Swift Pick categories, then contact us to discuss product details, current pricing and availability.</p>
            <button className="button button-primary" onClick={() => navigate('/catalog')}>Browse product catalog <span>↗</span></button>
          </div>
          <div className="category-pills-art" aria-hidden="true">
            <span>POWER</span><span>SMART DEVICES</span><span>FANS</span>
            <i /><i /><i />
          </div>
        </section>
        <section className="automation-cta project-cta">
          <div className="automation-pattern" />
          <div className="automation-cta-copy">
            <div className="eyebrow light">HAVE A PROJECT IN MIND?</div>
            <h2>Make your space<br />work smarter.</h2>
            <p>From a single smart switch to a complete automation idea, tell us what you have in mind. We’ll help you explore a practical next step.</p>
            <button className="button button-light" onClick={() => navigate('/automation')}>Build an automation solution <span>↗</span></button>
          </div>
          <div className="automation-diagram" aria-hidden="true"><span className="diagram-center">SP</span><span className="diagram-node node-a">POWER</span><span className="diagram-node node-b">SENSORS</span><span className="diagram-node node-c">FANS</span><i className="diagram-line line-a" /><i className="diagram-line line-b" /><i className="diagram-line line-c" /></div>
        </section>
      </div>
      <section className="contact-band"><div><span className="contact-icon">↗</span><span><b>Need help choosing?</b><small>Tell us what you’re looking for and we’ll point you in the right direction.</small><small><a href={`tel:${businessConfig.phone.replace(/\s/g, '')}`}>{businessConfig.phone}</a> · <a href={`mailto:${businessConfig.email}`}>{businessConfig.email}</a></small></span></div><button className="button button-primary" disabled={!safeWhatsAppNumber} onClick={() => openWhatsApp(`Hello ${businessConfig.name}, I would like help choosing a product.`)}>Chat with us on WhatsApp <span>↗</span></button></section>
    </>
  }
  function catalogPage() {
    const chosenCategory = publicCategories.find((category) => category.name === filterCategory)
    return <main className="page-main">
      <div className="page-heading"><div><div className="eyebrow">SWIFT PICK / CATALOG</div><h1>Explore the catalog</h1><p>Browse fans, batteries, power solutions, smart devices and electronic solutions.</p></div><span className="result-count">{catalogProducts.length} {catalogProducts.length === 1 ? 'product' : 'products'}</span></div>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <div className="filter-heading"><b>Filter products</b><button className="text-link" onClick={() => { setQuery(''); setFilterCategory(''); setFilterSubcategory(''); setFilterAvailability(''); setMinPrice(''); setMaxPrice(''); setSort('featured') }}>Reset</button></div>
          <label className="field-label">Search<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, SKU, keyword…" /></label>
          <label className="field-label">Category<select value={filterCategory} onChange={(event) => { setFilterCategory(event.target.value); setFilterSubcategory('') }}><option value="">All categories</option>{publicCategories.filter((item) => item.id !== 'custom-solutions').map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
          {chosenCategory && <label className="field-label">Product type<select value={filterSubcategory} onChange={(event) => setFilterSubcategory(event.target.value)}><option value="">All product types</option>{chosenCategory.subcategories.map((item) => <option key={item}>{item}</option>)}</select></label>}
          <div className="price-filter"><span>Price range (₹)</span><div><input aria-label="Minimum price" type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /><input aria-label="Maximum price" type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></div></div>
          <label className="field-label">Availability<select value={filterAvailability} onChange={(event) => setFilterAvailability(event.target.value)}><option value="">Any availability</option><option value="available">Available</option><option value="out-of-stock">Out of stock</option><option value="quote">Request a quote</option></select></label>
          <div className="filter-note"><span>i</span><p>Prices marked “Sample price” are illustrative only. Confirm all prices and availability with Swift Pick before booking.</p></div>
        </aside>
        <div className="catalog-results"><div className="catalog-toolbar"><span>{filterCategory || 'All products'}{filterSubcategory && ` / ${filterSubcategory}`}</span><label>Sort by <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="name">Name</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="stock">Stock quantity</option></select></label></div>{productGrid(catalogProducts)}</div>
      </div>
    </main>
  }
  function productPage(product: Product) {
    const related = publicProducts.filter((item) => product.relatedProducts.includes(item.id) || (item.category === product.category && item.id !== product.id)).slice(0, 3)
    const out = product.availability === 'unavailable' || product.availability === 'out-of-stock' || product.availability === 'discontinued' || product.stockQuantity === 0
    return <main className="page-main detail-page"><button className="back-link" onClick={() => navigate(previewRoute ? '/preview' : '/catalog')}>← Back to catalog</button><div className="detail-layout"><div className="detail-image">{sessionImages[product.id] || product.image ? <img src={sessionImages[product.id] || assetUrl(product.image)} alt={product.name} /> : <ProductArtwork product={product} />}{(product.sample || product.featured) && <span className={`badge ${product.sample ? 'badge-sample' : 'badge-featured'}`}>{product.sample ? 'Sample price' : 'Featured'}</span>}</div><div className="detail-copy"><div className="eyebrow">{product.category}{product.subcategory ? ` / ${product.subcategory}` : ''}</div><h1>{product.name}</h1><div className="detail-sku">SKU <b>{product.sku}</b></div><p className="detail-description">{product.description}</p><div className="detail-price">{product.discountPrice !== null ? <><strong>{money(product.discountPrice)}</strong>{product.price !== null && <del>{money(product.price)}</del>}</> : <strong>{money(product.price)}</strong>}</div><div className="detail-stock"><span className={`stock-dot ${out ? 'off' : ''}`} />{stockLabel(product)} <span>· Minimum order: {product.minimumOrderQuantity} {product.unit}</span></div><div className="detail-actions"><button className="button button-primary" disabled={out} onClick={() => product.price === null || product.availability === 'quote' ? setBookingItems([product]) : addToCart(product)}>Add to Cart</button><button className="button button-outline" disabled={out} onClick={() => setBookingItems([product])}>Book Product</button><button className="button button-quiet" onClick={() => setInfoProduct(product)}>Ask a question</button></div>{(product.features.length > 0 || Object.keys(product.specifications).length > 0 || product.warranty || product.deliveryInformation) && <div className="detail-facts"><h3>Product information</h3>{product.features.length > 0 && <div className="fact-block"><h4>Features</h4><ul>{product.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></div>}{Object.keys(product.specifications).length > 0 && <div className="fact-block"><h4>Specifications</h4><dl>{Object.entries(product.specifications).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></div>}{product.warranty && <p><b>Warranty:</b> {product.warranty}</p>}{product.deliveryInformation && <p><b>Delivery:</b> {product.deliveryInformation}</p>}{product.datasheet && <a className="datasheet-link" href={assetUrl(product.datasheet)} target="_blank" rel="noreferrer">Download datasheet ↗</a>}</div>}</div></div>{related.length > 0 && <section className="related-section"><div className="section-heading"><div><div className="eyebrow">KEEP EXPLORING</div><h2>Related products</h2></div><button className="text-link" onClick={() => navigate(previewRoute ? '/preview' : '/catalog')}>View catalog ↗</button></div>{productGrid(related, true)}</section>}</main>
  }
  function cartPage() {
    const total = cartProducts.reduce((sum, item) => sum + (item.product.discountPrice ?? item.product.price ?? 0) * item.quantity, 0)
    const estimated = cartProducts.every((item) => (item.product.discountPrice ?? item.product.price) !== null)
    return <main className="page-main">
      <div className="page-heading"><div><div className="eyebrow">YOUR SELECTION</div><h1>Shopping cart</h1><p>Your cart is saved on this device. No order is placed until you contact us.</p></div></div>
      {cartProducts.length === 0
        ? <div className="empty-cart"><div className="empty-icon">▱</div><h2>Your cart is ready for something useful</h2><p>Browse the catalog and add products to start a booking request.</p><button className="button button-primary" onClick={() => navigate('/catalog')}>Explore products ↗</button></div>
        : <div className="cart-layout">
          <div className="cart-list">{cartProducts.map(({ product, quantity }) => <article className="cart-row" key={product.id}>
            <div className="cart-thumb">{sessionImages[product.id] || product.image ? <img src={sessionImages[product.id] || assetUrl(product.image)} alt="" /> : <ProductArtwork product={product} compact />}</div>
            <div className="cart-product"><span>{product.category} · {product.sku}</span><h3>{product.name}</h3><small>{money(product.discountPrice ?? product.price)} / {product.unit}</small></div>
            <div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => updateCartQuantity(product, quantity - 1)}>−</button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => updateCartQuantity(product, quantity + 1)}>+</button></div>
            <b className="cart-line-price">{product.price === null ? 'Quote' : money((product.discountPrice ?? product.price) * quantity)}</b>
            <button className="remove-button" onClick={() => updateCartQuantity(product, 0)} aria-label={`Remove ${product.name}`}>×</button>
          </article>)}<button className="text-link clear-cart" onClick={() => { if (window.confirm('Remove all products from your cart?')) setCart([]) }}>Clear cart</button></div>
          <aside className="cart-summary"><div className="eyebrow">BOOKING SUMMARY</div><h2>Estimated total</h2><strong>{estimated ? money(total) : 'Request a Quote'}</strong><p>This is an estimate only. Availability, final pricing and your booking will be confirmed by the business.</p><button className="button button-primary button-wide" onClick={() => openBooking(cartProducts.map((item) => item.product), true)}>Continue to booking request</button><button className="button button-outline button-wide" onClick={() => navigate('/catalog')}>Continue browsing</button></aside>
        </div>}
    </main>
  }
  function automationPage() {
    function submit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const message = `Hello ${businessConfig.name},\n\nI would like to discuss a custom automation solution.\n\nCustomer Name: ${data.get('name')}\nPhone: ${data.get('phone')}\nEmail: ${data.get('email') || 'Not provided'}\nCompany or Home: ${data.get('company') || 'Not provided'}\nAutomation Type: ${data.get('type')}\nEnvironment: ${data.get('environment')}\n\nRequirement:\n${data.get('description')}\n\nEstimated Budget: ${data.get('budget') || 'Not specified'}\nPreferred Contact Time: ${data.get('contactTime') || 'Not specified'}\nAdditional Notes:\n${data.get('notes') || 'None'}\n\nPlease contact me to discuss the solution.`
      if (openWhatsApp(message)) setAutomationSent(true)
    }
    return <main className="page-main form-page"><div className="form-page-intro"><div className="eyebrow">CUSTOM SOLUTIONS</div><h1>Let’s make your space work smarter.</h1><p>Tell us what you would like to automate. We’ll start a WhatsApp conversation to understand your needs and explore practical options.</p><div className="form-perks"><span>01 <b>Share your idea</b></span><span>02 <b>Discuss possibilities</b></span><span>03 <b>Plan a practical solution</b></span></div></div><form className="form-card" onSubmit={submit}><div className="form-card-heading"><span className="form-step">ENQUIRY FORM</span><h2>Tell us about your project</h2><p>Fields marked * are required. No information is stored or submitted until you send the WhatsApp message.</p></div><div className="form-grid"><label className="field-label">Your name *<input name="name" required autoComplete="name" /></label><label className="field-label">Phone number *<input name="phone" type="tel" required autoComplete="tel" /></label><label className="field-label">Email<input name="email" type="email" autoComplete="email" /></label><label className="field-label">Company or home name<input name="company" /></label><label className="field-label">Type of automation *<select name="type" required defaultValue=""><option value="" disabled>Select a type</option>{['Home automation', 'Lighting automation', 'Security and sensors', 'Industrial automation', 'Smart appliances', 'Custom IoT solution', 'Other'].map((type) => <option key={type}>{type}</option>)}</select></label><label className="field-label">Environment *<select name="environment" required defaultValue=""><option value="" disabled>Select environment</option>{['Home', 'Office', 'Industrial', 'Retail', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label form-full">Describe what you want to automate *<textarea name="description" rows={4} required placeholder="What should happen, and what devices or spaces are involved?" /></label><label className="field-label">Preferred budget<input name="budget" placeholder="Optional" /></label><label className="field-label">Preferred contact time<input name="contactTime" placeholder="Optional" /></label><label className="field-label form-full">Additional notes<textarea name="notes" rows={3} /></label></div>{automationSent && <div className="success-note">Your enquiry message is ready in WhatsApp. Please send it there to complete your enquiry.</div>}{!safeWhatsAppNumber && <div className="warning-note">WhatsApp is not configured yet. The business owner can add a number in <code>src/data/businessConfig.ts</code>.</div>}<button className="button button-primary button-wide" type="submit" disabled={!safeWhatsAppNumber}>Continue in WhatsApp ↗</button><p className="form-privacy">Your details are included only in the WhatsApp message you choose to send.</p></form></main>
  }

  function startProductEditor(product: Product | null) {
    setEditor(product ? structuredClone(product) : { ...blankProduct(), category: workingCategories[0]?.name ?? '' })
    setEditorOriginalId(product?.id ?? null)
    setEditorError('')
  }
  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const candidate = { ...editor, id: editor.id.trim() || slug(editor.name), name: editor.name.trim(), sku: editor.sku.trim(), category: editor.category.trim() }
    if (!candidate.id || !candidate.name || !candidate.sku || !candidate.category) {
      setEditorError('Product ID, name, SKU and category are required.')
      return
    }
    if (workingProducts.some((product) => product.id === candidate.id && product.id !== editorOriginalId)) {
      setEditorError('That product ID is already in use.')
      return
    }
    if (workingProducts.some((product) => product.sku.toLowerCase() === candidate.sku.toLowerCase() && product.id !== editor.id)) {
      setEditorError('That SKU is already in use.')
      return
    }
    if (candidate.price !== null && candidate.price < 0 || candidate.discountPrice !== null && candidate.discountPrice < 0) {
      setEditorError('Prices cannot be negative.')
      return
    }
    if (candidate.stockQuantity !== null && (!Number.isInteger(candidate.stockQuantity) || candidate.stockQuantity < 0)) {
      setEditorError('Stock quantity must be a non-negative whole number or blank.')
      return
    }
    if (!Number.isInteger(candidate.minimumOrderQuantity) || candidate.minimumOrderQuantity < 1) {
      setEditorError('Minimum order quantity must be a positive whole number.')
      return
    }
    setWorking(editorOriginalId !== null
      ? workingProducts.map((product) => product.id === editorOriginalId ? candidate : product)
      : [...workingProducts, candidate])
    setEditor(null)
    setEditorOriginalId(null)
  }
  function importFile(file?: File) {
    if (!file) return
    setImportMessage('')
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const content = String(reader.result)
        let result: { products: Product[]; errors: string[]; warnings: string[] }
        if (file.name.toLowerCase().endsWith('.csv')) {
          result = csvToProducts(content, workingCategories)
        } else {
          const parsed: unknown = JSON.parse(content)
          result = validateProducts(parsed, workingCategories)
        }
        const idSet = new Set<string>()
        const skuSet = new Set<string>()
        result.products.forEach((product) => {
          if (idSet.has(product.id)) result.errors.push(`Duplicate product ID "${product.id}".`)
          if (skuSet.has(product.sku.toLowerCase())) result.errors.push(`Duplicate SKU "${product.sku}".`)
          idSet.add(product.id)
          skuSet.add(product.sku.toLowerCase())
        })
        setImportPreview(result)
      } catch (error) {
        setImportPreview({ products: [], errors: [error instanceof Error ? error.message : 'Unable to read this file.'], warnings: [] })
      }
    }
    reader.onerror = () => setImportPreview({ products: [], errors: ['The selected file could not be read.'], warnings: [] })
    reader.readAsText(file)
  }
  function applyImport() {
    if (!importPreview || importPreview.errors.length || !importPreview.products.length) return
    if (!window.confirm(`Replace your working product list with ${importPreview.products.length} imported products?`)) return
    setWorking(importPreview.products)
    setImportMessage(`${importPreview.products.length} products loaded into the working catalog. Save Working Inventory to keep these changes in this browser.`)
    setImportPreview(null)
  }
  function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!categoryDraft) return
    const updated = { ...categoryDraft, id: categoryDraft.id || slug(categoryDraft.name), name: categoryDraft.name.trim(), subcategories: categoryDraft.subcategories.map((item) => item.trim()).filter(Boolean) }
    if (!updated.name) { setCategoryError('Category name is required.'); return }
    if (workingCategories.some((category) => category.name.toLowerCase() === updated.name.toLowerCase() && category.id !== categoryDraft.id)) {
      setCategoryError('A category with this name already exists.')
      return
    }
    const previous = workingCategories.find((category) => category.id === categoryDraft.id)
    const categories = previous ? workingCategories.map((category) => category.id === previous.id ? updated : category) : [...workingCategories, updated]
    const products = previous && previous.name !== updated.name
      ? workingProducts.map((product) => product.category === previous.name ? { ...product, category: updated.name } : product)
      : workingProducts
    setWorking(products, categories)
    setCategoryDraft(null)
    setCategoryError('')
  }

  function adminPage() {
    const availableCount = workingProducts.filter((product) => product.availability === 'available' && product.stockQuantity !== 0).length
    const outCount = workingProducts.filter((product) => ['unavailable', 'out-of-stock', 'discontinued'].includes(product.availability) || product.stockQuantity === 0).length
    const lowCount = workingProducts.filter((product) => product.stockQuantity !== null && product.stockQuantity > 0 && product.stockQuantity <= 5).length
    const adminNav = ['Overview', 'Products', 'Categories', 'Import / Export', 'Publishing guide', 'Business setup']
    const saveStatus = unsaved ? 'Unsaved changes' : localChanges ? adminTab === 'Import / Export' ? 'Export Ready' : 'Local working changes saved' : 'Published inventory'
    return <main className="admin-shell"><aside className="admin-sidebar"><div className="admin-sidebar-title"><img src={`${import.meta.env.BASE_URL}swift-pick-icon-v9.svg`} alt="" /><span><b>Swift Pick</b><small>LOCAL WORKSPACE</small></span></div><nav>{adminNav.map((tab, index) => <button className={adminTab === tab ? 'active' : ''} key={tab} onClick={() => { setAdminTab(tab); setEditor(null); setCategoryDraft(null) }}><span>{['◫', '▤', '◇', '⇅', '↗', '⚙'][index]}</span>{tab}</button>)}</nav><div className="admin-sidebar-bottom"><span className="local-only-icon">◉</span><b>Browser only</b><p>Edits are local to this device. Nothing is published automatically.</p><button className="button button-outline button-small button-wide" onClick={() => navigate('/')}>← View public site</button></div></aside><section className="admin-content"><div className="admin-topbar"><div><div className="eyebrow">SWIFT PICK / INVENTORY WORKSPACE</div><h1>{adminTab}</h1></div><div className="admin-top-actions"><span className={`status-pill ${unsaved ? 'status-warn' : localChanges ? 'status-local' : ''}`}><i />{saveStatus}</span><button className="button button-primary button-small" onClick={saveWorking}>Save Working Inventory</button></div></div>
      {!safeWhatsAppNumber && <div className="admin-alert"><b>WhatsApp booking is disabled.</b> Add the business number in the configuration file to enable booking links.</div>}
      {adminTab === 'Overview' && <>
        <div className="dashboard-stats">
          <div><span>Total products</span><b>{workingProducts.length}</b><small>In the working catalog</small></div>
          <div><span>Categories</span><b>{workingCategories.length}</b><small>Browseable product groups</small></div>
          <div><span>Available</span><b>{availableCount}</b><small>Listed as available</small></div>
          <div><span>Out of stock</span><b>{outCount}</b><small>Unavailable right now</small></div>
          <div className="stat-attention"><span>Low stock</span><b>{lowCount}</b><small>Five units or fewer</small></div>
        </div>
        <div className="dashboard-content">
          <div className="dashboard-panel">
            <div className="panel-title"><div><h2>Recent products</h2><p>Quick access to your working inventory.</p></div><button className="text-link" onClick={() => setAdminTab('Products')}>View all →</button></div>
            {workingProducts.slice(0, 5).map((product) => <div className="mini-product" key={product.id}><span className="mini-product-mark">{product.image ? <img src={product.image} alt="" /> : 'SP'}</span><span><b>{product.name}</b><small>{product.sku} · {product.category}</small></span><strong>{money(product.discountPrice ?? product.price)}</strong></div>)}
          </div>
          <div className="dashboard-panel dashboard-quick">
            <h2>Quick actions</h2><p>Keep your catalog accurate and ready to publish.</p>
            <button className="quick-action" onClick={() => { startProductEditor(null); setAdminTab('Products') }}><span>＋</span><b>Add a product</b><small>Create a new catalog listing →</small></button>
            <button className="quick-action" onClick={() => setAdminTab('Import / Export')}><span>⇅</span><b>Import inventory</b><small>Load products from a JSON or CSV file →</small></button>
            <button className="quick-action" onClick={() => setAdminTab('Publishing guide')}><span>↗</span><b>Publish changes</b><small>See how to update the public catalog →</small></button>
          </div>
        </div>
        <div className="publish-callout"><span className="callout-symbol">i</span><div><b>Remember: local edits are not public</b><p>Export your inventory and replace the JSON file in your repository. Push to GitHub to publish your changes.</p></div><button className="text-link" onClick={() => setAdminTab('Publishing guide')}>Publishing guide →</button></div>
      </>}
      {adminTab === 'Products' && <div className="admin-panel"><div className="panel-title"><div><h2>Products <span className="count-chip">{workingProducts.length}</span></h2><p>Manage product details in your local working inventory.</p></div><button className="button button-primary button-small" onClick={() => startProductEditor(null)}>＋ Add product</button></div>{editor ? <form className="editor-form" onSubmit={saveProduct}><div className="editor-head"><h3>{workingProducts.some((product) => product.id === editor.id) ? 'Edit product' : 'Add product'}</h3><button type="button" className="text-link" onClick={() => setEditor(null)}>Close ×</button></div><div className="form-grid">
        <label className="field-label">Product name *<input required value={editor.name} onChange={(e) => setEditor({ ...editor, name: e.target.value })} /></label><label className="field-label">Product ID<input placeholder="Generated from name if blank" value={editor.id} onChange={(e) => setEditor({ ...editor, id: e.target.value })} /></label><label className="field-label">SKU *<input required value={editor.sku} onChange={(e) => setEditor({ ...editor, sku: e.target.value })} /></label><label className="field-label">Category *<select required value={editor.category} onChange={(e) => setEditor({ ...editor, category: e.target.value, subcategory: '' })}><option value="">Choose category</option>{workingCategories.map((category) => <option key={category.id}>{category.name}</option>)}</select></label><label className="field-label">Subcategory<select value={editor.subcategory} onChange={(e) => setEditor({ ...editor, subcategory: e.target.value })}><option value="">Choose subcategory</option>{(workingCategories.find((category) => category.name === editor.category)?.subcategories ?? []).map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label">Availability<select value={editor.availability} onChange={(e) => setEditor({ ...editor, availability: e.target.value as Product['availability'] })}><option value="available">Available</option><option value="out-of-stock">Out of stock</option><option value="quote">Quote based</option><option value="discontinued">Discontinued</option></select></label><label className="field-label">Price (₹)<input type="number" min="0" step="0.01" value={editor.price ?? ''} onChange={(e) => setEditor({ ...editor, price: e.target.value === '' ? null : Number(e.target.value) })} placeholder="Blank = request a quote" /></label><label className="field-label">Discount price (₹)<input type="number" min="0" step="0.01" value={editor.discountPrice ?? ''} onChange={(e) => setEditor({ ...editor, discountPrice: e.target.value === '' ? null : Number(e.target.value) })} /></label><label className="field-label">Stock quantity<input type="number" min="0" step="1" value={editor.stockQuantity ?? ''} onChange={(e) => setEditor({ ...editor, stockQuantity: e.target.value === '' ? null : Number(e.target.value) })} placeholder="Blank = not specified" /></label><label className="field-label">Minimum order quantity<input required type="number" min="1" step="1" value={editor.minimumOrderQuantity} onChange={(e) => setEditor({ ...editor, minimumOrderQuantity: Number(e.target.value) })} /></label><label className="field-label">Unit<input value={editor.unit} onChange={(e) => setEditor({ ...editor, unit: e.target.value })} /></label><label className="field-label">Warranty<input value={editor.warranty} onChange={(e) => setEditor({ ...editor, warranty: e.target.value })} /></label><label className="field-label form-full">Description<textarea rows={3} value={editor.description} onChange={(e) => setEditor({ ...editor, description: e.target.value })} /></label><label className="field-label form-full">Published image URL<input value={editor.image} onChange={(e) => setEditor({ ...editor, image: e.target.value })} placeholder="/images/products/product-name.webp" /><small>Use a repository path for published images. Uploads below are temporary previews only.</small></label><label className="field-label form-full">Upload image for this browser session<input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) setSessionImages({ ...sessionImages, [editor.id || slug(editor.name) || 'new']: URL.createObjectURL(file) }) }} /><small>Preview only; copy an optimized file into public/images/products/ and enter its path above.</small></label><label className="field-label form-full">Features <small>Separate items with a comma.</small><textarea rows={2} value={editor.features.join(', ')} onChange={(e) => setEditor({ ...editor, features: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></label><label className="field-label form-full">Specifications <small>One “name: value” pair per line.</small><textarea rows={4} value={Object.entries(editor.specifications).map(([key, value]) => `${key}: ${value}`).join('\n')} onChange={(e) => setEditor({ ...editor, specifications: Object.fromEntries(e.target.value.split('\n').filter(Boolean).map((line) => { const [key, ...rest] = line.split(':'); return [key.trim(), rest.join(':').trim()] })) })} /></label><label className="field-label">Tags <small>Comma separated</small><input value={editor.tags.join(', ')} onChange={(e) => setEditor({ ...editor, tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></label><label className="field-label">Datasheet URL<input value={editor.datasheet ?? ''} onChange={(e) => setEditor({ ...editor, datasheet: e.target.value || null })} /></label><label className="check-label form-full"><input type="checkbox" checked={editor.featured} onChange={(e) => setEditor({ ...editor, featured: e.target.checked })} /> Feature this product in the catalog</label></div>{editorError && <p className="error-note">{editorError}</p>}<div className="form-actions"><button type="button" className="button button-outline" onClick={() => setEditor(null)}>Cancel</button><button className="button button-primary" type="submit">Save product</button></div></form> : <><div className="table-controls"><input type="search" placeholder="Search products…" value={query} onChange={(e) => setQuery(e.target.value)} /><select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}><option value="">All categories</option>{workingCategories.map((category) => <option key={category.id}>{category.name}</option>)}</select><select value={filterAvailability} onChange={(e) => setFilterAvailability(e.target.value)}><option value="">All stock statuses</option><option value="available">Available</option><option value="out-of-stock">Out of stock</option><option value="quote">Quote based</option></select><button className={`button button-small ${sort === 'stock' ? 'button-primary' : 'button-outline'}`} onClick={() => setSort(sort === 'stock' ? 'featured' : 'stock')}>Low stock</button></div><div className="admin-product-list">{workingProducts.filter((product) => (!query || `${product.name} ${product.sku}`.toLowerCase().includes(query.toLowerCase())) && (!filterCategory || product.category === filterCategory) && (!filterAvailability || product.availability === filterAvailability || (filterAvailability === 'out-of-stock' && product.stockQuantity === 0)) && (sort !== 'stock' || (product.stockQuantity !== null && product.stockQuantity <= 5))).map((product) => <div className="admin-product-row" key={product.id}><div className="admin-product-img">{product.image ? <img src={product.image} alt="" /> : 'TE'}</div><div className="admin-product-name"><b>{product.name}</b><span>{product.sku} · {product.category}{product.subcategory ? ` / ${product.subcategory}` : ''}</span></div><div className="admin-product-price">{money(product.discountPrice ?? product.price)}<small>{stockLabel(product)}</small></div><div className="row-actions"><button title="Duplicate" onClick={() => { const clone = { ...structuredClone(product), id: `${product.id}-copy`, sku: `${product.sku}-COPY`, name: `${product.name} (copy)`, featured: false }; setWorking([...workingProducts, clone]) }}>Duplicate</button><button title="Edit" onClick={() => startProductEditor(product)}>Edit</button><button className="danger-text" title="Delete" onClick={() => { if (window.confirm(`Delete “${product.name}” from the working inventory?`)) setWorking(workingProducts.filter((item) => item.id !== product.id)) }}>Delete</button></div></div>)}</div></>}</div>}
      {adminTab === 'Categories' && <div className="admin-panel"><div className="panel-title"><div><h2>Categories <span className="count-chip">{workingCategories.length}</span></h2><p>Each product is assigned to one category and an optional subcategory.</p></div><button className="button button-primary button-small" onClick={() => { setCategoryDraft({ id: '', name: '', description: '', subcategories: [] }); setCategoryError('') }}>＋ Add category</button></div>{categoryDraft && <form className="category-editor" onSubmit={saveCategory}><div className="editor-head"><h3>{categoryDraft.id ? 'Edit category' : 'New category'}</h3><button type="button" className="text-link" onClick={() => setCategoryDraft(null)}>Close ×</button></div><div className="form-grid"><label className="field-label">Category name *<input required value={categoryDraft.name} onChange={(e) => setCategoryDraft({ ...categoryDraft, name: e.target.value })} /></label><label className="field-label form-full">Description<input value={categoryDraft.description} onChange={(e) => setCategoryDraft({ ...categoryDraft, description: e.target.value })} /></label><label className="field-label form-full">Subcategories <small>One per line</small><textarea rows={5} value={categoryDraft.subcategories.join('\n')} onChange={(e) => setCategoryDraft({ ...categoryDraft, subcategories: e.target.value.split('\n') })} /></label></div>{categoryError && <p className="error-note">{categoryError}</p>}<button className="button button-primary" type="submit">Save category</button></form>}<div className="category-admin-list">{workingCategories.map((category) => <article key={category.id} className="category-admin-row"><div className="category-admin-icon">◇</div><div className="category-admin-copy"><b>{category.name}</b><span>{workingProducts.filter((product) => product.category === category.name).length} products · {category.subcategories.length} subcategories</span><small>{category.subcategories.join(' · ') || 'No subcategories yet'}</small></div><div className="row-actions"><button onClick={() => { setCategoryDraft(structuredClone(category)); setCategoryError('') }}>Edit</button><button className="danger-text" onClick={() => { const count = workingProducts.filter((product) => product.category === category.name).length; if (count) { setCategoryError(`This category contains ${count} product(s). Reassign those products in the Products tab before deleting it.`); return } if (window.confirm(`Delete category “${category.name}”?`)) setWorking(workingProducts, workingCategories.filter((item) => item.id !== category.id)) }}>Delete</button></div></article>)}</div>{categoryError && !categoryDraft && <p className="error-note">{categoryError}</p>}</div>}
      {adminTab === 'Import / Export' && <div className="import-export-grid">
        <div className="admin-panel">
          <div className="eyebrow">INVENTORY IMPORT</div><h2>Bring in your catalog</h2>
          <p className="panel-description">Upload JSON or CSV to validate it before replacing your current working products. Your published catalog remains unchanged.</p>
          <label className="upload-zone"><span className="upload-icon">⇧</span><b>Choose an inventory file</b><small>CSV or JSON · up to your browser’s file limit</small><input type="file" accept=".csv,.json,application/json,text/csv" onChange={(event) => importFile(event.target.files?.[0])} /></label>
          <button className="button button-outline button-small" onClick={() => downloadFile('swift-pick-inventory-template.csv', 'id,name,sku,category,subcategory,description,price,discountPrice,stockQuantity,minimumOrderQuantity,availability,warranty,image,featured,unit,features,tags,specifications\\n,,,,,,,,,1,quote,,,,piece,,,,', 'text/csv;charset=utf-8')}>Download empty CSV template</button>
          {importPreview && <div className="import-preview"><h3>Import preview</h3><p>{importPreview.products.length} valid product row(s) parsed.</p>{importPreview.errors.length > 0 && <div className="validation-errors"><b>{importPreview.errors.length} issue(s) need attention</b>{importPreview.errors.slice(0, 12).map((error) => <p key={error}>• {error}</p>)}</div>}{importPreview.warnings.map((warning) => <p className="warning-note" key={warning}>{warning}</p>)}{importPreview.products.length > 0 && <div className="preview-table">{importPreview.products.slice(0, 5).map((product) => <div key={product.id}><span>{product.name}</span><span>{product.sku}</span><span>{money(product.price)}</span></div>)}{importPreview.products.length > 5 && <small>and {importPreview.products.length - 5} more…</small>}</div>}<button className="button button-primary button-small" disabled={!!importPreview.errors.length || !importPreview.products.length} onClick={applyImport}>Replace working products</button></div>}
        </div>
        <div className="admin-panel">
          <div className="eyebrow">INVENTORY EXPORT</div><h2>Export your work</h2>
          <p className="panel-description">Exports contain your current in-memory working changes. Save them locally in your browser when you are ready.</p>
          <div className="export-option"><span>JSON <small>Full inventory with features and specifications</small></span><button className="button button-outline button-small" onClick={() => downloadFile('inventory.json', JSON.stringify(workingProducts, null, 2), 'application/json')}>Export JSON ↓</button></div>
          <div className="export-option"><span>CSV <small>Spreadsheet-friendly inventory format</small></span><button className="button button-outline button-small" onClick={() => downloadFile('inventory.csv', toCsv(workingProducts), 'text/csv;charset=utf-8')}>Export CSV ↓</button></div>
          <div className="export-option"><span>Categories JSON <small>Category and subcategory configuration</small></span><button className="button button-outline button-small" onClick={() => downloadFile('categories.json', JSON.stringify(workingCategories, null, 2), 'application/json')}>Export JSON ↓</button></div>
          <div className="reset-box"><b>Start over?</b><p>Discard local working changes and reload the published product and category files.</p><button className="button button-outline button-small" onClick={resetWorking}>Reset to published inventory</button></div>
          {importMessage && <div className="success-note">{importMessage}</div>}
        </div>
      </div>}
      {adminTab === 'Publishing guide' && <div className="publishing-panel"><div className="publishing-intro"><div className="eyebrow">YOUR CATALOG, YOUR REPOSITORY</div><h2>Publish changes when you’re ready.</h2><p>This static website cannot write to GitHub. Admin changes stay in this browser until you export and commit the files yourself.</p></div><div className="publish-steps">{['Edit products and categories in this workspace.', 'Click “Save Working Inventory” to keep a local browser copy.', 'Export inventory.json. Export categories.json too if categories changed.', 'Replace src/data/inventory.json and src/data/categories.json in your project.', 'Add optimized product images to public/images/products/ and use their repository paths.', 'Commit and push the updated files to the main branch.', 'GitHub Actions builds and deploys the static site to GitHub Pages.', 'Visit the public catalog to confirm the published changes.'].map((step, index) => <div className="publish-step" key={step}><span>{String(index + 1).padStart(2, '0')}</span><p>{step}</p></div>)}</div><div className="publishing-tip"><b>Image uploads are temporary previews.</b><p>For public product images, optimize the image (WebP recommended), copy it into <code>public/images/products/</code>, and reference it as <code>/images/products/your-image.webp</code> in product data. Uploaded browser images are never embedded in exported inventory.</p></div><div className="publishing-tip privacy-tip"><b>Static admin privacy</b><p>This page has no authentication and is not private. Anyone who can access the deployed website can open the admin workspace. Do not put credentials, secrets or private information in the catalog.</p></div><button className="button button-primary" onClick={() => setAdminTab('Import / Export')}>Go to export inventory ↗</button></div>}
      {adminTab === 'Business setup' && <div className="admin-panel business-setup"><div className="eyebrow">CONFIGURATION FILE</div><h2>Business details & WhatsApp</h2><p className="panel-description">These details are configured in source control, not saved from the browser. Edit <code>src/data/businessConfig.ts</code> and rebuild to change them.</p><div className={safeWhatsAppNumber ? 'setup-status setup-ok' : 'setup-status setup-missing'}><span>{safeWhatsAppNumber ? '✓' : '!'}</span><div><b>{safeWhatsAppNumber ? 'WhatsApp is configured' : 'WhatsApp number not configured'}</b><p>{safeWhatsAppNumber ? 'Product booking, contact and automation WhatsApp links are enabled.' : 'Direct booking links are disabled until you set the international phone number (digits only, including country code).'}</p></div></div><dl className="config-list"><div><dt>Business name</dt><dd>{businessConfig.name}</dd></div><div><dt>WhatsApp</dt><dd>{safeWhatsAppNumber || 'Not configured'}</dd></div><div><dt>Email</dt><dd>{businessConfig.email || 'Not configured'}</dd></div><div><dt>Address</dt><dd>{businessConfig.address || 'Not configured'}</dd></div></dl><div className="warning-note">Do not add private credentials or secrets to this configuration. Everything in a static app is visible to visitors.</div></div>}
      <div className="admin-bottom-bar"><span>{saveStatus} · Changes are browser-local until exported and deployed.</span><button className="button button-outline button-small" onClick={() => navigate('/preview')}>Preview catalog changes</button>{unsaved && <button className="button button-primary button-small" onClick={saveWorking}>Save Working Inventory</button>}</div>
    </section></main>
  }

  function bookingModal() {
    if (!bookingItems) return null
    const isCart = bookingCartMode
    const lines = bookingItems.map((product) => ({ product, quantity: isCart ? cart.find((line) => line.productId === product.id)?.quantity ?? product.minimumOrderQuantity : product.minimumOrderQuantity }))
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const formQty = isCart ? null : Number(form.get('quantity'))
      const finalLines = lines.map((line) => ({ ...line, quantity: formQty ?? line.quantity }))
      if (form.get('fulfilment') === 'Delivery' && !String(form.get('address') ?? '').trim()) {
        window.alert('Please provide a delivery address.')
        return
      }
      const invalid = finalLines.some(({ product, quantity }) => quantity < product.minimumOrderQuantity || (product.stockQuantity !== null && quantity > product.stockQuantity) || ['unavailable', 'out-of-stock', 'discontinued'].includes(product.availability))
      if (invalid) { window.alert('Please check the quantity. It must meet the minimum order quantity and cannot exceed available stock.'); return }
      const customer = { name: form.get('name'), phone: form.get('phone'), email: form.get('email') || 'Not provided' }
      const productText = finalLines.map(({ product, quantity }) => `Product: ${product.name}\nSKU: ${product.sku}\nQuantity: ${quantity}\nEstimated Price: ${product.price === null ? 'Request a Quote' : `${money((product.discountPrice ?? product.price) * quantity)}${product.sample ? ' (sample price; please confirm)' : ''}`}`).join('\n\n')
      const message = `Hello ${businessConfig.name},\n\nI would like to request a product booking.\n\n${productText}\n\nCustomer Name: ${customer.name}\nPhone: ${customer.phone}\nEmail: ${customer.email}\nPreferred Date: ${form.get('preferredDate') || 'Flexible'}\nPreferred Time: ${form.get('preferredTime') || 'Flexible'}\nDelivery/Pickup: ${form.get('fulfilment')}\nAddress: ${form.get('address') || 'Not provided'}\n\nAdditional Notes:\n${form.get('notes') || 'None'}\n\nPlease contact me to confirm availability and booking details.`
      if (openWhatsApp(message)) {
        setBookingItems(null)
        setCartNotice('Your booking request message is ready in WhatsApp. Please send it to complete your enquiry.')
      }
    }
    return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setBookingItems(null) }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><div className="modal-head"><div><div className="eyebrow">NO PAYMENT REQUIRED</div><h2 id="booking-title">Request a booking</h2></div><button className="modal-close" onClick={() => setBookingItems(null)} aria-label="Close">×</button></div><p className="modal-intro">This is an enquiry only. We’ll confirm availability and details with you directly.</p><div className="booking-items">{lines.map(({ product, quantity }) => <div key={product.id}><span><b>{product.name}</b><small>{product.sku} · MOQ {product.minimumOrderQuantity}</small></span>{isCart ? <b>Qty {quantity}</b> : <span />}</div>)}</div><form onSubmit={submit}><div className="form-grid">{!isCart && <label className="field-label">Quantity *<input name="quantity" type="number" min={lines[0].product.minimumOrderQuantity} max={lines[0].product.stockQuantity ?? undefined} defaultValue={lines[0].product.minimumOrderQuantity} required /></label>}<label className="field-label">Your name *<input name="name" required autoComplete="name" /></label><label className="field-label">Phone number *<input name="phone" type="tel" required autoComplete="tel" /></label><label className="field-label">Email<input name="email" type="email" /></label><label className="field-label">Preferred date<input name="preferredDate" type="date" /></label><label className="field-label">Preferred time<input name="preferredTime" type="time" /></label><label className="field-label">Delivery or pickup *<select name="fulfilment" required defaultValue=""><option value="" disabled>Choose one</option><option>Delivery</option><option>Pickup</option></select></label><label className="field-label form-full">Address (if delivery)<textarea name="address" rows={2} /></label><label className="field-label form-full">Additional notes<textarea name="notes" rows={2} /></label></div>{!safeWhatsAppNumber && <div className="warning-note">WhatsApp booking is unavailable until a number is configured.</div>}<button type="submit" className="button button-primary button-wide" disabled={!safeWhatsAppNumber}>Send booking request via WhatsApp ↗</button></form></section></div>
  }
  function informationModal() {
    if (!infoProduct) return null
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const message = `Hello ${businessConfig.name},\n\nI have a question about a product.\n\nProduct: ${infoProduct.name}\nSKU: ${infoProduct.sku}\nCustomer Name: ${form.get('name')}\nPhone: ${form.get('phone')}\nEmail: ${form.get('email') || 'Not provided'}\n\nQuestion:\n${form.get('question')}\n\nPlease contact me with more information.`
      if (openWhatsApp(message)) setInfoProduct(null)
    }
    return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setInfoProduct(null) }}><section className="booking-modal info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title"><div className="modal-head"><div><div className="eyebrow">PRODUCT ENQUIRY</div><h2 id="info-title">Ask about {infoProduct.name}</h2></div><button className="modal-close" onClick={() => setInfoProduct(null)} aria-label="Close">×</button></div><form onSubmit={submit}><div className="form-grid"><label className="field-label">Your name *<input name="name" required /></label><label className="field-label">Phone number *<input name="phone" type="tel" required /></label><label className="field-label form-full">Email<input name="email" type="email" /></label><label className="field-label form-full">Your question *<textarea name="question" rows={4} required /></label></div><button type="submit" className="button button-primary button-wide" disabled={!safeWhatsAppNumber}>Send question via WhatsApp ↗</button></form></section></div>
  }

  const content = adminRoute ? adminPage()
    : adminRequested || (previewRequested && !import.meta.env.DEV) ? <main className="page-main empty-state"><h2>Page not found</h2><p>The inventory workspace is available only in the local development app.</p><button className="button button-primary" onClick={() => navigate('/')}>Return to catalog</button></main>
    : route === '/preview' ? <><div className="preview-banner">LOCAL PREVIEW · This catalog is visible only in this browser. <button className="text-link" onClick={() => navigate('/admin')}>Return to inventory workspace →</button></div>{catalogPage()}</>
    : route === '/catalog' ? catalogPage()
      : route === '/cart' ? cartPage()
        : route === '/automation' ? automationPage()
          : productId ? selectedProduct ? productPage(selectedProduct) : <main className="page-main empty-state"><h2>Product not found</h2><p>This product may have been removed from the published catalog.</p><button className="button button-primary" onClick={() => navigate('/catalog')}>Browse catalog</button></main>
            : homePage()
  return <div className={adminRoute ? 'app app-admin' : 'app'}>{!adminRoute && header()}{content}{!adminRoute && footer()}{!adminRoute && mobileBottomNav()}{bookingModal()}{informationModal()}{cartNotice && <div className="toast" role="status">{cartNotice}<button onClick={() => setCartNotice('')}>×</button></div>}</div>
}

export default App

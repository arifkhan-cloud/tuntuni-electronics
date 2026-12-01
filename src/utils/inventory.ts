import publishedInventory from '../data/inventory.json'
import publishedCategories from '../data/categories.json'
import type { Category, ImportValidation, Product } from '../types/catalog'

export const initialInventory = publishedInventory as Product[]
export const initialCategories = publishedCategories as Category[]
export const WORKING_INVENTORY_KEY = 'swift-pick-working-inventory-v1'
export const WORKING_CATEGORIES_KEY = 'swift-pick-working-categories-v1'
export const CART_KEY = 'swift-pick-cart-v1'

export function readWorking<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) as T : fallback
  } catch {
    return fallback
  }
}

export function writeWorking(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function validateProducts(input: unknown, categories: Category[]): ImportValidation {
  const errors: string[] = []
  const warnings: string[] = []
  if (!Array.isArray(input)) return { products: [], errors: ['Inventory JSON must be an array of products.'], warnings }
  const products: Product[] = []
  const ids = new Set<string>()
  const skus = new Set<string>()
  const available = new Set(['available', 'unavailable', 'out-of-stock', 'discontinued', 'quote'])
  const required = ['id', 'name', 'sku', 'category']

  input.forEach((value, index) => {
    const row = value as Record<string, unknown> | null
    const label = `Product row ${index + 1}`
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push(`${label}: expected an object.`)
      return
    }
    const missing = required.filter((key) => typeof row[key] !== 'string' || !String(row[key]).trim())
    if (missing.length) {
      errors.push(`${label}: missing required ${missing.join(', ')}.`)
      return
    }
    const id = String(row.id).trim()
    const sku = String(row.sku).trim()
    let invalid = false
    if (ids.has(id)) { errors.push(`${label}: duplicate product ID "${id}".`); invalid = true }
    if (skus.has(sku.toLowerCase())) { errors.push(`${label}: duplicate SKU "${sku}".`); invalid = true }
    ids.add(id)
    skus.add(sku.toLowerCase())
    const numeric = (key: string) => row[key] === null || row[key] === undefined || row[key] === '' ? null : Number(row[key])
    const price = numeric('price')
    const discount = numeric('discountPrice')
    const stock = numeric('stockQuantity')
    const moq = row.minimumOrderQuantity === undefined || row.minimumOrderQuantity === '' ? 1 : Number(row.minimumOrderQuantity)
    if (price !== null && (!Number.isFinite(price) || price < 0)) { errors.push(`${label}: price must be non-negative or blank.`); invalid = true }
    if (discount !== null && (!Number.isFinite(discount) || discount < 0)) { errors.push(`${label}: discount price must be non-negative or blank.`); invalid = true }
    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) { errors.push(`${label}: stock quantity must be a non-negative whole number or blank.`); invalid = true }
    if (!Number.isInteger(moq) || moq < 1) { errors.push(`${label}: minimum order quantity must be a positive whole number.`); invalid = true }
    const availability = String(row.availability || (stock === 0 ? 'out-of-stock' : price === null ? 'quote' : 'available'))
    if (!available.has(availability)) { errors.push(`${label}: unsupported availability "${availability}".`); invalid = true }
    if (!categories.some((category) => category.name === row.category)) warnings.push(`${label}: category "${String(row.category)}" is not in the current category list.`)
    if (invalid) return

    const list = (field: unknown) => Array.isArray(field)
      ? field.map(String)
      : typeof field === 'string' ? field.split('|').map((item) => item.trim()).filter(Boolean) : []
    let specifications: Record<string, string> = {}
    if (typeof row.specifications === 'string' && row.specifications.trim()) {
      try {
        const parsed: unknown = JSON.parse(row.specifications)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          specifications = Object.fromEntries(Object.entries(parsed).map(([key, val]) => [key, String(val)]))
        } else {
          errors.push(`${label}: specifications must be a JSON object.`)
          return
        }
      } catch {
        errors.push(`${label}: specifications must contain valid JSON.`)
        return
      }
    } else if (row.specifications && typeof row.specifications === 'object' && !Array.isArray(row.specifications)) {
      specifications = Object.fromEntries(Object.entries(row.specifications as Record<string, unknown>).map(([key, val]) => [key, String(val)]))
    }
    products.push({
      id, name: String(row.name).trim(), sku, category: String(row.category).trim(),
      subcategory: String(row.subcategory ?? ''), description: String(row.description ?? ''),
      image: String(row.image ?? ''), price, discountPrice: discount,
      unit: String(row.unit || 'piece'), stockQuantity: stock, minimumOrderQuantity: moq,
      availability: availability as Product['availability'], warranty: String(row.warranty ?? ''),
      features: list(row.features), specifications, tags: list(row.tags),
      featured: row.featured === true || String(row.featured).toLowerCase() === 'true',
      relatedProducts: list(row.relatedProducts),
      datasheet: row.datasheet ? String(row.datasheet) : null,
      deliveryInformation: row.deliveryInformation ? String(row.deliveryInformation) : '',
      sample: row.sample === true,
    })
  })
  return { products, errors, warnings }
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const input = text.replace(/^\uFEFF/, '')
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') { cell += '"'; index += 1 }
      else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(cell); cell = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1
      row.push(cell); cell = ''
      if (row.some((item) => item.trim())) rows.push(row)
      row = []
    } else cell += char
  }
  if (quoted) throw new Error('CSV has an unclosed quoted field.')
  if (cell || row.length) {
    row.push(cell)
    if (row.some((item) => item.trim())) rows.push(row)
  }
  return rows
}

export function csvToProducts(text: string, categories: Category[]): ImportValidation {
  const rows = parseCsv(text)
  if (rows.length < 2) return { products: [], errors: ['CSV needs a header row and at least one product row.'], warnings: [] }
  const headers = rows[0].map((header) => header.trim())
  const allowed = new Set([
    'id', 'name', 'sku', 'category', 'subcategory', 'description', 'price',
    'discountPrice', 'unit', 'stockQuantity', 'minimumOrderQuantity', 'availability',
    'warranty', 'image', 'featured', 'features', 'specifications', 'tags',
    'relatedProducts', 'datasheet', 'deliveryInformation',
  ])
  const errors: string[] = []
  const unknown = headers.filter((header) => !allowed.has(header))
  if (unknown.length) errors.push(`Unsupported CSV columns: ${unknown.join(', ')}. Remove them or use JSON import.`)
  if (headers.some((header) => !header)) errors.push('CSV contains an empty column name.')
  if (new Set(headers).size !== headers.length) errors.push('CSV contains duplicate column names.')
  if (errors.length) return { products: [], errors, warnings: [] }

  const records = rows.slice(1).map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ''])))
  const validated = validateProducts(records, categories)
  return { ...validated, errors: [...errors, ...validated.errors] }
}

export function toCsv(products: Product[]): string {
  const headers = [
    'id', 'name', 'sku', 'category', 'subcategory', 'description', 'price',
    'discountPrice', 'unit', 'stockQuantity', 'minimumOrderQuantity', 'availability',
    'warranty', 'image', 'featured', 'features', 'specifications', 'tags',
    'relatedProducts', 'datasheet', 'deliveryInformation',
  ]
  const csvValue = (value: unknown) => {
    const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : JSON.stringify(value)
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  const rows = products.map((product) => headers.map((header) => {
    const value = product[header as keyof Product]
    if (['features', 'tags', 'relatedProducts'].includes(header)) return csvValue((value as string[] | undefined)?.join('|') ?? '')
    return csvValue(value)
  }).join(','))
  return [headers.map(csvValue).join(','), ...rows].join('\r\n')
}

export function downloadFile(filename: string, content: string, type: string): void {
  const fileContent = filename.endsWith('inventory-template.csv')
    ? content.replaceAll('\\n', '\n')
    : content
  const url = URL.createObjectURL(new Blob([fileContent], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function formatPrice(price: number | null): string {
  return price === null ? 'Request a Quote' : new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2,
  }).format(price)
}

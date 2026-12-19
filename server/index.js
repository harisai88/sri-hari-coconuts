
import express from 'express'
import Database from 'better-sqlite3'
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import multer from 'multer'
import { fileURLToPath } from 'url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3000
const PASS = process.env.ADMIN_PASSWORD || 'srihari@123'
const SECRET = process.env.SECRET || 'change-this-secret'
const DB_PATH = process.env.DB_PATH || path.join(dir, 'data', 'shop.db')
const UPLOAD_DIR = path.join(dir, 'uploads')
const DIST_DIR = path.join(dir, '../dist')

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

if (SECRET === 'change-this-secret') {
  console.warn('WARNING: Set a strong SECRET environment variable before production.')
}
if (PASS === 'srihari@123') {
  console.warn('WARNING: Set ADMIN_PASSWORD before production.')
}

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

/* -------------------------------------------------------
   DATABASE TABLES AND SAFE MIGRATIONS
------------------------------------------------------- */

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT DEFAULT '',
    emoji TEXT DEFAULT '🥥',
    image TEXT DEFAULT '',
    items TEXT DEFAULT '[]',
    position INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    items TEXT,
    message TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    emoji TEXT DEFAULT '🥥',
    image TEXT DEFAULT '',
    position INTEGER DEFAULT 0,
    visible INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  );
`)

const defaultCategories = [
  ['coco', 'Coconuts', 'Fresh and dry coconuts', '🥥'],
  ['oil', 'Oils & Ghee', 'Pure oils and ghee', '🛢️'],
  ['inc', 'Incense & Fragrance', 'Camphor, agarbatti and dhoop', '🔥'],
  ['pooja', 'Pooja Essentials', 'Traditional pooja essentials', '🪔'],
  ['eat', 'Eating Essentials', 'Function and daily-use essentials', '🍽️']
]

const insertCategory = db.prepare(`
  INSERT OR IGNORE INTO categories (id, name, description, emoji, position)
  VALUES (?, ?, ?, ?, ?)
`)

defaultCategories.forEach((c, i) => insertCategory.run(...c, i))

const defaultSettings = {
  shop_name: 'Sri Hari Coconuts',
  tagline: 'POOJA & DAILY ESSENTIALS',
  hero_eyebrow: 'SRI HARI COCONUTS · CHIRALA',
  hero_title: 'Traditional essentials.',
  hero_highlight: 'Carefully chosen.',
  hero_description: 'Fresh coconuts, pooja samagri and everyday worship essentials for homes, temples and celebrations.',
  hero_image: '/images/coconut-hero.webp',
  bulk_heading: 'Planning a wedding, festival or temple function?',
  bulk_description: 'Get bulk pooja items and coconuts at fair prices.',
  shop_address: 'Opp. Venkatramana Jewellers, Near Nehru Vegetable Market, Santa Bazar Road, Chirala – 523155',
  owner_name: 'Vishnu',
  proprietor_name: 'Santharao',
  phone: '+91 90004 71114',
  email: '',
  whatsapp: '919000471114',
  map_url: 'https://www.google.com/maps/search/?api=1&query=Sri+Hari+Coconuts+Santa+Bazar+Road+Chirala+523155',
  footer_description: 'Dry coconuts and complete pooja essentials in Chirala.',
  products_heading: 'Our Products',
  products_description: 'Explore our range of coconuts and traditional essentials.',
  visit_heading: 'Visit Our Shop',
  visit_description: 'We are happy to help you choose.'
}

const insertSetting = db.prepare(
  'INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)'
)

for (const [key, value] of Object.entries(defaultSettings)) {
  insertSetting.run(key, String(value))
}

/* Import seed products only when the existing products table is empty. */
const productCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count

if (productCount === 0) {
  const seedPath = path.join(dir, '../shared/products.json')

  if (fs.existsSync(seedPath)) {
    const seedProducts = JSON.parse(fs.readFileSync(seedPath, 'utf8'))
    const insert = db.prepare(`
      INSERT INTO products
        (name, category, description, emoji, image, items, position)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const seedTransaction = db.transaction(() => {
      seedProducts.forEach((p, i) => {
        insert.run(
          p.name || 'Untitled',
          p.category || 'coco',
          p.description || '',
          p.emoji || '🥥',
          p.image || '',
          JSON.stringify(Array.isArray(p.items) ? p.items : []),
          i
        )
      })
    })

    seedTransaction()
  }
}

/* -------------------------------------------------------
   HELPERS
------------------------------------------------------- */

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(UPLOAD_DIR))

const text = (value, max = 500) =>
  String(value ?? '').trim().slice(0, max)

const parseJSON = (value, fallback = []) => {
  try {
    return JSON.parse(value || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}

const productOut = row => ({
  ...row,
  items: parseJSON(row.items, [])
})

const enquiryOut = row => ({
  ...row,
  items: parseJSON(row.items, [])
})

const getProduct = id => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id)
  return row ? productOut(row) : null
}

const getCategory = id =>
  db.prepare('SELECT * FROM categories WHERE id = ?').get(id) || null

const getSettings = () => {
  const rows = db.prepare('SELECT key, value FROM site_settings').all()
  return Object.fromEntries(rows.map(row => [row.key, row.value]))
}

const makeSlug = value =>
  text(value, 100)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `category-${Date.now()}`

const isUploadedFile = value =>
  typeof value === 'string' &&
  value.startsWith('/uploads/') &&
  !value.includes('..')

const removeUploadIfUnused = image => {
  if (!isUploadedFile(image)) return

  const productUse = db.prepare(
    'SELECT COUNT(*) AS count FROM products WHERE image = ?'
  ).get(image).count

  const categoryUse = db.prepare(
    'SELECT COUNT(*) AS count FROM categories WHERE image = ?'
  ).get(image).count

  const settingUse = db.prepare(
    'SELECT COUNT(*) AS count FROM site_settings WHERE value = ?'
  ).get(image).count

  if (productUse || categoryUse || settingUse) return

  const filename = path.basename(image)
  const fullPath = path.join(UPLOAD_DIR, filename)

  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
}

/* -------------------------------------------------------
   AUTHENTICATION
------------------------------------------------------- */

const mac = value =>
  crypto.createHmac('sha256', SECRET).update(value).digest('hex')

const signToken = () => {
  const payload = String(Date.now() + 24 * 60 * 60 * 1000)
  return `${payload}.${mac(payload)}`
}

const validToken = token => {
  try {
    const [payload, signature] = String(token || '').split('.')
    if (!payload || !signature || Date.now() >= Number(payload)) return false

    const expected = Buffer.from(mac(payload))
    const actual = Buffer.from(signature)

    return actual.length === expected.length &&
      crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

const auth = (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''

  if (!validToken(token)) {
    return res.status(401).json({ error: 'unauthorized' })
  }

  next()
}

const hits = new Map()

const rateLimit = max => (req, res, next) => {
  const key = req.ip
  const now = Date.now()
  const recent = (hits.get(key) || []).filter(time => now - time < 3600000)

  if (recent.length >= max) {
    return res.status(429).json({ error: 'too many requests' })
  }

  recent.push(now)
  hits.set(key, recent)
  next()
}

/* -------------------------------------------------------
   IMAGE UPLOAD
------------------------------------------------------- */

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, UPLOAD_DIR),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    const safeExtension = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extension)
      ? extension
      : '.jpg'

    callback(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExtension}`)
  }
})

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (_req, file, callback) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

    if (!allowed.includes(file.mimetype)) {
      return callback(new Error('Only JPG, PNG, WEBP and GIF images are allowed.'))
    }

    callback(null, true)
  }
})

app.post('/api/admin/upload', auth, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select an image.' })
  }

  res.json({
    ok: true,
    image: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size
  })
})

app.delete('/api/admin/upload', auth, (req, res) => {
  const image = text(req.body?.image, 500)

  if (!isUploadedFile(image)) {
    return res.status(400).json({ error: 'Invalid uploaded image path.' })
  }

  removeUploadIfUnused(image)
  res.json({ ok: true })
})

/* -------------------------------------------------------
   PUBLIC API
------------------------------------------------------- */

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'connected' })
})

app.get('/api/products', (_req, res) => {
  const products = db.prepare(
    'SELECT * FROM products ORDER BY position, id'
  ).all()

  res.json(products.map(productOut))
})

app.get('/api/categories', (_req, res) => {
  const categories = db.prepare(`
    SELECT * FROM categories
    WHERE visible = 1
    ORDER BY position, name
  `).all()

  res.json(categories)
})

app.get('/api/settings', (_req, res) => {
  res.json(getSettings())
})

app.post('/api/enquiry', rateLimit(15), (req, res) => {
  const body = req.body || {}
  const items = Array.isArray(body.items) ? body.items : []

  db.prepare(`
    INSERT INTO enquiries (name, phone, email, address, items, message)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    text(body.name, 100),
    text(body.phone, 30),
    text(body.email, 120),
    text(body.address, 300),
    JSON.stringify(items.map(item => text(item, 150)).slice(0, 60)),
    text(body.message, 1000)
  )

  res.json({ ok: true })
})

/* -------------------------------------------------------
   ADMIN LOGIN
------------------------------------------------------- */

app.post('/api/admin/login', rateLimit(20), (req, res) => {
  const supplied = Buffer.from(text(req.body?.password, 200))
  const expected = Buffer.from(PASS)

  const matches =
    supplied.length === expected.length &&
    crypto.timingSafeEqual(supplied, expected)

  if (!matches) {
    return res.status(401).json({ error: 'wrong password' })
  }

  res.json({ token: signToken() })
})

/* -------------------------------------------------------
   ADMIN DASHBOARD
------------------------------------------------------- */

app.get('/api/admin/dashboard', auth, (_req, res) => {
  const products = db.prepare('SELECT COUNT(*) AS count FROM products').get().count
  const categories = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count
  const enquiries = db.prepare('SELECT COUNT(*) AS count FROM enquiries').get().count

  res.json({ products, categories, enquiries })
})

/* -------------------------------------------------------
   ADMIN PRODUCTS
------------------------------------------------------- */

const cleanProduct = body => {
  const category = text(body.category, 100)
  const exists = getCategory(category)

  if (!exists) {
    throw new Error('Please select a valid category.')
  }

  const items = Array.isArray(body.items)
    ? body.items.map(item => text(item, 150)).filter(Boolean).slice(0, 100)
    : []

  return {
    name: text(body.name, 120) || 'Untitled',
    category,
    description: text(body.description, 1000),
    emoji: text(body.emoji, 12) || '🥥',
    image: text(body.image, 500),
    items: JSON.stringify(items)
  }
}

app.get('/api/admin/products', auth, (_req, res) => {
  const rows = db.prepare(
    'SELECT * FROM products ORDER BY position, id'
  ).all()

  res.json(rows.map(productOut))
})

app.post('/api/admin/products', auth, (req, res) => {
  try {
    const product = cleanProduct(req.body || {})
    const position = db.prepare(
      'SELECT COALESCE(MAX(position), -1) + 1 AS position FROM products'
    ).get().position

    const result = db.prepare(`
      INSERT INTO products
        (name, category, description, emoji, image, items, position)
      VALUES
        (@name, @category, @description, @emoji, @image, @items, @position)
    `).run({ ...product, position })

    res.status(201).json(getProduct(result.lastInsertRowid))
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

app.put('/api/admin/products/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const oldProduct = getProduct(id)

  if (!oldProduct) {
    return res.status(404).json({ error: 'Product not found.' })
  }

  try {
    const product = cleanProduct(req.body || {})

    db.prepare(`
      UPDATE products
      SET name = @name,
          category = @category,
          description = @description,
          emoji = @emoji,
          image = @image,
          items = @items
      WHERE id = @id
    `).run({ ...product, id })

    if (oldProduct.image !== product.image) {
      removeUploadIfUnused(oldProduct.image)
    }

    res.json(getProduct(id))
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

app.delete('/api/admin/products/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const product = getProduct(id)

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' })
  }

  db.prepare('DELETE FROM products WHERE id = ?').run(id)
  removeUploadIfUnused(product.image)

  res.json({ ok: true })
})

app.put('/api/admin/products/reorder', auth, (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : []
  const existing = db.prepare('SELECT id FROM products ORDER BY position, id').all()
    .map(row => row.id)

  if (ids.length !== existing.length || new Set(ids).size !== ids.length ||
      ids.some(id => !existing.includes(id))) {
    return res.status(400).json({ error: 'Invalid product order.' })
  }

  const update = db.prepare('UPDATE products SET position = ? WHERE id = ?')
  const transaction = db.transaction(() => ids.forEach((id, index) => update.run(index, id)))
  transaction()

  res.json({ ok: true })
})

/* -------------------------------------------------------
   ADMIN CATEGORIES
------------------------------------------------------- */

app.get('/api/admin/categories', auth, (_req, res) => {
  res.json(db.prepare('SELECT * FROM categories ORDER BY position, name').all())
})

app.post('/api/admin/categories', auth, (req, res) => {
  const body = req.body || {}
  const name = text(body.name, 100)

  if (!name) {
    return res.status(400).json({ error: 'Category name is required.' })
  }

  let id = makeSlug(body.id || name)

  if (getCategory(id)) id = `${id}-${Date.now()}`

  const position = db.prepare(
    'SELECT COALESCE(MAX(position), -1) + 1 AS position FROM categories'
  ).get().position

  db.prepare(`
    INSERT INTO categories (id, name, description, emoji, image, position, visible)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    name,
    text(body.description, 500),
    text(body.emoji, 12) || '🥥',
    text(body.image, 500),
    position,
    body.visible === false ? 0 : 1
  )

  res.status(201).json(getCategory(id))
})

app.put('/api/admin/categories/:id', auth, (req, res) => {
  const id = text(req.params.id, 100)
  const oldCategory = getCategory(id)

  if (!oldCategory) {
    return res.status(404).json({ error: 'Category not found.' })
  }

  const body = req.body || {}
  const name = text(body.name, 100)

  if (!name) {
    return res.status(400).json({ error: 'Category name is required.' })
  }

  db.prepare(`
    UPDATE categories
    SET name = ?, description = ?, emoji = ?, image = ?, visible = ?
    WHERE id = ?
  `).run(
    name,
    text(body.description, 500),
    text(body.emoji, 12) || '🥥',
    text(body.image, 500),
    body.visible === false ? 0 : 1,
    id
  )

  const updated = getCategory(id)

  if (oldCategory.image !== updated.image) {
    removeUploadIfUnused(oldCategory.image)
  }

  res.json(updated)
})

app.delete('/api/admin/categories/:id', auth, (req, res) => {
  const id = text(req.params.id, 100)
  const category = getCategory(id)

  if (!category) {
    return res.status(404).json({ error: 'Category not found.' })
  }

  const count = db.prepare(
    'SELECT COUNT(*) AS count FROM products WHERE category = ?'
  ).get(id).count

  if (count > 0) {
    return res.status(409).json({
      error: `This category contains ${count} product(s). Move or delete those products first.`
    })
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id)
  removeUploadIfUnused(category.image)

  res.json({ ok: true })
})

app.put('/api/admin/categories/reorder', auth, (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : []
  const existing = db.prepare('SELECT id FROM categories ORDER BY position, name').all()
    .map(row => row.id)

  if (ids.length !== existing.length || new Set(ids).size !== ids.length ||
      ids.some(id => !existing.includes(id))) {
    return res.status(400).json({ error: 'Invalid category order.' })
  }

  const update = db.prepare('UPDATE categories SET position = ? WHERE id = ?')
  const transaction = db.transaction(() => ids.forEach((id, index) => update.run(index, id)))
  transaction()

  res.json({ ok: true })
})

/* -------------------------------------------------------
   ADMIN WEBSITE SETTINGS / CONTENT
------------------------------------------------------- */

app.get('/api/admin/settings', auth, (_req, res) => {
  res.json(getSettings())
})

app.put('/api/admin/settings', auth, (req, res) => {
  const body = req.body || {}
  const update = db.prepare(`
    INSERT INTO site_settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `)

  const oldSettings = getSettings()
  const transaction = db.transaction(() => {
    for (const [key, value] of Object.entries(body)) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(key)) continue
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue
      update.run(key, text(value, 2000))
    }
  })

  transaction()

  const newSettings = getSettings()

  for (const key of Object.keys(body)) {
    if (oldSettings[key] && oldSettings[key] !== newSettings[key] &&
        isUploadedFile(oldSettings[key])) {
      removeUploadIfUnused(oldSettings[key])
    }
  }

  res.json(newSettings)
})

/* -------------------------------------------------------
   ADMIN ENQUIRIES
------------------------------------------------------- */

app.get('/api/admin/enquiries', auth, (_req, res) => {
  const rows = db.prepare(
    'SELECT * FROM enquiries ORDER BY id DESC LIMIT 500'
  ).all()

  res.json(rows.map(enquiryOut))
})

app.delete('/api/admin/enquiries/:id', auth, (req, res) => {
  const result = db.prepare('DELETE FROM enquiries WHERE id = ?').run(Number(req.params.id))

  if (!result.changes) {
    return res.status(404).json({ error: 'Enquiry not found.' })
  }

  res.json({ ok: true })
})

/* -------------------------------------------------------
   ERROR HANDLING
------------------------------------------------------- */

app.use((error, _req, res, _next) => {
  console.error(error)

  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: error.message })
  }

  res.status(400).json({
    error: error.message || 'Something went wrong.'
  })
})

/* -------------------------------------------------------
   FRONTEND STATIC FILES
------------------------------------------------------- */

app.use(express.static(DIST_DIR))

app.use((_req, res) => {
  const indexFile = path.join(DIST_DIR, 'index.html')

  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile)
  }

  res.status(404).send('Run "npm run build" first.')
})

app.listen(PORT, () => {
  console.log(`Sri Hari Coconuts running on http://localhost:${PORT}`)
  console.log(`SQLite database: ${DB_PATH}`)
  console.log(`Image uploads: ${UPLOAD_DIR}`)
})

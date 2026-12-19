import { useEffect, useMemo, useState } from 'react'
import seed from '../../shared/products.json'

const WA = '919000471114'
const MAIL = 'srihari99creations@gmail.com'

const CATS = {
  coco: ['Coconuts'],
  oil: ['Oils & Ghee'],
  inc: ['Camphor & Incense'],
  pooja: ['Pooja Essentials'],
  eat: ['Eating Essentials']
}

// ======================================
// PRODUCT IMAGE MAPPING
// ======================================

const PHOTO = {
  'Dry Coconut': '/images/coconut-hero.webp',

  'Oils & Ghee': '/images/oils-ghee.webp',
  'Oils': '/images/pooja-oil.webp',
  'Pure Ghee': '/images/cow-ghee.webp',

  'Camphor (Karpooram)': '/images/camphor.webp',
  'Agarbatti': '/images/agarbatti.webp',
  'Dhoop & Sambrani': '/images/sambrani.webp',

  'Sacred Pooja Powders': '/images/sacred-powders.webp',
  'Idols & Photo Frames': '/images/god-frames.webp',
  'Pooja Lamps & Diyas': '/images/clay-diya.webp',
  'Pooja Wicks': '/images/pooja-wicks.webp',
  'Pooja Samagri': '/images/turmeric-roots.webp',
  'Rudraksha & Malas': '/images/rudraksha-mala.webp',
  'Festival & Wedding Kits': '/images/abhishekam-kit.webp',

  'Eating Essentials': '/images/areca-plates.webp'
}

const CATEGORY_PHOTO = {
  coco: '/images/coconut-hero.webp',
  oil: '/images/oils-ghee.webp',
  inc: '/images/dhoop-sambrani.webp',
  pooja: '/images/abhishekam-kit.webp',
  eat: '/images/areca-plates.webp'
}

// Admin-uploaded image always takes priority.
// Choose the correct image for each product.
// Keep Admin-uploaded images, except the old incorrect turmeric
// image currently assigned to coconut products.
const productPhoto = p => {
  const uploadedImage = (p.image || '').trim()

  if (
    p.category === 'coco' &&
    (
      !uploadedImage ||
      uploadedImage.includes('turmeric-roots')
    )
  ) {
    return PHOTO['Dry Coconut']
  }

  return (
    uploadedImage ||
    PHOTO[p.name] ||
    CATEGORY_PHOTO[p.category] ||
    PHOTO['Pooja Samagri']
  )
}

const HERO_IMAGE =
  'https://www.bhimoneedecor.com/cdn/shop/articles/Bhimonee_Decor_Pure_Brass_Pooja_Thali_Set__A_Timeless_Essential_for_Daily_Worship.png?v=1778850619&width=1800'

const wa = t =>
  `https://wa.me/${WA}?text=${encodeURIComponent(t)}`

const api = async (u, o = {}) => {
  const r = await fetch(u, {
    method: o.method,
    headers: {
      'Content-Type': 'application/json',
      ...(o.token && {
        Authorization: 'Bearer ' + o.token
      })
    },
    body: o.body && JSON.stringify(o.body)
  })

  if (!r.ok) throw new Error(r.status)

  return r.json()
}

const goto = id =>
  document.getElementById(id)?.scrollIntoView({
    behavior: 'smooth'
  })

// ======================================
// ICON COMPONENT
// ======================================

const Icon = ({ name, size = 20 }) => {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),

    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    message: (
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7a2 2 0 0 1 1.73 2.03Z" />
    ),

    basket: (
      <>
        <path d="m5 9 2 11h10l2-11M3 9h18M9 9l3-6 3 6" />
      </>
    ),

    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),

    close: (
      <path d="m18 6-12 12M6 6l12 12" />
    ),

    check: (
      <path d="m5 12 4 4L19 6" />
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.basket}
    </svg>
  )
}

// ======================================
// ENQUIRY DRAWER
// ======================================

function Drawer({
  open,
  onClose,
  sel,
  setSel,
  products,
  offline
}) {
  const [f, setF] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    message: ''
  })

  const [state, setState] = useState('')

  const set = k => e =>
    setF({
      ...f,
      [k]: e.target.value
    })

  const text = () => [
    'Hello Sri Hari Coconuts, I would like to enquire about your products.',

    ...[
      ['Name', f.name],
      ['Phone', f.phone],
      ['Email', f.email],
      ['Address', f.address]
    ]
      .filter(x => x[1].trim())
      .map(x => x.join(': ')),

    ...(sel.length
      ? ['Items: ' + sel.join(', ')]
      : []),

    ...(f.message.trim()
      ? ['Message: ' + f.message]
      : [])
  ].join('\n')

  const save = async () => {
    try {
      await api('/api/enquiry', {
        method: 'POST',
        body: {
          ...f,
          items: sel
        }
      })

      return true
    } catch {
      return false
    }
  }

  const send = async () => {
    if (await save()) {
      setState('Enquiry sent! We will contact you soon.')
      setSel([])
    } else {
      location.href =
        `mailto:${MAIL}?subject=${encodeURIComponent('Enquiry from website')}&body=${encodeURIComponent(text())}`
    }
  }

  const sendWA = async () => {
    await save()
    window.open(wa(text()), '_blank')
  }

  return (
    <>
      <div
        className={'dim' + (open ? ' open' : '')}
        onClick={onClose}
      />

      <aside className={'drawer' + (open ? ' open' : '')}>
        <div className="dh">
          <h3>Product enquiry</h3>

          <button onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <p className="mut">
          All details are optional.
        </p>

        <label>
          Name (optional)
          <input
            value={f.name}
            onChange={set('name')}
            autoComplete="name"
          />
        </label>

        <label>
          Phone number (optional)
          <input
            value={f.phone}
            onChange={set('phone')}
            type="tel"
            autoComplete="tel"
          />
        </label>

        <label>
          Email (optional)
          <input
            value={f.email}
            onChange={set('email')}
            type="email"
            autoComplete="email"
          />
        </label>

        <label>
          Address (optional)
          <textarea
            rows="2"
            value={f.address}
            onChange={set('address')}
          />
        </label>

        <label>Selected items</label>

        <div className="sel">
          {sel.length
            ? sel.map(n => (
                <span key={n}>
                  {n}
                  <b
                    onClick={() =>
                      setSel(sel.filter(x => x !== n))
                    }
                  >
                    {' '}✕
                  </b>
                </span>
              ))
            : (
              <i className="mut">
                Nothing selected yet
              </i>
            )}
        </div>

        <select
          value=""
          onChange={e =>
            e.target.value &&
            setSel([
              ...new Set([...sel, e.target.value])
            ])
          }
        >
          <option value="">+ Add an item…</option>

          {products.map(p => (
            <option key={p.id} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>

        <label>
          Message (optional)
          <textarea
            rows="2"
            value={f.message}
            onChange={set('message')}
            placeholder="Quantity, special needs…"
          />
        </label>

        <button className="btn" onClick={send}>
          <Icon name="mail" size={17} />
          Send enquiry
        </button>

        <button className="btn g" onClick={sendWA}>
          <Icon name="message" size={17} />
          Send on WhatsApp
        </button>

        {state && (
          <p className="ok">{state}</p>
        )}

        {offline && (
          <p className="mut" style={{ fontSize: '.75rem' }}>
            Demo mode: Send Enquiry opens your email app.
          </p>
        )}
      </aside>
    </>
  )
}

// ======================================
// ADMIN PANEL
// ======================================

function Admin({ offline }) {
  const [tok, setTok] = useState(() => {
    try {
      return sessionStorage.getItem('tk') || ''
    } catch {
      return ''
    }
  })

  const uploadProductImage = async (file, index) => {
    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ]

    if (!allowedTypes.includes(file.type)) {
      flash('Please select JPG, PNG, WEBP or GIF.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      flash('Image must be smaller than 5 MB.')
      return
    }

    try {
      const formData = new FormData()
      formData.append('image', file)

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + tok
        },
        body: formData
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed')
      }

      edit(index, 'image', result.image)
      flash('Image uploaded. Now click Save.')
    } catch (error) {
      flash(error.message || 'Image upload failed.')
    }
  }

  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [tab, setTab] = useState('dashboard')
  const [products, setProducts] = useState([])
  const [siteCategories, setSiteCategories] = useState([])
  const [categories, setCategories] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [settings, setSettings] = useState({})
  const [stats, setStats] = useState({})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const request = async (url, options = {}) => {
    const headers = {
      ...(options.body instanceof FormData
        ? {}
        : options.body
          ? { 'Content-Type': 'application/json' }
          : {}),
      ...(tok
        ? { Authorization: `Bearer ${tok}` }
        : {})
    }

    const response = await fetch(url, {
      ...options,
      headers
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.message || `Request failed: ${response.status}`)
    }

    return data
  }

  const flash = message => {
    setNote(message)
    window.setTimeout(() => setNote(''), 3000)
  }

  const loadAll = async () => {
    setBusy(true)

    try {
      const [p, c, e, s, d] = await Promise.all([
        request('/api/admin/products'),
        request('/api/admin/categories'),
        request('/api/admin/enquiries'),
        request('/api/admin/settings'),
        request('/api/admin/dashboard')
      ])

      setProducts(Array.isArray(p) ? p : [])
      setCategories(Array.isArray(c) ? c : [])
      setEnquiries(Array.isArray(e) ? e : [])
      setSettings(s || {})
      setStats(d || {})
    } catch (error) {
      flash(error.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (tok) loadAll()
  }, [tok])

  const login = async () => {
    setErr('')

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed')
      }

      sessionStorage.setItem('tk', data.token)
      setTok(data.token)
    } catch (error) {
      setErr(error.message || 'Unable to login')
    }
  }

  const logout = () => {
    sessionStorage.removeItem('tk')
    setTok('')
    setPw('')
  }

  const updateProduct = (index, key, value) => {
    setProducts(current =>
      current.map((product, i) =>
        i === index ? { ...product, [key]: value } : product
      )
    )
  }

  const saveProduct = async (product, index) => {
    try {
      const body = {
        ...product,
        items: typeof product._items === 'string'
          ? product._items.split(',').map(x => x.trim()).filter(Boolean)
          : product.items || []
      }

      delete body._items

      const saved = product.id
        ? await request(`/api/admin/products/${product.id}`, {
            method: 'PUT',
            body: JSON.stringify(body)
          })
        : await request('/api/admin/products', {
            method: 'POST',
            body: JSON.stringify(body)
          })

      setProducts(current =>
        product.id
          ? current.map((item, i) => i === index ? saved : item)
          : [...current.slice(0, index), saved, ...current.slice(index + 1)]
      )

      flash('Product saved successfully')
    } catch (error) {
      flash(error.message)
    }
  }

  const deleteProduct = async product => {
    if (!window.confirm(`Delete "${product.name}"?`)) return

    try {
      if (product.id) {
        await request(`/api/admin/products/${product.id}`, {
          method: 'DELETE'
        })
      }

      setProducts(current => current.filter(item => item !== product))
      flash('Product deleted')
    } catch (error) {
      flash(error.message)
    }
  }

  const saveCategory = async category => {
    try {
      const saved = category.id
        ? await request(`/api/admin/categories/${category.id}`, {
            method: 'PUT',
            body: JSON.stringify(category)
          })
        : await request('/api/admin/categories', {
            method: 'POST',
            body: JSON.stringify(category)
          })

      setCategories(current =>
        category.id
          ? current.map(item => item.id === category.id ? saved : item)
          : [...current, saved]
      )

      flash('Category saved')
    } catch (error) {
      flash(error.message)
    }
  }

  const deleteCategory = async category => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return

    try {
      await request(`/api/admin/categories/${category.id}`, {
        method: 'DELETE'
      })

      setCategories(current =>
        current.filter(item => item.id !== category.id)
      )

      flash('Category deleted')
    } catch (error) {
      flash(error.message)
    }
  }

  const saveSettings = async () => {
    try {
      await request('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      })

      flash('Settings saved')
    } catch (error) {
      flash(error.message)
    }
  }

  const uploadImage = async file => {
    if (!file) return ''

    const form = new FormData()
    form.append('image', file)

    try {
      const result = await request('/api/admin/upload', {
        method: 'POST',
        body: form
      })

      return result.url || result.path || result.image || ''
    } catch (error) {
      flash(error.message)
      return ''
    }
  }

  const deleteEnquiry = async id => {
    if (!window.confirm('Delete this enquiry?')) return

    try {
      await request(`/api/admin/enquiries/${id}`, {
        method: 'DELETE'
      })

      setEnquiries(current => current.filter(item => item.id !== id))
      flash('Enquiry deleted')
    } catch (error) {
      flash(error.message)
    }
  }

  if (!tok) {
    return (
      <div className="login">
        <h2>Sri Hari Coconuts</h2>
        <p>Admin Login</p>

        <input
          type="password"
          placeholder="Enter admin password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && login()}
        />

        <button className="btn" onClick={login}>
          Login
        </button>

        {err && <p className="err">{err}</p>}

        <a href="#/">Back to website</a>
      </div>
    )
  }

  const nav = [
    ['dashboard', 'Dashboard'],
    ['products', 'Products'],
    ['categories', 'Categories'],
    ['settings', 'Website Settings'],
    ['enquiries', 'Enquiries']
  ]

  return (
    <div className="admin wrap">
      <div className="ah">
        <div>
          <h2>Sri Hari Coconuts</h2>
          <small>Website Administration</small>
        </div>

        <div>
          <a className="chip" href="#/">View Website</a>
          <button className="chip" onClick={loadAll}>Refresh</button>
          <button className="chip" onClick={logout}>Logout</button>
        </div>
      </div>

      <nav className="admin-nav">
        {nav.map(([key, label]) => (
          <button
            key={key}
            className={`chip ${tab === key ? 'on' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {note && <div className="toast">{note}</div>}
      {busy && <p>Loading administration data...</p>}

      {tab === 'dashboard' && (
        <section className="admin-section">
          <h2>Dashboard</h2>

          <div className="admin-stats">
            <div><small>Total Products</small><strong>{products.length}</strong></div>
            <div><small>Categories</small><strong>{categories.length}</strong></div>
            <div><small>Enquiries</small><strong>{enquiries.length}</strong></div>
          </div>

          <h3>Quick actions</h3>
          <div className="admin-actions">
            <button className="btn" onClick={() => setTab('products')}>Manage Products</button>
            <button className="btn" onClick={() => setTab('categories')}>Manage Categories</button>
            <button className="btn" onClick={() => setTab('settings')}>Edit Website</button>
            <button className="btn" onClick={() => setTab('enquiries')}>View Enquiries</button>
          </div>
        </section>
      )}

      {tab === 'products' && (
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>Products</h2>
              <p>Manage your existing products and their individual items.</p>
            </div>

            <button
              className="btn"
              onClick={() => setProducts(current => [
                ...current,
                {
                  name: '',
                  category: categories[0]?.id || 'coco',
                  description: '',
                  emoji: '',
                  image: '',
                  items: []
                }
              ])}
            >
              + Add Product
            </button>
          </div>

          {products.map((product, index) => (
            <article className="admin-product" key={product.id || `new-${index}`}>
              <div className="admin-product-heading">
                <strong>{product.name || 'New Product'}</strong>
                <span>ID: {product.id || 'Not saved'}</span>
              </div>

              <div className="admin-form-grid">
                <label>
                  Product name
                  <input
                    value={product.name || ''}
                    onChange={e => updateProduct(index, 'name', e.target.value)}
                  />
                </label>

                <label>
                  Category
                  <select
                    value={product.category || ''}
                    onChange={e => updateProduct(index, 'category', e.target.value)}
                  >
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-full">
                  Description
                  <textarea
                    rows="3"
                    value={product.description || ''}
                    onChange={e => updateProduct(index, 'description', e.target.value)}
                  />
                </label>

                <label className="admin-full">
                  Product items (comma separated)
                  <input
                    value={
                      product._items !== undefined
                        ? product._items
                        : (product.items || []).join(', ')
                    }
                    onChange={e => updateProduct(index, '_items', e.target.value)}
                    placeholder="Example: Small, Medium, Large"
                  />
                </label>

                <label className="admin-full">
                  Product image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={e => uploadProductImage(e.target.files?.[0], index)}
                  />
                </label>

                <label className="admin-full">
                  Image URL
                  <input
                    value={product.image || ''}
                    onChange={e => updateProduct(index, 'image', e.target.value)}
                  />
                </label>
              </div>

              {product.image && (
                <img
                  className="admin-preview"
                  src={product.image}
                  alt={product.name || 'Product preview'}
                />
              )}

              <div className="admin-actions">
                <button className="btn" onClick={() => saveProduct(product, index)}>
                  Save Product
                </button>

                <button className="chip" onClick={() => deleteProduct(product)}>
                  Delete Product
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === 'categories' && (
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>Categories</h2>
              <p>Manage the categories displayed on your website.</p>
            </div>

            <button
              className="btn"
              onClick={() => setCategories(current => [
                ...current,
                {
                  id: '',
                  name: '',
                  description: '',
                  emoji: '',
                  image: ''
                }
              ])}
            >
              + Add Category
            </button>
          </div>

          {categories.map((category, index) => (
            <CategoryEditor
              key={category.id || `new-category-${index}`}
              category={category}
              onSave={saveCategory}
              onDelete={deleteCategory}
              onUpload={uploadImage}
            />
          ))}
        </section>
      )}

      {tab === 'settings' && (
        <section className="admin-section">
          <h2>Website Settings</h2>
          <p>Edit your shop and homepage settings.</p>

          {Object.entries(settings).map(([key, value]) => (
            <label className="admin-setting" key={key}>
              {key.replaceAll('_', ' ')}
              <textarea
                rows="2"
                value={typeof value === 'string' ? value : JSON.stringify(value)}
                onChange={e => setSettings(current => ({
                  ...current,
                  [key]: e.target.value
                }))}
              />
            </label>
          ))}

          <button className="btn" onClick={saveSettings}>Save Website Settings</button>
        </section>
      )}

      {tab === 'enquiries' && (
        <section className="admin-section">
          <h2>Customer Enquiries ({enquiries.length})</h2>

          {!enquiries.length && <p>No enquiries received yet.</p>}

          {enquiries.map(enquiry => (
            <article className="enq" key={enquiry.id}>
              <strong>{enquiry.name || 'Customer'}</strong>
              <p>Phone: {enquiry.phone || '—'}</p>
              <p>Email: {enquiry.email || '—'}</p>
              <p>Address: {enquiry.address || '—'}</p>
              <p>Items: {(enquiry.items || []).join(', ') || '—'}</p>
              <p>Message: {enquiry.message || '—'}</p>
              <small>{enquiry.created_at || ''}</small>
              <div>
                {enquiry.phone && (
                  <a
                    className="chip"
                    href={`https://wa.me/${enquiry.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                )}
                <button className="chip" onClick={() => deleteEnquiry(enquiry.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}

function CategoryEditor({ category, onSave, onDelete, onUpload }) {
  const [form, setForm] = useState(category)

  const update = (key, value) => {
    setForm(current => ({ ...current, [key]: value }))
  }

  return (
    <article className="admin-product">
      <div className="admin-form-grid">
        <label>
          Category ID
          <input value={form.id || ''} disabled />
        </label>

        <label>
          Category name
          <input value={form.name || ''} onChange={e => update('name', e.target.value)} />
        </label>

        <label>
          Description
          <input value={form.description || ''} onChange={e => update('description', e.target.value)} />
        </label>

        <label>
          Emoji
          <input value={form.emoji || ''} onChange={e => update('emoji', e.target.value)} />
        </label>

        <label className="admin-full">
          Category image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={async e => {
              const url = await onUpload(e.target.files?.[0])
              if (url) update('image', url)
            }}
          />
        </label>

        <label className="admin-full">
          Image URL
          <input value={form.image || ''} onChange={e => update('image', e.target.value)} />
        </label>
      </div>

      {form.image && <img className="admin-preview" src={form.image} alt="Category preview" />}

      <div className="admin-actions">
        <button className="btn" onClick={() => onSave(form)}>Save Category</button>
        <button className="chip" onClick={() => onDelete(form)}>Delete Category</button>
      </div>
    </article>
  )
}

// ======================================
// MAIN WEBSITE
// ======================================

export default function App() {
  const [products, setProducts] = useState(
    seed.map((p, i) => ({
      ...p,
      id: p.id || 's' + i,
      image: p.image || '',
      items: p.items || []
    }))
  )
    const [siteCategories, setSiteCategories] = useState([])

  // Load category images saved through Admin.
  useEffect(() => {
    api('/api/categories')
      .then(data => {
        setSiteCategories(Array.isArray(data) ? data : [])
      })
      .catch(error => {
        console.error('Unable to load category images:', error)
      })
  }, [])
  const [offline, setOffline] = useState(false)
  const [hash, setHash] = useState(location.hash)

  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState([])
  const [open, setOpen] = useState(false)

  // Load products from existing backend
  useEffect(() => {
    api('/api/products')
      .then(data => {
        setProducts(
          Array.isArray(data)
            ? data.map(p => ({
                ...p,
                items: p.items || []
              }))
            : seed.map((p, i) => ({
                ...p,
                id: p.id || 's' + i,
                items: p.items || []
              }))
        )
      })
      .catch(() => setOffline(true))
  }, [])

  // Hash navigation
  useEffect(() => {
    const f = () => setHash(location.hash)

    addEventListener('hashchange', f)

    return () => removeEventListener('hashchange', f)
  }, [])

  // Drawer scrolling
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''

    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // Product filtering
  const list = useMemo(() =>
    products.filter(p =>
      (cat === 'all' || p.category === cat) &&
      (
        !q ||
        (
          (p.name || '') +
          ' ' +
          (p.items || []).join(' ')
        ).toLowerCase().includes(q.toLowerCase())
      )
    ),
    [products, cat, q]
  )

  const toggle = n =>
    setSel(s =>
      s.includes(n)
        ? s.filter(x => x !== n)
        : [...s, n]
    )

  const pick = c => {
    setCat(c)

    setTimeout(() => goto('products'), 50)
  }

  if (hash === '#/admin') {
    return <Admin offline={offline} />
  }

  return (
    <>
      {/* TOP BAR */}

      <div className="topbar">
        <div className="wrap">
          <span>
            <Icon name="pin" size={14} />
            Santa Bazar Road, Chirala – 523155
          </span>

          <span>
            <Icon name="phone" size={14} />

            <a href="tel:+919000471114">
              +91 90004 71114
            </a>

            &nbsp;|&nbsp;

            <Icon name="mail" size={14} />

            {MAIL}
          </span>
        </div>
      </div>

      {/* HEADER */}

      <header>
        <div className="wrap hd">
          <a
            className="logo"
            href="#/"
            aria-label="Sri Hari Coconuts home"
          >
            <span className="logo-mark">SH</span>

            <span>
              Sri Hari Coconuts
              <small>POOJA & DAILY ESSENTIALS</small>
            </span>
          </a>

          <div className="search">
            <input
              placeholder="Search camphor, agarbatti, ghee, malas…"
              value={q}
              onChange={e => {
                setQ(e.target.value)
                goto('products')
              }}
            />

            <span>
              <Icon name="search" />
            </span>
          </div>

          <button
            className="eq"
            onClick={() => setOpen(true)}
          >
            <Icon name="basket" size={17} />
            Enquiry
            <i>{sel.length}</i>
          </button>
        </div>

        {/* NAVIGATION */}

        <nav className="cnav">
          <div className="wrap">
            <button
              className={cat === 'all' ? 'on' : ''}
              onClick={() => pick('all')}
            >
              All Products
            </button>

            {Object.entries(CATS).map(([k, v]) => (
              <button
                key={k}
                className={cat === k ? 'on' : ''}
                onClick={() => pick(k)}
              >
                {v[0]}
              </button>
            ))}

            <button onClick={() => goto('visit')}>
              Visit Shop
            </button>
          </div>
        </nav>
      </header>

      {/* HERO */}

      <section className="hero">
        <div
          className="hero-photo"
          style={{
            backgroundImage:
              `linear-gradient(90deg,rgba(20,24,18,.82),rgba(20,24,18,.24)),url("${HERO_IMAGE}")`
          }}
        />

        <div className="wrap hero-content">
          <div className="hero-copy">
            <span className="eyebrow">
              SRI HARI COCONUTS · CHIRALA
            </span>

            <h1>
              Traditional essentials.
              <br />
              <em>Carefully chosen.</em>
            </h1>

            <p>
              Fresh coconuts, pooja samagri and everyday
              worship essentials for homes, temples and
              celebrations.
            </p>

            <div className="hero-actions">
              <button
                className="btn"
                onClick={() => pick('all')}
              >
                Explore products
                <Icon name="arrow" size={17} />
              </button>

              <button
                className="btn o"
                onClick={() => setOpen(true)}
              >
                Make an enquiry
              </button>
            </div>

            <div className="hero-note">
              <span>
                <Icon name="pin" size={15} />
                Santa Bazar Road, Chirala
              </span>

              <span>
                Serving homes & celebrations
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST INFORMATION */}

      <div className="trust">
        <div className="wrap">
          {[
            ['check', 'Carefully selected', 'Quality essentials'],
            ['basket', 'Everyday pooja needs', 'All in one place'],
            ['pin', 'Local Chirala shop', 'Visit us in person'],
            ['message', 'Bulk enquiries', 'Weddings and functions']
          ].map(t => (
            <div key={t[1]}>
              <span className="trust-icon">
                <Icon name={t[0]} size={21} />
              </span>

              <div>
                <b>{t[1]}</b>
                {t[2]}
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* =================================
          SHOP BY CATEGORY
          ONLY ONE CATEGORY SECTION
      ================================= */}

      <section className="category-section">
        <div className="wrap">
          <div className="st">
            <h2>Shop by Category</h2>

            <p>
              Everything for your daily worship
              and celebrations
            </p>
          </div>

          <div className="tiles">
            {Object.entries(CATS).map(([k, v]) => (
              <button
                type="button"
                key={k}
                className="tile"
                onClick={() => pick(k)}
              >
                <div className="category-photo">
                  <img
  src={
    siteCategories.find(category => category.id === k)?.image ||
    CATEGORY_PHOTO[k]
  }
  alt={v[0]}
  loading="lazy"
  onError={e => {
    e.currentTarget.onerror = null
    e.currentTarget.src = CATEGORY_PHOTO[k] || '/images/coconut-hero.webp'
  }}
/>
                </div>

                <b>{v[0]}</b>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =================================
          PRODUCTS
      ================================= */}

      <section
        id="products"
        style={{ background: '#fff' }}
      >
        <div className="wrap">
          <div className="st">
            <h2>
              {cat === 'all'
                ? 'Our Products'
                : CATS[cat][0]}
            </h2>

            <p>
              Add items to your enquiry list and
              we will get back to you
            </p>
          </div>

          <div className="grid">
            {list.map(p => (
              <div className="card" key={p.id}>
                <div className="pic">
                  <img
                    src={productPhoto(p)}
                    alt={p.name}
                    loading="lazy"
                   onError={e => {
  e.currentTarget.onerror = null
  e.currentTarget.src =
    CATEGORY_PHOTO[p.category] ||
    PHOTO['Pooja Samagri']
}}
                  />

                  <span className="tag">
                    {CATS[p.category]?.[0]}
                  </span>
                </div>

                <div className="cb">
                  <h3>{p.name}</h3>

                  <p>{p.description}</p>

                  {!!(p.items || []).length && (
                    <ul className="chips">
                      {p.items.slice(0, 5).map(t => (
                        <li key={t}>{t}</li>
                      ))}

                      {p.items.length > 5 && (
                        <li>
                          +{p.items.length - 5} more
                        </li>
                      )}
                    </ul>
                  )}

                  <div className="act">
                    <button
                      className={
                        'add' +
                        (sel.includes(p.name) ? ' on' : '')
                      }
                      onClick={() => toggle(p.name)}
                    >
                      {sel.includes(p.name)
                        ? 'Added'
                        : 'Add to Enquiry'}
                    </button>

                    <a
                      className="wb"
                      target="_blank"
                      rel="noopener"
                      href={wa(
                        'Hello, I want to know about ' + p.name
                      )}
                      title="Ask on WhatsApp"
                    >
                      <Icon name="message" size={18} />
                    </a>
                  </div>
                </div>
              </div>
            ))}

            {!list.length && (
              <p className="mut">
                No products match your search.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* BULK ENQUIRY */}

      <section className="cta">
        <div className="wrap">
          <div>
            <h2>
              Planning a wedding, festival or temple function?
            </h2>

            <p>
              Get bulk pooja items and coconuts at fair prices.
            </p>
          </div>

          <button
            className="btn"
            onClick={() => setOpen(true)}
          >
            Request a Quote
          </button>
        </div>
      </section>


{/* =================================
    VISIT OUR SHOP
================================= */}

<section id="visit">
  <div className="wrap">

    <div className="st">
      <h2>Visit Our Shop</h2>
      <p>We are happy to help you choose</p>
    </div>

    {/* SHOP PHOTOGRAPH */}
    <div className="shop-photo">
      <img
        src="/images/shop-front.webp"
        alt="Sri Hari Coconuts shop in Chirala"
        loading="lazy"
      />
    </div>

    {/* MAP AND SHOP DETAILS */}
    <div className="vgrid">

      {/* GOOGLE MAP */}
      <div className="shop-map">
        <iframe
          title="Sri Hari Coconuts location"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3838.6012062299756!2d80.3537728!3d15.824968299999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a4a443d591d036d%3A0x757dfd4354ace443!2sSri%20Hari%20Coconuts!5e0!3m2!1sen!2sin!4v1797575219096!5m2!1sen!2sin"
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      {/* SHOP DETAILS */}
      <div className="box shop-details">

        <h3>Shop Details</h3>

        <p>
          <Icon name="pin" size={17} />
          <b>Sri Hari Coconuts</b>,
          Opp. Venkatramana Jewellers,
          Near Nehru Vegetable Market,
          Santa Bazar Road,
          Chirala – 523155
        </p>

        <p>
          <Icon name="phone" size={16} />
          Owner: <b>Vishnu</b> –
          <a href="tel:+919000471114">
            +91 90004 71114
          </a>
        </p>

        <p>
          Proprietor: <b>Santharao</b>
        </p>

        <p>
          <Icon name="mail" size={16} />
          <a href={"mailto:" + MAIL}>
            {MAIL}
          </a>
        </p>

        <div className="shop-actions">

          <a
            className="btn"
            target="_blank"
            rel="noopener noreferrer"
            href="https://www.google.com/maps/search/?api=1&query=Sri+Hari+Coconuts+Santa+Bazar+Road+Chirala+523155"
          >
            <Icon name="pin" size={16} />
            Get Directions
          </a>

          <button
            className="btn alt2"
            onClick={() => setOpen(true)}
          >
            <Icon name="mail" size={16} />
            Enquiry
          </button>

        </div>

      </div>
    </div>
  </div>
</section>



      {/* FOOTER */}

      <footer>
        <div className="wrap fg">
          <div>
            <h3>Sri Hari Coconuts</h3>

            <p>
              coconuts and complete pooja essentials
              in Chirala.
            </p>
          </div>

          <div>
            <h4>Shop</h4>

            {Object.entries(CATS).map(([k, v]) => (
              <a
                key={k}
                onClick={() => pick(k)}
              >
                {v[0]}
              </a>
            ))}
          </div>

          <div>
            <h4>Contact</h4>

            <a href="tel:+919000471114">
              +91 90004 71114
            </a>

            <a href={'mailto:' + MAIL}>
              {MAIL}
            </a>

            <a
              target="_blank"
              rel="noopener"
              href={wa('Hello')}
            >
              WhatsApp us
            </a>
          </div>

          <div>
            <h4>Find us</h4>

            <p>
              Opp. Venkatramana Jewellers,
              Santa Bazar Road, Chirala – 523155
            </p>
          </div>
        </div>

        <div className="copy">
          © {new Date().getFullYear()} Sri Hari Coconuts
          {' · '}
          <a href="#/admin">Admin</a>
        </div>
      </footer>

      {/* FLOATING WHATSAPP */}

      <a
        className="waf"
        target="_blank"
        rel="noopener"
        href={wa(
          'Hello Sri Hari Coconuts, I would like to know more about your products.'
        )}
        title="Chat on WhatsApp"
      >
        <Icon name="message" size={25} />
      </a>

      {/* ENQUIRY DRAWER */}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        sel={sel}
        setSel={setSel}
        products={products}
        offline={offline}
      />
    </>
  )
}
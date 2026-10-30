/* eslint-disable no-undef */
import express from 'express'
import cors from 'cors'
import Database from 'better-sqlite3'
import path from 'path'
import os from 'os'

const app = express()
const PORT = 3456

app.use(cors())
app.use(express.json())

// Get database path
const appName = 'jonoob-fish'
const platform = os.platform()
let userDataPath

if (platform === 'win32') {
  userDataPath = path.join(process.env.APPDATA || '', appName)
} else if (platform === 'darwin') {
  userDataPath = path.join(os.homedir(), 'Library', 'Application Support', appName)
} else {
  userDataPath = path.join(os.homedir(), '.config', appName)
}

const dbPath = path.join(userDataPath, 'mahy-jonoub.db')

console.log('📊 DB Studio Server Starting...')
console.log(`📁 Database: ${dbPath}`)
console.log(`🌐 Server: http://localhost:${PORT}`)
console.log('')
console.log('⚠️  Press Ctrl+C to stop')
console.log('')

let db
try {
  db = new Database(dbPath)
  console.log('✅ Database connected successfully')
} catch (error) {
  console.error('❌ Failed to connect to database:', error.message)
  process.exit(1)
}

// API: Get all tables
app.get('/api/tables', (req, res) => {
  try {
    const tables = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all()

    const result = tables.map(table => {
      const count = db.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get()
      return { name: table.name, count: count.count }
    })

    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// API: Get table schema
app.get('/api/tables/:name/schema', (req, res) => {
  try {
    const schema = db.prepare(`PRAGMA table_info(${req.params.name})`).all()
    res.json(schema)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// API: Get table data with pagination
app.get('/api/tables/:name/data', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const offset = (page - 1) * limit

    const data = db.prepare(`SELECT * FROM ${req.params.name} LIMIT ? OFFSET ?`).all(limit, offset)
    const countResult = db.prepare(`SELECT COUNT(*) as count FROM ${req.params.name}`).get()

    res.json({
      data,
      pagination: {
        page,
        limit,
        total: countResult.count,
        totalPages: Math.ceil(countResult.count / limit)
      }
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// API: Execute custom query
app.post('/api/query', (req, res) => {
  try {
    const { sql } = req.body

    if (!sql) {
      return res.status(400).json({ error: 'SQL query is required' })
    }

    const stmt = db.prepare(sql)

    if (sql.trim().toUpperCase().startsWith('SELECT')) {
      const result = stmt.all()
      res.json({ type: 'select', data: result })
    } else {
      const result = stmt.run()
      res.json({
        type: 'mutation',
        changes: result.changes,
        lastInsertRowid: result.lastInsertRowid
      })
    }
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// API: Delete row
app.delete('/api/tables/:name/:id', (req, res) => {
  try {
    const { name, id } = req.params
    const result = db.prepare(`DELETE FROM ${name} WHERE id = ?`).run(id)
    res.json({ success: true, changes: result.changes })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Serve the UI
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DB Studio - Mahy Jonoub</title>
  
  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  
  <!-- Lucide Icons -->
  <script src="https://unpkg.com/lucide@latest"></script>
  
  <!-- Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  
  <style>
    @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');
    
    body {
      font-family: 'Vazirmatn', system-ui, -apple-system, sans-serif;
    }
    
    .font-mono {
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
    }
    
    /* Custom scrollbar */
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    ::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.05);
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(220, 38, 38, 0.3);
      border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(220, 38, 38, 0.5);
    }
    
    /* Animations */
    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateX(20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    
    .animate-slide-in {
      animation: slideIn 0.3s ease-out;
    }
    
    .animate-fade-in {
      animation: fadeIn 0.2s ease-out;
    }
    
    /* Gradient backgrounds */
    .gradient-bg {
      background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
    }
    
    .gradient-text {
      background: linear-gradient(135deg, #dc2626 0%, #f87171 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    
    /* Table hover effects */
    .table-row-hover {
      transition: all 0.2s ease;
    }
    
    .table-row-hover:hover {
      background-color: rgba(220, 38, 38, 0.05);
      transform: scale(1.001);
    }
    
    /* Sidebar item hover */
    .sidebar-item {
      transition: all 0.2s ease;
      position: relative;
      overflow: hidden;
    }
    
    .sidebar-item::before {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 3px;
      height: 100%;
      background: #dc2626;
      transform: scaleY(0);
      transition: transform 0.2s ease;
    }
    
    .sidebar-item:hover::before,
    .sidebar-item.active::before {
      transform: scaleY(1);
    }
    
    .sidebar-item.active {
      background: linear-gradient(90deg, rgba(220, 38, 38, 0.1) 0%, transparent 100%);
    }
    
    /* Button effects */
    .btn-hover {
      transition: all 0.2s ease;
      position: relative;
      overflow: hidden;
    }
    
    .btn-hover:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
    
    .btn-hover:active {
      transform: translateY(0);
    }
    
    /* Toast */
    .toast {
      animation: slideIn 0.3s ease-out;
    }
    
    /* Code editor */
    .query-editor {
      background: #1e1e1e;
      color: #d4d4d4;
      border: 1px solid #333;
    }
    
    .query-editor:focus {
      outline: none;
      border-color: #dc2626;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
    }
    
    /* Badge pulse */
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    
    .badge-pulse {
      animation: pulse 2s ease-in-out infinite;
    }
  </style>
</head>
<body class="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
  <!-- Toast Container -->
  <div id="toastContainer" class="fixed top-4 left-4 z-50 space-y-2"></div>
  
  <!-- Header -->
  <header class="gradient-bg text-white shadow-lg">
    <div class="container mx-auto px-6 py-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="bg-white/20 backdrop-blur-sm p-2 rounded-lg">
            <i data-lucide="database" class="w-6 h-6"></i>
          </div>
          <div>
            <h1 class="text-2xl font-bold">DB Studio</h1>
            <p class="text-sm text-white/80">Mahy Jonoub Database Manager</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <div class="bg-white/10 backdrop-blur-sm px-4 py-2 rounded-lg flex items-center gap-2">
            <i data-lucide="hard-drive" class="w-4 h-4"></i>
            <span class="text-sm font-mono">mahy-jonoub.db</span>
          </div>
          <button onclick="refreshAll()" class="bg-white/10 backdrop-blur-sm hover:bg-white/20 px-4 py-2 rounded-lg flex items-center gap-2 transition-all btn-hover">
            <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            <span class="text-sm">Refresh</span>
          </button>
        </div>
      </div>
    </div>
  </header>
  
  <!-- Main Layout -->
  <div class="container mx-auto px-6 py-6">
    <div class="grid grid-cols-12 gap-6">
      <!-- Sidebar -->
      <aside class="col-span-12 lg:col-span-3">
        <div class="bg-white rounded-xl shadow-lg overflow-hidden sticky top-6">
          <div class="p-4 border-b border-slate-200">
            <h2 class="text-lg font-bold flex items-center gap-2">
              <i data-lucide="table" class="w-5 h-5 text-red-600"></i>
              <span>Tables</span>
            </h2>
            <div class="mt-3 relative">
              <input 
                type="text" 
                id="searchTables" 
                placeholder="Search tables..." 
                class="w-full px-3 py-2 pr-9 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 transition-all"
                oninput="filterTables(this.value)"
              >
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2"></i>
            </div>
          </div>
          <div class="max-h-[calc(100vh-280px)] overflow-y-auto p-2">
            <ul id="tableList" class="space-y-1"></ul>
          </div>
        </div>
      </aside>
      
      <!-- Main Content -->
      <main class="col-span-12 lg:col-span-9">
        <div id="content" class="bg-white rounded-xl shadow-lg p-6 min-h-[600px]">
          <div class="flex flex-col items-center justify-center h-full text-slate-400 py-20">
            <i data-lucide="database" class="w-16 h-16 mb-4 opacity-30"></i>
            <p class="text-lg font-medium">یک جدول را از لیست انتخاب کنید</p>
            <p class="text-sm mt-2">داده‌های جدول نمایش داده خواهد شد</p>
          </div>
        </div>
      </main>
    </div>
  </div>
  
  <script>
    // Initialize Lucide Icons
    lucide.createIcons()
    
    let currentTable = null
    let currentPage = 1
    let allTables = []
    
    // Toast notification
    function showToast(message, type = 'success') {
      const toast = document.createElement('div')
      const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500'
      }
      const icons = {
        success: 'check-circle',
        error: 'x-circle',
        info: 'info'
      }
      
      toast.className = \`toast \${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 min-w-[300px]\`
      toast.innerHTML = \`
        <i data-lucide="\${icons[type]}" class="w-5 h-5"></i>
        <span class="text-sm font-medium">\${message}</span>
      \`
      
      document.getElementById('toastContainer').appendChild(toast)
      lucide.createIcons()
      
      setTimeout(() => {
        toast.style.opacity = '0'
        toast.style.transform = 'translateX(-20px)'
        setTimeout(() => toast.remove(), 300)
      }, 3000)
    }
    
    async function loadTables() {
      const res = await fetch('/api/tables')
      allTables = await res.json()
      renderTables(allTables)
    }
    
    function renderTables(tables) {
      const list = document.getElementById('tableList')
      list.innerHTML = tables.map(t => \`
        <li class="sidebar-item px-3 py-2 cursor-pointer rounded-lg" onclick="selectTable('\${t.name}', this)">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i data-lucide="table-2" class="w-4 h-4 text-red-600"></i>
              <span class="font-medium text-sm">\${t.name}</span>
            </div>
            <span class="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">\${t.count}</span>
          </div>
        </li>
      \`).join('')
      lucide.createIcons()
    }
    
    function filterTables(query) {
      const filtered = allTables.filter(t => 
        t.name.toLowerCase().includes(query.toLowerCase())
      )
      renderTables(filtered)
    }
    
    async function selectTable(name, element) {
      currentTable = name
      currentPage = 1
      
      document.querySelectorAll('.sidebar-item').forEach(li => li.classList.remove('active'))
      element.classList.add('active')
      
      await loadTableData()
    }
    
    async function loadTableData() {
      if (!currentTable) return
      
      const content = document.getElementById('content')
      content.innerHTML = \`
        <div class="flex items-center justify-center py-20">
          <div class="flex items-center gap-3 text-slate-500">
            <i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i>
            <span>در حال بارگذاری...</span>
          </div>
        </div>
      \`
      lucide.createIcons()
      
      const res = await fetch(\`/api/tables/\${currentTable}/data?page=\${currentPage}&limit=50\`)
      const result = await res.json()
      
      if (result.data.length === 0) {
        content.innerHTML = \`
          <div class="flex flex-col items-center justify-center py-20 text-slate-400">
            <i data-lucide="inbox" class="w-16 h-16 mb-4 opacity-30"></i>
            <p class="text-lg font-medium">جدول خالی است</p>
            <p class="text-sm mt-2">هیچ داده‌ای وجود ندارد</p>
          </div>
        \`
        lucide.createIcons()
        return
      }

      const columns = Object.keys(result.data[0])
      const html = \`
        <div class="animate-fade-in">
          <!-- Header -->
          <div class="flex items-center justify-between mb-6 pb-4 border-b border-slate-200">
            <div>
              <h2 class="text-2xl font-bold gradient-text">\${currentTable}</h2>
              <p class="text-sm text-slate-500 mt-1">\${result.pagination.total} ردیف یافت شد</p>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium badge-pulse">
                <i data-lucide="activity" class="w-3 h-3 inline-block ml-1"></i>
                Active
              </span>
            </div>
          </div>
          
          <!-- Table -->
          <div class="overflow-x-auto rounded-lg border border-slate-200">
            <table class="w-full">
              <thead class="bg-slate-50 border-b border-slate-200">
                <tr>
                  \${columns.map(col => \`<th class="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">\${col}</th>\`).join('')}
                  <th class="px-4 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                \${result.data.map((row, idx) => \`
                  <tr class="table-row-hover \${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}">
                    \${columns.map(col => \`
                      <td class="px-4 py-3 text-sm text-slate-700 font-mono">
                        \${row[col] !== null ? 
                          (typeof row[col] === 'string' && row[col].length > 50 ? 
                            '<span title="' + row[col] + '">' + row[col].substring(0, 50) + '...</span>' : 
                            row[col]) : 
                          '<span class="text-slate-300">NULL</span>'}
                      </td>
                    \`).join('')}
                    <td class="px-4 py-3 text-center">
                      <button 
                        onclick="deleteRow(\${row.id})" 
                        class="text-red-600 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-all btn-hover"
                        title="حذف"
                      >
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                      </button>
                    </td>
                  </tr>
                \`).join('')}
              </tbody>
            </table>
          </div>
          
          <!-- Pagination -->
          <div class="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
            <div class="text-sm text-slate-500">
              صفحه \${currentPage} از \${result.pagination.totalPages}
            </div>
            <div class="flex items-center gap-2">
              <button 
                onclick="changePage(-1)" 
                \${currentPage === 1 ? 'disabled' : ''}
                class="flex items-center gap-1 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all btn-hover"
              >
                <i data-lucide="chevron-right" class="w-4 h-4"></i>
                قبلی
              </button>
              <button 
                onclick="changePage(1)" 
                \${currentPage === result.pagination.totalPages ? 'disabled' : ''}
                class="flex items-center gap-1 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all btn-hover"
              >
                بعدی
                <i data-lucide="chevron-left" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
          
          <!-- Query Editor -->
          <div class="mt-8 pt-6 border-t border-slate-200">
            <h3 class="text-lg font-bold mb-4 flex items-center gap-2">
              <i data-lucide="code" class="w-5 h-5 text-red-600"></i>
              <span>Query Editor</span>
            </h3>
            <div class="space-y-3">
              <textarea 
                id="queryBox" 
                class="query-editor w-full h-32 px-4 py-3 rounded-lg font-mono text-sm resize-none"
                placeholder="SELECT * FROM \${currentTable} WHERE ..."
              ></textarea>
              <div class="flex items-center gap-2">
                <button 
                  onclick="executeQuery()" 
                  class="flex items-center gap-2 px-6 py-2.5 gradient-bg text-white rounded-lg font-medium hover:opacity-90 transition-all btn-hover shadow-lg shadow-red-500/20"
                >
                  <i data-lucide="play" class="w-4 h-4"></i>
                  اجرا کوئری
                </button>
                <button 
                  onclick="document.getElementById('queryBox').value = ''" 
                  class="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-all btn-hover"
                >
                  <i data-lucide="x" class="w-4 h-4"></i>
                  پاک کردن
                </button>
              </div>
            </div>
            <div id="queryResult" class="mt-4"></div>
          </div>
        </div>
      \`
      
      content.innerHTML = html
      lucide.createIcons()
    }

    async function changePage(delta) {
      currentPage += delta
      await loadTableData()
    }

    async function deleteRow(id) {
      if (!confirm('آیا مطمئن هستید؟')) return
      
      const res = await fetch(\`/api/tables/\${currentTable}/\${id}\`, { method: 'DELETE' })
      const result = await res.json()
      
      if (result.success) {
        showToast('ردیف با موفقیت حذف شد', 'success')
        await loadTableData()
        await loadTables()
      } else {
        showToast('خطا: ' + result.error, 'error')
      }
    }

    async function executeQuery() {
      const sql = document.getElementById('queryBox').value
      if (!sql.trim()) {
        showToast('لطفاً یک کوئری وارد کنید', 'error')
        return
      }
      
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      })
      const result = await res.json()
      
      if (result.error) {
        document.getElementById('queryResult').innerHTML = \`
          <div class="bg-red-50 border border-red-200 rounded-lg p-4 animate-fade-in">
            <div class="flex items-start gap-3">
              <i data-lucide="x-circle" class="w-5 h-5 text-red-600 mt-0.5"></i>
              <div>
                <p class="font-medium text-red-800">خطا در اجرای کوئری</p>
                <p class="text-sm text-red-600 mt-1 font-mono">\${result.error}</p>
              </div>
            </div>
          </div>
        \`
        lucide.createIcons()
        showToast('خطا در اجرای کوئری', 'error')
        return
      }
      
      if (result.type === 'select') {
        if (result.data.length === 0) {
          document.getElementById('queryResult').innerHTML = \`
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 animate-fade-in">
              <div class="flex items-center gap-2 text-blue-700">
                <i data-lucide="info" class="w-5 h-5"></i>
                <p class="font-medium">نتیجه‌ای یافت نشد</p>
              </div>
            </div>
          \`
          lucide.createIcons()
          return
        }
        
        const columns = Object.keys(result.data[0])
        const html = \`
          <div class="animate-fade-in">
            <div class="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <div class="flex items-center gap-2 text-green-700">
                <i data-lucide="check-circle" class="w-5 h-5"></i>
                <p class="font-medium">\${result.data.length} ردیف یافت شد</p>
              </div>
            </div>
            <div class="overflow-x-auto rounded-lg border border-slate-200">
              <table class="w-full">
                <thead class="bg-slate-50 border-b border-slate-200">
                  <tr>\${columns.map(col => \`<th class="px-4 py-2 text-right text-xs font-semibold text-slate-600 uppercase">\${col}</th>\`).join('')}</tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  \${result.data.map(row => \`<tr class="table-row-hover">\${columns.map(col => \`<td class="px-4 py-2 text-sm font-mono">\${row[col] !== null ? row[col] : '<span class="text-slate-300">NULL</span>'}</td>\`).join('')}</tr>\`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        \`
        document.getElementById('queryResult').innerHTML = html
        lucide.createIcons()
        showToast(\`\${result.data.length} ردیف یافت شد\`, 'success')
      } else {
        document.getElementById('queryResult').innerHTML = \`
          <div class="bg-green-50 border border-green-200 rounded-lg p-4 animate-fade-in">
            <div class="flex items-start gap-3">
              <i data-lucide="check-circle" class="w-5 h-5 text-green-600 mt-0.5"></i>
              <div>
                <p class="font-medium text-green-800">کوئری با موفقیت اجرا شد</p>
                <p class="text-sm text-green-600 mt-1">تعداد تغییرات: \${result.changes}</p>
                \${result.lastInsertRowid ? \`<p class="text-sm text-green-600">آخرین ID: \${result.lastInsertRowid}</p>\` : ''}
              </div>
            </div>
          </div>
        \`
        lucide.createIcons()
        showToast('کوئری با موفقیت اجرا شد', 'success')
        await loadTableData()
        await loadTables()
      }
    }
    
    function refreshAll() {
      loadTables()
      if (currentTable) {
        loadTableData()
      }
      showToast('داده‌ها به‌روزرسانی شدند', 'info')
    }

    loadTables()
  </script>
</body>
</html>
  `)
})

app.listen(PORT, () => {
  console.log('✅ Server running at http://localhost:' + PORT)
})
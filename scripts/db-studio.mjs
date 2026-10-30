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
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'IRANSansX', Tahoma, sans-serif; background: #f5f5f5; padding: 20px; }
    .container { max-width: 1400px; margin: 0 auto; }
    h1 { color: #dc2626; margin-bottom: 20px; }
    .layout { display: grid; grid-template-columns: 250px 1fr; gap: 20px; }
    .sidebar { background: white; border-radius: 8px; padding: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .main { background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .table-list { list-style: none; }
    .table-list li { padding: 10px; cursor: pointer; border-radius: 4px; margin-bottom: 5px; }
    .table-list li:hover { background: #f0f0f0; }
    .table-list li.active { background: #dc2626; color: white; }
    .table-name { font-weight: bold; }
    .table-count { font-size: 12px; opacity: 0.7; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { padding: 10px; text-align: right; border: 1px solid #ddd; }
    th { background: #f9f9f9; font-weight: bold; }
    tr:hover { background: #f9f9f9; }
    .btn { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; }
    .btn-primary { background: #dc2626; color: white; }
    .btn-secondary { background: #6b7280; color: white; }
    .btn-danger { background: #ef4444; color: white; }
    .btn:hover { opacity: 0.9; }
    .query-box { width: 100%; height: 120px; font-family: monospace; padding: 10px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 10px; }
    .result { margin-top: 20px; padding: 15px; background: #f9f9f9; border-radius: 4px; }
    .pagination { display: flex; gap: 10px; justify-content: center; margin-top: 15px; }
    .empty { text-align: center; padding: 40px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 DB Studio - Mahy Jonoub</h1>
    <div class="layout">
      <div class="sidebar">
        <h3 style="margin-bottom: 15px;">Tables</h3>
        <ul class="table-list" id="tableList"></ul>
      </div>
      <div class="main">
        <div id="content">
          <div class="empty">
            <p>یک جدول را از لیست سمت راست انتخاب کنید</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    let currentTable = null
    let currentPage = 1

    async function loadTables() {
      const res = await fetch('/api/tables')
      const tables = await res.json()
      const list = document.getElementById('tableList')
      list.innerHTML = tables.map(t => \`
        <li onclick="selectTable('\${t.name}')">
          <div class="table-name">\${t.name}</div>
          <div class="table-count">\${t.count} ردیف</div>
        </li>
      \`).join('')
    }

    async function selectTable(name) {
      currentTable = name
      currentPage = 1
      document.querySelectorAll('.table-list li').forEach(li => li.classList.remove('active'))
      event.target.closest('li').classList.add('active')
      await loadTableData()
    }

    async function loadTableData() {
      if (!currentTable) return
      
      const res = await fetch(\`/api/tables/\${currentTable}/data?page=\${currentPage}&limit=50\`)
      const result = await res.json()
      
      if (result.data.length === 0) {
        document.getElementById('content').innerHTML = '<div class="empty">جدول خالی است</div>'
        return
      }

      const columns = Object.keys(result.data[0])
      const html = \`
        <h2>\${currentTable} (\${result.pagination.total} ردیف)</h2>
        <table>
          <thead>
            <tr>
              \${columns.map(col => \`<th>\${col}</th>\`).join('')}
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            \${result.data.map(row => \`
              <tr>
                \${columns.map(col => \`<td>\${row[col] !== null ? row[col] : '-'}</td>\`).join('')}
                <td>
                  <button class="btn btn-danger" onclick="deleteRow(\${row.id})">حذف</button>
                </td>
              </tr>
            \`).join('')}
          </tbody>
        </table>
        <div class="pagination">
          <button class="btn btn-secondary" onclick="changePage(-1)" \${currentPage === 1 ? 'disabled' : ''}>قبلی</button>
          <span>صفحه \${currentPage} از \${result.pagination.totalPages}</span>
          <button class="btn btn-secondary" onclick="changePage(1)" \${currentPage === result.pagination.totalPages ? 'disabled' : ''}>بعدی</button>
        </div>
        <h3 style="margin-top: 30px;">اجرای کوئری</h3>
        <textarea class="query-box" id="queryBox" placeholder="SELECT * FROM \${currentTable} WHERE ..."></textarea>
        <button class="btn btn-primary" onclick="executeQuery()">اجرا</button>
        <div id="queryResult"></div>
      \`
      
      document.getElementById('content').innerHTML = html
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
        alert('ردیف حذف شد')
        await loadTableData()
      } else {
        alert('خطا: ' + result.error)
      }
    }

    async function executeQuery() {
      const sql = document.getElementById('queryBox').value
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      })
      const result = await res.json()
      
      if (result.error) {
        document.getElementById('queryResult').innerHTML = \`<div class="result" style="color: red;">خطا: \${result.error}</div>\`
        return
      }
      
      if (result.type === 'select') {
        if (result.data.length === 0) {
          document.getElementById('queryResult').innerHTML = '<div class="result">نتیجه‌ای یافت نشد</div>'
          return
        }
        
        const columns = Object.keys(result.data[0])
        const html = \`
          <div class="result">
            <table>
              <thead>
                <tr>\${columns.map(col => \`<th>\${col}</th>\`).join('')}</tr>
              </thead>
              <tbody>
                \${result.data.map(row => \`<tr>\${columns.map(col => \`<td>\${row[col] !== null ? row[col] : '-'}</td>\`).join('')}</tr>\`).join('')}
              </tbody>
            </table>
          </div>
        \`
        document.getElementById('queryResult').innerHTML = html
      } else {
        document.getElementById('queryResult').innerHTML = \`
          <div class="result">
            <p>کوئری با موفقیت اجرا شد</p>
            <p>تعداد تغییرات: \${result.changes}</p>
            \${result.lastInsertRowid ? \`<p>آخرین ID: \${result.lastInsertRowid}</p>\` : ''}
          </div>
        \`
      }
    }

    loadTables()
  </script>
</body>
</html>
  `)
})

app.listen(PORT, () => {
  console.log('Database studio connected successfully')
})
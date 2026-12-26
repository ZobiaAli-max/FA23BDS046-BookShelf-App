const express = require('express');
const mysql = require('mysql2/promise');
const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: false }));
// Evaluation changes this variable to verify the response-time alert.
// Keep it at zero for normal operation and restore it after testing.
const responseDelaySeconds = () => Math.max(0, Number.parseInt(process.env.RESPONSE_DELAY || '0', 10) || 0);
const waitForResponseDelay = () => new Promise(resolve => setTimeout(resolve, responseDelaySeconds() * 1000));
let pool;
async function initDb() {
  for (let i = 0; i < 30; i++) {
    try {
      pool = mysql.createPool({host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || 'rootpass', database: process.env.DB_NAME || 'shelfdb', allowPublicKeyRetrieval: true});
      await pool.query('CREATE TABLE IF NOT EXISTS books (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(100) NOT NULL, author VARCHAR(100), genre VARCHAR(20) DEFAULT \'Other\', is_read BOOLEAN DEFAULT FALSE)');
      return;
    } catch (e) { console.log('Waiting for database...', e.code, e.message); await new Promise(r => setTimeout(r, 2000)); }
  }
  throw new Error('Database not reachable');
}
const back = (res, key, text) => res.redirect('/?' + key + '=' + encodeURIComponent(text));
app.get('/', async (req, res) => {
  await waitForResponseDelay();
  const q = (req.query.q || '').trim();
  const [books] = q ? await pool.query('SELECT * FROM books WHERE title LIKE ? ORDER BY id DESC', ['%' + q + '%']) : await pool.query('SELECT * FROM books ORDER BY id DESC');
  res.render('index', { books, q, msg: req.query.msg || '', error: req.query.error || '' });
});
app.post('/add', async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return back(res, 'error', 'Title is required');
  if (title.length > 100) return back(res, 'error', 'Title must be at most 100 characters');
  await pool.query('INSERT INTO books (title, author, genre) VALUES (?,?,?)', [title, (req.body.author || '').slice(0, 100), req.body.genre || 'Other']);
  back(res, 'msg', 'Book added successfully');
});
app.post('/markread/:id', async (req, res) => { await pool.query('UPDATE books SET is_read = TRUE WHERE id = ?', [req.params.id]); res.redirect('/'); });
app.post('/delete/:id', async (req, res) => { await pool.query('DELETE FROM books WHERE id = ?', [req.params.id]); res.redirect('/'); });
app.get('/about', (req, res) => res.render('about'));
app.get('/health', (req, res) => res.send('OK'));
initDb().then(() => app.listen(5000, () => console.log('BookShelf running on port 5000')));

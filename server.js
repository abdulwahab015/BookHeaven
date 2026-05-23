const express = require('express');
const sql = require('mssql');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'bookstore_secret';

app.use(cors());
app.use(express.json());

const dbConfig = {
  server: process.env.DB_SERVER || 'localhost',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
  database: process.env.DB_NAME || 'bookstore_db',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    trustServerCertificate: true,
    enableArithAbort: true,
    encrypt: String(process.env.DB_ENCRYPT || 'false').toLowerCase() === 'true',
  },
};

let poolPromise;
const getPool = async () => {
  if (!poolPromise) poolPromise = sql.connect(dbConfig);
  return poolPromise;
};

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'no token provided.' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'invalid or expired token.' });
    req.user = user;
    next();
  });
};

const isAdmin = (req, res, next) =>
  req.user.role_id !== 1 ? res.status(403).json({ message: 'admin access only.' }) : next();

const signToken = (user) =>
  jwt.sign(
    { user_id: user.user_id, role_id: user.role_id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: '24h' },
  );

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, and password are required.' });
    }

    const pool = await getPool();
    const existing = await pool.request().input('email', sql.VarChar, email)
      .query('select user_id from users where email = @email');
    if (existing.recordset.length) {
      return res.status(409).json({ message: 'email already registered.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const inserted = await pool.request()
      .input('name', sql.VarChar, name)
      .input('email', sql.VarChar, email)
      .input('password', sql.VarChar, hash)
      .input('phone', sql.VarChar, phone || null)
      .input('address', sql.VarChar, address || null)
      .query(`insert into users (role_id, name, email, password, phone, address)
              output inserted.user_id
              values (2, @name, @email, @password, @phone, @address)`);

    const userId = inserted.recordset[0].user_id;
    await pool.request().input('uid', sql.Int, userId)
      .query('insert into wallets (user_id, balance) values (@uid, 0.00)');

    res.status(201).json({ message: 'account created.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password required.' });
    }

    const pool = await getPool();
    const r = await pool.request().input('email', sql.VarChar, email)
      .query('select * from users where email = @email');
    if (!r.recordset.length) return res.status(401).json({ message: 'invalid credentials.' });

    const user = r.recordset[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'invalid credentials.' });

    res.json({ token: signToken(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/genres', async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query('select genre_id, genre_name from genres order by genre_name');
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/books', async (req, res) => {
  try {
    const { search, genre, author, min_price, max_price } = req.query;
    const pool = await getPool();
    const req2 = pool.request();
    let q = `select b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url,
                    round(avg(cast(rv.rating as decimal(5,2))), 2) as avg_rating,
                    count(rv.review_id) as review_count
             from books b
             join authors a on b.author_id = a.author_id
             join genres g on b.genre_id = g.genre_id
             left join reviews rv on b.book_id = rv.book_id
             where 1=1`;

    if (genre) {
      q += ' and g.genre_name = @genre';
      req2.input('genre', sql.VarChar, genre);
    }
    if (author) {
      q += ' and a.author_name like @author';
      req2.input('author', sql.VarChar, `%${author}%`);
    }
    if (min_price) {
      q += ' and b.price >= @min_price';
      req2.input('min_price', sql.Decimal, min_price);
    }
    if (max_price) {
      q += ' and b.price <= @max_price';
      req2.input('max_price', sql.Decimal, max_price);
    }
    if (search) {
      q += ' and (b.title like @search or a.author_name like @search)';
      req2.input('search', sql.VarChar, `%${search}%`);
    }

    q += ` group by b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url
           order by b.title`;
    const r = await req2.query(q);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/books/top5', async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      select top 5
          b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url,
          round(avg(cast(r.rating as decimal(5,2))), 2) as avg_rating,
          count(r.review_id) as review_count
      from books b
      join authors a on b.author_id = a.author_id
      join genres g on b.genre_id = g.genre_id
      left join reviews r on b.book_id = r.book_id
      group by b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url
      order by avg_rating desc`);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/books/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().input('id', sql.Int, req.params.id).query(`
      select b.*, a.author_name, g.genre_name,
             round(avg(cast(rv.rating as decimal(5,2))), 2) as avg_rating,
             count(rv.review_id) as review_count
      from books b
      join authors a on b.author_id = a.author_id
      join genres g on b.genre_id = g.genre_id
      left join reviews rv on b.book_id = rv.book_id
      where b.book_id = @id
      group by b.book_id, b.title, b.author_id, b.genre_id, b.price, b.stock, b.description,
               b.cover_url, b.created_at, a.author_name, g.genre_name`);
    if (!r.recordset.length) return res.status(404).json({ message: 'book not found.' });
    res.json(r.recordset[0]);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/books', authenticate, isAdmin, async (req, res) => {
  try {
    const { title, author_id, genre_id, price, stock = 0, description, cover_url } = req.body;
    if (!title || !author_id || !genre_id || price == null) {
      return res.status(400).json({ message: 'title, author_id, genre_id, and price are required.' });
    }

    const pool = await getPool();
    const r = await pool.request()
      .input('title', sql.VarChar, title)
      .input('author_id', sql.Int, author_id)
      .input('genre_id', sql.Int, genre_id)
      .input('price', sql.Decimal, price)
      .input('stock', sql.Int, stock)
      .input('description', sql.VarChar, description || null)
      .input('cover_url', sql.VarChar, cover_url || null)
      .query(`insert into books (title, author_id, genre_id, price, stock, description, cover_url)
              output inserted.book_id
              values (@title, @author_id, @genre_id, @price, @stock, @description, @cover_url)`);

    const newId = r.recordset[0].book_id;
    if (stock > 0) {
      await pool.request()
        .input('bid', sql.Int, newId)
        .input('qty', sql.Int, stock)
        .input('uid', sql.Int, req.user.user_id)
        .query(`insert into stock_log (book_id, change_qty, reason, changed_by)
                values (@bid, @qty, 'initial stock', @uid)`);
    }

    res.status(201).json({ message: 'book added.', book_id: newId });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.delete('/api/books/:id', authenticate, isAdmin, async (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isFinite(bookId)) return res.status(400).json({ message: 'invalid book id.' });

  let transaction;
  try {
    const pool = await getPool();
    const exists = await pool.request().input('id', sql.Int, bookId)
      .query('select 1 as ok from books where book_id = @id');
    if (!exists.recordset.length) return res.status(404).json({ message: 'book not found.' });

    const sold = await pool.request().input('id', sql.Int, bookId)
      .query('select count(*) as n from order_items where book_id = @id');
    if (Number(sold.recordset[0]?.n) > 0) {
      return res.status(409).json({
        message:
          'Cannot delete this book because it appears on past orders. Remove dependent rows in the database or retire the listing instead.',
      });
    }

    transaction = new sql.Transaction(pool);
    await transaction.begin();
    await transaction.request().input('id', sql.Int, bookId).query('delete from cart where book_id = @id');
    await transaction.request().input('id', sql.Int, bookId).query('delete from wishlist where book_id = @id');
    await transaction.request().input('id', sql.Int, bookId).query('delete from reviews where book_id = @id');
    await transaction.request().input('id', sql.Int, bookId).query('delete from stock_log where book_id = @id');
    await transaction.request().input('id', sql.Int, bookId).query('delete from books where book_id = @id');
    await transaction.commit();
    res.json({ message: 'book deleted.' });
  } catch (e) {
    try {
      if (transaction) await transaction.rollback();
    } catch (_) {}
    res.status(500).json({ message: e.message || 'delete failed.' });
  }
});

app.get('/api/stock', authenticate, isAdmin, async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query('select * from vw_inventory');
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.put('/api/stock/:book_id', authenticate, isAdmin, async (req, res) => {
  try {
    const bookId = Number(req.params.book_id);
    const { quantity, reason } = req.body;
    const qty = Number(quantity);
    if (!Number.isFinite(bookId) || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'valid book_id and positive quantity required.' });
    }

    const pool = await getPool();
    const r = await pool.request().input('id', sql.Int, bookId)
      .query('select stock from books where book_id = @id');
    if (!r.recordset.length) return res.status(404).json({ message: 'book not found.' });

    await pool.request()
      .input('id', sql.Int, bookId)
      .input('qty', sql.Int, qty)
      .query('update books set stock = stock + @qty where book_id = @id');

    await pool.request()
      .input('bid', sql.Int, bookId)
      .input('qty', sql.Int, qty)
      .input('reason', sql.VarChar, reason || 'restock')
      .input('uid', sql.Int, req.user.user_id)
      .query('insert into stock_log (book_id, change_qty, reason, changed_by) values (@bid, @qty, @reason, @uid)');

    res.json({ message: 'stock updated.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/cart', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      select c.book_id, b.title, b.price, b.stock, b.cover_url, c.quantity,
             (b.price * c.quantity) as subtotal
      from cart c
      join books b on c.book_id = b.book_id
      where c.user_id = @uid
      order by c.added_at desc`);
    res.json({ items: r.recordset });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/cart', authenticate, async (req, res) => {
  try {
    const { book_id, quantity = 1 } = req.body;
    const bookId = Number(book_id);
    const qty = Math.max(1, Math.floor(Number(quantity)) || 1);
    if (!Number.isFinite(bookId)) return res.status(400).json({ message: 'book_id required.' });

    const pool = await getPool();
    const book = await pool.request().input('id', sql.Int, bookId)
      .query('select stock from books where book_id = @id');
    if (!book.recordset.length) return res.status(404).json({ message: 'book not found.' });

    const existing = await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .query('select quantity from cart where user_id = @uid and book_id = @bid');

    if (existing.recordset.length) {
      const newQty = existing.recordset[0].quantity + qty;
      if (newQty > book.recordset[0].stock) {
        return res.status(400).json({ message: 'not enough stock.' });
      }
      await pool.request()
        .input('uid', sql.Int, req.user.user_id)
        .input('bid', sql.Int, bookId)
        .input('qty', sql.Int, newQty)
        .query('update cart set quantity = @qty where user_id = @uid and book_id = @bid');
    } else {
      if (qty > book.recordset[0].stock) {
        return res.status(400).json({ message: 'not enough stock.' });
      }
      await pool.request()
        .input('uid', sql.Int, req.user.user_id)
        .input('bid', sql.Int, bookId)
        .input('qty', sql.Int, qty)
        .query('insert into cart (user_id, book_id, quantity) values (@uid, @bid, @qty)');
    }

    res.status(201).json({ message: 'added to cart.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.put('/api/cart/:book_id', authenticate, async (req, res) => {
  try {
    const bookId = Number(req.params.book_id);
    const qty = Math.floor(Number(req.body.quantity));
    if (!Number.isFinite(bookId) || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'valid quantity required.' });
    }

    const pool = await getPool();
    const book = await pool.request().input('id', sql.Int, bookId)
      .query('select stock from books where book_id = @id');
    if (!book.recordset.length) return res.status(404).json({ message: 'book not found.' });
    if (qty > book.recordset[0].stock) return res.status(400).json({ message: 'not enough stock.' });

    const r = await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .input('qty', sql.Int, qty)
      .query('update cart set quantity = @qty where user_id = @uid and book_id = @bid');
    if (!r.rowsAffected[0]) return res.status(404).json({ message: 'cart item not found.' });

    res.json({ message: 'cart updated.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.delete('/api/cart/:book_id', authenticate, async (req, res) => {
  try {
    const bookId = Number(req.params.book_id);
    const pool = await getPool();
    await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .query('delete from cart where user_id = @uid and book_id = @bid');
    res.json({ message: 'removed from cart.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/discounts/preview', authenticate, async (req, res) => {
  try {
    const code = String(req.query.code || '').trim();
    if (!code) return res.json({ valid: false, message: 'enter a code.' });

    const pool = await getPool();
    const r = await pool.request().input('code', sql.VarChar, code).query(`
      select discount_id, code, discount_pct, max_uses, used_count, valid_from, valid_until, is_active
      from discounts where code = @code`);

    const row = r.recordset[0];
    if (!row || !row.is_active) {
      return res.json({ valid: false, message: 'invalid or inactive code.' });
    }

    const today = new Date();
    if (row.valid_from && today < new Date(row.valid_from)) {
      return res.json({ valid: false, message: 'code not active yet.' });
    }
    if (row.valid_until && today > new Date(row.valid_until)) {
      return res.json({ valid: false, message: 'code expired.' });
    }
    if (row.max_uses != null && row.used_count >= row.max_uses) {
      return res.json({ valid: false, message: 'code usage limit reached.' });
    }

    res.json({
      valid: true,
      discount_pct: Number(row.discount_pct),
      message: `${row.discount_pct}% off applied.`,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/orders', authenticate, async (req, res) => {
  const { discount_code } = req.body || {};
  const userId = req.user.user_id;
  let transaction;

  try {
    const pool = await getPool();
    const cartRows = await pool.request().input('uid', sql.Int, userId).query(`
      select c.book_id, c.quantity, b.price, b.stock, b.title
      from cart c
      join books b on c.book_id = b.book_id
      where c.user_id = @uid`);

    const lines = cartRows.recordset;
    if (!lines.length) return res.status(400).json({ message: 'cart is empty.' });

    for (const line of lines) {
      if (line.quantity > line.stock) {
        return res.status(400).json({ message: `not enough stock for "${line.title}".` });
      }
    }

    let subtotal = lines.reduce((sum, l) => sum + Number(l.price) * Number(l.quantity), 0);
    let discountId = null;
    let discountPct = 0;

    if (discount_code) {
      const dr = await pool.request().input('code', sql.VarChar, String(discount_code).trim()).query(`
        select discount_id, discount_pct, max_uses, used_count, valid_from, valid_until, is_active
        from discounts where code = @code`);
      const d = dr.recordset[0];
      const today = new Date();
      const ok =
        d &&
        d.is_active &&
        (!d.valid_from || today >= new Date(d.valid_from)) &&
        (!d.valid_until || today <= new Date(d.valid_until)) &&
        (d.max_uses == null || d.used_count < d.max_uses);

      if (!ok) return res.status(400).json({ message: 'invalid discount code.' });
      discountId = d.discount_id;
      discountPct = Number(d.discount_pct);
    }

    const total = Math.max(0, subtotal * (1 - discountPct / 100));

    const walletR = await pool.request().input('uid', sql.Int, userId).query(`
      select w.wallet_id, w.balance from wallets w where w.user_id = @uid`);
    if (!walletR.recordset.length) return res.status(400).json({ message: 'wallet not found.' });
    const wallet = walletR.recordset[0];
    if (Number(wallet.balance) < total) {
      return res.status(400).json({ message: 'insufficient wallet balance.' });
    }

    transaction = new sql.Transaction(pool);
    await transaction.begin();

    const orderIns = await transaction.request()
      .input('uid', sql.Int, userId)
      .input('did', sql.Int, discountId)
      .input('total', sql.Decimal, total)
      .query(`insert into orders (user_id, discount_id, total_amount, status)
              output inserted.order_id
              values (@uid, @did, @total, 'Completed')`);
    const orderId = orderIns.recordset[0].order_id;

    for (const line of lines) {
      await transaction.request()
        .input('oid', sql.Int, orderId)
        .input('bid', sql.Int, line.book_id)
        .input('qty', sql.Int, line.quantity)
        .input('price', sql.Decimal, line.price)
        .query(`insert into order_items (order_id, book_id, quantity, unit_price)
                values (@oid, @bid, @qty, @price)`);

      await transaction.request()
        .input('bid', sql.Int, line.book_id)
        .input('qty', sql.Int, -line.quantity)
        .input('uid', sql.Int, userId)
        .query(`update books set stock = stock - @qty where book_id = @bid`);

      await transaction.request()
        .input('bid', sql.Int, line.book_id)
        .input('qty', sql.Int, -line.quantity)
        .input('oid', sql.Int, orderId)
        .input('uid', sql.Int, userId)
        .query(`insert into stock_log (book_id, change_qty, reason, changed_by)
                values (@bid, @qty, 'order ' + cast(@oid as varchar(20)), @uid)`);
    }

    await transaction.request()
      .input('wid', sql.Int, wallet.wallet_id)
      .input('amt', sql.Decimal, total)
      .query('update wallets set balance = balance - @amt, updated_at = getdate() where wallet_id = @wid');

    await transaction.request()
      .input('wid', sql.Int, wallet.wallet_id)
      .input('amt', sql.Decimal, total)
      .input('oid', sql.Int, orderId)
      .query(`insert into wallet_transactions (wallet_id, amount, txn_type, description)
              values (@wid, @amt, 'debit', 'order #' + cast(@oid as varchar(20)))`);

    await transaction.request()
      .input('oid', sql.Int, orderId)
      .input('wid', sql.Int, wallet.wallet_id)
      .input('amt', sql.Decimal, total)
      .query(`insert into payments (order_id, wallet_id, amount_paid)
              values (@oid, @wid, @amt)`);

    if (discountId) {
      await transaction.request().input('did', sql.Int, discountId)
        .query('update discounts set used_count = used_count + 1 where discount_id = @did');
    }

    await transaction.request().input('uid', sql.Int, userId).query('delete from cart where user_id = @uid');

    await transaction.commit();
    res.status(201).json({ message: 'order placed.', order_id: orderId, total_amount: total });
  } catch (e) {
    try {
      if (transaction) await transaction.rollback();
    } catch (_) {}
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/orders', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      select o.order_id, o.total_amount, o.status, o.ordered_at, d.code as discount_used
      from orders o
      left join discounts d on o.discount_id = d.discount_id
      where o.user_id = @uid
      order by o.ordered_at desc`);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/reviews/book/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().input('id', sql.Int, req.params.id).query(`
      select r.review_id, r.user_id, u.name, r.rating, r.review_text, r.created_at
      from reviews r
      join users u on r.user_id = u.user_id
      where r.book_id = @id
      order by r.created_at desc`);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/reviews', authenticate, async (req, res) => {
  try {
    const { book_id, rating, review_text } = req.body;
    const bookId = Number(book_id);
    const stars = Number(rating);
    if (!Number.isFinite(bookId) || !Number.isFinite(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ message: 'book_id and rating (1-5) required.' });
    }

    const pool = await getPool();
    const existing = await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .query('select review_id from reviews where user_id = @uid and book_id = @bid');

    if (existing.recordset.length) {
      await pool.request()
        .input('rid', sql.Int, existing.recordset[0].review_id)
        .input('rating', sql.TinyInt, stars)
        .input('text', sql.VarChar, review_text || null)
        .query('update reviews set rating = @rating, review_text = @text where review_id = @rid');
      return res.json({ message: 'review updated.' });
    }

    await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .input('rating', sql.TinyInt, stars)
      .input('text', sql.VarChar, review_text || null)
      .query(`insert into reviews (user_id, book_id, rating, review_text)
              values (@uid, @bid, @rating, @text)`);

    res.status(201).json({ message: 'review saved.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/wishlist', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      select wl.wishlist_id, b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url,
             round(avg(cast(rv.rating as decimal(5,2))), 2) as avg_rating
      from wishlist wl
      join books b on wl.book_id = b.book_id
      join authors a on b.author_id = a.author_id
      join genres g on b.genre_id = g.genre_id
      left join reviews rv on b.book_id = rv.book_id
      where wl.user_id = @uid
      group by wl.wishlist_id, b.book_id, b.title, a.author_name, g.genre_name, b.price, b.stock, b.cover_url
      order by wl.added_at desc`);
    res.json(r.recordset);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/wishlist', authenticate, async (req, res) => {
  try {
    const bookId = Number(req.body.book_id);
    if (!Number.isFinite(bookId)) return res.status(400).json({ message: 'book_id required.' });

    const pool = await getPool();
    const exists = await pool.request().input('id', sql.Int, bookId)
      .query('select 1 as ok from books where book_id = @id');
    if (!exists.recordset.length) return res.status(404).json({ message: 'book not found.' });

    const dup = await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .query('select wishlist_id from wishlist where user_id = @uid and book_id = @bid');
    if (dup.recordset.length) return res.status(409).json({ message: 'already in wishlist.' });

    await pool.request()
      .input('uid', sql.Int, req.user.user_id)
      .input('bid', sql.Int, bookId)
      .query('insert into wishlist (user_id, book_id) values (@uid, @bid)');

    res.status(201).json({ message: 'added to wishlist.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/wallet', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const bal = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      select balance from wallets where user_id = @uid`);
    if (!bal.recordset.length) return res.status(404).json({ message: 'wallet not found.' });

    const txns = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      select top 20 wt.txn_id, wt.amount, wt.txn_type, wt.description, wt.created_at
      from wallet_transactions wt
      join wallets w on wt.wallet_id = w.wallet_id
      where w.user_id = @uid
      order by wt.created_at desc`);

    res.json({ balance: bal.recordset[0].balance, transactions: txns.recordset });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/wallet/topup', authenticate, async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'valid amount required.' });
    }

    const pool = await getPool();
    const w = await pool.request().input('uid', sql.Int, req.user.user_id)
      .query('select wallet_id from wallets where user_id = @uid');
    if (!w.recordset.length) return res.status(404).json({ message: 'wallet not found.' });

    const walletId = w.recordset[0].wallet_id;
    await pool.request()
      .input('wid', sql.Int, walletId)
      .input('amt', sql.Decimal, amount)
      .query('update wallets set balance = balance + @amt, updated_at = getdate() where wallet_id = @wid');

    await pool.request()
      .input('wid', sql.Int, walletId)
      .input('amt', sql.Decimal, amount)
      .query(`insert into wallet_transactions (wallet_id, amount, txn_type, description)
              values (@wid, @amt, 'credit', 'top up')`);

    res.json({ message: 'funds added.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/admin/dashboard', authenticate, isAdmin, async (req, res) => {
  try {
    const pool = await getPool();
    const [rev, low, books, orders] = await Promise.all([
      pool.request().query(`
        select isnull(sum(p.amount_paid), 0) as total_revenue
        from payments p join orders o on p.order_id = o.order_id
        where o.status = 'Completed'`),
      pool.request().query('select count(*) as low_stock_count from books where stock < 10'),
      pool.request().query('select count(*) as total_books from books'),
      pool.request().query('select count(*) as total_orders from orders'),
    ]);

    res.json({
      total_revenue: rev.recordset[0].total_revenue,
      low_stock_count: low.recordset[0].low_stock_count,
      total_books: books.recordset[0].total_books,
      total_orders: orders.recordset[0].total_orders,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.listen(PORT, () => console.log(`bookstore api running on http://localhost:${PORT}`));

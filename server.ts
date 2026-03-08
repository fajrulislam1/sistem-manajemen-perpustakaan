import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("library.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    author TEXT,
    isbn TEXT,
    category TEXT,
    stock INTEGER,
    available INTEGER
  );

  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    join_date TEXT
  );

  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER,
    member_id INTEGER,
    loan_date TEXT,
    due_date TEXT,
    return_date TEXT,
    status TEXT, -- 'borrowed', 'returned', 'overdue'
    FOREIGN KEY(book_id) REFERENCES books(id),
    FOREIGN KEY(member_id) REFERENCES members(id)
  );
`);

// Seed admin user if not exists
const admin = db.prepare("SELECT * FROM users WHERE username = ?").get("admin");
if (!admin) {
  db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run("admin", "admin", "admin");
}

// Seed initial books if table is empty
const bookCount = db.prepare("SELECT COUNT(*) as count FROM books").get().count;
if (bookCount === 0) {
  const initialBooks = [
    { title: "Clean Code", author: "Robert C. Martin", isbn: "978-0132350884", category: "Teknologi", stock: 5 },
    { title: "The Pragmatic Programmer", author: "Andrew Hunt", isbn: "978-0135957059", category: "Teknologi", stock: 3 },
    { title: "Refactoring", author: "Martin Fowler", isbn: "978-0134757599", category: "Teknologi", stock: 4 },
    { title: "Introduction to Algorithms", author: "Thomas H. Cormen", isbn: "978-0262033848", category: "Sains", stock: 2 },
    { title: "Sapiens: A Brief History of Humankind", author: "Yuval Noah Harari", isbn: "978-0062316097", category: "Sejarah", stock: 6 },
    { title: "Atomic Habits", author: "James Clear", isbn: "978-0735211292", category: "Bisnis", stock: 10 },
    { title: "The Psychology of Money", author: "Morgan Housel", isbn: "978-0857197689", category: "Bisnis", stock: 8 },
    { title: "The Great Gatsby", author: "F. Scott Fitzgerald", isbn: "978-0743273565", category: "Fiksi", stock: 5 },
    { title: "1984", author: "George Orwell", isbn: "978-0451524935", category: "Fiksi", stock: 7 },
    { title: "The Hobbit", author: "J.R.R. Tolkien", isbn: "978-0547928227", category: "Fiksi", stock: 4 }
  ];

  const insertBook = db.prepare("INSERT INTO books (title, author, isbn, category, stock, available) VALUES (?, ?, ?, ?, ?, ?)");
  for (const book of initialBooks) {
    insertBook.run(book.title, book.author, book.isbn, book.category, book.stock, book.stock);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth API
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password);
    if (user) {
      res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  // Books API
  app.get("/api/books", (req, res) => {
    const books = db.prepare("SELECT * FROM books").all();
    res.json(books);
  });

  app.post("/api/books", (req, res) => {
    const { title, author, isbn, category, stock } = req.body;
    const result = db.prepare("INSERT INTO books (title, author, isbn, category, stock, available) VALUES (?, ?, ?, ?, ?, ?)").run(title, author, isbn, category, stock, stock);
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/books/:id", (req, res) => {
    const { title, author, isbn, category, stock, available } = req.body;
    db.prepare("UPDATE books SET title = ?, author = ?, isbn = ?, category = ?, stock = ?, available = ? WHERE id = ?").run(title, author, isbn, category, stock, available, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/books/:id", (req, res) => {
    db.prepare("DELETE FROM books WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Members API
  app.get("/api/members", (req, res) => {
    const members = db.prepare("SELECT * FROM members").all();
    res.json(members);
  });

  app.post("/api/members", (req, res) => {
    const { name, email, phone, address } = req.body;
    const joinDate = new Date().toISOString();
    const result = db.prepare("INSERT INTO members (name, email, phone, address, join_date) VALUES (?, ?, ?, ?, ?)").run(name, email, phone, address, joinDate);
    res.json({ id: result.lastInsertRowid });
  });

  app.delete("/api/members/:id", (req, res) => {
    db.prepare("DELETE FROM members WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Loans API
  app.get("/api/loans", (req, res) => {
    const loans = db.prepare(`
      SELECT l.*, b.title as book_title, m.name as member_name 
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
    `).all();
    res.json(loans);
  });

  app.post("/api/loans", (req, res) => {
    const { book_id, member_id, due_date } = req.body;
    const loanDate = new Date().toISOString();
    
    const book = db.prepare("SELECT available FROM books WHERE id = ?").get(book_id);
    if (!book || book.available <= 0) {
      return res.status(400).json({ message: "Book not available" });
    }

    const transaction = db.transaction(() => {
      const result = db.prepare("INSERT INTO loans (book_id, member_id, loan_date, due_date, status) VALUES (?, ?, ?, ?, ?)").run(book_id, member_id, loanDate, due_date, 'borrowed');
      db.prepare("UPDATE books SET available = available - 1 WHERE id = ?").run(book_id);
      return result.lastInsertRowid;
    });

    const loanId = transaction();
    res.json({ id: loanId });
  });

  app.post("/api/loans/:id/return", (req, res) => {
    const returnDate = new Date().toISOString();
    const loan = db.prepare("SELECT book_id FROM loans WHERE id = ?").get(req.params.id);
    
    if (!loan) return res.status(404).json({ message: "Loan not found" });

    const transaction = db.transaction(() => {
      db.prepare("UPDATE loans SET return_date = ?, status = ? WHERE id = ?").run(returnDate, 'returned', req.params.id);
      db.prepare("UPDATE books SET available = available + 1 WHERE id = ?").run(loan.book_id);
    });

    transaction();
    res.json({ success: true });
  });

  // Users API
  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT id, username, role FROM users").all();
    res.json(users);
  });

  // Dashboard Stats
  app.get("/api/stats", (req, res) => {
    const totalBooks = db.prepare("SELECT SUM(stock) as total FROM books").get().total || 0;
    const totalMembers = db.prepare("SELECT COUNT(*) as total FROM members").get().total || 0;
    const activeLoans = db.prepare("SELECT COUNT(*) as total FROM loans WHERE status = 'borrowed'").get().total || 0;
    const overdueLoans = db.prepare("SELECT COUNT(*) as total FROM loans WHERE status = 'borrowed' AND due_date < ?").get(new Date().toISOString()).total || 0;

    // Monthly loans for chart
    const monthlyLoans = db.prepare(`
      SELECT strftime('%Y-%m', loan_date) as month, COUNT(*) as count 
      FROM loans 
      GROUP BY month 
      ORDER BY month DESC 
      LIMIT 6
    `).all();

    res.json({
      totalBooks,
      totalMembers,
      activeLoans,
      overdueLoans,
      monthlyLoans: monthlyLoans.reverse()
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

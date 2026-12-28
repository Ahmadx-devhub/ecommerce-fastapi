# 🛒 E-Commerce API

## Required settings

Before starting Compose, set a fresh random SECRET_KEY (at least 32 characters) and POSTGRES_PASSWORD in a local, untracked .env file. Use two separate values generated with `python -c "import secrets; print(secrets.token_hex(32))"`. Use a URL-safe database password because Compose includes it in the connection string. Existing database volumes must use the password already configured in PostgreSQL until you rotate it there too.

For a local API process also set DATABASE_URL to a postgresql+asyncpg URL pointing to the running database. Keep .env out of your image and source control.

A clean, intermediate-level **E-Commerce REST API** built with **FastAPI**, **SQLAlchemy (async)**, and **PostgreSQL**.

Perfect project for learning and showcasing on GitHub.

---

## ✨ Features

- ✅ JWT Authentication (Register / Login)
- ✅ User roles (Admin / User)
- ✅ Categories CRUD (Admin only for write operations)
- ✅ Products CRUD (Admin only for write operations)
- ✅ Shopping Cart
- ✅ Place Order (from cart)
- ✅ Stock management
- ✅ Async SQLAlchemy 2.0
- ✅ Pydantic v2 validation
- ✅ Docker support
- ✅ Clean project structure

---

## 🛠️ Tech Stack

| Technology       | Purpose                  |
|------------------|--------------------------|
| FastAPI          | Web framework            |
| SQLAlchemy 2.0   | Async ORM                |
| PostgreSQL       | Database                 |
| Pydantic v2      | Data validation          |
| python-jose      | JWT tokens               |
| Passlib + bcrypt | Password hashing         |
| Docker           | Easy setup               |

---

## 📁 Project Structure

```
ecommerce-api/
├── app/
│   ├── api/
│   │   ├── deps.py              # Dependencies (auth, db)
│   │   └── v1/
│   │       ├── auth.py
│   │       ├── users.py
│   │       ├── categories.py
│   │       ├── products.py
│   │       ├── cart.py
│   │       └── orders.py
│   ├── core/
│   │   ├── config.py
│   │   ├── database.py
│   │   └── security.py
│   ├── crud/                    # Database operations
│   ├── models/                  # SQLAlchemy models
│   ├── schemas/                 # Pydantic schemas
│   └── main.py
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
└── README.md
```

---

## 🚀 Getting Started

### Option 1: Using Docker (Recommended)

```bash
# Clone the repo
git clone <your-repo-url>
cd ecommerce-fastapi

# Start services
docker compose up --build
```

API will be available at: **http://localhost:8000**  
Docs: **http://localhost:8000/docs**

### Option 2: Local Development

1. **Create virtual environment**
```bash
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
```

2. **Install dependencies**
```bash
pip install -r requirements.txt
```

3. **Setup environment**
```bash
touch .env
# Supply the settings listed above before starting the API
```

4. **Start PostgreSQL** (or use Docker only for DB)
```bash
docker run -d --name ecommerce_db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD="$POSTGRES_PASSWORD" \
  -e POSTGRES_DB=ecommerce \
  -p 5432:5432 postgres:16-alpine
```

5. **Run the app**
```bash
uvicorn app.main:app --reload
```

---

## 📚 API Endpoints

### Authentication
| Method | Endpoint              | Description          | Auth |
|--------|-----------------------|----------------------|------|
| POST   | `/api/v1/auth/register` | Register new user  | ❌   |
| POST   | `/api/v1/auth/login`    | Login (get token)  | ❌   |

### Users
| Method | Endpoint         | Description       | Auth |
|--------|------------------|-------------------|------|
| GET    | `/api/v1/users/me` | Get current user | ✅   |
| PUT    | `/api/v1/users/me` | Update profile   | ✅   |

### Categories
| Method | Endpoint                    | Description     | Auth  |
|--------|-----------------------------|-----------------|-------|
| GET    | `/api/v1/categories/`       | List categories | ❌    |
| GET    | `/api/v1/categories/{id}`   | Get category    | ❌    |
| POST   | `/api/v1/categories/`       | Create category | Admin |
| PUT    | `/api/v1/categories/{id}`   | Update category | Admin |
| DELETE | `/api/v1/categories/{id}`   | Delete category | Admin |

### Products
| Method | Endpoint                  | Description    | Auth  |
|--------|---------------------------|----------------|-------|
| GET    | `/api/v1/products/`       | List products  | ❌    |
| GET    | `/api/v1/products/{id}`   | Get product    | ❌    |
| POST   | `/api/v1/products/`       | Create product | Admin |
| PUT    | `/api/v1/products/{id}`   | Update product | Admin |
| DELETE | `/api/v1/products/{id}`   | Delete product | Admin |

### Cart
| Method | Endpoint               | Description       | Auth |
|--------|------------------------|-------------------|------|
| GET    | `/api/v1/cart/`        | Get my cart       | ✅   |
| POST   | `/api/v1/cart/`        | Add item to cart  | ✅   |
| PUT    | `/api/v1/cart/{id}`    | Update quantity   | ✅   |
| DELETE | `/api/v1/cart/{id}`    | Remove item       | ✅   |
| DELETE | `/api/v1/cart/`        | Clear cart        | ✅   |

### Orders
| Method | Endpoint                | Description     | Auth |
|--------|-------------------------|-----------------|------|
| GET    | `/api/v1/orders/`       | List my orders  | ✅   |
| GET    | `/api/v1/orders/{id}`   | Get order       | ✅   |
| POST   | `/api/v1/orders/`       | Place order     | ✅   |

---

## 🔐 Making a User Admin

By default, all registered users are normal users.  
To make a user admin, you can update the database:

```sql
UPDATE users SET is_admin = true WHERE email = 'your@email.com';
```

Or use a simple script later.

---

## 📝 Example Flow

1. **Register** a user → `/api/v1/auth/register`
2. **Login** → `/api/v1/auth/login` (copy the `access_token`)
3. Click **Authorize** in Swagger and paste: `Bearer <token>`
4. Create categories & products (as admin)
5. Add products to cart
6. Place an order

---

## 📌 Notes

- Tables are created automatically on startup (good for learning).
- For production, use Alembic migrations.
- Change `SECRET_KEY` in production.
- This project is intentionally kept at **intermediate** level — clean and readable.

---

## 📄 License

MIT

---

**Happy coding!** 🚀  
If you like this project, give it a ⭐

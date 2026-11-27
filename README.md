KaramLedger/
|-- backend/
|   |-- app/
|   |-- seed.py
|   |-- requirements.txt
|   |-- .env.example
|-- public/
|-- src/
|-- .env.example
|-- .gitignore
|-- package.json
|-- README.md
KaramLedger is a web-based food manufacturing management system designed to help small food manufacturing businesses manage their daily operations through a centralized platform.

It connects sales, inventory, purchasing, production, finance, and audit-related activities.

## Key Features

- **Dashboard:** View business operations and important performance information.
- **Sales Orders:** Create and manage customer orders.
- **Customers & Salesmen:** Maintain customer and sales team records.
- **Products:** Manage product details and bills of materials.
- **Production:** Manage production batches and manufacturing activities.
- **Batch Intelligence:** Monitor batch-related information.
- **Batch Traceability:** Track production and inventory movements.
- **Raw Materials:** Maintain raw material records and stock.
- **Inventory Ledger:** Track inventory transactions.
- **Reorder Intelligence:** Identify materials that may need replenishment.
- **Purchases & Suppliers:** Manage purchasing and supplier information.
- **Financial Intelligence:** Review financial information.
- **GST Invoices:** Manage invoice records.
- **Payments:** Record payment information.
- **Reports & Audit:** Review operational records and audit information.
- **Settings:** Manage application settings.

## User Roles

The system supports five roles:

1. Owner
2. Admin
3. Production Supervisor
4. Salesman
5. Accountant / Auditor

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite

**Backend**
- Python
- FastAPI
- SQLAlchemy

**Database**
- SQLite

**Authentication**
- JWT-based authentication
- Password hashing using bcrypt

## Project Structure

```text
KaramLedger/
├── backend/
│   ├── app/
│   ├── seed.py
│   ├── requirements.txt
│   └── .env.example
├── public/
├── src/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd KaramLedger
```

### 2. Frontend Setup

Install dependencies:

```bash
npm install
```

Create a local `.env` file using `.env.example` as a reference.

Run the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open a terminal inside the `backend` directory.

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```cmd
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a local `.env` file using `.env.example` as a reference.

Set a strong, unique `SECRET_KEY` before starting the application.

Run the backend:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Access the Application

Frontend:

http://localhost:5173

Backend API documentation:

http://127.0.0.1:8000/docs

## Demo Data

The project includes a database seeding script:

```bash
python seed.py
```
**Warning:** The seed script drops and recreates all database tables before inserting benchmark demonstration data. Running it will permanently delete existing records in the configured database. Use it only with a fresh or disposable development database.
Run this from the backend directory after configuring the environment.

The seed script creates demonstration records for testing the application.

Demo accounts are intended for local evaluation only. Change all demo passwords and configure a unique secret key before any deployment.

## Security Notice

- Never upload actual `.env` files.
- Never commit real passwords, API keys, or secret keys.
- Local SQLite database files are excluded from the repository.
- Use unique production credentials and appropriate access controls before deployment.

## Project Purpose

KaramLedger aims to simplify and organize the order-to-audit workflow of small food manufacturing businesses by bringing their operational activities into one integrated management system.

---

**Project:** KaramLedger  
**Category:** Food Manufacturing Management System  
**Architecture:** React Frontend + FastAPI Backend
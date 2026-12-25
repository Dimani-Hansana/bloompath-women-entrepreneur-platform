# bloompath-women-entrepreneur-platform

A bilingual (English & Sinhala) full-stack platform for women-led small businesses to calculate unit pricing, manage online storefronts, track orders with locked delivery states, review realized profit reports, and export business guidelines as PDF.

## Core Features
- **Smart Pricing Calculator:** Computes unit cost, break-even targets, and recommended selling prices before listing products.
- **Online Storefront:** Publishes priced products with stock toggles and 10-digit customer phone validation.
- **Order Lifecycle & Receipts:** Tracks `PENDING` → `CONFIRMED` → `DELIVERED` (or `CANCELLED`), locks finalized states, generates receipts, and supports owner replies to post-delivery feedback.
- **Financial Reports:** Summarizes realized revenue and net profit strictly from `DELIVERED` orders (separating courier fees from product margins) with CSV export.
- **Bilingual Playbook & PDF Export:** Provides English/Sinhala business guidance with direct `jsPDF` download.
- **Auth & RBAC:** Supports OTP verification and role-based access for owners, customers, and admins.

## Tech Stack
- **Frontend:** React (Vite), `jsPDF`
- **Backend:** Java, Spring Boot (REST APIs)
- **Database:** MySQL

## Prerequisites
- Java (JDK 21 recommended) & Maven Wrapper (`./mvnw`)
- Node.js (LTS) & npm
- MySQL Server

## Environment Variables
Create local environment files (do not commit real credentials):

### Backend
- `SPRING_DATASOURCE_URL` — e.g. `jdbc:mysql://localhost:3306/bloompath_db?createDatabaseIfNotExist=true&serverTimezone=UTC`
- `SPRING_DATASOURCE_USERNAME` — MySQL username
- `SPRING_DATASOURCE_PASSWORD` — MySQL password
- `SPRING_MAIL_USERNAME` — Gmail SMTP address
- `SPRING_MAIL_PASSWORD` — Gmail App Password
- `APP_MAIL_FROM` — Sender email address

### Frontend
- `VITE_API_BASE_URL` — e.g. `http://localhost:8080/api`

## Local Setup & Run

### 1. Database
Create the MySQL database (`bloompath_db`) and verify your connection credentials.

### 2. Backend (Spring Boot)
```bash
cd backend
./mvnw spring-boot:run
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
``` 
## Running Tests
```bash
cd backend
./mvnw test

## Security & License
- Do not commit secrets, API keys, passwords, or `.env` files to version control; rotate any exposed credentials immediately.
- Use environment variables for database and mail/OTP configuration, and keep RBAC and input validation enabled on auth, checkout, and feedback endpoints.
- License: MIT (see `LICENSE`).








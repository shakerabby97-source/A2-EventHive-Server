# 🎉 EventHive – Event & Ticket Booking Platform

A scalable and modular backend application for managing community events, ticket reservations, seat availability, and role-based event organization.In this project I learn many things how server and client communicates and security, authentication, authorization, cookies, postgresql, how middleware works, globalErrorHandler, modular pattern and many new stuff!

## 🚀 Features

- 🔐 User authentication using JWT
- 🔑 Secure password hashing with bcrypt
- 🎫 Event creation and management
- 🎟️ Ticket booking and reservation
- 💺 Seat-count inventory management
- 👥 Role-based access control
- 🛡️ Centralized error handling
- ✅ Request validation using Zod

## 🛠️ Technologies Used

- Node.js
- TypeScript
- Express.js 5
- PostgreSQL
- Native `pg` driver
- bcrypt
- jsonwebtoken

## 📁 Project Architecture

The project follows a modular and layered architecture:

EventHive/
│
├── src/
│   ├── config/
│   ├── DB/
│   ├── middleware/
│   ├── module/
│   ├── type/
│   ├── utils/
│   │
│   ├── app.ts
│   └── server.ts
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── tsconfig.json

## ⚙️ Installation & Setup

**1. Clone the repository**

```bash
git clone <https://github.com/shakerabby97-source/A2-EventHive-Server.git>
```

**2. Navigate to the project directory**

```bash
cd A2-EventHive
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file in the root directory and add your configuration:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
```

**5. Start the development server**

```bash
npm run dev
```

## 🔒 Security

- Passwords are securely hashed using bcrypt.
- JWT is used for authentication.
- Role-based authorization protects restricted routes.
- Parameterized SQL queries prevent SQL injection.
- Centralized error handling manages application errors.

## 👨‍💻 Author
Name: Md.Rabby Shake

Developed as part of **Programming Hero – Assignment 2**.
# Tathasstu Admin Dashboard

A comprehensive admin dashboard for the Tathasstu spiritual platform, built with Next.js and Node.js.

## 🚀 Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Zustand** (State Management)
- **Recharts** (Charts & Analytics)
- **Framer Motion** (Animations)
- **Lucide Icons**
- **ShadCN/UI** (UI Components)

### Backend
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **RESTful API**

## 📁 Project Structure

```
tathasstu admin pannel/
├── frontend/          # Next.js frontend application
│   ├── app/          # App router pages
│   ├── components/   # Reusable components
│   ├── store/        # Zustand state management
│   └── lib/          # Utility functions
├── backend/          # Node.js backend API
│   ├── routes/       # API route handlers
│   └── server.js     # Express server
└── brain/            # Project documentation
```

## 🎯 Features

### Pages
1. **Login Page** - Authentication (bypassed for development)
2. **Dashboard Overview** - KPIs, charts, calendar, recent activity
3. **Query Tracker** - Manage client queries with CRUD operations
4. **Users Management** - User list, search, filter, suspend/activate
5. **Courses Management** - Course CRUD, category tabs
6. **Orders Management** - Order tracking, status filters, invoice download
7. **Events & Content** - Manage banners, videos, live events
8. **Reports & Analytics** - Charts, user growth, revenue trends
9. **Notifications Center** - Create and send notifications
10. **Settings** - Admin profile and site configuration

## 🛠️ Setup Instructions

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update `.env` with your MongoDB connection string:
```
MONGODB_URI=mongodb://localhost:27017/tathasstu-admin
PORT=5000
```

5. Start MongoDB (if running locally):
```bash
mongod
```

6. Run backend server:
```bash
npm run dev
```

Backend will run on `http://localhost:5000`

## 🎨 Design Theme

- **Colors**: Gold (#D4AF37), Cream (#F5F5DC), Purple (#9370DB)
- **Style**: Minimal, spiritual, modern
- **Animations**: Smooth transitions with Framer Motion
- **Responsive**: Mobile-friendly layout

## 📝 API Endpoints

### Authentication
- `POST /api/auth/login` - Login (bypassed)
- `POST /api/auth/logout` - Logout

### Queries
- `GET /api/queries` - Get all queries
- `GET /api/queries/:id` - Get single query
- `POST /api/queries` - Create query
- `PUT /api/queries/:id` - Update query
- `DELETE /api/queries/:id` - Delete query

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get single user
- `PUT /api/users/:id` - Update user
- `PATCH /api/users/:id/toggle-status` - Toggle user status

### Courses
- `GET /api/courses` - Get all courses
- `GET /api/courses/:id` - Get single course
- `POST /api/courses` - Create course
- `PUT /api/courses/:id` - Update course
- `DELETE /api/courses/:id` - Delete course

### Orders
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get single order

### Events
- `GET /api/events` - Get all events
- `POST /api/events` - Create event
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Notifications
- `GET /api/notifications` - Get all notifications
- `POST /api/notifications` - Create notification

### Analytics
- `GET /api/analytics` - Get analytics data

## 🔐 Authentication

Currently bypassed for development. Login with any credentials will work.

## 📊 Mock Data

The application uses mock data stored in memory. For production, connect to MongoDB and implement proper data models.

## 🚧 Development Notes

- Authentication is bypassed for development
- All data is stored in memory (backend) and will reset on server restart
- Charts use Recharts library
- UI components use Tailwind CSS with custom spiritual theme colors

## 📄 License

Copyright © 2025 Tathasstu


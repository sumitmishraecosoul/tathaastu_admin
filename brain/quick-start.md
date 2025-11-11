# Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- MongoDB installed (optional for now - using mock data)
- npm or yarn package manager

## Installation Steps

### 1. Install Frontend Dependencies
```bash
cd frontend
npm install
```

### 2. Install Backend Dependencies
```bash
cd ../backend
npm install
```

### 3. Set Up Environment Variables (Backend)
```bash
# Copy the example env file
cp env.example .env

# Edit .env and update MongoDB URI if needed
# For now, mock data works without MongoDB
```

### 4. Start Backend Server
```bash
# From backend directory
npm run dev

# Server will start on http://localhost:5000
```

### 5. Start Frontend Development Server
```bash
# From frontend directory (in a new terminal)
npm run dev

# Frontend will start on http://localhost:3000
```

### 6. Access the Application
- Open browser: http://localhost:3000
- Login page will appear (authentication is bypassed)
- Enter any email/password and click Login
- You'll be redirected to the Dashboard

## Default Credentials
- **Email**: Any email (e.g., admin@tathasstu.com)
- **Password**: Any password
- Authentication is bypassed for development

## Troubleshooting

### Port Already in Use
If port 3000 or 5000 is already in use:
- Frontend: Change port in `package.json` scripts or kill the process
- Backend: Change PORT in `.env` file

### MongoDB Connection Error
- If MongoDB is not installed, the backend will still work with mock data
- To use MongoDB: Install MongoDB and update `MONGODB_URI` in `.env`

### Module Not Found Errors
- Run `npm install` again in the respective directory
- Delete `node_modules` and `package-lock.json`, then reinstall

## Next Steps
1. Explore all pages via the sidebar navigation
2. Test CRUD operations on Queries, Courses, Events
3. Check out the Analytics dashboard
4. Review the `/brain` folder for detailed documentation


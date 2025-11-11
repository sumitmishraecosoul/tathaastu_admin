# Backend Architecture

## Structure
- **Express.js** server
- **RESTful API** routes
- **MongoDB** ready (currently using mock data)

## API Routes

### Authentication (`/api/auth`)
- Login (bypassed)
- Logout

### Queries (`/api/queries`)
- CRUD operations for client queries

### Users (`/api/users`)
- Get users with search
- Update user
- Toggle user status

### Courses (`/api/courses`)
- CRUD operations for courses
- Filter by category

### Orders (`/api/orders`)
- Get orders with status filter

### Events (`/api/events`)
- CRUD operations for events

### Notifications (`/api/notifications`)
- Create and list notifications

### Analytics (`/api/analytics`)
- Get analytics data for charts

## Database Models (Future)
- User model
- Query model
- Course model
- Order model
- Event model
- Notification model

## Environment Variables
- `MONGODB_URI` - MongoDB connection string
- `PORT` - Server port (default: 5000)
- `JWT_SECRET` - JWT secret for authentication


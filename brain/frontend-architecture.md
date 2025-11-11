# Frontend Architecture

## Structure
- **App Router**: Next.js 14 App Router pattern
- **Components**: Reusable UI components in `/components`
- **Store**: Zustand state management in `/store`
- **Utils**: Helper functions in `/lib`

## Key Components

### Layout Components
- `Sidebar.tsx` - Navigation sidebar
- `TopNavbar.tsx` - Top navigation bar with search and actions
- `Footer.tsx` - Footer component
- `DashboardLayout.tsx` - Wrapper for authenticated pages

### Pages
- `/login` - Login page (bypassed)
- `/dashboard` - Main dashboard with KPIs and charts
- `/queries` - Query tracker with CRUD
- `/users` - User management
- `/courses` - Course management
- `/orders` - Order management
- `/events` - Events & content
- `/reports` - Analytics & reports
- `/notifications` - Notifications center
- `/settings` - Settings page

## State Management
- Zustand store for authentication
- Local component state for forms and UI
- Mock API calls (ready for backend integration)

## Styling
- Tailwind CSS with custom spiritual theme
- Framer Motion for animations
- Responsive design patterns


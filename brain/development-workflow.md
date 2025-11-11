# Development Workflow

## Getting Started

1. **Start Backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Start Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Development Notes

### Authentication
- Currently bypassed
- Login with any credentials works
- Session stored in localStorage via Zustand

### Data Persistence
- Backend: In-memory (resets on restart)
- Frontend: localStorage for auth state
- Future: MongoDB for persistent data

### Adding New Features
1. Create page in `/app`
2. Add route in backend `/routes`
3. Update sidebar navigation
4. Add to API documentation

## Testing
- Manual testing for now
- Future: Add Jest/Vitest tests
- E2E testing with Playwright

## Deployment
- Frontend: Vercel/Netlify
- Backend: Railway/Heroku/AWS
- Database: MongoDB Atlas


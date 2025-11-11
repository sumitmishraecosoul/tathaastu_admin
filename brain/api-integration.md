# API Integration Guide

## Frontend to Backend

### Base URL
- Development: `http://localhost:5000`
- Production: Update in `next.config.js`

### API Calls Pattern
```typescript
const response = await fetch('/api/queries');
const data = await response.json();
```

### Error Handling
- Check `response.ok`
- Handle errors gracefully
- Show user-friendly messages

## Backend Response Format
```json
{
  "success": true,
  "data": {...},
  "message": "Optional message"
}
```

## Authentication
- Currently bypassed
- Future: JWT tokens in headers
- Store token in Zustand

## Mock Data
- Backend uses in-memory arrays
- Reset on server restart
- Ready for MongoDB integration


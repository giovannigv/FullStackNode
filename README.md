# Fake Bank Application

A fullstack banking application built with NestJS, Angular, GraphQL, and MongoDB.

## 🚦 Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (local or Atlas)
- Docker & Docker Compose (optional)

#### Backend Setup

```bash
cd backend
npm install

# Create .env file
cp .env.example .env
# Edit .env with your MongoDB connection string

# Run development server
npm run start:dev

# Run tests
npm test
```

#### Frontend Setup

```bash
cd frontend
npm install

# Run development server
ng serve

# Run tests
ng test

# Build for production
ng build --configuration production
```

## Testing

### Backend Tests
```bash
cd backend
npm test                 
```

### Frontend Tests
```bash
cd frontend
ng test                 
```

## 📝 License

MIT

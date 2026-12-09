# FixForward Frontend

The shared frontend application for the FixForward platform.

## Technology Stack
- React
- TypeScript
- Vite
- Tailwind CSS

## Responsibilities
- Customer portal
- Provider portal
- Admin portal
- Authentication interfaces
- Product and repair request management
- Quotation and booking interfaces
- Product lifecycle management

## Development Setup

### Prerequisites
- Node.js
- npm

### Installation
```bash
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` and configure the required environment variables.

### Start Development Server
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

## API Configuration

The frontend communicates with backend services through the API Gateway.

Configure the API base URL using `VITE_API_BASE_URL`.

## Development Guidelines
- Use TypeScript.
- Create reusable components.
- Keep API communication inside the services layer.
- Follow the agreed Git branching and pull request workflow.
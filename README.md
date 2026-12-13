# FixForward Customer Portal

Customer-facing React application for FixForward, built using React, TypeScript, Vite and Tailwind CSS.

## Current implementation

- Customer registration and login using Identity Service.
- Customer-only authenticated route guard.
- In-memory access-token handling; tokens are not persisted in browser storage.
- Customer dashboard and navigation for products, documents, repair requests, quotations, lifecycle decisions and AI assistant.
- Customer AI assistant backed by owner-scoped AI Service conversations; conversation IDs are created by the service and every follow-up is sent with the authenticated customer token.
- Typed API client with consistent network and HTTP error handling.
- Responsive customer-facing layout and form validation.
- Vitest component tests, Playwright browser smoke tests, ESLint, TypeScript build and GitHub Actions CI.
- Multi-stage local Docker build using Nginx SPA routing.

Customer and provider/admin workflows call their documented APIs through the Gateway. A section must not display fabricated data or claim an operation succeeded without a backend response. Complaints/disputes remain unavailable until the case-management contract is approved.

## Prerequisites

- Node.js 22 or a compatible current LTS release.
- npm.
- Docker for local container build and test.

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

The development server runs on http://localhost:5173.

Set VITE_API_BASE_URL to the API Gateway base URL. The current default is http://localhost:8086. The Gateway exposes the documented service paths; each downstream service must be running and the Gateway service URLs configured before customer workflows can be considered integrated. Customer AI conversations use the Gateway `/api/v1/conversations/**` route and require the AI Service to be configured with valid Identity JWKS, issuer and audience settings.

## Quality checks

```bash
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Local Docker image

```bash
docker build --build-arg VITE_API_BASE_URL=http://localhost:8086 -t fixforward-customer-portal:local .
docker run --rm -p 8089:80 fixforward-customer-portal:local
```

Open http://localhost:8089. Configure VITE_API_BASE_URL at image build time using the Docker build argument.

This is a local development/test image only. Production deployment and hosting are out of scope.

## Security notes

- The browser does not store access tokens in localStorage or sessionStorage.
- Reloading the application clears the in-memory session; sign in again.
- Customer role is checked after login and backend services remain authoritative for every resource authorization decision.
- Never commit real credentials, customer information or production tokens.


## Provider and administrator portal (R9)

The shared frontend also includes role-aware provider and administrator workspaces:
- Provider dashboard and business registration.
- Technician creation, skills, weekly availability and service-area management.
- Itemised quotation submission through Quotation Service.
- Appointment scheduling, technician assignment and inspection records for known booking/job IDs.
- Admin provider dashboard and provider verification decisions.
- Provider-owned matched repair request inbox and booking/job list, with quotation submission, scheduling, technician assignment and inspection records.
- Complaints/disputes remain explicitly unavailable until the project owners approve a case-management contract; the UI does not fabricate case records or actions.

Portal roles are selected from the Identity login response. Customer, provider and admin route groups are separated by role guards, while each backend service remains responsible for authoritative authorization.

See [R9 Provider/Admin API and acceptance notes](docs/R9_PROVIDER_ADMIN_CONTRACTS.md) for endpoint mappings, security boundaries and the remaining backend contracts needed for full R9 acceptance.

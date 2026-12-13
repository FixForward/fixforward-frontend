# Provider and Admin Frontend — R9 implementation and acceptance

## Implemented in the shared frontend

The customer, provider and administrator portals share the React + TypeScript application. Identity login resolves the account role; route guards separate customer, provider and administrator workspaces. Backend services remain authoritative for authentication, ownership and authorization.

| R9 task | Frontend status | Notes |
|---|---|---|
| R9.1 Provider dashboard | Implemented | Provider profile, verification status, technician and service-area counts. |
| R9.2 Provider registration | Implemented | Registration uses the authenticated provider session. |
| R9.3 Technician profiles | Implemented | Create, list and select technicians. |
| R9.4 Skills and availability | Implemented | Manage skills, weekly availability and service areas. |
| R9.5 Incoming repair requests | Implemented | Provider-scoped matched inbox; shows only authorised repair/product details, AI assessment and expiring attachment previews. |
| R9.6 Quotation submission | Implemented | Itemised quotation submitted through Quotation Service. |
| R9.7 Booking/job management | Implemented | Provider-owned booking list, appointment scheduling and technician assignment. |
| R9.8 Inspection interface | Implemented | Load and submit inspection records for repair jobs. |
| R9.9 Admin dashboard | Implemented | Provider counts and verification workload. |
| R9.10 Provider verification | Implemented | Admin-only verification decisions through Provider Service. |
| R9.11 Complaints and disputes | Blocked by product/API contract | No approved case model, access policy, status lifecycle, SLA, or API exists. The UI explicitly reports this gap and does not fabricate case records. |
| R9.12 Gateway integration | Implemented for documented routes | Uses the configured Gateway base URL. Customer AI conversation route is proposed in Gateway PR #9. |
| R9.13 Error handling | Implemented | Shared API error mapping and loading/error/success states. |
| R9.14 Component and E2E tests | Implemented; live acceptance pending | Unit/component tests and Playwright browser tests run in CI. |
| R9.15 PR and review | Merged implementation; follow-up PRs under review | Provider/Admin implementation merged as PR #5. |

## Security and data boundaries

- Access tokens remain in memory only; reloading requires sign-in again.
- Route guards are a UI boundary, not a substitute for backend authorization.
- Provider profile IDs are obtained from Provider Service; Identity user IDs are not treated as provider IDs.
- Quotation payloads omit customer/provider IDs; the owning service resolves identity from trusted token context.
- Provider inbox results are provider-scoped. Customer contact details are not exposed.
- Repair attachment previews are short-lived signed URLs.
- No request, booking, inspection, quotation or complaint record is fabricated.

## Customer AI assistant

The customer assistant now uses the AI Service's owner-scoped conversation API:

- `POST /api/v1/conversations` creates a conversation for the authenticated customer.
- `POST /api/v1/conversations/{conversationId}/ask` sends a question and returns the answer.
- The frontend sends the customer's Bearer token and reuses the service-issued conversation ID for follow-up turns.
- AI Service requires `ROLE_CUSTOMER`, validates the Identity JWT and checks conversation ownership on every request.
- The API Gateway route is proposed in [Gateway PR #9](https://github.com/FixForward/fixforward-api-gateway/pull/9); the frontend implementation is proposed in [Frontend PR #8](https://github.com/FixForward/fixforward-frontend/pull/8).

This general conversation feature does not grant the model authority to change business records. Product Passport, repair progress and maintenance assistant APIs remain separate, explicitly scoped AI capabilities.

## Verification

The main branch's last confirmed CI run passed:
- ESLint
- Vitest
- TypeScript production build
- Playwright smoke tests
- Docker image build
- Nginx container health and SPA response

The follow-up assistant and Gateway PRs must independently pass their GitHub Actions checks before merge. Live customer/provider journeys still require the full Identity, Gateway and downstream service stack with environment-specific JWKS, issuer, audience, internal service credentials and attachment URL configuration.

## Remaining acceptance conditions

1. Merge Gateway PR #9 after review and passing CI.
2. Merge Frontend PR #8 after review and passing CI.
3. Run authenticated customer conversation acceptance against the deployed local service stack.
4. Run full customer-to-provider-to-booking acceptance against live services.
5. Obtain an approved complaints/disputes product and API contract before implementing R9.11.

Production deployment and hosting are outside the frontend task scope.

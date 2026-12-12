# R9 Provider and Admin Frontend — API and acceptance notes

## Implemented portal surface

The R9 frontend is part of the shared React + TypeScript application. Identity login resolves the account role and routes the user to a customer, provider, or administrator workspace. Customer routes require the customer role; provider routes require the provider role; administrative routes require the admin role. The backend remains authoritative for authentication, ownership and authorization.

| R9 task | Frontend implementation | Backend contract |
|---|---|---|
| R9.1 Provider dashboard | Provider profile, verification status, technician and service-area counts | Provider Service `GET /api/providers/me`, `GET /api/providers/{id}`, technician and service-area reads |
| R9.2 Provider registration | Business registration form tied to signed-in account email | Provider Service `POST /api/providers`; registration is accepted only when the authenticated identity is allowed by provider authorization |
| R9.3 Technician profiles | Create/list/select technician profiles | Provider Service `/api/providers/{providerId}/technicians` |
| R9.4 Skills and availability | Add technician skills; replace weekly availability; add service areas | Provider Service technician skills, `availability/weekly`, and `service-areas` endpoints |
| R9.5 Incoming repair requests | Contract-gap screen; no fake inbox or customer-data access | **Missing:** provider-scoped request list/detail and accept/decline actions |
| R9.6 Quotation submission | Itemised parts and labour quotation form | Quotation Service `POST /api/v1/quotations`; provider identity and request eligibility are resolved server-side |
| R9.7 Booking/job management | Appointment scheduling and technician assignment by known booking ID | Booking Service supports `PUT /api/v1/bookings/{id}/appointment` and `PUT /api/v1/bookings/{id}/technician`; **missing:** provider-scoped booking/job list and detail APIs |
| R9.8 Inspection interface | Load and submit inspection records for a known repair job | Booking/Job Service `GET/POST /api/v1/repair-jobs/{id}/inspections` |
| R9.9 Admin dashboard | Provider counts and verification workload | Provider Service `GET /api/providers` |
| R9.10 Provider verification | Verify, reject or reset provider status | Provider Service `PUT /api/providers/{id}/verification`, backend restricted to `ROLE_ADMIN` |
| R9.11 Complaints and disputes | Contract-gap screen; no simulated cases | **Missing:** complaints/disputes domain, API, authorization and status workflow |
| R9.12 Gateway integration | Uses the configured Gateway base URL and existing public paths | Gateway README documents Provider, Quotation and Booking/Job routes |
| R9.13 Error handling | Shared API error mapping and per-page loading/error/success states | Existing typed API client |
| R9.14 Component and E2E tests | Vitest workflow tests and Playwright provider/admin acceptance tests | CI evidence required on the PR head |
| R9.15 PR and review | Draft PR opened for review after implementation/verification | Independent Kashyap review and passing merge-gate CI required |

## Important backend gaps

The provider request inbox is now implemented across the Matching, Provider, Repair Request, Product, AI and Document services. Matching Service filters persisted MATCHED candidates to the provider profile resolved by Provider Service, then retrieves provider-safe repair details, brand/model/warranty, validated AI assessment and five-minute presigned photo/video previews. Customer identity/contact data is not returned. Backend PRs must merge together and the deployed internal machine-token/JWKS settings and browser-reachable S3 presigned endpoint must be configured before production acceptance. The UI does not add accept/decline controls because the R9 IDP does not specify those actions.

The Booking and Job Service now exposes a provider-scoped booking/job list. It resolves provider ownership by forwarding the signed bearer token to Provider Service /api/providers/me, and returns associated repair-job status with appointment/technician details. Appointment scheduling and technician assignment remain available by known booking ID.

No complaints/disputes service contract was found in the reviewed repositories. R9.11 is explicitly blocked by [frontend issue #6](https://github.com/FixForward/fixforward-frontend/issues/6) until project owners define case records, access policy, list/detail endpoints, allowed transitions, evidence, SLAs and resolution actions.

These gaps cannot be truthfully marked 100% complete by frontend code alone. The required APIs must be implemented and reviewed by their owning service teams, then integrated and covered by end-to-end tests.

## Security notes

- Access tokens remain in memory only; a page reload requires sign-in again.
- Role-based route guards are usability boundaries, not substitutes for backend authorization.
- Provider profile IDs are retrieved from `GET /api/providers/me`; the UI does not treat the Identity user ID as a Provider profile ID.
- Quotation payloads intentionally omit `providerId` and `customerId`; Quotation Service resolves both from trusted service/token context.
- Admin verification writes are protected by the Provider Service's `ROLE_ADMIN` authorization.
- The browser does not fabricate request, booking, inspection, quotation or complaint records.

## Verification commands

```bash
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
docker build --pull -t fixforward-frontend:r9 .
docker run --detach --name fixforward-frontend-r9 --publish 127.0.0.1:18080:80 fixforward-frontend:r9
curl --fail http://127.0.0.1:18080/health
curl --fail http://127.0.0.1:18080/
docker rm --force fixforward-frontend-r9
```

GitHub Actions runs these checks on GitHub-hosted Ubuntu runners. No local Docker Desktop installation is required for the CI verification path.| R9.5 | Provider matched-request inbox with authorised repair/product/AI details and expiring repair photo/video previews | Backend PRs pending merge; CI implemented and passing/in progress | Matching, Provider, Repair Request, Product, AI, Document and Gateway services |

## Implemented portal surface

The R9 frontend is part of the shared React + TypeScript application. Identity login resolves the account role and routes the user to a customer, provider, or administrator workspace. Customer routes require the customer role; provider routes require the provider role; administrative routes require the admin role. The backend remains authoritative for authentication, ownership and authorization.

| R9 task | Frontend implementation | Backend contract |
|---|---|---|
| R9.1 Provider dashboard | Provider profile, verification status, technician and service-area counts | Provider Service `GET /api/providers/me`, `GET /api/providers/{id}`, technician and service-area reads |
| R9.2 Provider registration | Business registration form tied to signed-in account email | Provider Service `POST /api/providers`; registration is accepted only when the authenticated identity is allowed by provider authorization |
| R9.3 Technician profiles | Create/list/select technician profiles | Provider Service `/api/providers/{providerId}/technicians` |
| R9.4 Skills and availability | Add technician skills; replace weekly availability; add service areas | Provider Service technician skills, `availability/weekly`, and `service-areas` endpoints |
| R9.5 Incoming repair requests | Contract-gap screen; no fake inbox or customer-data access | **Missing:** provider-scoped request list/detail and accept/decline actions |
| R9.6 Quotation submission | Itemised parts and labour quotation form | Quotation Service `POST /api/v1/quotations`; provider identity and request eligibility are resolved server-side |
| R9.7 Booking/job management | Appointment scheduling and technician assignment by known booking ID | Booking Service supports `PUT /api/v1/bookings/{id}/appointment` and `PUT /api/v1/bookings/{id}/technician`; **missing:** provider-scoped booking/job list and detail APIs |
| R9.8 Inspection interface | Load and submit inspection records for a known repair job | Booking/Job Service `GET/POST /api/v1/repair-jobs/{id}/inspections` |
| R9.9 Admin dashboard | Provider counts and verification workload | Provider Service `GET /api/providers` |
| R9.10 Provider verification | Verify, reject or reset provider status | Provider Service `PUT /api/providers/{id}/verification`, backend restricted to `ROLE_ADMIN` |
| R9.11 Complaints and disputes | Contract-gap screen; no simulated cases | **Missing:** complaints/disputes domain, API, authorization and status workflow |
| R9.12 Gateway integration | Uses the configured Gateway base URL and existing public paths | Gateway README documents Provider, Quotation and Booking/Job routes |
| R9.13 Error handling | Shared API error mapping and per-page loading/error/success states | Existing typed API client |
| R9.14 Component and E2E tests | Vitest workflow tests and Playwright provider/admin acceptance tests | CI evidence required on the PR head |
| R9.15 PR and review | Draft PR opened for review after implementation/verification | Independent Kashyap review and passing merge-gate CI required |

## Important backend gaps

The available service controllers and API documentation do not provide a provider-scoped incoming repair-request inbox. The Matching Service exposes customer matching-result retrieval and internal quotation eligibility, not a provider request queue. Therefore the provider UI does not call customer endpoints or expose other customers' request data.

The Booking and Job Service currently exposes appointment updates, technician assignment, job status-history, completion and inspection operations, but no provider-scoped booking/job list endpoint. The UI can update a booking when the provider already has its authoritative ID, but cannot populate a complete operational queue.

No complaints/disputes service contract was found in the reviewed repositories. R9.11 is represented as an explicit blocked state until the project owners define case records, access policy, list/detail endpoints, allowed transitions, and resolution actions.

These gaps cannot be truthfully marked 100% complete by frontend code alone. The required APIs must be implemented and reviewed by their owning service teams, then integrated and covered by end-to-end tests.

## Security notes

- Access tokens remain in memory only; a page reload requires sign-in again.
- Role-based route guards are usability boundaries, not substitutes for backend authorization.
- Provider profile IDs are retrieved from `GET /api/providers/me`; the UI does not treat the Identity user ID as a Provider profile ID.
- Quotation payloads intentionally omit `providerId` and `customerId`; Quotation Service resolves both from trusted service/token context.
- Admin verification writes are protected by the Provider Service's `ROLE_ADMIN` authorization.
- The browser does not fabricate request, booking, inspection, quotation or complaint records.

## Verification commands

```bash
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
docker build --pull -t fixforward-frontend:r9 .
docker run --detach --name fixforward-frontend-r9 --publish 127.0.0.1:18080:80 fixforward-frontend:r9
curl --fail http://127.0.0.1:18080/health
curl --fail http://127.0.0.1:18080/
docker rm --force fixforward-frontend-r9
```

GitHub Actions runs these checks on GitHub-hosted Ubuntu runners. No local Docker Desktop installation is required for the CI verification path.| R9.7 | Provider-owned booking/job list, appointment scheduling and technician assignment | Backend PR #23 CI passed; awaiting merge and integrated acceptance | Booking/Job and Provider services |

## Implemented portal surface

The R9 frontend is part of the shared React + TypeScript application. Identity login resolves the account role and routes the user to a customer, provider, or administrator workspace. Customer routes require the customer role; provider routes require the provider role; administrative routes require the admin role. The backend remains authoritative for authentication, ownership and authorization.

| R9 task | Frontend implementation | Backend contract |
|---|---|---|
| R9.1 Provider dashboard | Provider profile, verification status, technician and service-area counts | Provider Service `GET /api/providers/me`, `GET /api/providers/{id}`, technician and service-area reads |
| R9.2 Provider registration | Business registration form tied to signed-in account email | Provider Service `POST /api/providers`; registration is accepted only when the authenticated identity is allowed by provider authorization |
| R9.3 Technician profiles | Create/list/select technician profiles | Provider Service `/api/providers/{providerId}/technicians` |
| R9.4 Skills and availability | Add technician skills; replace weekly availability; add service areas | Provider Service technician skills, `availability/weekly`, and `service-areas` endpoints |
| R9.5 Incoming repair requests | Contract-gap screen; no fake inbox or customer-data access | **Missing:** provider-scoped request list/detail and accept/decline actions |
| R9.6 Quotation submission | Itemised parts and labour quotation form | Quotation Service `POST /api/v1/quotations`; provider identity and request eligibility are resolved server-side |
| R9.7 Booking/job management | Appointment scheduling and technician assignment by known booking ID | Booking Service supports `PUT /api/v1/bookings/{id}/appointment` and `PUT /api/v1/bookings/{id}/technician`; **missing:** provider-scoped booking/job list and detail APIs |
| R9.8 Inspection interface | Load and submit inspection records for a known repair job | Booking/Job Service `GET/POST /api/v1/repair-jobs/{id}/inspections` |
| R9.9 Admin dashboard | Provider counts and verification workload | Provider Service `GET /api/providers` |
| R9.10 Provider verification | Verify, reject or reset provider status | Provider Service `PUT /api/providers/{id}/verification`, backend restricted to `ROLE_ADMIN` |
| R9.11 Complaints and disputes | Contract-gap screen; no simulated cases | **Missing:** complaints/disputes domain, API, authorization and status workflow |
| R9.12 Gateway integration | Uses the configured Gateway base URL and existing public paths | Gateway README documents Provider, Quotation and Booking/Job routes |
| R9.13 Error handling | Shared API error mapping and per-page loading/error/success states | Existing typed API client |
| R9.14 Component and E2E tests | Vitest workflow tests and Playwright provider/admin acceptance tests | CI evidence required on the PR head |
| R9.15 PR and review | Draft PR opened for review after implementation/verification | Independent Kashyap review and passing merge-gate CI required |

## Important backend gaps

The available service controllers and API documentation do not provide a provider-scoped incoming repair-request inbox. The Matching Service exposes customer matching-result retrieval and internal quotation eligibility, not a provider request queue. Therefore the provider UI does not call customer endpoints or expose other customers' request data.

The Booking and Job Service currently exposes appointment updates, technician assignment, job status-history, completion and inspection operations, but no provider-scoped booking/job list endpoint. The UI can update a booking when the provider already has its authoritative ID, but cannot populate a complete operational queue.

No complaints/disputes service contract was found in the reviewed repositories. R9.11 is represented as an explicit blocked state until the project owners define case records, access policy, list/detail endpoints, allowed transitions, and resolution actions.

These gaps cannot be truthfully marked 100% complete by frontend code alone. The required APIs must be implemented and reviewed by their owning service teams, then integrated and covered by end-to-end tests.

## Security notes

- Access tokens remain in memory only; a page reload requires sign-in again.
- Role-based route guards are usability boundaries, not substitutes for backend authorization.
- Provider profile IDs are retrieved from `GET /api/providers/me`; the UI does not treat the Identity user ID as a Provider profile ID.
- Quotation payloads intentionally omit `providerId` and `customerId`; Quotation Service resolves both from trusted service/token context.
- Admin verification writes are protected by the Provider Service's `ROLE_ADMIN` authorization.
- The browser does not fabricate request, booking, inspection, quotation or complaint records.

## Verification commands

```bash
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
docker build --pull -t fixforward-frontend:r9 .
docker run --detach --name fixforward-frontend-r9 --publish 127.0.0.1:18080:80 fixforward-frontend:r9
curl --fail http://127.0.0.1:18080/health
curl --fail http://127.0.0.1:18080/
docker rm --force fixforward-frontend-r9
```

GitHub Actions runs these checks on GitHub-hosted Ubuntu runners. No local Docker Desktop installation is required for the CI verification path.| R9.5 | Provider matched-request inbox with authorised repair/product/AI details and expiring repair photo/video previews | Backend PRs pending merge; CI implemented and passing/in progress | Matching, Provider, Repair Request, Product, AI, Document and Gateway services |

## Implemented portal surface

The R9 frontend is part of the shared React + TypeScript application. Identity login resolves the account role and routes the user to a customer, provider, or administrator workspace. Customer routes require the customer role; provider routes require the provider role; administrative routes require the admin role. The backend remains authoritative for authentication, ownership and authorization.

| R9 task | Frontend implementation | Backend contract |
|---|---|---|
| R9.1 Provider dashboard | Provider profile, verification status, technician and service-area counts | Provider Service `GET /api/providers/me`, `GET /api/providers/{id}`, technician and service-area reads |
| R9.2 Provider registration | Business registration form tied to signed-in account email | Provider Service `POST /api/providers`; registration is accepted only when the authenticated identity is allowed by provider authorization |
| R9.3 Technician profiles | Create/list/select technician profiles | Provider Service `/api/providers/{providerId}/technicians` |
| R9.4 Skills and availability | Add technician skills; replace weekly availability; add service areas | Provider Service technician skills, `availability/weekly`, and `service-areas` endpoints |
| R9.5 Incoming repair requests | Contract-gap screen; no fake inbox or customer-data access | **Missing:** provider-scoped request list/detail and accept/decline actions |
| R9.6 Quotation submission | Itemised parts and labour quotation form | Quotation Service `POST /api/v1/quotations`; provider identity and request eligibility are resolved server-side |
| R9.7 Booking/job management | Appointment scheduling and technician assignment by known booking ID | Booking Service supports `PUT /api/v1/bookings/{id}/appointment` and `PUT /api/v1/bookings/{id}/technician`; **missing:** provider-scoped booking/job list and detail APIs |
| R9.8 Inspection interface | Load and submit inspection records for a known repair job | Booking/Job Service `GET/POST /api/v1/repair-jobs/{id}/inspections` |
| R9.9 Admin dashboard | Provider counts and verification workload | Provider Service `GET /api/providers` |
| R9.10 Provider verification | Verify, reject or reset provider status | Provider Service `PUT /api/providers/{id}/verification`, backend restricted to `ROLE_ADMIN` |
| R9.11 Complaints and disputes | Contract-gap screen; no simulated cases | **Missing:** complaints/disputes domain, API, authorization and status workflow |
| R9.12 Gateway integration | Uses the configured Gateway base URL and existing public paths | Gateway README documents Provider, Quotation and Booking/Job routes |
| R9.13 Error handling | Shared API error mapping and per-page loading/error/success states | Existing typed API client |
| R9.14 Component and E2E tests | Vitest workflow tests and Playwright provider/admin acceptance tests | CI evidence required on the PR head |
| R9.15 PR and review | Draft PR opened for review after implementation/verification | Independent Kashyap review and passing merge-gate CI required |

## Important backend gaps

The available service controllers and API documentation do not provide a provider-scoped incoming repair-request inbox. The Matching Service exposes customer matching-result retrieval and internal quotation eligibility, not a provider request queue. Therefore the provider UI does not call customer endpoints or expose other customers' request data.

The Booking and Job Service currently exposes appointment updates, technician assignment, job status-history, completion and inspection operations, but no provider-scoped booking/job list endpoint. The UI can update a booking when the provider already has its authoritative ID, but cannot populate a complete operational queue.

No complaints/disputes service contract was found in the reviewed repositories. R9.11 is represented as an explicit blocked state until the project owners define case records, access policy, list/detail endpoints, allowed transitions, and resolution actions.

These gaps cannot be truthfully marked 100% complete by frontend code alone. The required APIs must be implemented and reviewed by their owning service teams, then integrated and covered by end-to-end tests.

## Security notes

- Access tokens remain in memory only; a page reload requires sign-in again.
- Role-based route guards are usability boundaries, not substitutes for backend authorization.
- Provider profile IDs are retrieved from `GET /api/providers/me`; the UI does not treat the Identity user ID as a Provider profile ID.
- Quotation payloads intentionally omit `providerId` and `customerId`; Quotation Service resolves both from trusted service/token context.
- Admin verification writes are protected by the Provider Service's `ROLE_ADMIN` authorization.
- The browser does not fabricate request, booking, inspection, quotation or complaint records.

## Verification commands

```bash
npm ci
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
docker build --pull -t fixforward-frontend:r9 .
docker run --detach --name fixforward-frontend-r9 --publish 127.0.0.1:18080:80 fixforward-frontend:r9
curl --fail http://127.0.0.1:18080/health
curl --fail http://127.0.0.1:18080/
docker rm --force fixforward-frontend-r9
```

GitHub Actions runs these checks on GitHub-hosted Ubuntu runners. No local Docker Desktop installation is required for the CI verification path.

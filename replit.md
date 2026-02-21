# FoolShare

## Overview

FoolShare is a SaaS document sharing platform that enables professionals and businesses to share sensitive documents securely with controlled access, analytics tracking, and professional presentation. The platform follows a three-tier pricing model (Free / Premium €49/month / Project Room €99/month) and provides features like view/download tracking, shareable links, NDA requirements, and white-label branding options.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theme configuration supporting light/dark modes
- **Build Tool**: Vite with custom plugins for Replit integration

The frontend is organized in `client/src/` with:
- `pages/` - Route components (home, dashboard, document-view, landing)
- `components/` - Reusable UI components and feature components
- `hooks/` - Custom React hooks for auth, uploads, and utilities
- `lib/` - Utility functions and API client configuration

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Replit Auth integration using OpenID Connect
- **Session Management**: PostgreSQL-backed sessions via connect-pg-simple
- **File Storage**: Google Cloud Storage for document uploads with presigned URLs

The server follows a modular structure in `server/`:
- `routes.ts` - API route definitions
- `storage.ts` - Database abstraction layer for documents
- `db.ts` - Database connection configuration
- `pdf-converter.ts` - LibreOffice-based document-to-PDF conversion service
- `replit_integrations/` - Authentication and object storage modules

### File Format Support
Supports upload of PDF, PowerPoint (PPTX/PPT), Excel (XLSX/XLS), and Word (DOCX/DOC) files. Non-PDF files are automatically converted to PDF server-side using LibreOffice headless mode during the document creation step. The conversion flow:
1. Client uploads original file to object storage via presigned URL
2. Server detects non-PDF mimeType in POST /api/documents
3. Server downloads original, converts via LibreOffice, uploads PDF to new storage path
4. Document record stores the PDF path; original filename preserved for display
- Conversion uses `execFileSync` (argument array, no shell interpolation) for security
- Server validates mimeType against whitelist before processing

### Data Model
Documents are the core entity with fields for:
- User ownership and metadata (title, filename, size, MIME type)
- Object storage path reference
- Shareable link ID with public/private visibility
- NDA requirement configuration
- Electronic signature requirement (MNDA via SignatureAPI)
- Permission controls (allowDownload, allowIndexing, allowCopying, allowEmbedding)
- Extracted text content for AI search (extractedText)
- Analytics (viewCount, downloadCount, uniqueViewCount)

Tags table for document organization:
- Per-user tags with name and color
- Many-to-many relationship via document_tags join table
- Tags can be filtered in dashboard and searched by name
- Tag assignment validates ownership (cross-user tag injection prevented)

SignatureRecords table tracks MNDA signatures:
- Document/folder reference
- Signer name and email
- SignatureAPI envelope ID
- Status tracking (pending, completed, declined, expired)
- Timestamps for creation and completion

NdaTokens table persists NDA acceptance tokens:
- Token string (unique, 32-byte hex)
- Share ID reference
- Expiration timestamp (24 hours)
- Created at timestamp

AccessTokens table persists password/email access tokens:
- Token string (unique, 32-byte hex)
- Share ID reference
- Token type (private or limited)
- Expiration timestamp (24 hours)
- Created at timestamp

ProjectRooms table for fundraising OS feature:
- User ownership and project metadata (name, oneLiner, description)
- **projectType**: "funding" (fundraising with commitments) or "standard" (business presentations/sales without funding section)
- Structured description fields: problem, solution, businessModel, market, traction
- Company info: stage, sector, website, registrationDate, currency
- KPIs (JSON text field)
- Funding details (targetRaise, instrument, valuation, ticket range, useOfFunds, commitmentDeadline) — only shown for "funding" type
- Pitch deck reference (pitchDeckId) for embedded PDF viewer in public view
- YouTube video URL (youtubeUrl) for embedded video in public view
- Linked folder reference for document access with NDA gate
- Commitment visibility settings (showCommitments, commitmentVisibility) — only shown for "funding" type
- Shareable link ID with visibility controls
- Status lifecycle (draft, active, closed, funded)

TeamMembers table for structured team data (replaces legacy JSON field):
- Project room reference (cascade delete)
- Name, role, experience, email, photoUrl, linkedIn
- Sort order for display ordering

ProjectCommitments table for investor soft commitments:
- Project room reference (cascade delete)
- Investor info (name, email, IP)
- Amount in cents, status (interested/soft_committed/confirmed/cancelled)
- Display preference (full_name/anonymous/founder_only)
- Cancellation fields: cancellationToken, cancellationReason, cancelledAt
- Broker attribution: brokerId, brokerCode (set when commitment created via ?ref= link)
- On commitment creation, confirmation email sent via SendGrid with project link and cancellation link
- Cancelled commitments excluded from public view and analytics totals (but visible to owner)

ProjectBrokers table for fundraising intermediary tracking:
- Project room reference (cascade delete)
- Broker name and email
- Unique referral code (auto-generated 8-char hex)
- Commission percentage (integer, 0-100)
- Referral links: /p/:shareId?ref=:referralCode
- CRUD API: /api/project-rooms/:roomId/brokers (owner-only)
- Commitment attribution: when investor uses ?ref= link, broker is tracked on the commitment
- Commission calculation shown in owner dashboard (brokerCommission% × commitmentAmount)

DocumentViews table tracks individual views:
- Document reference
- IP hash (privacy-preserving)
- Page viewed
- Country (GeoIP)
- Timestamp

### API Design
RESTful API endpoints under `/api/`:
- `/api/auth/*` - Authentication routes (Replit Auth)
- `/api/documents` - CRUD operations for user documents
- `/api/documents/:id` - PATCH (update settings), DELETE operations
- `/api/documents/:id/analytics` - Document analytics data with daily/page/country breakdown
- `/api/documents/share/:shareId` - Public document access
- `/api/documents/accept-nda/:shareId` - NDA acceptance (returns access token)
- `/api/documents/view/:shareId` - PDF viewer (requires token if NDA)
- `/api/documents/download/:shareId` - PDF download (requires token if NDA)
- `/api/folders/share/:shareId` - Public folder access (returns folder + documents, enforces access tokens)
- `/api/folders/verify-password/:shareId` - Password verification for private folders
- `/api/folders/verify-email/:shareId` - Email verification for limited folders
- `/api/folders/accept-nda/:shareId` - NDA acceptance for folders (returns token)
- `/api/documents/request-signature/:shareId` - Initiate MNDA signing ceremony
- `/api/webhooks/signatureapi` - SignatureAPI webhook for signature status updates
- `/api/uploads/request-url` - Presigned URL generation for uploads
- `/api/ai/chat` - AI document assistant chat (POST, authenticated)
- `/api/ai/extract-all` - Bulk text extraction for user documents (POST, authenticated)
- `/api/project-rooms` - CRUD operations for project rooms
- `/api/project-rooms/:id` - GET/PATCH/DELETE project room (owner only)
- `/api/project-rooms/share/:shareId` - Public project room view (investors)
- `/api/project-rooms/:shareId/commit` - Submit soft commitment (public)
- `/api/project-rooms/:roomId/commitments/:commitmentId` - Update/delete commitment (owner)
- `/api/project-rooms/:id/analytics` - Project room analytics (owner only)
- `/api/project-rooms/:roomId/team-members` - GET/POST/PUT(batch)/PATCH/DELETE team members (owner only)
- `/api/referrals` - GET referral stats for current user (referralCode, freeMonthsEarned, totalReferrals)
- `/api/users/directory` - GET all users with nicknames (authenticated, for user directory)
- `/api/documents/share-to-user` - POST share a document link to a directory user (authenticated)

### Project Room (Fundraising OS)
Project Rooms combine secure document sharing with soft commitment tracking for startup fundraising:
1. Founder creates Project Room with overview, funding details, and linked folder
2. Documents in linked folder inherit NDA/signature requirements
3. Investors access public page via `/p/:shareId`
4. NDA-gated documents only show metadata; shareId is hidden until NDA is completed
5. Investors can submit non-binding soft commitments with visibility preferences
6. Founder sees commitment analytics, lead scoring, and progress vs target
7. Status lifecycle: draft → active → closed/funded
8. Frontend pages: `/project-rooms/new`, `/project-rooms/:id/edit`, `/p/:shareId`

### Electronic Signature (MNDA) Flow
Documents/folders can require legally binding MNDA signatures via SignatureAPI:
1. Document owner enables `requiresSignature` (depends on `requiresNda`)
2. Viewer is prompted to enter name and email
3. **Standard NDA Template**: When no custom NDA document is uploaded, the system uses a professional bilingual (IT/EN) NDA template generated via pdfkit (`server/nda-standard-template.ts`)
   - Disclosing party data comes from document owner's company profile (Settings → Dati Azienda)
   - Receiving party data is collected from the signer via a pre-fill form (company, address, VAT, role, signing place)
   - The filled PDF is generated per-signing, keeping the template invariant
   - Users table stores company fields: companyName, companyAddress, companyVat, companyPec, companyRole
4. **Custom NDA**: When a custom NDA PDF is uploaded, it can use auto-detected template fields or signature field detection
5. **Auto-detection**: When a custom NDA PDF is uploaded without manual signature field configuration, the system automatically parses the PDF using pdfjs-dist to find "(firma)" or "signature" text and places signature fields at those locations
6. **Template field detection**: `server/pdf-template-detector.ts` detects {{campo}}, [campo], and Label:___ patterns in uploaded PDFs
7. **Template filling**: `server/pdf-template-filler.ts` fills detected fields with signer data using pdf-lib
8. Signing ceremony is embedded via iframe with postMessage event handling
9. On completion, webhook updates signature record status
10. Signature verified server-side before granting document access
11. Service implemented in `server/signatureapi.ts`, detection in `server/pdf-signature-detector.ts`

### NDA Enforcement
Documents can require NDA acceptance before viewing:
1. Upload with `requiresNda: true` and optional `ndaText`
2. Viewer sees NDA acceptance screen before document
3. On accept, server issues time-limited token (24h)
4. Token required in query string for view/download endpoints
5. Server validates token before serving content

### File Upload Flow
Uses a two-step presigned URL pattern:
1. Client requests presigned URL with file metadata (JSON)
2. Client uploads file directly to cloud storage using presigned URL
3. Client creates document record with storage path reference

Uppy library handles the upload UI with AWS S3-compatible presigned URL flow.

## External Dependencies

### Database
- **PostgreSQL**: Primary database via Drizzle ORM
- Connection via `DATABASE_URL` environment variable

### Cloud Services
- **Google Cloud Storage**: Document file storage
- Accessed via `@google-cloud/storage` package
- Uses Replit sidecar endpoint for credential management

### Authentication
- **Local Auth**: Email/password with passport-local strategy
- **Google OAuth**: Optional sign-in via passport-google-oauth20 (requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)
- **Apple Sign-In**: Optional sign-in via apple-signin-auth (requires APPLE_CLIENT_ID)
- Account linking: OAuth providers link to existing accounts by email
- Session storage in PostgreSQL `sessions` table
- User data stored in `users` table (with googleId, appleId fields for OAuth linking)

### SignatureAPI Integration
- **SignatureAPI**: Electronic signature service for legally binding MNDAs
- Accessed via `SIGNATUREAPI_KEY` secret
- Webhook endpoint at `/api/webhooks/signatureapi`
- Optional `SIGNATUREAPI_WEBHOOK_SECRET` for webhook verification

### Required Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `SIGNATUREAPI_KEY` - SignatureAPI API key for MNDA signatures
- `GOOGLE_CLIENT_ID` - Google OAuth client ID (optional, enables Google login)
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret (optional)
- `GOOGLE_CALLBACK_URL` - Google OAuth callback URL (defaults to /api/auth/google/callback)
- `APPLE_CLIENT_ID` - Apple Sign-In client/service ID (optional, enables Apple login)

### Key NPM Packages
- `express` - Web server framework
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Data fetching and caching
- `@uppy/*` - File upload handling
- `passport` / `openid-client` - Authentication
- `zod` - Schema validation
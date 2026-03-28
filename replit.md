# FoolShare

## Overview
FoolShare is a SaaS document sharing platform designed for professionals and businesses to securely share sensitive documents. It offers controlled access, analytics tracking, and professional presentation features, supporting a two-tier pricing model (Free + Premium €49/month) with storage-based add-ons. Key capabilities include view/download tracking, shareable links, NDA requirements, white-label branding, Project Rooms for fundraising, and M&A marketplace. The platform aims to provide a robust solution for secure and professional document distribution, enhancing business operations and market potential for users.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript.
- **Routing**: Wouter.
- **State Management**: TanStack React Query.
- **UI Components**: shadcn/ui built on Radix UI.
- **Styling**: Tailwind CSS with custom theming (light/dark modes).
- **Build Tool**: Vite.

### Backend
- **Framework**: Express.js with TypeScript.
- **Database ORM**: Drizzle ORM with PostgreSQL.
- **Authentication**: Replit Auth integration (OpenID Connect), with optional Google OAuth and Apple Sign-In.
- **Session Management**: PostgreSQL-backed sessions.
- **File Storage**: Google Cloud Storage for documents, using presigned URLs.
- **File Conversion**: LibreOffice-based server-side conversion of various document types (PPTX, XLSX, DOCX) to PDF.
- **API Design**: RESTful endpoints for documents, folders, authentication, analytics, uploads, and AI features.

### Core Features
- **Document Management**: CRUD operations for documents, supporting various file types with automatic PDF conversion.
- **Sharing & Access Control**: Shareable links, public/private/link_only visibility, NDA enforcement with time-limited tokens, password/email access tokens. Link Only mode allows download-only sharing (no document preview).
- **Electronic Signatures**: Integration with SignatureAPI for legally binding MNDAs, supporting standard templates, custom PDF uploads with auto-detection of signature fields, and template field filling.
- **Project Rooms (Fundraising OS)**: A feature combining secure document sharing with soft commitment tracking for startup fundraising, including founder-defined project details, investor commitment tracking, and analytics.
- **Analytics**: Tracking of document views, downloads, and user interactions.
- **AI Integration**: AI document assistant chat and bulk text extraction for user documents.
- **Team Collaboration**: Project rooms support team members with view-only access.

### Data Model Highlights
- **Documents**: Core entity with metadata, storage paths, sharing configurations, permissions, and analytics.
- **Tags**: User-defined tags for document organization.
- **SignatureRecords & NdaTokens**: Tracking for MNDA signatures and NDA acceptance tokens.
- **ProjectRooms**: Comprehensive model for fundraising projects, including project details, funding specifics, KPIs, team members, and linked document folders. Supports `customSlug` for friendly URLs (`/p/nome-progetto` instead of `/p/<shareId>`). Slugs: min 3 chars, lowercase alphanumeric + hyphens, unique, validated against reserved words. Set in Settings tab.
- **ProjectCommitments**: Tracks investor soft commitments with status, amount, and display preferences.
- **M&A Projects**: projectType="ma" with fields: askingPrice, saleType (asset_sale/equity_sale/technology_license/acquihire), monthlyRevenue, monthlyProfit, revenueMultiple, employeeCount, foundedYear, reasonForSale, assets, equityPercentage, anonymousDescription. Public marketplace shows anonymous listings only (no company name).
- **ProjectBrokers**: Manages fundraising intermediaries and their referral codes/commissions.
- **DocumentViews**: Logs individual document view events for analytics.
- **VotingRooms**: Shareable voting pages with configurable vote types (Sì/No or custom options), status management (active/closed), and public share links (`/v/:shareId`).
- **Votes**: Individual vote records linked to voting rooms, one vote per user per room, with ability to change vote.
- **Storage Tiers**: Users have `storageTier` field (default/plus/business). Free users get 10MB regardless of tier. Limits: free=10MB, default(Premium)=100MB, plus=250MB (€99/mo), business=1GB (€199/mo). Storage add-ons are subscription-based via Stripe, Premium-only. The `checkIsPro()` helper consolidates isPro logic (premium OR project_room OR trial). Project Room features are included in Premium.
- **Pricing Model**: 2 tiers - Free (10MB, all features) + Premium (€49/mo, 100MB, 7-day trial). Storage add-on page at `/add-ons`. Env vars for storage prices: `STRIPE_PRICE_ID_STORAGE_PLUS`, `STRIPE_PRICE_ID_STORAGE_BUSINESS`.

## External Dependencies

### Database
- **PostgreSQL**: Primary data store.

### Cloud Services
- **Google Cloud Storage**: Object storage for document files.

### Authentication
- **Replit Auth**: Primary authentication provider.
- **Google OAuth**: Optional social login.
- **Apple Sign-In**: Optional social login.

### Third-Party APIs
- **SignatureAPI**: For electronic signatures (MNDA).
- **SendGrid**: For sending commitment confirmation emails, commitment notifications (configurable recipient via `notificationEmail` on project rooms).

### Caching
- **In-Memory Cache** (`server/cache.ts`): Server-side cache for public API responses. TTL-based with automatic cleanup every 60s. Cache invalidation on data mutations.
  - Public project listings (`/api/project-rooms/public`, `/api/project-rooms/ma/public`): 2-minute TTL
  - Shared document metadata (`/api/documents/share/:shareId`): 1-minute TTL
  - Cache is invalidated on project room PATCH/DELETE, document PATCH/DELETE, and commitment creation
  - `X-Cache` response header indicates HIT/MISS for debugging
- **showInMarketplace**: Boolean field on `projectRooms` and `votingRooms` tables (default true). Controls visibility on public `/progetti` and `/ma-marketplace` pages. Toggle available in project room settings dialog and voting room detail dialog.

### Security
- **Helmet**: HTTP security headers (CSP, HSTS, X-Frame-Options DENY, noSniff, Referrer-Policy).
- **CSRF Protection**: Double-submit cookie pattern with `x-csrf-token` header validation on all mutating `/api` routes, plus Origin header verification. Frontend automatically injects token via global fetch interceptor. Exempts Stripe webhooks and Apple callbacks.
- **Rate Limiting**: `express-rate-limit` on auth endpoints (login, register, forgot-password: 10/15min), password verification (15/15min), and invitation endpoints (30/hour).
- **Password Policy**: Minimum 12 characters with at least one letter and one number.
- **Access Passwords**: Document/folder/project room access passwords are hashed with scrypt before storage and never returned in API responses. Frontend receives `hasAccessPassword` boolean flag instead. Backward-compatible verification: legacy plaintext passwords are accepted and auto-rehashed on successful verification.
- **SESSION_SECRET**: Required environment variable, no fallback. App fails to start if not set.
- **Error Handling**: Production errors return generic messages with correlation IDs. API response bodies are not logged.

### Key NPM Packages
- `express`: Web server.
- `drizzle-orm`, `drizzle-kit`: ORM and migrations.
- `@tanstack/react-query`: Data fetching.
- `@uppy/*`: File upload UI.
- `passport`, `openid-client`: Authentication.
- `zod`: Schema validation.
- `@google-cloud/storage`: Google Cloud Storage integration.
- `helmet`: HTTP security headers.
- `express-rate-limit`: Rate limiting middleware.
- `cookie-parser`: Cookie parsing for CSRF double-submit pattern.
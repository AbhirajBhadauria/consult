# Consult — React + Express

The frontend and backend are now independently runnable. The original Next.js application remains on the original main branch; this branch replaces its root with the two applications.

## Architecture
- `frontend/`: React, TypeScript, Vite, React Router, Tailwind CSS; migrated existing page and component UI. No Next.js dependency.
- `backend/`: Node.js, Express and TypeScript; configuration, routes, controllers, services and middleware. It exposes independent health endpoints, authentication and database gateways, and the migrated AI endpoints.
- Supabase remains the hosted PostgreSQL, authentication, authorization and email-provider integration. No schema changes were applied. Brevo is still configured in Supabase, not Express.
- The frontend uses the Supabase JS client to manage its local session; its HTTP requests are directed to the Express gateway, which forwards only the supported auth endpoints, profiles access and named RPCs to the configured Supabase project. The server uses a publishable/anon key and forwards validated-by-Supabase user bearer tokens; it never uses a service-role key. Supabase RLS and RPC permissions remain the authorization boundary.
- OpenAI credentials stay on the backend.

## Start from scratch (Node.js >= 22.12; Node 24 recommended)

In VS Code, open the repository root. Create `backend/.env` by copying `backend/.env.example`. Paste your existing Supabase **publishable** key and OpenAI key into that file. The existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` names are also accepted by the backend if copied from the previous app. Never use the service-role key or put secret keys in frontend environment variables. Do not commit environment files. Existing Supabase sessions will need to log in again.

Terminal 1:
```bash
cd backend
npm ci
cp .env.example .env # only if you have not created it already
# edit .env to enter your actual keys
npm run dev
```

Terminal 2 (from repository root):
```bash
cd frontend
npm ci
cp .env.example .env.local # optional; default backend URL is http://localhost:4000
npm run dev
```

Frontend http://localhost:5173, Express http://localhost:4000.

## Backend testing without frontend
```bash
curl http://localhost:4000/api/health
curl http://localhost:4000/api/health/supabase
```
The first tests Express even without credentials. The second probes hosted Auth and a zero-row database request using the publishable key. If database permissions prevent anonymous access it reports non-200; that does not prove the database is down. Email delivery is not tested by health endpoints.

```bash
# sends an actual OTP, exercise only with your own authorized inbox:
curl -X POST http://localhost:4000/supabase/auth/v1/otp \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOUR_TEST_EMAIL","create_user":true}'
```

Other API routes: `/supabase/auth/v1/{otp,recover,verify,token,user,logout}`, `/supabase/rest/v1/profiles`, `/supabase/rest/v1/rpc/:name`, `/api/ai/{improve,mask,summary,transcribe}`. Authenticated endpoints use an access token issued by Supabase; never use a service-role key for testing. The AI transcribe endpoint retains its pre-existing unavailable response.

## Build and test
```bash
cd backend
npm ci
npm run build
npm test
npm start
```
In a second terminal:
```bash
cd frontend
npm ci
npm run build
npm run preview
```
The frontend preview uses localhost:4173; set `FRONTEND_ORIGIN=http://localhost:4173` in backend/.env and restart Express if testing preview instead of the dev server. In production, configure a trusted HTTPS backend URL and matching frontend origin; serve the SPA with an index.html fallback for deep links.

## Known limitations
- Brevo SMTP DNS/auth failures occur in the hosted Supabase Auth service; framework separation does not itself fix them. Check Supabase Auth logs and Brevo when sending OTP.
- Migration retains existing application UI and RPC calls; the original onboarding page was a UI-only demo and admin features that were placeholders remain so. Existing Supabase security policies/RPC functions must be audited before production.
- Automated gateway test uses a mock upstream and sends no real emails. Test full signup, recovery, posting and moderation with your actual development credentials.

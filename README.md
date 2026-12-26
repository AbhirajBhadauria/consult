# Consult — React + Express + Supabase

Consult is an experience-driven, privacy-first Q&A platform for Indian online sellers. **Authentication is email-only:** email OTP, password login and recovery. No phone authentication or phone OTP has been added.

## Architecture

- `frontend/`: React, Vite, TypeScript, React Router and Tailwind.
- `backend/`: independently runnable Express/TypeScript server. The gateway forwards approved Auth, read-only profile and named RPC calls using a Supabase publishable key and the user's access token.
- Supabase PostgreSQL: private seller/business context, user-owned reviews, questions, answers, matching, voting, reputation, moderation, verification, outcomes and notifications. Privileged implementation functions live in `consult_private` with narrow grants and caller checks. Public RPC wrappers are security-invoker; direct business-table access is denied. The `profiles` table is owner-readable, and validated RPCs write profiles.
- OpenAI: question writing with business context, contextual masking, voice transcription, cited answer summaries and playbooks. Secrets stay on the server; AI usage is limited per authenticated, email-confirmed active account.
- Optional separate WhatsApp worker: opt-in delivery only, never authentication. The database cron job enqueues 30-day outcome reminders hourly, and a separate job cleans old review previews.

## Run locally

Node >=22.12 (Node 24 recommended). From the repository root:

```sh
cd backend
npm ci
cp .env.example .env # only if .env does not already exist
# Fill SUPABASE_PUBLISHABLE_KEY and OPENAI_API_KEY using your own keys.
npm run dev
```

In a separate terminal:

```sh
cd frontend
npm ci
npm run dev
```

Express: http://localhost:4000; React: http://localhost:5173. Set `FRONTEND_ORIGIN` and `VITE_API_URL` appropriately for HTTPS production deployment. Do not commit .env files. Never use a service-role key in the browser or the public API gateway.

## Backend API

Protected routes use a Supabase bearer access token. The existing Supabase client can call allowed RPCs through `/supabase/rest/v1/rpc/:name`. The server rejects phone-OTP inputs and denies worker-only and arbitrary RPCs. Raw profile writes and unreviewed publication are intentionally no longer supported.

| Endpoint / RPC | Purpose |
|---|---|
| `/api/health`, `/api/health/supabase` | Express / Supabase connectivity |
| Supabase Auth gateway: `otp`, `verify`, `recover`, `token`, `user`, `logout` | Email authentication |
| `save_seller_profile`, `get_my_seller_card` | Save private profile and sanitized seller credentials/reputation |
| `POST /api/ai/improve` | Question writing and up to two clarification questions |
| `POST /api/ai/mask` | AI-generated privacy draft |
| `POST /api/questions/review` | Prepare review (title, description, platform, topic, identity, mode); returns exact persisted preview and review ID |
| `publish_reviewed_question` | Publish by owned, unexpired review ID with explicit approval. Retrying is idempotent. |
| `find_similar_questions`, `get_matched_questions`, `get_questions`, `get_thread` | Similar discussions, personalized feeds and threads |
| `post_answer`, `toggle_vote`, `toggle_me_too`, `set_owner_helpful`, `accept_answer` | Human Q&A and resolution |
| `POST /api/ai/transcribe` | JSON {audioBase64, mimeType, language: en/hi/auto}, max 10 MB |
| `POST /api/ai/summary` | Summarizes at least three visible human answers, validates source answer IDs |
| `POST /api/ai/playbook` | Source-linked playbook from at least three reviewed resolved discussions |
| `get_library_questions`, `get_public_library` | Community search; public library requires question-owner AND accepted-answer-author consent |
| `set_public_library_opt_in`, `set_answer_public_library_opt_in` | Explicit revocable public consent |
| `POST /api/verification/upload` | Private PNG/JPEG/WebP screenshot (JSON {imageBase64,mimeType}, max 5 MB) |
| `get_my_verification`, `get_admin_verifications`, `review_verification`, `POST /api/verification/evidence` | Verification workflow, admin-only short-lived evidence URL |
| `get_my_outcomes`, `submit_outcome` | Owner-only check-in after 30 days; one outcome per resolution |
| `get_notifications`, `mark_notification_read`, `mark_all_notifications_read` | In-app notifications |
| `get_admin_dashboard`, `get_admin_users`, `get_admin_content`, `get_admin_reports`, `admin_set_content_visibility`, `admin_set_suspension`, `admin_review_report` | Authenticated admin-only actions and audit logs |
| `set_whatsapp_preference`, `get_whatsapp_preference` | Optional consent-based delivery preferences |

The existing screens now use the real onboarding endpoint and reviewed publishing flow. Additional working pages: `/seller-tools`, `/admin/tools`, `/playbooks`, and `/knowledge`. The public knowledge page is a Vite SPA; SSR/SEO indexing is a separate deployment/frontend improvement.

## Privacy and security

- Default masking is **masked**; Open and Very Masked are available. Deterministic identifier removal is defense in depth; AI contextual masking is used when configured. The UI clearly warns if it falls back to rule-based masking. No automated system can guarantee perfect de-identification: sellers must review the **exact preview** before publication. Raw unapproved drafts are not shared.
- The review is owner-bound, expires in 30 minutes, and is consumed atomically to publish. Existing historical questions are preserved, but are ineligible for public-library sharing unless they meet the new reviewed/consent conditions.
- Personal identity and exact private profile values are not returned by seller-card responses; order volume is generalized.
- Moderation filters hidden questions and answers throughout feeds, search, threads, ranking, notifications and public knowledge. Reports and verification decisions are admin-controlled.
- Verification bucket is private. Seller evidence is not public; administrators receive a short-lived signed URL. Screen out unnecessary customer information before uploading.
- Public library sharing needs both parties' explicit opt-in. The database does not return private identifiers or private outcome notes.
- Supabase security advisory info about RLS enabled without policies is intentional on denied RPC-only tables. Leaked-password protection remains a hosted Auth setting to enable if the project supports it.

## Database versioning

`supabase/schema/baseline.sql` is a structure-only snapshot of the pre-upgrade existing schema; it contains no user data or credentials. **Never run it against the existing live project** (the tables already exist). For a fresh Supabase project, apply the baseline once before the upgrade migrations. Configure actual Auth users/admin access separately.

`supabase/migrations/` contains the exact applied upgrade migrations in chronological order. They were applied to the existing Consult Supabase project on 2026-12-23 and preserved all existing seller data. Do not reapply those migrations manually to that live database.

`supabase/tests/backend_smoke.sql` creates temporary synthetic accounts and tests approval, matching, similarity, voting, resolution, outcomes, public consent, admin authorization and hiding content, then rolls back; run only in a controlled development/testing session.

## Provider configuration still required for real external calls

- Supabase's email SMTP/provider and sending-domain settings live in the Supabase dashboard, not Express; configure and test your chosen SMTP provider (Resend or Brevo). No phone provider is required.
- Set `OPENAI_API_KEY` to enable real external AI calls; the chat subscription is not an API key. The app uses a rule-based review fallback when the model is unavailable, and returns a clear error for unavailable transcription/playbooks.
- WhatsApp: set optional worker variables from `backend/.env.example` only in the separate trusted worker environment. Use approved generic message templates and the provider's supported Graph API version. Set the service role key **only** in that worker. Run `npm run build && npm run worker:whatsapp` on a scheduler; the job claims a bounded batch, retries failures, and records provider acceptance, not confirmed recipient delivery. Without provider credentials the worker is disabled. No test messages are sent automatically. The queue supports revocable opt-in preferences.
- Deploy the React frontend and Express backend together, or run locally after pulling. Old cached frontend builds use the deliberately disabled unreviewed post RPC and must be refreshed.

## Voice dictation

On the Ask page and in the discussion answer editor, choose English (India) or Hindi (India), select **Speak**, grant microphone access, then stop and insert the transcript. You can edit the text before posting or using AI writing help. Browser dictation needs no additional Consult API key, works on localhost or HTTPS in supported browsers, and may send audio to the browser's speech recognition service. Availability and accuracy vary, particularly for mixed-language speech. If speech recognition is unavailable, use typing or the existing optional server transcription on Ask (requires the configured OpenAI API key).

## Validation

```sh
cd backend && npm ci && npm run build && npm test
cd ../frontend && npm ci && npm run build
```

The gateway test uses a mock upstream, so it sends no real emails or AI requests. Live SQL smoke testing checks the core backend with rollback-only synthetic accounts. Test real OTP delivery, actual AI responses, evidence uploads, browser microphone permissions and WhatsApp provider delivery on a configured deployment before inviting customers.

## Responsive community UI

The React frontend uses shared components in `frontend/src/ui` and React Router.
Its design uses a neutral, text-first palette, muted teal accents, adaptive desktop
sidebar / mobile bottom navigation, and persistent light, dark or system appearance.

The client workflow is implemented as email-only signup/recovery, business
onboarding, the home and matched-question feeds, a three-step question submission
(similar discussions and explicit server-generated masking approval), discussion
and answer management, searchable library, profile, notifications, playbooks,
public knowledge and administrator screens. No phone verification is required.
Bookmarks are saved locally per account/device; backend-generated data is not
replaced by sample posts.

Run the backend and frontend using the setup steps above, then open the frontend URL.
Check the production bundle with `cd frontend && npm run build`. Run `npm run test:ui` in the frontend directory for 15 non-interactive screen-render checks.

### Browser acceptance checklist

- Create a test seller by email OTP; set password and complete onboarding.
- Visit Home and Answer, use sorting and marketplace filters, and open a question.
- Ask a question, inspect similar discussions, generate a privacy preview, approve it and publish.
- Sign in as a different seller to post and vote on an answer. Sign in as the question owner to accept it.
- Browse the library, use search and all filters, and bookmark/unbookmark a thread.
- Check profile editing, evidence upload, notifications and administrator access (admin account only).
- At a desktop width and a mobile width, check navigation, text wrapping, dark mode, theme persistence and keyboard focus.
- Test live email delivery and any AI/WhatsApp features after configuring the relevant provider credentials.

# Security Policy — KairoKey

## Reporting a Vulnerability

If you discover a security vulnerability in KairoKey, please report it responsibly:

- **Email**: security@kairokey.app
- **Do NOT** open a public GitHub issue for security vulnerabilities.
- You will receive a response within 48 hours.
- We follow coordinated disclosure — we'll work with you to fix and disclose responsibly.

## Security Model

### Authentication
- **Provider**: Supabase Auth with httpOnly cookies via `@supabase/ssr`
- **Session storage**: httpOnly, Secure, SameSite=Lax cookies — no localStorage auth tokens
- **Password policy**: 12+ character minimum, top-1000 common password rejection, strength feedback
- **MFA**: Supabase-managed TOTP (available on Supabase Pro)
- **Account deletion**: Requires password re-confirmation before hard delete

### API Security
- **All API routes**: Require `supabase.auth.getUser()` authentication check — never trust headers alone
- **Rate limiting**: In-memory sliding window per-user (20 AI calls/hour, 60 corpus/hour)
  - Upgradeable to Redis/Upstash for distributed deployments
- **Input validation**: All request bodies validated with Zod before processing
- **Prompt injection**: `sanitizeForPrompt()` strips control chars, code fences, and Mistral instruction tokens

### HTTP Headers (via `middleware.ts`)
```
Content-Security-Policy: default-src 'self'; ...
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

### Database
- **Row Level Security (RLS)**: Enabled on all tables — users can only access their own data
- **Admin operations**: Use service role key only in `createAdminClient()`, never client-side
- **Data export**: On-demand JSON generation — never cached to disk
- **Cascade delete**: Account deletion cascades via FK constraints — no orphaned data

### API Keys
| Key | Exposure | Used In |
|-----|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | All Supabase calls |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | All Supabase calls |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Delete account API |
| `GROQ_API_KEY` | **Server only** | Corpus generation |
| `MISTRAL_API_KEY` | **Server only** | AI fallback |
| `TAVILY_API_KEY` | **Server only** | Topic research |

### Content Security Policy Notes
- Inline styles: `'unsafe-inline'` is allowed for Tailwind's generated styles
- `connect-src` includes Supabase, Groq, Mistral, Tavily, and Google Fonts
- For production hardening, consider using nonces for inline script CSP

### Offline Data
- The offline session queue stores **session statistics only** (WPM, accuracy, durations)
- It does NOT store authentication tokens, keystrokes, or personal content
- Stored in `localStorage` under key `kairokey_offline_queue`, capped at 50 entries

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest (main) | ✅ |
| All older | ❌ |

## Known Limitations

1. **Rate limiting**: The in-memory rate limiter does not persist across server restarts or scale horizontally. Use Upstash Redis for production multi-server deployments.
2. **CSP**: `'unsafe-inline'` for styles is required by Next.js/Tailwind's generated CSS. Consider migrating to hashed styles or nonces in future.
3. **Session replay data**: Ghost session replay stores keystroke timing data in Postgres. This is sensitive — ensure Supabase RLS is active before launching.

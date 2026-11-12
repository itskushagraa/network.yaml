# Auth and data access action items

These items are deferred while the initial Postgres schema and repositories are built. The schema should leave room to connect profiles to Supabase Auth identities.

## Identity and sign-in

- [ ] Design how a profile links to a Supabase Auth user ID, including how existing profiles will be associated with identities.
- [ ] Configure Supabase Auth for Google sign-in and email magic links, including callback URLs for development, preview, and production.
- [ ] Choose how the frontend and FastAPI manage sessions: compare a frontend-managed Supabase session with a backend-managed cookie session.
- [ ] Implement sign-in, callback, session refresh, and sign-out for the chosen flow. If using PKCE, handle the code exchange and verifier securely.
- [ ] If using cookies for sessions, configure appropriate `Secure`, `HttpOnly`, and `SameSite` attributes and protect state-changing requests against CSRF.

## Data access and authorization

- [ ] Choose how repositories authenticate to Supabase and which permissions their credentials receive.
- [ ] Configure grants and row-level security policies for exposed tables. Test access as anonymous users, authenticated users, and any backend role used by the app.
- [ ] Keep privileged keys on the server. Where a backend credential bypasses row-level security, enforce authorization in FastAPI and use the least privilege practical.
- [ ] Verify the caller's identity on protected requests; derive the acting user from the verified session or token rather than a submitted email or user ID.
- [ ] Define and enforce permissions for profile changes, event organizers, check-ins, and future interest memberships and messages.
- [ ] Replace or protect existing flows that trust submitted email addresses before exposing protected writes to real users.

## Verification

- [ ] Test successful sign-in, expired and invalid sessions, sign-out, and attempts to access another user's data.
- [ ] Test that unauthenticated users and users without the required role cannot perform protected actions.
- [ ] Verify secrets and environment-specific settings are configured securely in deployment environments and are not committed to Git.

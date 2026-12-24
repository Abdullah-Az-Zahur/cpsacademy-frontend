# CPS Academy

Responsive Next.js learning platform with a MongoDB-backed API, role-based access, course content, and social posts.

## Local setup

1. Install Node.js 20+ and run `npm install`.
2. Create a MongoDB database (MongoDB Atlas or a local MongoDB instance).
3. Copy `.env.example` to `.env.local` and fill in the values:

   | Variable | Purpose |
   | --- | --- |
   | `MONGODB_URI` | MongoDB connection string for the application database |
   | `NEXTAUTH_URL` | Application origin; use `http://localhost:3000` locally |
   | `NEXTAUTH_SECRET` | Random secret used to sign secure authentication cookies |
   | `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for server-side image uploads |
   | `CLOUDINARY_API_KEY` | Cloudinary API key |
   | `CLOUDINARY_API_SECRET` | Cloudinary API secret; keep it server-only |
   | `ADMIN_EMAIL` | Email for the environment-configured admin account |
   | `ADMIN_PASSWORD` | Unique admin password (at least 12 characters) |

   Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm run dev`, then open `http://localhost:3000`.
5. Check backend/database connectivity at `http://localhost:3000/api/health`.

Never commit `.env.local` or share its secret values. For Vercel, add the same variables under the project's Environment Variables settings and set `NEXTAUTH_URL` to the deployed site origin. Configure MongoDB network access for the deployment environment.

## Authentication and roles

Registration and login use MongoDB and bcrypt-hashed passwords. NextAuth keeps the session in a signed, HttpOnly cookie; access tokens and passwords are not stored in browser local storage.

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` (at least 12 characters) to enable the showcase administrator. On the first successful admin sign-in, the matching MongoDB user is created automatically. The configured admin account is protected from role changes and password resets in the dashboard.

Public registration supports `normal_user` and `student`. Sign in as the admin and open **Users & Roles** to assign `developer` or `social_media_manager` access and reset a user's password—MongoDB Compass is not needed for those tasks. Role changes are enforced against the database immediately; the affected user should sign in again to refresh their dashboard.

Visitors and normal users can browse courses, modules, and classes marked as public previews. Student accounts can access all classes; developers can create and manage courses, modules, and YouTube classes; social media managers can publish posts and upload images; admins can manage users, learning content, classes, and posts. All signed-in roles can change their own password from the dashboard. There is no email-based forgotten-password flow because this project does not configure an email provider; an admin can reset a user's password from the dashboard.

## API

All endpoints are same-origin Next.js route handlers and use JSON. Collection responses use `{ "data": [...] }`; created records use `{ "data": {...} }`.

| Endpoint | Access | Operations |
| --- | --- | --- |
| `/api/auth/register` | Public; normal user or student | `POST` |
| `/api/auth/[...nextauth]` | Public | NextAuth login/session |
| `/api/courses` | Public read; developer/admin write | `GET`, developer/admin `POST` |
| `/api/courses/:id` | Developer or admin | `PATCH`, `DELETE` |
| `/api/modules` | Public browse; student/staff see full class details; developer/admin write | `GET`, developer/admin `POST` |
| `/api/modules/:id` | Developer or admin | `PATCH`, `DELETE` |
| `/api/classes` | Public previews; student/developer/admin read all; developer/admin write | `GET`, developer/admin `POST` |
| `/api/classes/:id` | Developer or admin | `PATCH`, `DELETE` |
| `/api/posts` | Public read; social media manager/admin write | `GET`, social media manager/admin `POST` |
| `/api/posts/:id` | Social media manager or admin | `PATCH`, `DELETE` |
| `/api/admin/users` | Admin | `GET`, `PATCH` role |
| `/api/admin/users/:id/password` | Admin | `POST` reset |
| `/api/account/password` | Signed-in user | `POST` change own password |
| `/api/upload` | Developer, social media manager, or admin | `POST` multipart form with `file` |
| `/api/health` | Public | `GET` |

Create content from the dashboard after signing in with the required role. Course fields include `title`, unique `slug`, `level`, `shortDescription`, and `coverImage`; modules reference a course; classes reference a module and a YouTube URL. Mark selected classes as public previews; all others are student-only. Posts accept a `title`, rich-text `content` blocks, and an optional public `imageUrl`. The social post form can upload JPEG, PNG, WebP, and GIF images up to 5 MB to Cloudinary using a server-signed request. The API secret remains server-side; the upload preset is not needed for this signed flow.

The database starts empty. Existing Strapi content must be exported/imported into the MongoDB collections before it appears in the application.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

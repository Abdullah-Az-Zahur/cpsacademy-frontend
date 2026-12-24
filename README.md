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
   | `ADMIN_PASSWORD` | Admin password (at least 6 characters) |
   | `EMAIL_USER` | Gmail sender account for admin notifications |
   | `EMAIL_PASS` | Gmail app password for the sender account |

   Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm run dev`, then open `http://localhost:3000`.
5. Check backend/database connectivity at `http://localhost:3000/api/health`.

Never commit `.env.local` or share its secret values. For Vercel, add the same variables under the project's Environment Variables settings and set `NEXTAUTH_URL` to the deployed site origin. Configure MongoDB network access for the deployment environment.

## Authentication and roles

Registration and login use MongoDB and bcrypt-hashed passwords. NextAuth keeps the session in a signed, HttpOnly cookie; access tokens and passwords are not stored in browser local storage.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 6 characters) to enable the showcase administrator. On the first successful admin sign-in, the matching MongoDB user is created automatically. The configured admin account is protected from role changes and password resets in the dashboard.

Public registration supports `normal_user`, `student`, `developer`, and `social_media_manager`. Staff role signups create a normal-user account plus a pending role request; they get no staff access until an admin approves it in **Access Requests**. Sign in as the admin and open **Users & Roles** to assign roles and reset passwords—MongoDB Compass is not needed. Role changes are enforced against the database immediately; the affected user should sign in again to refresh their dashboard.

Visitors and normal users can browse courses, modules, and classes marked as public previews. Student accounts can access all classes; developers can create and manage courses, modules, and YouTube classes; social media managers can publish posts and upload images; admins can manage users, learning content, classes, and posts. All signed-in roles can change their own password from the dashboard. Forgot-password requests are reviewed by the admin, who sets a temporary password from the dashboard.

## API

All endpoints are same-origin Next.js route handlers and use JSON. Collection responses use `{ "data": [...] }`; created records use `{ "data": {...} }`.

| Endpoint | Access | Operations |
| --- | --- | --- |
| `/api/auth/register` | Public; normal user, student, or staff-role request | `POST` |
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
| `/api/admin/access-requests` | Admin | `GET` pending staff role requests |
| `/api/admin/access-requests/:id` | Admin | `PATCH` approve/reject role request |
| `/api/auth/forgot-password` | Public | `POST` create admin-reviewed reset request |
| `/api/admin/password-reset-requests` | Admin | `GET` pending requests |
| `/api/admin/password-reset-requests/:id/resolve` | Admin | `POST` set temporary password |
| `/api/account/password` | Signed-in user | `POST` change own password |
| `/api/upload` | Developer, social media manager, or admin | `POST` multipart form with `file` |
| `/api/health` | Public | `GET` |

Create content from the dashboard after signing in with the required role. Course fields include `title`, unique `slug`, `level`, `shortDescription`, and `coverImage`; modules reference a course; classes reference a module and a YouTube URL. Mark selected classes as public previews; all others are student-only. Posts accept a `title`, rich-text `content` blocks, and an optional public `imageUrl`. The social post form can upload JPEG, PNG, WebP, and GIF images up to 5 MB to Cloudinary using a server-signed request. The API secret remains server-side; the upload preset is not needed for this signed flow.

Course and module levels are selected from Beginner, Intermediate, and Advanced. Course cover uploads are sent to Cloudinary and their secure URL is saved with the course. YouTube links are embedded in class cards; duration is entered manually in minutes, so no YouTube API key is needed.

Passwords accept any characters and require at least 6 characters. Forgot-password requests appear under the admin dashboard's **Password Requests** tab; the admin sets a temporary password and shares it with the account owner through a private channel. Nodemailer sends notifications to `ADMIN_EMAIL` for staff role and password reset requests using `EMAIL_USER` and `EMAIL_PASS`. For Gmail, use a Google App Password (with 2-Step Verification), not the normal account password. The bootstrap admin password is managed in environment settings and must be changed there if it is forgotten.

The database starts empty. Existing Strapi content must be exported/imported into the MongoDB collections before it appears in the application.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

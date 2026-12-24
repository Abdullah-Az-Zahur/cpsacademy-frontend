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

   Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm run dev`, then open `http://localhost:3000`.
5. Check backend/database connectivity at `http://localhost:3000/api/health`.

Never commit `.env.local` or share its secret values. For Vercel, add the same variables under the project's Environment Variables settings and set `NEXTAUTH_URL` to the deployed site origin. Configure MongoDB network access for the deployment environment.

## Authentication and roles

Registration and login use MongoDB and bcrypt-hashed passwords. NextAuth keeps the session in a signed, HttpOnly cookie; access tokens and passwords are not stored in browser local storage.

Public registration supports `normal_user` and `student`. Staff roles (`developer` and `social_media_manager`) must be assigned by an administrator directly in MongoDB after the user registers. For example, in MongoDB Shell:

```javascript
db.users.updateOne(
  { email: "developer@example.com" },
  { $set: { role: "developer" } }
);
```

Use `social_media_manager` for the social publishing role. Do not expose database credentials or grant users direct database access.

## API

All endpoints are same-origin Next.js route handlers and use JSON. Collection responses use `{ "data": [...] }`; created records use `{ "data": {...} }`.

| Endpoint | Access | Operations |
| --- | --- | --- |
| `/api/auth/register` | Public; normal user or student | `POST` |
| `/api/auth/[...nextauth]` | Public | NextAuth login/session |
| `/api/courses` | Public read; developer write | `GET`, developer `POST` |
| `/api/courses/:id` | Developer | `PATCH`, `DELETE` |
| `/api/modules` | Developer | `GET`, `POST` |
| `/api/modules/:id` | Developer | `PATCH`, `DELETE` |
| `/api/classes` | Student or developer read; developer write | `GET`, developer `POST` |
| `/api/classes/:id` | Developer | `PATCH`, `DELETE` |
| `/api/posts` | Public read; social media manager write | `GET`, social media manager `POST` |
| `/api/posts/:id` | Social media manager | `PATCH`, `DELETE` |
| `/api/upload` | Developer or social media manager | `POST` multipart form with `file` |
| `/api/health` | Public | `GET` |

Create content using the collection `POST` endpoints after signing in with the required role. Course fields include `title`, unique `slug`, `level`, `shortDescription`, and `coverImage`; modules reference a course ObjectId; classes reference a module ObjectId. Posts accept a `title`, rich-text `content` blocks, and an optional public `imageUrl`. The social post form can upload JPEG, PNG, WebP, and GIF images up to 5 MB to Cloudinary using a server-signed request. The API secret remains server-side; the upload preset is not needed for this signed flow.

The database starts empty. Existing Strapi content must be exported/imported into the MongoDB collections before it appears in the application.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

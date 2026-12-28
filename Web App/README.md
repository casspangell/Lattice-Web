# Lattice

Lattice is a client and product management platform. This first phase includes authentication, a protected dashboard, application layout, and Firebase-backed workspace data.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Firebase Authentication
- Cloud Firestore
- Lucide React

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Copy the environment template and add your Firebase web app keys:

```bash
cp .env.example .env.local
```

3. In the Firebase console:

- Enable Email/Password authentication
- Create a Cloud Firestore database
- Publish the rules in `firestore.rules`

4. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To try the app locally without a Firebase project, start the emulators and set `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` in `.env.local` with any demo project values:

```bash
firebase emulators:start --project demo-lattice
```

## Firebase data model

Each authenticated user has an isolated workspace:

```text
users/{uid}
  firstName, lastName, email, createdAt, updatedAt
  clients/{clientId}
  products/{productId}
  assignments/{assignmentId}
  activity/{activityId}

coaches/{uid}
  uid, firstName, lastName, email, createdAt, updatedAt
  clients/{clientId}

products/{productId}
  productId, coachId, name, description, category, status, selectedFields, createdAt, updatedAt
```

Dashboard statistics read live counts from those collections. Empty collections display as zero.

## Security

- Dashboard routes require a signed-in, email-verified user.
- Firestore rules allow a user to read and write only `users/{theirUid}`, `coaches/{theirUid}`, those subcollections, and `products` records they own.
- Firebase Admin credentials are not used in this frontend app.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

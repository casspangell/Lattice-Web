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
  conversations/{clientId}
    messages/{messageId}
  clientInvites/{inviteId}

coaches/{uid}
  uid, firstName, lastName, email, createdAt, updatedAt
  clients/{clientId}

products/{productId}
  productId, coachId, name, description, category, status, selectedFields, createdAt, updatedAt

clientLinks/{clientUid}
  ownerUid, clientId, conversationId, createdAt, updatedAt
  devices/{deviceId}

clients/{clientUid}
  uid, email, createdAt, updatedAt
```

Client document IDs are Firestore auto-IDs. They are not Firebase Auth UIDs. A conversation uses the coach's client document ID. `clientUid` is written only after the iOS account is linked by invite or by matching the email on the coach's client record.

Dashboard statistics read live counts from those collections. Empty collections display as zero.

## Security

- Dashboard routes require a signed-in, email-verified user.
- Firestore rules allow a user to read and write only `users/{theirUid}`, `coaches/{theirUid}`, those subcollections, and `products` records they own.
- A signed-in iOS client can read the conversation and sent messages for the coach client record that matches their linked UID or login email.
- Message content is stored in Firestore. Push notifications carry identifiers only.
- Assigning a product sends a push notification to the client's registered iOS device. The notification body is generic and does not include product details.
- Firebase Admin credentials are not used in this frontend app.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

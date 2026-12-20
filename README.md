# ExportMitra — Your Gateway to Global Markets

ExportMitra is a modern, responsive web application built for Indian handicraft and textile MSMEs to organize export documentation, estimate RoDTEP benefits using verified DGFT rates, prepare Amazon Global Selling onboarding, compare illustrative international shipping options, and manage export orders.

> **Disclaimer:** ExportMitra is an independent export assistance platform. It is not affiliated with DGFT, CBIC, Indian Customs or Amazon. All compliance information, document requirements, RoDTEP rates and shipping estimates should be verified with the relevant official authorities and service providers before actual export.

---

## 1. Key Features

- **Overview Dashboard**: KPI summary (total export orders, pending documents, estimated export revenue, estimated RoDTEP benefits, active shipments), monthly export performance chart, shipment status breakdown chart, and recent export activity.
- **Export Documentation Guide**: Create export order dossiers and track 6 commonly required documents (Commercial Invoice, Packing List, Shipping Bill, Certificate of Origin, IEC Details, GST Details) with `Completed`, `Pending`, and `Not Required / To Be Verified` statuses, plus a clean **printable checklist**.
- **RoDTEP Benefit Estimator**: Simple calculator using `Export Value × Applicable Rate / 100` where users enter their own verified DGFT rate (no hardcoded unverified government schedules). Includes saved calculation history.
- **Amazon Global Selling Onboarding**: Select international target marketplaces (US, UK, UAE, Germany, Australia), track a 7-step readiness checklist with a progress bar, and jump directly to Amazon's official portal (`https://sell.amazon.in/global-selling`).
- **Shipping Comparison**: Enter origin city, destination country, and package weight to compare illustrative sample quotes for DHL Express, FedEx, and India Post International.
- **Export Order Management**: Searchable, filterable order register with Add Order, View/Edit Status, Open Checklist, and Delete with confirmation dialog.
- **Business Profile & Settings**: Editable business name, owner name, email, phone, city, GSTIN, and IEC code used on printable checklists.
- **Demo Mode & Firebase Sync**: Runs out of the box with clearly labeled sample data and `localStorage`, and automatically syncs with Firebase Authentication + Firestore when configured.

---

## 2. Technology Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4
- **Icons & Charts**: Lucide React, Recharts
- **Backend / Database**: Firebase Authentication & Cloud Firestore
- **Hosting**: Vercel (SPA routing configured in `vercel.json`)

---

## 3. Project Structure

```text
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/images/        # Visual brand assets
│   ├── components/           # Layout, StatusText, ConfirmDialog, ToastContainer, ErrorBoundary
│   ├── data/
│   │   └── demoData.ts       # Clearly labeled illustrative MSME sample data
│   ├── pages/                # Dashboard, Documentation, Orders, Rodtep, Amazon, Shipping, Profile, Auth
│   ├── services/
│   │   └── storageService.ts # Firestore CRUD + localStorage Demo Mode fallback
│   ├── types/
│   │   └── index.ts          # Shared TypeScript interfaces and enums
│   ├── utils/
│   │   └── format.ts         # INR formatting, validation limits, shipping estimator helpers
│   ├── firebase.ts           # Dual-mode Firebase initialization
│   ├── index.css             # Tailwind theme and print stylesheet
│   ├── main.tsx
│   └── App.tsx
├── .env.example              # Placeholder Firebase environment variables
├── firebase-blueprint.json   # Firestore schema blueprint
├── firestore.rules           # Owner-isolated Firestore security rules
├── security_spec.md          # Security invariants & test scenarios
├── vercel.json               # SPA routing fallback for Vercel
└── package.json
```

---

## 4. How to Install Dependencies

Requires **Node.js 18+**.

```bash
npm install
```

---

## 5. How to Run Locally

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173` or `http://localhost:3000`).  
Without Firebase environment variables, ExportMitra runs cleanly in **DEMO MODE** using sample data saved in your browser's `localStorage`.

To create a production build:

```bash
npm run build
```

Output is generated in the `dist/` directory.

---

## 6. Firebase Configuration (Optional for Local Demo, Required for Cloud Sync)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Under **Authentication → Sign-in method**, enable:
   - **Email/Password** (for email login & registration)
   - **Google** (for one-click Google sign-in)
3. Under **Authentication → Settings → Authorized domains**, add your local domain and your deployed Vercel domain (e.g. `your-app.vercel.app`).
4. Under **Firestore Database**, create a database and deploy the rules from `firestore.rules` (using the Firebase CLI `firebase deploy --only firestore:rules` or pasting them in the Console Rules tab).
   > **Note:** Review and test `firestore.rules` thoroughly before opening your app to production users.
5. Under **Project Settings → General → Your apps**, register a Web app and copy its configuration values.
6. Copy `.env.example` to `.env.local` and fill in your values:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=1:your_sender_id:web:your_app_id
VITE_FIREBASE_FIRESTORE_DATABASE_ID=(default)
```

> **Note for Email/Password users:** For security, `firestore.rules` requires `email_verified == true` before writing to Firestore. Newly registered email users receive a verification email and can click **I've Verified** in the top banner once confirmed.

---

## 7. GitHub Upload Instructions

```bash
git init
git add .
git commit -m "Initial commit: ExportMitra MSME export dashboard"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

Make sure `.env.local` is **never** committed (it is already ignored in `.gitignore`).

---

## 8. Vercel Deployment Instructions

1. Sign in to [Vercel](https://vercel.com/) and click **Add New → Project**.
2. Import your GitHub repository.
3. Confirm build settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add your `VITE_FIREBASE_*` environment variables under **Project Settings → Environment Variables** (if you want cloud sync enabled in production).
5. Click **Deploy**. `vercel.json` handles SPA route fallbacks automatically.
6. Add your live `.vercel.app` domain to **Firebase Console → Authentication → Settings → Authorized domains**.

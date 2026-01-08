# Quick Start Guide - Running EmSTraP

## Prerequisites
- Node.js (v16 or higher) installed
- npm or yarn package manager
- A Firebase project (see Firebase setup below)

## Step-by-Step Setup

### 1. Install Dependencies

#### Frontend (Required - Firebase Implementation)
```bash
cd EmStraP/EmSTraP/frontend
npm install
```

#### Backend (Optional - Not used by Firebase implementation)
```bash
cd EmStraP/EmSTraP/backend
npm install
```

### 2. Set Up Firebase Configuration

#### Option A: Create `.env` file manually
Create a file named `.env` in the `frontend` directory with:

```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=your-app-id
```

#### Option B: Get Firebase Config from Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Go to **Project Settings** (gear icon) → **General**
4. Scroll to **Your apps** → Click **Web icon** (`</>`)
5. Register app → Copy the `firebaseConfig` values
6. Create `frontend/.env` and fill in the values

### 3. Configure Firebase Services

#### Firestore Database
1. Firebase Console → **Firestore Database**
2. Click **Create database**
3. Start in **Test mode** (for development) or **Production mode**
4. Choose a location closest to your users

#### Firebase Storage
1. Firebase Console → **Storage**
2. Click **Get started**
3. Start in **Test mode** (for development)
4. Use default security rules (we'll update later)

#### Firestore Security Rules
Go to **Firestore** → **Rules** tab, paste:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /emergencies/{emergencyId} {
      allow read, write: if request.auth != null;
    }
    match /ambulances/{ambulanceId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
  }
}
```

#### Storage Security Rules
Go to **Storage** → **Rules** tab, paste:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /sos-photos/{photoId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.resource.size < 10 * 1024 * 1024;
    }
  }
}
```

**Note:** For production, implement proper role-based security rules (see `FIREBASE_SETUP.md`)

### 4. Run the Application

#### Start Frontend Development Server
```bash
cd EmStraP/EmSTraP/frontend
npm run dev
```

The app will start at `http://localhost:5173` (or another port if 5173 is busy)

You should see:
```
  VITE v7.2.4  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 5. Access the Application

1. Open your browser to `http://localhost:5173`
2. You'll see the login page
3. **Current Setup:** The app uses mock authentication, so you can:
   - Enter any email
   - Select a role: `USER`, `AMBULANCE`, `HOSPITAL`, `POLICE`, or `ADMIN`
   - Click Login

### 6. Test the Features

#### As a USER:
1. Click **"SOS Emergency"** button
   - Grant camera permission when prompted
   - Grant location permission when prompted
   - Take/select a photo
   - Emergency will be created in Firestore

2. Click **"Book Ambulance"**
   - Fill in emergency type, pickup, destination
   - Click "Confirm booking"
   - Booking will be created in Firestore

#### As an AMBULANCE driver:
1. Login with role `AMBULANCE`
2. You'll see pending emergencies in real-time
3. Click **"I'm Responding"** on any emergency
   - Grant location permission for GPS tracking
   - Your location will update in Firestore

#### As HOSPITAL/POLICE/ADMIN:
- View real-time emergency feeds
- See live updates as emergencies are created/updated

## Troubleshooting

### "Firebase: Error (auth/invalid-api-key)"
- Check your `.env` file exists in `frontend/` directory
- Verify all Firebase config values are correct
- Make sure variable names start with `VITE_`
- Restart the dev server after creating/updating `.env`

### Camera not working
- Camera requires HTTPS (works on `localhost` in development)
- Grant camera permissions in browser
- Try a different browser (Chrome/Firefox recommended)

### Location not working
- Grant location permissions in browser
- Check browser settings for location access
- Ensure you're using HTTPS (or localhost)

### "Firestore permission denied"
- Check Firestore security rules (Step 3)
- Verify you're using Test mode for development
- Make sure rules allow read/write for authenticated users

### Firebase config not loading
- Ensure `.env` file is in `frontend/` directory (not root)
- Variable names must start with `VITE_`
- Restart dev server: Stop (Ctrl+C) and run `npm run dev` again
- Check browser console for specific error messages

### Port already in use
If port 5173 is busy, Vite will use another port (check terminal output).
Or specify a port:
```bash
npm run dev -- --port 3000
```

## Production Build

To create a production build:
```bash
cd frontend
npm run build
```

Build output will be in `frontend/dist/` directory.

Preview production build:
```bash
npm run preview
```

## Additional Resources

- Detailed Firebase setup: See `frontend/FIREBASE_SETUP.md`
- Implementation details: See `frontend/IMPLEMENTATION_SUMMARY.md`
- Firebase Console: https://console.firebase.google.com/
- Firebase Docs: https://firebase.google.com/docs

## Quick Command Reference

```bash
# Install dependencies
cd frontend && npm install

# Start development server
cd frontend && npm run dev

# Build for production
cd frontend && npm run build

# Preview production build
cd frontend && npm run preview

# Check for linting errors
cd frontend && npm run lint
```


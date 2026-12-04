# Cosmic Reiki – Phase 1 UI prototype

## Files
- `index.html` – app screens and structure
- `css/style.css` – cosmic responsive interface
- `js/app.js` – demo navigation, date-wise video schedule, course list, local demo admin controls

## Preview
Open `index.html` in a browser or load this folder in your HTML-to-APK builder.

## Demo admin panel
Tap the COSMIC REIKI brand five times, then enter demo PIN `1234`.
This is only a local prototype convenience, NOT secure admin authentication.

## Important limitations before public launch
This prototype stores demo data in the browser's localStorage. Video files are stored as local data URLs and can exceed browser storage limits. Other users' phones will NOT receive your scheduled videos or course updates.

Before launch, connect:
1. Firebase Authentication for real registration/sign-in and guest-to-account upgrade.
2. Firestore for user profiles, course prices, video schedules, lessons, enrollments and payment records.
3. Cloud Storage or video hosting for shared video files.
4. A trusted backend/serverless function for Razorpay order creation, payment signature verification, webhook handling and enrollment activation.
5. Server-side admin roles and database security rules. Never store admin passwords, Razorpay secrets or payment verification logic in HTML/JavaScript.

Age is calculated from DOB in this demo. Consider whether collecting DOB and mobile number is necessary, publish a privacy policy, obtain consent, and protect personal data before launch.

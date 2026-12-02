# NOW mobile

The native app uses the existing Express API. Expo Go supports browsing and email sign-in. Native Razorpay and Google Sign-In require a development or standalone build.

## Run on Android from Windows

From this directory:

```powershell
npm.cmd ci
npx.cmd eas-cli@latest build --platform android --profile development
npx.cmd expo start --dev-client
```

Install the APK from the EAS build page on your phone. Use a staging backend and Razorpay test mode to verify checkout. The development build does not require Android Studio on the PC.

## Connect the staging API

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_BASE_URL` to the HTTPS staging origin. Set EXPO_PUBLIC_SOCKET_URL only when Socket.IO uses a different host. EXPO_PUBLIC_WEB_BASE_URL controls public share links. Deploy the modified `backend/` before testing Google, tickets or native checkout. Use a MongoDB replica set and confirm the new unique confirmed-seat indexes build successfully. Resolve duplicate legacy reservations before enabling them if MongoDB reports index conflicts.

Configure the backend with Razorpay test keys and `RAZORPAY_WEBHOOK_SECRET`. Subscribe to `payment.captured` at each relevant endpoint: `/api/payment/webhook`, `/api/event-payment/webhook`, and `/api/play-payment/webhook`. Configure the actual deployed endpoint secret. Keep all merchant and signing secrets on the server.

For Google, set `MOBILE_GOOGLE_CLIENT_ID` on the backend and the same web OAuth client ID as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` on the mobile build. Register the Android application ID and the EAS build certificate SHA-1 in Google Cloud. For iOS, set `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` and register the bundle ID. The default application identifiers are `com.nowentertainment.mobile`. Set the public values for both the EAS build environment and the local Metro session as appropriate.

## Verification

```powershell
npx.cmd tsc --noEmit
npx.cmd expo lint
```

On the signed development build, verify email, OTP, Google sign-in and linking, session refresh, payment cancellation and retry, delayed payment capture, duplicate callbacks, seat and slot contention, QR PDF sharing, and Play cancellations. Confirm the API, Razorpay dashboard, and booking/transaction history agree after each test.

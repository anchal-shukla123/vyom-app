# Android Google Sign-In fix

The `DEVELOPER_ERROR` dialog is thrown by the Android Google Sign-In SDK before the app can call the backend. It means Google does not recognize the installed Android app's package name plus signing certificate.

Use these values in Google Cloud Console -> APIs & Services -> Credentials:

- Android package name: `com.vyom.app`
- Local debug SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`
- Web client ID used by the app/backend: `16562910590-klfs2e2b2geebt4prlgp3r53b6ba7k9m.apps.googleusercontent.com`
- Android client ID currently stored in code/backend: `16562910590-g46op05jm4251hpmp7o7638i5ustbedu.apps.googleusercontent.com`

If you installed a local Android build, add the local debug SHA-1 above to the Android OAuth client.

If you installed an EAS/internal build, the SHA-1 is different. Get it with:

```powershell
eas credentials -p android
```

Add that EAS SHA-1 to the same Android OAuth client, then rebuild and reinstall the app. A JavaScript reload is not enough after changing OAuth credentials for a native build.

The backend values should allow tokens from all clients:

```env
GOOGLE_CLIENT_ID=16562910590-klfs2e2b2geebt4prlgp3r53b6ba7k9m.apps.googleusercontent.com
GOOGLE_IOS_CLIENT_ID=16562910590-i17ehmh7tc6o8t8fkhhn2573knall7qu.apps.googleusercontent.com
GOOGLE_ANDROID_CLIENT_ID=16562910590-g46op05jm4251hpmp7o7638i5ustbedu.apps.googleusercontent.com
```

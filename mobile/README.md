# PCOSDetect — Cross-Platform Mobile Application
### Smart India Hackathon 2026 | Problem Statement 26198 (MedTech / HealthTech)

PCOSDetect is an explainable medical AI mobile screening application built with **React Native**, **Expo Router**, and **TypeScript**. It allows clinicians and patients to capture or upload ovarian B-mode ultrasound scans, record patient clinical vitals (age, weight, symptoms), and receive deep learning classification results alongside **Grad-CAM (Gradient-weighted Class Activation Mapping)** visual heatmaps.

---

## 📱 Features

- **Cross-Platform**: Single codebase for iOS and Android built on Expo SDK 58 and Expo Router.
- **Deep Feature Ultrasound Analysis**: Sends ultrasound scans to the Flask CNN backend with automated preprocessing.
- **Explainable AI (Grad-CAM)**: High-resolution visual heatmaps highlight discriminatory ovarian regions (follicle periphery & stroma) with Side-by-Side and overlay comparison modes.
- **Zero Local Scan Persistence**: No patient ultrasound images or screening outcomes are written to device disks (no AsyncStorage/SQLite storage), strictly adhering to medical data privacy guidelines.
- **Robust Client Validation**: Client-side rejection of scans > 5 MB, numeric bounds validation (age 1-120, weight 10-300 kg), and dynamic symptom chip toggling.
- **Network Resilience**: 60-second AbortController timeout to handle backend cold-starts with friendly retry prompts.
- **Demo Mode Detection**: Automatic detection of `ALLOW_DEMO=1` with prominent warning banners.
- **Medical Theme & Ergonomics**: Clean soft pink/purple medical palette, large touch targets (min 48 px), safe-area aware layouts, and complete dark mode support.

---

## 🚀 Step-by-Step Setup & Execution Commands

Run the following commands in order:

### 1. Install Dependencies
```bash
cd mobile
npm install
```

### 2. Configure Backend Environment
Create a `.env` file inside `mobile/` (or use the preconfigured `.env`):
```bash
# On Windows PowerShell:
# Copy-Item .env.example .env
```
Inside `mobile/.env`, set your backend address:
```env
# For local testing over Wi-Fi (Use your laptop's Wi-Fi IPv4 address, NOT 127.0.0.1 or localhost):
EXPO_PUBLIC_API_URL=http://172.21.82.181:5001

# For cloud production backend:
# EXPO_PUBLIC_API_URL=https://<your-app>.onrender.com
```

> ⚠️ **Important Wi-Fi Note**: Your phone and development laptop must be connected to the **SAME Wi-Fi network**. If you use `127.0.0.1` or `localhost`, your phone cannot reach your computer. Run `ipconfig` (Windows) or `ifconfig` (Mac/Linux) to find your computer's local IP.

### 3. Start the Development Server
```bash
npx expo start
```
- Open **Expo Go** on your Android device (scan the terminal QR code).
- Open the **Camera app** on your iPhone (scan the terminal QR code to open in Expo Go).

### 4. Build Installable Android APK (Standalone)
To build a standalone installable Android `.apk` file without requiring Expo Go:
```bash
npm i -g eas-cli
eas login
eas build -p android --profile preview
```
*When the cloud build completes, EAS CLI provides a downloadable link to install the `.apk` directly on any Android device.*

### 5. iOS Distribution Note
- A shareable standalone iOS build requires an active paid Apple Developer account ($99/year) and provisioning through TestFlight.
- For hackathon demonstrations, judges, and user testing, run the app directly on any iPhone via **Expo Go** (free, instant, and requires no Apple Developer subscription).

---

## 🛠️ Architecture & File Directory

```
mobile/
├── app.json                  # App metadata, bundle IDs, and camera/photo permissions
├── eas.json                  # EAS build profiles (preview APK + production)
├── package.json              # Expo SDK 58, React 19, TypeScript
├── tsconfig.json             # TypeScript path aliases (@/* -> ./src/*)
├── .env                      # Local environment variables (EXPO_PUBLIC_API_URL)
├── .env.example              # Example environment configuration
├── src/
│   ├── config/
│   │   └── env.ts            # Dynamic API URL resolution (zero hardcoded URLs)
│   ├── constants/
│   │   └── theme.ts          # Medical design system (soft pink/purple, radii, typography)
│   ├── context/
│   │   └── ScreeningContext.tsx # RAM-only session state (zero disk scan persistence)
│   ├── services/
│   │   └── api.ts            # Fetch + FormData API client with 60s timeout & error parsing
│   ├── components/
│   │   ├── AnalysisLoadingModal.tsx # 60s countdown timer & cold-start retry modal
│   │   ├── DemoModeBanner.tsx       # Yellow simulation banner for demo mode
│   │   ├── ProbabilityBars.tsx      # SVG likelihood distribution (PCOS vs Normal)
│   │   └── ScanViewer.tsx           # Original vs Grad-CAM toggle & side-by-side view
│   └── app/
│       ├── _layout.tsx       # Stack layout, StatusBar, and theme header
│       ├── index.tsx         # Home screen with live backend health check & branding
│       ├── screening.tsx     # Patient vitals form, multi-select chips, image picker
│       ├── result.tsx        # Classification badge, probabilities, heatmap, recommendations
│       └── about.tsx         # SIH 2026 problem statement info, CNN & Grad-CAM details
```

---

## 🧪 Testing Checklist

1. **Local Testing**:
   - Ensure the Flask backend is running (`python app.py` on port 5001).
   - Ensure your phone and laptop are on the same Wi-Fi network.
   - Tap the backend ping button on the Home screen to verify connectivity.
2. **Demo Mode**:
   - If the backend is running with `ALLOW_DEMO=1`, a yellow banner appears on the Home and Result screens informing users that results are simulated.
3. **Scan Size Validation**:
   - Selecting any file > 5 MB will be intercepted immediately on the client before upload with a warning dialog.
4. **Grad-CAM Explainability**:
   - When Grad-CAM heatmaps are returned by the backend, toggle between "Scan", "Grad-CAM", and "Split" view to inspect follicle saliency.

---

## 📋 What You Have to Do Manually

1. **Ensure Backend is Running**:
   In your backend terminal:
   ```bash
   cd pcos-backend
   python app.py
   ```
2. **Check Wi-Fi Network & Firewall**:
   - Confirm your phone is connected to the same Wi-Fi router or laptop mobile hotspot.
   - If your phone cannot connect to your laptop's IP, check Windows Defender Firewall and ensure Python/port 5001 allows incoming LAN connections.
3. **Cloud Deployment (For off-network APK testing)**:
   - When deploying the backend publicly (e.g. on Render, Railway, or AWS), update `.env` with `EXPO_PUBLIC_API_URL=https://your-service.onrender.com` before generating an EAS preview APK so the APK can reach the backend from cellular data.

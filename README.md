# Reader

Paste text or import a file, press play, and hear it read aloud with each word highlighted. Runs as a Windows app, an Android app, or a plain website.

## How it's built

- **Next.js, exported as static files** (`out/`). There's no server: documents and settings live on the device (`localStorage`).
- **Import** (`src/lib/import-file.ts`): runs on the device.
  - PDF uses pdf.js.
  - Word, PowerPoint, ePub and OpenDocument are zip archives of XML, read with fflate.
  - HTML, RTF and text are read directly.
- **Voices:**
  - **Natural voices (default, free, no key):** Kokoro, downloaded once on first play.
    - Android: native sherpa-onnx engine (`android/app/src/main/java/app/reader/mobile/NativeVoicePlugin.java`, model `kokoro-multi-lang-v1_0` full-size, ~350 MB download, default voice Heart; the int8 version hisses).
    - Windows/web: kokoro-js in a web worker (`src/lib/kokoro.worker.ts`), on the graphics card when available (~325 MB download, default voice Heart), otherwise the processor (~90 MB, about 3× slower than real time).
    - Word timings are estimated (`src/lib/estimate-timing.ts`).
  - **ElevenLabs (optional):** with each user's own key, exact word timings from `/with-timestamps` (`src/lib/eleven-client.ts`).
  - Playback, prefetch and highlighting for both: `src/lib/clip-speech.ts`.
- **Windows:** Electron (`electron/main.cjs`).
  - Serves `out/` on `app://reader/` with cross-origin isolation, so the voice can use several CPU cores.
  - electron-builder makes the NSIS installer.
- **Android:** Capacitor (`android/`, `capacitor.config.ts`).
  - The release build is shrunk, 64-bit ARM only, with compressed native libraries.
  - The desktop voice runtime is removed from it by `build-apps.ps1`.

## Commands

| what | command |
| --- | --- |
| work on it in the browser | `npm run dev` → http://localhost:3000 |
| try the Windows app | `npm run desktop` |
| build both installers into `share\` (raises the version each time) | `.\build-apps.ps1` |
| change colours, fonts or sizes | edit `design/tokens.json`, then `node design/build-tokens.mjs` |
| new icons after a colour change | `node scripts/make-icons.mjs` |
| self-checks | `node --experimental-strip-types src/lib/<text\|chunks\|estimate-timing>.test.ts` |

- **Version:** `package.json` holds it. Android's versionCode is major×10000 + minor×100 + patch, and it's shown in the Library.
- **Build tools:** `build-apps.ps1` uses Java 21 and the Gradle cache in `.tools\`, plus the Android SDK named in `android/local.properties`, and downloads the sherpa-onnx `.aar` if it's missing.

## Not done yet

- **Android voice untested:** the native voice hasn't been tried on a real phone yet; its speed depends on the phone.
- **iPhone app:** needs an Apple developer account.
- **Importing:** links, scanned PDFs (OCR), and old .doc/.ppt files.
- **Storage:** documents live in `localStorage` (~5 MB), so very long books may not fit. Move them to IndexedDB.
- **Signing:**
  - the APK is signed with this PC's debug key (fine for friends, not the Play Store);
  - the .exe isn't code-signed, so Windows shows a SmartScreen warning.
- **Generated audio:** it's only kept while a document is open. Reopening regenerates it, which re-bills when using ElevenLabs.

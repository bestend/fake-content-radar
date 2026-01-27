# Chrome Web Store Submission Guide

## 1. Prepare Assets
All required assets have been generated in the `store-assets` and `icons` directories.
- **Icons**: `icons/icon-16.png`, `icons/icon-48.png`, `icons/icon-128.png`
- **Screenshot**: `store-assets/screenshot-1.png` 
  - ⚠️ **IMPORTANT**: This file is a placeholder! Please capture a real screenshot of the extension in action (showing the badge on a blog post) and replace this file before uploading.

## 2. Create Distribution Build
Run the following command to build the extension:
```bash
bun run build
```
This will create/update the `dist` folder.

To create the zip file for upload:
1. Select all files inside the project root that are needed (manifest.json, dist/, icons/, onnx_model_final/).
2. OR more simply: Zip the entire project folder, BUT exclude `node_modules`, `.git`, `src`, `scripts`, `store-assets`.
   - *Best Practice*: It's cleaner to have a build script that zips only `manifest.json`, `dist/`, `icons/`, and `onnx_model_final/`.
   - **Manual Zip**: Select `manifest.json`, `dist` folder, `icons` folder, `onnx_model_final` folder -> Right click -> Compress.

## 3. Developer Dashboard
1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/developer/dashboard)
2. Click **"New Item"** and upload your zip file.

## 4. Store Listing
Fill in the details using the generated files:
- **Name**: Fake Content Radar (or 가짜 콘텐츠 레이더)
- **Description**: Copy content from `store-assets/description-ko.md` (or English).
- **Category**: Productivity / News / Search Tools
- **Language**: Korean

### Graphic Assets
- **Icon**: Upload `icons/icon-128.png`
- **Screenshots**: Upload your real `store-assets/screenshot-1.png` (1280x800).
- **Small Tile**: Upload `icons/icon-128.png` (If a specific rectangular tile is needed, you may need to crop the screenshot or icon).

## 5. Privacy Practices
- **Host Permissions**: Explain that access to supported sites (Medium, Naver, etc.) is required to analyze article text for AI detection.
- **Remote Code**: Check "No" (The extension uses a local ONNX model).
- **Data Usage**: Declare that **NO** user data is collected, stored, or sent to servers.

## 6. Submit
- Click "Submit for Review".

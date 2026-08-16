# YAIRIX - Background Remover

**Remove image backgrounds in one click, right from your Chrome toolbar — AI-powered background removal with the ClipDrop API.**

YAIRIX - Background Remover is a lightweight Chrome extension for fast, professional background removal. Drag and drop any photo into the popup and download a clean, transparent PNG in seconds. Perfect for product photos, profile pictures, thumbnails, presentations, and e-commerce listings.

> **Note:** This extension uses the [ClipDrop API](https://clipdrop.co/apis) and requires your own ClipDrop API key. ClipDrop offers a free tier (limited credits) as well as paid plans — the extension itself is free and open source.

## Features

- **One-click background removal** — drag & drop or pick a file, get a result in seconds
- **AI-powered** — state-of-the-art segmentation via the ClipDrop remove-background API
- **Transparent PNG export** — download results ready for design tools and web use
- **Before/after preview** — compare the original and the processed image side by side
- **Bring your own key** — your ClipDrop API key is entered once and stored locally
- **No account, no tracking** — no sign-up with us, no analytics, no data collection
- **Supports JPG, PNG, and WebP** — up to 30MB per image

## Getting an API Key

1. Go to <https://clipdrop.co/apis>
2. Sign up and open your account/API dashboard
3. Copy your **Remove Background** API key (free tier available; paid plans for higher volume)
4. Paste the key into the extension popup on first use — it is saved locally for next time

## Installation

### From the Chrome Web Store

*Coming soon — Chrome Web Store link will be added here.*

### Load Unpacked (Developer Mode)

1. Download or clone this repository
2. (Optional) Rebuild the bundle: `npm install && npm run build`
3. Open Chrome and go to `chrome://extensions/`
4. Enable **Developer mode** (top-right toggle)
5. Click **Load unpacked** and select the `dist/` folder

## Usage

1. Click the extension icon in your Chrome toolbar
2. On first use, paste your ClipDrop API key and click Save
3. Drag & drop an image into the popup, or click to choose a file
4. Wait a few seconds while the AI removes the background
5. Preview the result and click **Download** to save a transparent PNG

## Privacy

- Your image is sent over HTTPS **only to the ClipDrop API** (`clipdrop-api.co`) for processing — nowhere else
- Your API key is stored **locally** in your browser via `chrome.storage.local` and is only used to authenticate your ClipDrop requests
- The extension collects **no** analytics, tracking, or personal data

See [privacy.txt](privacy.txt) for the full privacy policy.

## Tech Stack

- Chrome Extension **Manifest V3** (popup action, `storage` permission only)
- Vanilla **JavaScript**, HTML, and CSS — no frameworks
- [esbuild](https://esbuild.github.io/) for bundling (`node build.js` builds `src/` into `dist/`)
- [ClipDrop remove-background API](https://clipdrop.co/apis/docs/remove-background)

## Keywords

chrome extension, background remover, remove background, ai background removal, clipdrop, image editing, transparent png, photo editing, remove bg, product photo editor

## Author

**[Yairix Studio](https://yairix.com)** — yairixstudio@gmail.com

## License

MIT — see [LICENSE](LICENSE).

# Unresolved Blockers: Fake Content Radar

## Current Blockers

(Subagents will append blockers that need escalation)

---

---

## 2025-01-27: Chrome Web Store Submission Blocker

### Blocked Task
- "Chrome Web Store listing live" (appears in both Definition of Done and Final Checklist)

### Reason
This requires manual user action:
1. User must have a Chrome Web Store Developer account ($5 one-time fee)
2. User must log into https://chrome.google.com/webstore/devconsole
3. User must manually upload the extension ZIP and fill out store listing
4. Google review process takes 1-3 business days

### What's Ready
All assets for submission are prepared:
- `icons/` - Extension icons (16, 48, 128px)
- `store-assets/description-ko.md` - Korean store description
- `store-assets/description-en.md` - English store description  
- `store-assets/screenshot-1.png` - Placeholder (needs real screenshot)
- `store-assets/SUBMISSION-GUIDE.md` - Step-by-step submission guide
- `docs/privacy.md` - Privacy policy (needs GitHub Pages deployment)

### User Action Required
1. Replace `store-assets/screenshot-1.png` with actual extension screenshot
2. Deploy `docs/privacy.md` to GitHub Pages or similar hosting
3. Follow `store-assets/SUBMISSION-GUIDE.md` to submit to Chrome Web Store
4. After approval, mark the checkbox as complete

### Resolution
This blocker cannot be resolved programmatically. User must perform manual submission.

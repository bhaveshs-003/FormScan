# FormScan — clickable POC

Browser-only, high-fidelity mockup. There is no backend, no real AI/OCR, no real sign-in and no real email. All data is mock data held in React state and mirrored to `localStorage`, so the share link also works in a new tab. Use **Account menu → Reset demo data** to restore the seed.

## Run

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # production bundle in dist/
```

Requires Node 18+ (tested on 20.12).

Demo login: `demo@formscan.app` / `Demo@1234` (the login page has a "Fill in" button).

## Demo script (end to end)

1. **Log in** → **Forms** dashboard (4 forms: Draft / Ready / Shared / Disabled).
2. **+ Add Form → Scan New Form**. The page auto-captures after edge detection. Choose **Use this page**, then **Add page**. The 2nd capture is always blurry, so tap **Retake**, then **Use this page**. Reorder pages by dragging (or with the arrows), then **Process Form**.
3. **Processing** runs for about 3 seconds, then opens **Review**. Click **Confirm** on the two amber fields (Date of birth, Phone number). On page 2, click **Map** on the red table, check the columns, then **Map as table**.
4. **Continue to Editor**. Select a field (e.g. *Employee ID*) and change its type, label, required flag or validation. Try **Draw field** and the resize handles.
5. **Save as Template** (Draft → Ready) → **Share** → turn the link on → **Copy link** → **Open respondent view**.
6. Fill in the form, sign on the pad, and **Submit**. Answers auto-save in this browser session until you submit.
7. **Back to Responses** → **Export all to .xlsx** (one sheet per version) → **View** a response → **Download as PDF**. The PDF uses the original page layout with the answers in their field positions.

**Versioning demo:** open *Employee Onboarding Form* (25 responses) → **Edit** → change a field type → **Save as Template**. A dialog explains that Version 3 will be created.

## Structure

| Path | Purpose |
| --- | --- |
| `src/lib/sampleForm.js` | Sample page geometry and the hard-coded detected fields (shared by page art and overlays) |
| `src/lib/seed.js` | 4 forms and 25 responses (14 on v1, 11 on v2) |
| `src/lib/store.jsx` | In-browser "backend": auth, forms, versions, responses |
| `src/lib/exporters.js` | SheetJS `.xlsx` export, SVG → jsPDF export |
| `src/components/PageSvg.jsx` | Printed, scanned-paper page rendering |
| `src/components/FieldOverlay.jsx` | Coloured field boxes: select, move, resize, draw |
| `src/pages/*` | Screens |

## Third-party licences (check before client delivery)

React, React Router, Vite: MIT · SheetJS CE (`xlsx`, installed from cdn.sheetjs.com, as SheetJS recommends): Apache-2.0 · jsPDF: MIT. No GPL dependencies.

## Known POC limitations

- Mock credentials and data sit in `localStorage` in plain text. That is acceptable for a demo, **not** for production.
- `npm audit` reports one moderate advisory for the esbuild **dev server** used by Vite 5. It does not affect the built bundle. Upgrading to Vite 7+ needs Node ≥ 20.19.
- Bulk "Download ZIP" is a simulated toast.

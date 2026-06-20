# Installation

## Prerequisites

- Google account or Google Workspace account
- Node.js 20+
- `@google/clasp`
- Access to the Google Drive folders you want to audit

## Install clasp

```bash
npm install -g @google/clasp
clasp login
```

## Create a bound spreadsheet project

```bash
clasp create --type sheets --title "DriveGuard Audit"
```

This creates a Google Sheet with an attached Apps Script project.

## Configure this repository

Copy the generated `.clasp.json` into the project root.

Example:

```json
{
  "scriptId": "YOUR_SCRIPT_ID",
  "rootDir": "src"
}
```

## Push files

```bash
npm install
npm run check
npm run push
npm run open
```

## Enable Advanced Drive Service

In Apps Script editor:

1. Open **Services** from the left sidebar.
2. Click **Add a service**.
3. Select **Drive API**.
4. Choose version **v3**.
5. Click **Add**.

If the Apps Script project is linked to a standard Google Cloud project, enable **Google Drive API** in Google Cloud Console too.

## First run

1. Open the generated spreadsheet.
2. Reload the spreadsheet tab.
3. Open `DriveGuard → 1. Setup workbook`.
4. Fill `Config` sheet.
5. Run `DriveGuard → Smoke test`.
6. Run `DriveGuard → Run new scan now`.

The first run asks for OAuth consent.

## Deployment model

This project is designed as a spreadsheet-bound operational tool, not a public web app. The spreadsheet is the dashboard, configuration database, queue store, and report output.

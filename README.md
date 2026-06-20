# DriveGuard

Open-source Google Drive permission auditor built with Google Apps Script.

DriveGuard scans configured Google Drive folders, detects risky sharing permissions, writes findings to Google Sheets, and sends a completion summary by email.

## Use cases

- School or campus Drive sharing audit
- Community or NGO document hygiene
- Small-team Google Workspace permission review
- Internal weekly Drive exposure report
- Pre-migration Drive cleanup

## Core features

- Scan one or many root folder IDs
- Recursive folder scanning
- Queue-based batch scanner to reduce timeout risk
- Auto-resume trigger until the scan queue is finished
- Risk detection for:
  - public link access
  - public writer access
  - external user sharing
  - external group sharing
  - external domain sharing
  - external owner
  - optional internal-domain sharing
- Duplicate suppression using finding hashes
- Ignore list for accepted risks
- Email summary after completed scan
- Daily scheduled scan trigger
- Google Sheet custom menu
- Minimal Drive scope: metadata read-only

## Repository structure

```text
.
├── src/
│   ├── appsscript.json
│   ├── 00_Constants.js
│   ├── 10_Utils.js
│   ├── 20_Sheets.js
│   ├── 30_State.js
│   ├── 40_DriveApi.js
│   ├── 50_RiskRules.js
│   ├── 60_Scanner.js
│   ├── 70_Email.js
│   ├── 80_Triggers.js
│   └── Code.js
├── docs/
│   ├── INSTALLATION.md
│   ├── CONFIGURATION.md
│   ├── ARCHITECTURE.md
│   └── SECURITY.md
├── scripts/
│   └── check-syntax.mjs
├── .clasp.json.example
├── package.json
└── README.md
```

## Quick start

### 1. Install clasp

```bash
npm install -g @google/clasp
clasp login
```

### 2. Create a Google Sheets-bound Apps Script project

```bash
clasp create --type sheets --title "DriveGuard Audit"
```

Copy the generated `.clasp.json` values or use this repository's `.clasp.json.example` as a template.

### 3. Push the script

```bash
npm install
npm run push
npm run open
```

### 4. Enable Advanced Drive Service

In Apps Script editor:

1. Open **Services**.
2. Add **Drive API**.
3. Ensure it uses **v3**.
4. Save.

The manifest already declares the service. If your Apps Script project uses a standard Google Cloud project, also enable Google Drive API in that Cloud project.

### 5. Open the generated Google Sheet

Reload the spreadsheet, then use:

```text
DriveGuard → 1. Setup workbook
DriveGuard → Smoke test
DriveGuard → Run new scan now
```

## Required configuration

Open the `Config` sheet and review at least these keys:

| Key                      |                     Example | Notes                                                    |
| ------------------------ | --------------------------: | -------------------------------------------------------- |
| `ROOT_FOLDER_IDS`        | `root` or `1abc...,1def...` | Folder IDs to scan.                                      |
| `INTERNAL_DOMAINS`       |  `company.com,school.ac.id` | Used to detect external users/groups.                    |
| `ALERT_EMAILS`           |         `admin@company.com` | Email recipients for completed scan summary.             |
| `SCAN_SUBFOLDERS`        |                      `TRUE` | Recursive scan.                                          |
| `AUTO_RESUME_UNTIL_DONE` |                      `TRUE` | Creates short-lived resume triggers until queue is done. |

Full configuration reference: [`docs/CONFIGURATION.md`](docs/CONFIGURATION.md).

## Ignore list

Use the `IgnoreList` sheet for accepted risks.

| Type          | Value                   | Example                |
| ------------- | ----------------------- | ---------------------- |
| `FILE_ID`     | Drive file ID           | `1abc...`              |
| `EMAIL`       | Shared user/group email | `vendor@example.com`   |
| `DOMAIN`      | External domain         | `partner.com`          |
| `OWNER_EMAIL` | Owner email             | `legacy@example.com`   |
| `MIME_TYPE`   | MIME type               | `application/pdf`      |
| `RISK_TYPE`   | Risk code               | `EXTERNAL_USER_READER` |

Optional `Expires At` can be filled with a date to make ignore entries temporary.

## Main menu actions

| Menu                       | Description                                 |
| -------------------------- | ------------------------------------------- |
| Setup workbook             | Creates required sheets and default config. |
| Run new scan now           | Resets queue and starts a new scan.         |
| Resume current scan        | Continues existing queue.                   |
| Smoke test                 | Checks workbook setup and Drive API access. |
| Install daily trigger      | Runs daily based on `DAILY_TRIGGER_HOUR`.   |
| Remove DriveGuard triggers | Removes daily and resume triggers.          |
| Reset scan state           | Clears queue, state, and resume triggers.   |

## Risk severity model

| Severity   | Examples                                                                         |
| ---------- | -------------------------------------------------------------------------------- |
| `CRITICAL` | Anyone with link/public has writer access.                                       |
| `HIGH`     | Public link reader/commenter access, external editor/group writer/domain writer. |
| `MEDIUM`   | External viewer/commenter, external owner, external domain reader.               |
| `LOW`      | Optional internal-domain sharing when enabled.                                   |

## Operational notes

DriveGuard audits what the executing account can access. For full organization-wide auditing, use an admin account with appropriate access, or extend the project with Admin SDK / domain-wide delegation in a separate backend.

Apps Script and Drive API quotas still apply. Keep `BATCH_SIZE` conservative for large folders.

## License

MIT

# Configuration Reference

All settings are stored in the `Config` sheet.

| Key                            |                   Default | Description                                                          |
| ------------------------------ | ------------------------: | -------------------------------------------------------------------- |
| `ROOT_FOLDER_IDS`              |                    `root` | Comma-separated folder IDs. Use `root` for My Drive root.            |
| `INTERNAL_DOMAINS`             | inferred from active user | Comma-separated domains treated as internal.                         |
| `ALERT_EMAILS`                 |         active user email | Comma-separated recipients for completed scan summaries.             |
| `SCAN_SUBFOLDERS`              |                    `TRUE` | Recursively scan subfolders.                                         |
| `BATCH_SIZE`                   |                      `40` | Maximum files analyzed per execution.                                |
| `MAX_RUNTIME_SECONDS`          |                     `240` | Soft runtime cap per execution. Keep below Apps Script hard runtime. |
| `DRIVE_PAGE_SIZE`              |                      `25` | Drive API page size per folder queue item.                           |
| `AUTO_RESUME_UNTIL_DONE`       |                    `TRUE` | Create one-off resume triggers until queue is finished.              |
| `RESUME_AFTER_MINUTES`         |                       `5` | Delay between auto-resume executions.                                |
| `DAILY_TRIGGER_HOUR`           |                       `7` | Hour used by installed daily trigger.                                |
| `SEND_EMAIL_ON_NEW_FINDINGS`   |                    `TRUE` | Email when new findings are detected.                                |
| `SEND_EMAIL_WHEN_CLEAN`        |                   `FALSE` | Email even when no new findings are detected.                        |
| `ALERT_MIN_SEVERITY`           |                  `MEDIUM` | Minimum severity included in email samples.                          |
| `FLAG_INTERNAL_DOMAIN_SHARING` |                   `FALSE` | Flag files shared to internal domain.                                |
| `INCLUDE_GOOGLE_NATIVE_FILES`  |                    `TRUE` | Audit Google Docs, Sheets, Slides, Forms, etc.                       |
| `MAX_HASH_LOOKBACK_ROWS`       |                   `10000` | Recent finding hashes used for duplicate suppression.                |
| `LOG_TO_SHEET`                 |                    `TRUE` | Persist logs to the `Log` sheet.                                     |

## Folder IDs

A folder URL usually looks like:

```text
https://drive.google.com/drive/folders/FOLDER_ID_HERE
```

Use the `FOLDER_ID_HERE` value in `ROOT_FOLDER_IDS`.

## Recommended production values

For small teams:

```text
BATCH_SIZE=40
DRIVE_PAGE_SIZE=25
MAX_RUNTIME_SECONDS=240
AUTO_RESUME_UNTIL_DONE=TRUE
```

For very large folders:

```text
BATCH_SIZE=15
DRIVE_PAGE_SIZE=10
MAX_RUNTIME_SECONDS=210
AUTO_RESUME_UNTIL_DONE=TRUE
```

## Ignore list types

| Type          | Value example          | Effect                                                 |
| ------------- | ---------------------- | ------------------------------------------------------ |
| `FILE_ID`     | `1abc...`              | Ignore one file.                                       |
| `EMAIL`       | `partner@example.com`  | Ignore findings involving a specific permission email. |
| `DOMAIN`      | `partner.com`          | Ignore owner or permission emails from a domain.       |
| `OWNER_EMAIL` | `legacy@example.com`   | Ignore files owned by a specific email.                |
| `MIME_TYPE`   | `application/pdf`      | Ignore MIME type.                                      |
| `RISK_TYPE`   | `EXTERNAL_USER_READER` | Ignore a class of risk.                                |

`Expires At` may contain a date. Expired ignore rules are skipped automatically.

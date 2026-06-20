# Architecture

## Runtime

DriveGuard runs inside Google Apps Script V8 and is designed to be bound to a Google Sheet.

## Data model

| Sheet        | Purpose                                |
| ------------ | -------------------------------------- |
| `Config`     | Runtime settings.                      |
| `Findings`   | Deduplicated findings.                 |
| `Runs`       | Scan history and counters.             |
| `IgnoreList` | Accepted risk filters.                 |
| `ScanQueue`  | Hidden queue for folder/page scanning. |
| `Log`        | Operational logs.                      |

## Scan lifecycle

```text
Run new scan
  ↓
Create run state
  ↓
Clear and seed ScanQueue with root folders
  ↓
Read pending queue item
  ↓
List children via Drive API v3
  ↓
Enqueue subfolders and next page token
  ↓
List file permissions
  ↓
Analyze risk
  ↓
Append new findings
  ↓
Update run counters
  ↓
Auto-resume if queue remains
  ↓
Send completion email
```

## Why queue sheet instead of only PropertiesService?

Large Drive trees can have many folder/page tokens. Persisting the queue in a sheet avoids small property-size constraints and makes failed scans inspectable.

## Duplicate suppression

Each finding creates a SHA-256 hash from:

```text
file ID + sorted risk types + permission summaries + owner emails
```

Only hashes not found in the recent `Findings` history are appended as new findings.

## Locking

`LockService.getScriptLock()` prevents two scan executions from writing queue/state at the same time.

## API usage

The scanner uses Advanced Drive Service v3:

- `Drive.Files.list()` for folder children
- `Drive.Permissions.list()` for file permissions

It passes `supportsAllDrives=true` and `includeItemsFromAllDrives=true` where relevant.

## Limitations

- DriveGuard only audits files visible to the executing account.
- Full domain-wide audit requires an admin-level design outside a simple bound Apps Script project.
- Permission visibility can vary based on account privileges and shared drive role.
- Apps Script and Drive API quotas apply.
- The current release reads permissions; it does not auto-remediate sharing.

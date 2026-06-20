var DG = typeof DG !== 'undefined' ? DG : {};

DG.VERSION = '1.0.0';
DG.APP_NAME = 'DriveGuard';
DG.MIME_FOLDER = 'application/vnd.google-apps.folder';
DG.RESUME_TRIGGER_HANDLER = 'DG_runResumeScan';
DG.SCHEDULED_TRIGGER_HANDLER = 'DG_runScheduledScan';
DG.STATE_KEY = 'DG_SCAN_STATE_V1';

DG.SHEET_NAMES = {
  CONFIG: 'Config',
  FINDINGS: 'Findings',
  RUNS: 'Runs',
  IGNORE: 'IgnoreList',
  QUEUE: 'ScanQueue',
  LOG: 'Log',
};

DG.SEVERITY_WEIGHT = {
  INFO: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

DG.CONFIG_HEADER = ['Key', 'Value', 'Description'];
DG.FINDINGS_HEADER = [
  'Run ID',
  'First Detected At',
  'Severity',
  'Risk Type',
  'File Name',
  'MIME Type',
  'File ID',
  'File URL',
  'Owner Emails',
  'Created Time',
  'Modified Time',
  'Folder Path',
  'Permission Summary',
  'Action Hint',
  'Finding Hash',
];
DG.RUNS_HEADER = [
  'Run ID',
  'Started At',
  'Finished At',
  'Status',
  'Files Scanned',
  'Folders Processed',
  'Current Findings',
  'New Findings',
  'Errors',
  'Message',
];
DG.IGNORE_HEADER = ['Type', 'Value', 'Notes', 'Expires At'];
DG.QUEUE_HEADER = [
  'Run ID',
  'Folder ID',
  'Folder Path',
  'Page Token',
  'Status',
  'Attempts',
  'Last Error',
  'Enqueued At',
  'Updated At',
];
DG.LOG_HEADER = ['Timestamp', 'Level', 'Event', 'Message', 'Context'];

DG.DEFAULT_CONFIG_ROWS = [
  [
    'ROOT_FOLDER_IDS',
    'root',
    'Comma-separated folder IDs to scan. Use root to scan the executing user My Drive root.',
  ],
  [
    'INTERNAL_DOMAINS',
    '',
    'Comma-separated internal domains. External users/groups are detected against this list.',
  ],
  ['ALERT_EMAILS', '', 'Comma-separated email recipients for completed scan summaries.'],
  ['SCAN_SUBFOLDERS', 'TRUE', 'TRUE to scan folder tree recursively.'],
  ['BATCH_SIZE', '40', 'Maximum files analyzed per execution. Keep conservative to avoid timeout.'],
  [
    'MAX_RUNTIME_SECONDS',
    '240',
    'Soft runtime cap per execution. Apps Script has platform limits.',
  ],
  ['DRIVE_PAGE_SIZE', '25', 'Drive API page size for each folder queue item.'],
  [
    'AUTO_RESUME_UNTIL_DONE',
    'TRUE',
    'TRUE to create short-lived resume triggers until a scan finishes.',
  ],
  ['RESUME_AFTER_MINUTES', '5', 'Delay before the next resume trigger when scan is incomplete.'],
  ['DAILY_TRIGGER_HOUR', '7', 'Hour of day for daily scheduled scans, based on script timezone.'],
  ['SEND_EMAIL_ON_NEW_FINDINGS', 'TRUE', 'TRUE to email only when new findings are discovered.'],
  [
    'SEND_EMAIL_WHEN_CLEAN',
    'FALSE',
    'TRUE to email completed scans even when no new risks are found.',
  ],
  [
    'ALERT_MIN_SEVERITY',
    'MEDIUM',
    'Minimum severity included in email samples. LOW, MEDIUM, HIGH, CRITICAL.',
  ],
  ['FLAG_INTERNAL_DOMAIN_SHARING', 'FALSE', 'TRUE to flag files shared to the internal domain.'],
  [
    'INCLUDE_GOOGLE_NATIVE_FILES',
    'TRUE',
    'TRUE to audit Docs, Sheets, Slides, Forms, and other Google-native files.',
  ],
  [
    'MAX_HASH_LOOKBACK_ROWS',
    '10000',
    'How many recent finding rows are used to suppress duplicate findings.',
  ],
  ['LOG_TO_SHEET', 'TRUE', 'TRUE to persist operational logs to the Log sheet.'],
];

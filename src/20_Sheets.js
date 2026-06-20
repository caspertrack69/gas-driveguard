var DG = typeof DG !== 'undefined' ? DG : {};

DG.getSpreadsheet_ = function () {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      'DriveGuard must be attached to a Google Sheet. Create it with clasp --type sheets or paste it into a bound Apps Script project.'
    );
  }
  return ss;
};

DG.getOrCreateSheet_ = function (name, header) {
  var ss = DG.getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  DG.ensureHeader_(sheet, header);
  return sheet;
};

DG.ensureHeader_ = function (sheet, header) {
  if (!header || !header.length) return;
  var existing = sheet.getRange(1, 1, 1, header.length).getValues()[0];
  var needsHeader = existing.join('').trim() === '';
  if (!needsHeader) {
    needsHeader = header.some(function (name, index) {
      return DG.toString_(existing[index]) !== name;
    });
  }
  if (needsHeader) {
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.setFrozenRows(1);
  }
};

DG.prepareSheet_ = function (name, header) {
  var sheet = DG.getOrCreateSheet_(name, header);
  sheet.setFrozenRows(1);
  if (sheet.getMaxColumns() < header.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), header.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, header.length).setFontWeight('bold');
  return sheet;
};

DG.setupWorkbook = function () {
  var ss = DG.getSpreadsheet_();
  var configSheet = DG.prepareSheet_(DG.SHEET_NAMES.CONFIG, DG.CONFIG_HEADER);
  DG.prepareSheet_(DG.SHEET_NAMES.FINDINGS, DG.FINDINGS_HEADER);
  DG.prepareSheet_(DG.SHEET_NAMES.RUNS, DG.RUNS_HEADER);
  DG.prepareSheet_(DG.SHEET_NAMES.IGNORE, DG.IGNORE_HEADER);
  var queueSheet = DG.prepareSheet_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER);
  DG.prepareSheet_(DG.SHEET_NAMES.LOG, DG.LOG_HEADER);

  if (configSheet.getLastRow() < 2) {
    var activeEmail = '';
    try {
      activeEmail = Session.getActiveUser().getEmail() || '';
    } catch (err) {
      activeEmail = '';
    }
    var inferredDomain = DG.emailDomain_(activeEmail);
    var rows = DG.DEFAULT_CONFIG_ROWS.map(function (row) {
      var copy = row.slice();
      if (copy[0] === 'ALERT_EMAILS' && activeEmail) copy[1] = activeEmail;
      if (copy[0] === 'INTERNAL_DOMAINS' && inferredDomain) copy[1] = inferredDomain;
      return copy;
    });
    configSheet.getRange(2, 1, rows.length, DG.CONFIG_HEADER.length).setValues(rows);
  }

  try {
    queueSheet.hideSheet();
  } catch (err) {
    // Do not fail setup if user permissions prevent hiding a sheet.
  }

  [
    DG.SHEET_NAMES.CONFIG,
    DG.SHEET_NAMES.FINDINGS,
    DG.SHEET_NAMES.RUNS,
    DG.SHEET_NAMES.IGNORE,
  ].forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (sheet) sheet.autoResizeColumns(1, Math.min(sheet.getMaxColumns(), 8));
  });

  DG.log_('INFO', 'setup', 'Workbook prepared', { version: DG.VERSION });
  return 'DriveGuard workbook is ready.';
};

DG.readConfig_ = function () {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.CONFIG, DG.CONFIG_HEADER);
  var values =
    sheet.getLastRow() >= 2 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues() : [];
  var raw = {};
  values.forEach(function (row) {
    var key = DG.toUpper_(row[0]);
    if (key) raw[key] = DG.toString_(row[1]);
  });

  var internalDomains = DG.parseList_(raw.INTERNAL_DOMAINS).map(function (domain) {
    return DG.toLower_(domain);
  });

  return {
    rootFolderIds: DG.parseList_(raw.ROOT_FOLDER_IDS || 'root'),
    internalDomains: internalDomains,
    alertEmails: DG.parseList_(raw.ALERT_EMAILS),
    scanSubfolders: DG.parseBool_(raw.SCAN_SUBFOLDERS, true),
    batchSize: DG.parseInt_(raw.BATCH_SIZE, 40, 1, 200),
    maxRuntimeMs: DG.parseInt_(raw.MAX_RUNTIME_SECONDS, 240, 30, 330) * 1000,
    drivePageSize: DG.parseInt_(raw.DRIVE_PAGE_SIZE, 25, 1, 100),
    autoResumeUntilDone: DG.parseBool_(raw.AUTO_RESUME_UNTIL_DONE, true),
    resumeAfterMinutes: DG.parseInt_(raw.RESUME_AFTER_MINUTES, 5, 1, 60),
    dailyTriggerHour: DG.parseInt_(raw.DAILY_TRIGGER_HOUR, 7, 0, 23),
    sendEmailOnNewFindings: DG.parseBool_(raw.SEND_EMAIL_ON_NEW_FINDINGS, true),
    sendEmailWhenClean: DG.parseBool_(raw.SEND_EMAIL_WHEN_CLEAN, false),
    alertMinSeverity: DG.toUpper_(raw.ALERT_MIN_SEVERITY || 'MEDIUM'),
    flagInternalDomainSharing: DG.parseBool_(raw.FLAG_INTERNAL_DOMAIN_SHARING, false),
    includeGoogleNativeFiles: DG.parseBool_(raw.INCLUDE_GOOGLE_NATIVE_FILES, true),
    maxHashLookbackRows: DG.parseInt_(raw.MAX_HASH_LOOKBACK_ROWS, 10000, 100, 50000),
    logToSheet: DG.parseBool_(raw.LOG_TO_SHEET, true),
  };
};

DG.appendRows_ = function (sheetName, header, rows) {
  if (!rows || rows.length === 0) return;
  var sheet = DG.getOrCreateSheet_(sheetName, header);
  var startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);
};

DG.log_ = function (level, event, message, context) {
  var record = [DG.nowIso_(), level, event, message, DG.safeJson_(context || {})];
  console.log(record.join(' | '));
  try {
    var config = DG.readConfigWithoutLogging_();
    if (config.logToSheet) DG.appendRows_(DG.SHEET_NAMES.LOG, DG.LOG_HEADER, [record]);
  } catch (err) {
    // Avoid recursive logging failures.
  }
};

DG.readConfigWithoutLogging_ = function () {
  var sheet = DG.getSpreadsheet_().getSheetByName(DG.SHEET_NAMES.CONFIG);
  if (!sheet || sheet.getLastRow() < 2) return { logToSheet: false };
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  var raw = {};
  values.forEach(function (row) {
    var key = DG.toUpper_(row[0]);
    if (key) raw[key] = DG.toString_(row[1]);
  });
  return { logToSheet: DG.parseBool_(raw.LOG_TO_SHEET, true) };
};

DG.clearQueue_ = function () {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
};

DG.enqueueFolders_ = function (runId, items) {
  if (!items || !items.length) return;
  var now = DG.nowIso_();
  var rows = items.map(function (item) {
    return [
      runId,
      item.folderId,
      item.folderPath,
      item.pageToken || '',
      'PENDING',
      0,
      '',
      now,
      now,
    ];
  });
  DG.appendRows_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER, rows);
};

DG.getNextQueueItem_ = function (runId) {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var values = sheet.getRange(2, 1, lastRow - 1, DG.QUEUE_HEADER.length).getValues();
  for (var index = 0; index < values.length; index++) {
    var row = values[index];
    var status = DG.toUpper_(row[4]);
    if (DG.toString_(row[0]) === runId && ['PENDING', 'RUNNING'].indexOf(status) >= 0) {
      var rowNumber = index + 2;
      var attempts = DG.parseInt_(row[5], 0, 0, 100) + 1;
      sheet.getRange(rowNumber, 5).setValue('RUNNING');
      sheet.getRange(rowNumber, 6).setValue(attempts);
      sheet.getRange(rowNumber, 7).setValue('');
      sheet.getRange(rowNumber, 9).setValue(DG.nowIso_());
      return {
        rowNumber: rowNumber,
        runId: row[0],
        folderId: DG.toString_(row[1]),
        folderPath: DG.toString_(row[2]),
        pageToken: DG.toString_(row[3]),
        attempts: attempts,
      };
    }
  }
  return null;
};

DG.updateQueueItem_ = function (rowNumber, status, errorMessage) {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER);
  sheet.getRange(rowNumber, 5).setValue(status);
  sheet.getRange(rowNumber, 7).setValue(DG.truncate_(errorMessage || '', 500));
  sheet.getRange(rowNumber, 9).setValue(DG.nowIso_());
};

DG.hasPendingQueue_ = function (runId) {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.QUEUE, DG.QUEUE_HEADER);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  return values.some(function (row) {
    return (
      DG.toString_(row[0]) === runId && ['PENDING', 'RUNNING'].indexOf(DG.toUpper_(row[4])) >= 0
    );
  });
};

DG.appendRunRow_ = function (state) {
  var row = [state.runId, state.startedAt, '', state.status, 0, 0, 0, 0, 0, 'Started'];
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.RUNS, DG.RUNS_HEADER);
  var rowNumber = sheet.getLastRow() + 1;
  sheet.getRange(rowNumber, 1, 1, row.length).setValues([row]);
  state.runRow = rowNumber;
  return rowNumber;
};

DG.updateRunRow_ = function (state, message) {
  if (!state || !state.runRow) return;
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.RUNS, DG.RUNS_HEADER);
  var row = [
    state.runId,
    state.startedAt,
    state.finishedAt || '',
    state.status,
    state.filesScanned || 0,
    state.foldersProcessed || 0,
    state.currentFindings || 0,
    state.newFindings || 0,
    (state.errors || []).length,
    DG.truncate_(message || state.message || '', 1000),
  ];
  sheet.getRange(state.runRow, 1, 1, row.length).setValues([row]);
};

DG.getExistingFindingHashes_ = function (maxRows) {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.FINDINGS, DG.FINDINGS_HEADER);
  var lastRow = sheet.getLastRow();
  var hashes = {};
  if (lastRow < 2) return hashes;
  var hashCol = DG.FINDINGS_HEADER.indexOf('Finding Hash') + 1;
  var rowCount = Math.min(maxRows, lastRow - 1);
  var startRow = Math.max(2, lastRow - rowCount + 1);
  var values = sheet.getRange(startRow, hashCol, rowCount, 1).getValues();
  values.forEach(function (row) {
    var hash = DG.toString_(row[0]);
    if (hash) hashes[hash] = true;
  });
  return hashes;
};

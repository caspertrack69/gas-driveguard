var DG = typeof DG !== 'undefined' ? DG : {};

DG.runScanNow = function () {
  return DG.runScanBatch_({ startNew: true, source: 'manual' });
};

DG.resumeScan = function () {
  return DG.runScanBatch_({ startNew: false, source: 'manual_resume' });
};

DG.runScheduledScan = function () {
  var state = DG.loadState_();
  return DG.runScanBatch_({ startNew: !state, source: 'scheduled' });
};

DG.runResumeScan = function () {
  DG.deleteResumeTriggers_();
  return DG.runScanBatch_({ startNew: false, source: 'auto_resume' });
};

DG.runScanBatch_ = function (options) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    DG.log_('WARN', 'scan.locked', 'Another scan execution is still running', options || {});
    return 'DriveGuard scan skipped because another execution is running.';
  }

  try {
    DG.setupWorkbook();
    DG.assertDriveService_();

    var config = DG.readConfig_();
    var state = options && options.startNew ? null : DG.loadState_();
    if (!state) state = DG.createState_(config);

    state.status = 'RUNNING';
    state.message =
      'Running batch from ' + (options && options.source ? options.source : 'unknown');
    DG.saveState_(state);
    DG.updateRunRow_(state, state.message);

    var startedMs = Date.now();
    var deadlineMs = startedMs + config.maxRuntimeMs;
    var batchFileLimit = config.batchSize;
    var filesThisBatch = 0;
    var existingHashes = DG.getExistingFindingHashes_(config.maxHashLookbackRows);
    var ignore = DG.readIgnoreList_();
    var newFindingRows = [];
    var newFindingObjects = [];

    while (Date.now() < deadlineMs && filesThisBatch < batchFileLimit) {
      var item = DG.getNextQueueItem_(state.runId);
      if (!item) break;

      try {
        var remainingFileAllowance = Math.max(1, batchFileLimit - filesThisBatch);
        var pageSize = Math.min(config.drivePageSize, remainingFileAllowance);
        var response = DG.driveListChildren_(item.folderId, item.pageToken, pageSize);
        var files = response.files || [];
        var foldersToEnqueue = [];

        for (var index = 0; index < files.length; index++) {
          var file = files[index];
          if (DG.isFolder_(file)) {
            if (config.scanSubfolders) {
              foldersToEnqueue.push({
                folderId: file.id,
                folderPath: item.folderPath + ' / ' + file.name,
                pageToken: '',
              });
            }
            continue;
          }

          if (!config.includeGoogleNativeFiles && DG.isGoogleNativeFile_(file)) continue;

          filesThisBatch++;
          state.filesScanned++;

          try {
            var permissions = DG.driveListPermissions_(file.id);
            var finding = DG.analyzeFile_(
              file,
              permissions,
              config,
              item.folderPath,
              state.runId,
              ignore
            );
            if (finding) {
              state.currentFindings++;
              state.bySeverity[finding.severity] = (state.bySeverity[finding.severity] || 0) + 1;
              if (!existingHashes[finding.findingHash]) {
                existingHashes[finding.findingHash] = true;
                state.newFindings++;
                newFindingRows.push(DG.findingToRow_(finding));
                newFindingObjects.push(finding);
                if (
                  state.samples.length < 12 &&
                  DG.meetsSeverity_(finding.severity, config.alertMinSeverity)
                ) {
                  state.samples.push({
                    severity: finding.severity,
                    riskType: finding.riskType,
                    fileName: finding.fileName,
                    fileUrl: finding.fileUrl,
                    actionHint: finding.actionHint,
                  });
                }
              }
            }
          } catch (fileErr) {
            DG.addStateError_(state, 'file_permission_scan', fileErr);
            DG.log_('WARN', 'scan.file_failed', 'Could not analyze a file', {
              fileId: file.id,
              fileName: file.name,
              error: fileErr.message,
            });
          }

          if (filesThisBatch >= batchFileLimit) break;
        }

        if (foldersToEnqueue.length > 0) DG.enqueueFolders_(state.runId, foldersToEnqueue);
        if (response.nextPageToken) {
          DG.enqueueFolders_(state.runId, [
            {
              folderId: item.folderId,
              folderPath: item.folderPath,
              pageToken: response.nextPageToken,
            },
          ]);
        }
        state.foldersProcessed++;
        DG.updateQueueItem_(item.rowNumber, 'DONE', '');
      } catch (folderErr) {
        DG.addStateError_(state, 'folder_scan', folderErr);
        DG.updateQueueItem_(item.rowNumber, 'ERROR', folderErr.message);
        DG.log_('ERROR', 'scan.folder_failed', 'Could not scan a folder queue item', {
          folderId: item.folderId,
          folderPath: item.folderPath,
          error: folderErr.message,
        });
      }
    }

    if (newFindingRows.length > 0) {
      DG.appendRows_(DG.SHEET_NAMES.FINDINGS, DG.FINDINGS_HEADER, newFindingRows);
    }

    var pending = DG.hasPendingQueue_(state.runId);
    if (pending) {
      state.status = 'PARTIAL';
      state.message = 'Batch finished. Scan queue still has pending folders.';
      DG.saveState_(state);
      DG.updateRunRow_(state, state.message);
      if (config.autoResumeUntilDone) DG.scheduleResumeTrigger_(config.resumeAfterMinutes);
      DG.log_('INFO', 'scan.partial', state.message, {
        runId: state.runId,
        filesThisBatch: filesThisBatch,
        newFindingsThisBatch: newFindingObjects.length,
      });
      return (
        'DriveGuard batch completed. Pending queue remains; auto-resume is ' +
        (config.autoResumeUntilDone ? 'enabled.' : 'disabled.')
      );
    }

    state.status = 'COMPLETED';
    state.finishedAt = DG.nowIso_();
    state.message = 'Scan completed.';
    DG.saveState_(state);
    DG.updateRunRow_(state, state.message);
    DG.deleteResumeTriggers_();
    DG.sendCompletionEmailIfNeeded_(state, config);
    DG.clearState_();
    DG.log_('INFO', 'scan.completed', 'Scan completed', {
      runId: state.runId,
      filesScanned: state.filesScanned,
      newFindings: state.newFindings,
    });
    return 'DriveGuard scan completed. New findings: ' + state.newFindings + '.';
  } catch (err) {
    DG.log_('ERROR', 'scan.failed', 'Scan execution failed', { error: err.message });
    throw err;
  } finally {
    lock.releaseLock();
  }
};

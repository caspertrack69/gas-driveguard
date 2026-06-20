var DG = typeof DG !== 'undefined' ? DG : {};

DG.loadState_ = function () {
  var raw = PropertiesService.getScriptProperties().getProperty(DG.STATE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    DG.log_('WARN', 'state.parse_failed', 'Invalid scan state was reset', { error: err.message });
    DG.clearState_();
    return null;
  }
};

DG.saveState_ = function (state) {
  PropertiesService.getScriptProperties().setProperty(DG.STATE_KEY, JSON.stringify(state));
};

DG.clearState_ = function () {
  PropertiesService.getScriptProperties().deleteProperty(DG.STATE_KEY);
};

DG.createState_ = function (config) {
  var now = new Date();
  var state = {
    version: 1,
    runId: DG.formatRunId_(now),
    status: 'RUNNING',
    startedAt: now.toISOString(),
    finishedAt: '',
    filesScanned: 0,
    foldersProcessed: 0,
    currentFindings: 0,
    newFindings: 0,
    errors: [],
    message: 'Started',
    samples: [],
    bySeverity: {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    },
    runRow: null,
  };

  DG.clearQueue_();
  DG.appendRunRow_(state);

  var roots = config.rootFolderIds.map(function (folderId) {
    return {
      folderId: folderId,
      folderPath: folderId === 'root' ? 'My Drive / root' : 'Folder ' + folderId,
      pageToken: '',
    };
  });
  DG.enqueueFolders_(state.runId, roots);
  DG.saveState_(state);
  return state;
};

DG.addStateError_ = function (state, event, error) {
  state.errors = state.errors || [];
  state.errors.push({
    at: DG.nowIso_(),
    event: event,
    message: error && error.message ? error.message : String(error),
  });
  if (state.errors.length > 25) state.errors = state.errors.slice(state.errors.length - 25);
};

DG.resetScanState = function () {
  DG.clearState_();
  DG.clearQueue_();
  DG.deleteResumeTriggers_();
  DG.log_('INFO', 'state.reset', 'Scan state and queue were reset', {});
  return 'DriveGuard scan state has been reset.';
};

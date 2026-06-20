var DG = typeof DG !== 'undefined' ? DG : {};

function onOpen() {
  DG.onOpen_();
}

function DG_setupWorkbook() {
  var message = DG.setupWorkbook();
  DG.alert_(message);
}

function DG_runScanNow() {
  var message = DG.runScanNow();
  DG.alert_(message);
}

function DG_resumeScan() {
  var message = DG.resumeScan();
  DG.alert_(message);
}

function DG_runScheduledScan() {
  return DG.runScheduledScan();
}

function DG_runResumeScan() {
  return DG.runResumeScan();
}

function DG_installDailyTrigger() {
  var message = DG.installDailyTrigger();
  DG.alert_(message);
}

function DG_uninstallTriggers() {
  var message = DG.uninstallTriggers();
  DG.alert_(message);
}

function DG_resetScanState() {
  var message = DG.resetScanState();
  DG.alert_(message);
}

function DG_smokeTest() {
  DG.setupWorkbook();
  DG.assertDriveService_();
  DG.alert_('DriveGuard smoke test passed.');
}

DG.onOpen_ = function () {
  SpreadsheetApp.getUi()
    .createMenu('DriveGuard')
    .addItem('1. Setup workbook', 'DG_setupWorkbook')
    .addSeparator()
    .addItem('Run new scan now', 'DG_runScanNow')
    .addItem('Resume current scan', 'DG_resumeScan')
    .addItem('Smoke test', 'DG_smokeTest')
    .addSeparator()
    .addItem('Install daily trigger', 'DG_installDailyTrigger')
    .addItem('Remove DriveGuard triggers', 'DG_uninstallTriggers')
    .addSeparator()
    .addItem('Reset scan state', 'DG_resetScanState')
    .addToUi();
};

DG.alert_ = function (message) {
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (err) {
    console.log(message);
  }
};

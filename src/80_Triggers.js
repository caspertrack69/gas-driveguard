var DG = typeof DG !== 'undefined' ? DG : {};

DG.deleteTriggersByHandler_ = function (handlerName) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction && trigger.getHandlerFunction() === handlerName) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
};

DG.deleteResumeTriggers_ = function () {
  DG.deleteTriggersByHandler_(DG.RESUME_TRIGGER_HANDLER);
};

DG.scheduleResumeTrigger_ = function (afterMinutes) {
  DG.deleteResumeTriggers_();
  ScriptApp.newTrigger(DG.RESUME_TRIGGER_HANDLER)
    .timeBased()
    .after(Math.max(1, afterMinutes) * 60 * 1000)
    .create();
};

DG.installDailyTrigger = function () {
  DG.setupWorkbook();
  var config = DG.readConfig_();
  DG.deleteTriggersByHandler_(DG.SCHEDULED_TRIGGER_HANDLER);
  ScriptApp.newTrigger(DG.SCHEDULED_TRIGGER_HANDLER)
    .timeBased()
    .everyDays(1)
    .atHour(config.dailyTriggerHour)
    .create();
  DG.log_('INFO', 'trigger.daily_installed', 'Daily trigger installed', {
    hour: config.dailyTriggerHour,
  });
  return 'Daily DriveGuard trigger installed at hour ' + config.dailyTriggerHour + '.';
};

DG.uninstallTriggers = function () {
  DG.deleteTriggersByHandler_(DG.SCHEDULED_TRIGGER_HANDLER);
  DG.deleteTriggersByHandler_(DG.RESUME_TRIGGER_HANDLER);
  DG.log_('INFO', 'trigger.uninstalled', 'DriveGuard triggers removed', {});
  return 'DriveGuard triggers removed.';
};

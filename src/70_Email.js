var DG = typeof DG !== 'undefined' ? DG : {};

DG.sendCompletionEmailIfNeeded_ = function (state, config) {
  if (!config.alertEmails || config.alertEmails.length === 0) return;
  var shouldSend = false;
  if (state.newFindings > 0 && config.sendEmailOnNewFindings) shouldSend = true;
  if (state.newFindings === 0 && config.sendEmailWhenClean) shouldSend = true;
  if (!shouldSend) return;

  var subject =
    '[' +
    DG.APP_NAME +
    '] ' +
    (state.newFindings > 0
      ? state.newFindings + ' new Drive sharing risk(s) found'
      : 'Drive scan completed with no new risks');

  var body = DG.buildEmailBody_(state);
  MailApp.sendEmail({
    to: config.alertEmails.join(','),
    subject: subject,
    body: body,
    name: DG.APP_NAME,
  });
};

DG.buildEmailBody_ = function (state) {
  var lines = [];
  lines.push('DriveGuard scan completed.');
  lines.push('');
  lines.push('Run ID: ' + state.runId);
  lines.push('Status: ' + state.status);
  lines.push('Started At: ' + state.startedAt);
  lines.push('Finished At: ' + (state.finishedAt || ''));
  lines.push('Files Scanned: ' + (state.filesScanned || 0));
  lines.push('Folders Processed: ' + (state.foldersProcessed || 0));
  lines.push('Current Findings: ' + (state.currentFindings || 0));
  lines.push('New Findings: ' + (state.newFindings || 0));
  lines.push('Errors: ' + ((state.errors || []).length || 0));
  lines.push('');

  lines.push('Findings by severity:');
  ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].forEach(function (severity) {
    lines.push('- ' + severity + ': ' + ((state.bySeverity && state.bySeverity[severity]) || 0));
  });

  if (state.samples && state.samples.length > 0) {
    lines.push('');
    lines.push('Sample findings:');
    state.samples.forEach(function (sample, index) {
      lines.push('');
      lines.push(index + 1 + '. [' + sample.severity + '] ' + sample.fileName);
      lines.push('   Risk: ' + sample.riskType);
      lines.push('   URL: ' + sample.fileUrl);
      lines.push('   Action: ' + sample.actionHint);
    });
  }

  if (state.errors && state.errors.length > 0) {
    lines.push('');
    lines.push('Recent errors:');
    state.errors.slice(-5).forEach(function (error) {
      lines.push('- ' + error.event + ': ' + error.message);
    });
  }

  lines.push('');
  lines.push('Open the Findings sheet for the full report.');
  return lines.join('\n');
};

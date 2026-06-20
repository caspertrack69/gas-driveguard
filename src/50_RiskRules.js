var DG = typeof DG !== 'undefined' ? DG : {};

DG.readIgnoreList_ = function () {
  var sheet = DG.getOrCreateSheet_(DG.SHEET_NAMES.IGNORE, DG.IGNORE_HEADER);
  var lastRow = sheet.getLastRow();
  var ignore = {
    fileIds: {},
    emails: {},
    domains: {},
    ownerEmails: {},
    mimeTypes: {},
    riskTypes: {},
  };
  if (lastRow < 2) return ignore;

  var now = new Date();
  var rows = sheet.getRange(2, 1, lastRow - 1, DG.IGNORE_HEADER.length).getValues();
  rows.forEach(function (row) {
    var type = DG.toUpper_(row[0]);
    var value = DG.toLower_(row[1]);
    var expiresAt = row[3];
    if (!type || !value) return;
    if (expiresAt instanceof Date && expiresAt.getTime() < now.getTime()) return;

    if (type === 'FILE_ID') ignore.fileIds[value] = true;
    if (type === 'EMAIL') ignore.emails[value] = true;
    if (type === 'DOMAIN') ignore.domains[value] = true;
    if (type === 'OWNER_EMAIL') ignore.ownerEmails[value] = true;
    if (type === 'MIME_TYPE') ignore.mimeTypes[value] = true;
    if (type === 'RISK_TYPE') ignore.riskTypes[value] = true;
  });
  return ignore;
};

DG.isIgnoredFinding_ = function (file, riskTypes, ownerEmails, permissionEmails, ignore) {
  if (ignore.fileIds[DG.toLower_(file.id)]) return true;
  if (ignore.mimeTypes[DG.toLower_(file.mimeType)]) return true;

  for (var i = 0; i < ownerEmails.length; i++) {
    var ownerEmail = DG.toLower_(ownerEmails[i]);
    if (ignore.ownerEmails[ownerEmail]) return true;
    if (ignore.domains[DG.emailDomain_(ownerEmail)]) return true;
  }

  for (var j = 0; j < permissionEmails.length; j++) {
    var email = DG.toLower_(permissionEmails[j]);
    if (ignore.emails[email]) return true;
    if (ignore.domains[DG.emailDomain_(email)]) return true;
  }

  for (var k = 0; k < riskTypes.length; k++) {
    if (ignore.riskTypes[DG.toLower_(riskTypes[k])]) return true;
  }

  return false;
};

DG.roleIsWriter_ = function (role) {
  return ['writer', 'organizer', 'fileOrganizer', 'owner'].indexOf(DG.toString_(role)) >= 0;
};

DG.permissionToSummary_ = function (permission) {
  var parts = [permission.type || 'unknown', permission.role || 'unknown'];
  if (permission.emailAddress) parts.push(permission.emailAddress);
  if (permission.domain) parts.push(permission.domain);
  if (permission.allowFileDiscovery === true) parts.push('discoverable');
  if (permission.expirationTime) parts.push('expires=' + permission.expirationTime);
  return parts.join(':');
};

DG.buildActionHint_ = function (riskTypes, severity) {
  var joined = riskTypes.join(',');
  if (joined.indexOf('PUBLIC_WRITER') >= 0) return 'Remove public writer access immediately.';
  if (joined.indexOf('PUBLIC_LINK') >= 0 || joined.indexOf('PUBLIC_DISCOVERABLE') >= 0) {
    return 'Review link sharing and restrict public access if not intentionally published.';
  }
  if (joined.indexOf('EXTERNAL_GROUP_WRITER') >= 0 || joined.indexOf('EXTERNAL_USER_WRITER') >= 0) {
    return 'Review external editor permissions and downgrade or remove access.';
  }
  if (joined.indexOf('EXTERNAL_DOMAIN') >= 0)
    return 'Review domain-wide external sharing permission.';
  if (joined.indexOf('EXTERNAL_OWNER') >= 0)
    return 'Verify file ownership and migrate ownership if required.';
  if (severity === 'LOW') return 'Review whether this sharing rule is expected.';
  return 'Review permission list and remove access that is not required.';
};

DG.analyzeFile_ = function (file, permissions, config, folderPath, runId, ignore) {
  var owners = file.owners || [];
  var ownerEmails = owners
    .map(function (owner) {
      return DG.toLower_(owner.emailAddress);
    })
    .filter(function (email) {
      return Boolean(email);
    });

  var severities = [];
  var riskTypes = [];
  var permissionSummaries = [];
  var permissionEmails = [];

  ownerEmails.forEach(function (email) {
    if (config.internalDomains.length > 0 && !DG.isInternalEmail_(email, config.internalDomains)) {
      severities.push('MEDIUM');
      riskTypes.push('EXTERNAL_OWNER');
    }
  });

  permissions.forEach(function (permission) {
    if (permission.deleted === true) return;
    var type = DG.toString_(permission.type);
    var role = DG.toString_(permission.role);
    var writer = DG.roleIsWriter_(role);
    var email = DG.toLower_(permission.emailAddress || '');
    var domain = DG.toLower_(permission.domain || '');
    var summary = DG.permissionToSummary_(permission);

    if (email) permissionEmails.push(email);

    if (type === 'anyone') {
      if (writer) {
        severities.push('CRITICAL');
        riskTypes.push('PUBLIC_WRITER');
      } else {
        severities.push(permission.allowFileDiscovery ? 'HIGH' : 'HIGH');
        riskTypes.push(permission.allowFileDiscovery ? 'PUBLIC_DISCOVERABLE' : 'PUBLIC_LINK');
      }
      permissionSummaries.push(summary);
      return;
    }

    if (type === 'domain') {
      if (!domain) return;
      var isInternalDomain = config.internalDomains.indexOf(domain) >= 0;
      if (!isInternalDomain) {
        severities.push(writer ? 'HIGH' : 'MEDIUM');
        riskTypes.push(writer ? 'EXTERNAL_DOMAIN_WRITER' : 'EXTERNAL_DOMAIN_READER');
        permissionSummaries.push(summary);
      } else if (config.flagInternalDomainSharing) {
        severities.push('LOW');
        riskTypes.push(
          permission.allowFileDiscovery ? 'INTERNAL_DOMAIN_DISCOVERABLE' : 'INTERNAL_DOMAIN_LINK'
        );
        permissionSummaries.push(summary);
      }
      return;
    }

    if ((type === 'user' || type === 'group') && email && config.internalDomains.length > 0) {
      var internal = DG.isInternalEmail_(email, config.internalDomains);
      if (!internal) {
        if (type === 'group') {
          riskTypes.push(writer ? 'EXTERNAL_GROUP_WRITER' : 'EXTERNAL_GROUP_READER');
        } else {
          riskTypes.push(writer ? 'EXTERNAL_USER_WRITER' : 'EXTERNAL_USER_READER');
        }
        severities.push(writer ? 'HIGH' : 'MEDIUM');
        permissionSummaries.push(summary);
      }
    }
  });

  riskTypes = DG.unique_(riskTypes);
  if (riskTypes.length === 0) return null;

  ignore = ignore || DG.readIgnoreList_();
  if (DG.isIgnoredFinding_(file, riskTypes, ownerEmails, permissionEmails, ignore)) return null;

  var severity = DG.maxSeverity_(severities);
  var riskFingerprint = [
    file.id,
    riskTypes.sort().join('|'),
    permissionSummaries.sort().join('|'),
    ownerEmails.sort().join('|'),
  ].join('::');

  return {
    runId: runId,
    firstDetectedAt: DG.nowIso_(),
    severity: severity,
    riskType: riskTypes.join(', '),
    fileName: file.name || '',
    mimeType: file.mimeType || '',
    fileId: file.id || '',
    fileUrl: file.webViewLink || 'https://drive.google.com/open?id=' + file.id,
    ownerEmails: ownerEmails.join(', '),
    createdTime: file.createdTime || '',
    modifiedTime: file.modifiedTime || '',
    folderPath: folderPath || '',
    permissionSummary: permissionSummaries.join(' | '),
    actionHint: DG.buildActionHint_(riskTypes, severity),
    findingHash: DG.sha256_(riskFingerprint),
  };
};

DG.findingToRow_ = function (finding) {
  return [
    finding.runId,
    finding.firstDetectedAt,
    finding.severity,
    finding.riskType,
    finding.fileName,
    finding.mimeType,
    finding.fileId,
    finding.fileUrl,
    finding.ownerEmails,
    finding.createdTime,
    finding.modifiedTime,
    finding.folderPath,
    finding.permissionSummary,
    finding.actionHint,
    finding.findingHash,
  ];
};

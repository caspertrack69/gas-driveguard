var DG = typeof DG !== 'undefined' ? DG : {};

DG.assertDriveService_ = function () {
  if (typeof Drive === 'undefined' || !Drive.Files || !Drive.Permissions) {
    throw new Error(
      'Advanced Drive Service is not enabled. Enable Drive API v3 in Apps Script Services, then push appsscript.json again.'
    );
  }
  Drive.Files.list({ pageSize: 1, fields: 'files(id)' });
  return true;
};

DG.driveListChildren_ = function (folderId, pageToken, pageSize) {
  var params = {
    q: "'" + folderId.replace(/'/g, "\\'") + "' in parents and trashed = false",
    fields:
      'nextPageToken, files(id,name,mimeType,webViewLink,owners(emailAddress,displayName),createdTime,modifiedTime,parents,driveId,shortcutDetails)',
    pageSize: pageSize,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  };
  if (pageToken) params.pageToken = pageToken;
  return Drive.Files.list(params);
};

DG.driveListPermissions_ = function (fileId) {
  var permissions = [];
  var pageToken = '';
  do {
    var params = {
      fields:
        'nextPageToken, permissions(id,type,emailAddress,domain,role,allowFileDiscovery,deleted,expirationTime,displayName)',
      pageSize: 100,
      supportsAllDrives: true,
    };
    if (pageToken) params.pageToken = pageToken;
    var response = Drive.Permissions.list(fileId, params);
    permissions = permissions.concat(response.permissions || []);
    pageToken = response.nextPageToken || '';
  } while (pageToken);
  return permissions;
};

DG.isGoogleNativeFile_ = function (file) {
  return DG.toString_(file.mimeType).indexOf('application/vnd.google-apps') === 0;
};

DG.isFolder_ = function (file) {
  return DG.toString_(file.mimeType) === DG.MIME_FOLDER;
};

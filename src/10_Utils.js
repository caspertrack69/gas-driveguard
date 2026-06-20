var DG = typeof DG !== 'undefined' ? DG : {};

DG.nowIso_ = function () {
  return new Date().toISOString();
};

DG.randomId_ = function () {
  return Utilities.getUuid().split('-')[0];
};

DG.toString_ = function (value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

DG.toUpper_ = function (value) {
  return DG.toString_(value).toUpperCase();
};

DG.toLower_ = function (value) {
  return DG.toString_(value).toLowerCase();
};

DG.parseBool_ = function (value, fallback) {
  var normalized = DG.toUpper_(value);
  if (['TRUE', 'YES', 'Y', '1', 'ON'].indexOf(normalized) >= 0) return true;
  if (['FALSE', 'NO', 'N', '0', 'OFF'].indexOf(normalized) >= 0) return false;
  return Boolean(fallback);
};

DG.parseInt_ = function (value, fallback, min, max) {
  var parsed = Number.parseInt(DG.toString_(value), 10);
  if (Number.isNaN(parsed)) parsed = fallback;
  if (typeof min === 'number') parsed = Math.max(min, parsed);
  if (typeof max === 'number') parsed = Math.min(max, parsed);
  return parsed;
};

DG.parseList_ = function (value) {
  return DG.toString_(value)
    .split(/[,\n]/)
    .map(function (item) {
      return item.trim();
    })
    .filter(function (item) {
      return item.length > 0;
    });
};

DG.emailDomain_ = function (email) {
  var normalized = DG.toLower_(email);
  var atIndex = normalized.lastIndexOf('@');
  if (atIndex < 0) return '';
  return normalized.slice(atIndex + 1);
};

DG.isInternalEmail_ = function (email, internalDomains) {
  var domain = DG.emailDomain_(email);
  if (!domain) return false;
  return internalDomains.indexOf(domain) >= 0;
};

DG.unique_ = function (items) {
  var seen = {};
  return items.filter(function (item) {
    var key = DG.toString_(item);
    if (!key || seen[key]) return false;
    seen[key] = true;
    return true;
  });
};

DG.maxSeverity_ = function (items) {
  var highest = 'INFO';
  items.forEach(function (item) {
    if ((DG.SEVERITY_WEIGHT[item] || 0) > (DG.SEVERITY_WEIGHT[highest] || 0)) highest = item;
  });
  return highest;
};

DG.meetsSeverity_ = function (severity, minimum) {
  return (DG.SEVERITY_WEIGHT[severity] || 0) >= (DG.SEVERITY_WEIGHT[minimum] || 0);
};

DG.sha256_ = function (text) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    text,
    Utilities.Charset.UTF_8
  );
  return bytes
    .map(function (byte) {
      var value = byte < 0 ? byte + 256 : byte;
      return ('0' + value.toString(16)).slice(-2);
    })
    .join('');
};

DG.safeJson_ = function (value) {
  try {
    return JSON.stringify(value);
  } catch (err) {
    return String(value);
  }
};

DG.truncate_ = function (value, maxLength) {
  var text = DG.toString_(value);
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1) + '…';
};

DG.formatRunId_ = function (date) {
  var tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
  return Utilities.formatDate(date, tz, 'yyyyMMdd-HHmmss') + '-' + DG.randomId_();
};

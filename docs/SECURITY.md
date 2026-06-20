# Security Notes

## OAuth scopes

The manifest requests these scopes:

| Scope                      | Reason                                         |
| -------------------------- | ---------------------------------------------- |
| `spreadsheets.currentonly` | Read/write the bound audit workbook only.      |
| `drive.metadata.readonly`  | Read Drive file metadata and permissions.      |
| `script.send_mail`         | Send scan completion summary.                  |
| `script.scriptapp`         | Create and delete scheduled triggers.          |
| `userinfo.email`           | Infer default alert email and internal domain. |

## No auto-remediation by default

DriveGuard intentionally does not remove permissions. For community/open-source usage, report-only mode is safer and easier to audit.

## Sensitive data handling

The `Findings` sheet can contain file names, links, owner emails, and permission emails. Treat the workbook as sensitive.

Recommended controls:

- Share the DriveGuard spreadsheet only with admins/operators.
- Do not publish the spreadsheet.
- Use `IgnoreList` for documented exceptions.
- Review the `Log` sheet for operational errors.

## Disclosure policy

If you find a security issue in DriveGuard, do not open a public issue with sensitive details. Contact the maintainer privately, then publish a coordinated fix.

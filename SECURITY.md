# Security Policy

## Supported versions

Security fixes are applied to the latest version of CK-RMS on the `main` branch.

## Reporting a vulnerability

Please do not open a public issue containing passwords, tokens, database credentials, or customer data.

Report security issues privately through this repository's **Security** tab if private vulnerability reporting is available, or contact the maintainer with:

- the affected version or commit;
- a description of the issue and its impact;
- steps to reproduce it, with secrets removed.

## Deployment guidance

- Change all default passwords before exposing CK-RMS on a network.
- Keep database and API credentials in environment variables, never in source code.
- Restrict firewall rules to only the ports and hosts that need access.
- Back up the database regularly and test restores.

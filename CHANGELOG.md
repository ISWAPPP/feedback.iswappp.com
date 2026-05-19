# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Security
- Enabled Content Security Policy (CSP) with specific directives in Helmet instead of disabling it.
- Added XSS protection by sanitizing user inputs (name, email, comment) using the `xss` library before saving to the database.
- Fixed a potential XSS vulnerability in the frontend alert display by using `textContent` instead of `innerHTML` for the message.

### Added
- Added `xss` dependency to `package.json`.

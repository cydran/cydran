# Security policy

## Reporting a vulnerability

Please don't report a vulnerability in a public issue. Report it privately through
[Report a vulnerability](https://github.com/cydran/cydran/security/advisories/new) on the repository's Security tab.
Only you and the maintainers can see the report.

Include what you can:

- the affected package (`@cydran/cydran` or `@cydran/testsupport`) and version;
- what an attacker can do, and under what conditions;
- the steps or code that show it.

Template expressions run as JavaScript, so Cydran treats them as trusted code written by the app's developer. A
template that runs code its own developer wrote isn't a vulnerability. Untrusted data reaching an expression, or
Cydran running code no template contains, may be.

## Supported versions

Fixes are made for the latest release only, and ship in the next release. Older versions aren't patched, so upgrade
to the latest release to get a fix.

| Version | Supported |
|---|---|
| Latest release | Yes |
| Older releases | No |

## What happens next

A maintainer replies in the advisory, and the discussion of the problem and the fix stays there. Once a release with
the fix is out, the advisory is published. Say in your report if you want to be credited in it.

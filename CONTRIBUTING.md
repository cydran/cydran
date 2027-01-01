# Contributing to Cydran

Thank you for helping with Cydran. This guide describes how to propose a change, from the issue to a merged pull
request. How the code base is built and tested is in the [developer guide](DEVELOPER_GUIDE.md).

## Start with an issue

Open an issue before starting work, using the bug report, feature request, or task form. A short discussion there
avoids work on a change that doesn't fit, and gives the pull request an issue number to refer to.

## Branches

Work is done on the branch of the next release, `release/<x.y.z>` (for example `release/0.7.0`), not on `master`,
which holds the last release. Create your branch from the release branch and name it after the issue:

- `feature/<N>_<Title_Words>` for a feature or other change, e.g.
  `feature/917_Add_A_Developer_Guide_For_Working_On_Cydran`;
- `bug/<N>_<Title_Words>` for a bug fix.

## Pull requests

Open the pull request against the release branch, not `master`. Say which issue it belongs to (`Part of #N`), what
it changes, and how you checked it.

Merging into a release branch doesn't close the issue, because GitHub closes issues only for merges into the
default branch. A maintainer closes it by hand after the merge.

A pull request has two commits:

1. The change itself.
2. Its entry in `CHANGELOG.md`, in the release's section, written like the entries already there.

If you leave out the changelog entry, a maintainer adds it.

## Commit messages

The subject is in the imperative, without a period, and ends with the issue number, for example:

```
Remove unused devDependencies from the library packages (#874)
```

The body says what changed and why.

## Writing style

Commit messages, pull requests, changelog entries, documentation, comments, and messages in the code follow the
[style guide](DEVELOPER_GUIDE.md#style-guide) in the developer guide: American English, the Oxford comma, and the
rules for writing about the API.

## Checks

Before opening the pull request, run the full build from the repository root:

```shell
npm run rebuild
```

It validates, tests, and builds every package; the [developer guide](DEVELOPER_GUIDE.md#building-from-source)
explains what it runs. CI runs on pushes to `release/*`, `feature/*`, and `bug/*` branches in this repository, not on
pull requests from forks, so for a pull request from a fork your own run is the check.

## Review

A maintainer reviews the pull request and merges it. Be ready to make changes the review asks for.

## Code of conduct

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md). To report a problem, write to
[contact@cydran.io](mailto:contact@cydran.io).

## Security

Don't report a vulnerability in a public issue. [SECURITY.md](SECURITY.md) explains how to report it privately.

## License

Cydran is released under the [MIT license](LICENSE), and contributions are made under the same license. On your first
pull request, CLA assistant asks you to sign the contributor license agreement; the `license/cla` check passes once
you have.

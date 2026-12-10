# @cydran/integration

Cydran's integration tests. This package is private and isn't published.

The tests use `@cydran/cydran` and `@cydran/testsupport` from this repository and run under Jest with jsdom. They run as
part of `npm run rebuild` at the repository root, or with `npm run test` in this directory once the other packages are
built.

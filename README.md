# Cydran

[![npm](https://img.shields.io/npm/v/@cydran/cydran)](https://www.npmjs.com/package/@cydran/cydran)
[![License: MIT](https://img.shields.io/npm/l/@cydran/cydran)](LICENSE)

An unobtrusive JavaScript presentation framework.

New to Cydran? Start with the [quick start](QUICK_START.md): it gets a first component running in a few minutes.

## What Cydran is

Cydran is an MVVM framework for building component based user interfaces. It is unobtrusive: where possible, it stays
out of your way, and the DOM works as you already know it.

An example with `<div id="app"></div>` in the page:

```js
import { Component, create } from "@cydran/cydran";

class App extends Component {
  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
        <button c-onclick="m().increment()">Clicked {{ m().count }} times</button>
      </div>
    `);
    this.name = "World";
    this.count = 0;
  }

  increment() {
    this.count++;
  }
}

create("#app", {})
  .addInitializer({}, (stage) => stage.setComponent(new App()))
  .start();
```

See the [quick start](QUICK_START.md) for a step-by-step walkthrough, and the [guide](USER_GUIDE.md) for more
detail.

## Installation

```shell
npm install @cydran/cydran
```

The package provides an ES module and a UMD build, both with TypeScript type definitions. See the
[guide](USER_GUIDE.md) for how to use them.

## Requirements

A DOM environment with `WeakRef` (browsers from 2021 or later).

## Resources

- [Quick start](QUICK_START.md)
- [User guide](USER_GUIDE.md)
- [Developer guide](DEVELOPER_GUIDE.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [License](LICENSE) (MIT)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security](SECURITY.md)

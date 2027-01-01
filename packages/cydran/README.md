# @cydran/cydran

An unobtrusive JavaScript presentation framework.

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

See the [quick start](https://github.com/cydran/cydran/blob/master/QUICK_START.md) for a step-by-step walkthrough,
and the [guide](https://github.com/cydran/cydran/blob/master/USER_GUIDE.md) for more detail.

## Installation

```shell
npm install @cydran/cydran
```

The package provides an ES module and a UMD build, both with TypeScript type definitions. See the
[guide](https://github.com/cydran/cydran/blob/master/USER_GUIDE.md) for how to use them.

## Requirements

A DOM environment with `WeakRef` (browsers from 2021 or later).

## Resources

- [Quick start](https://github.com/cydran/cydran/blob/master/QUICK_START.md)
- [User guide](https://github.com/cydran/cydran/blob/master/USER_GUIDE.md)
- [Contributing](https://github.com/cydran/cydran/blob/master/CONTRIBUTING.md)
- [Changelog](https://github.com/cydran/cydran/blob/master/CHANGELOG.md)
- [Security](https://github.com/cydran/cydran/blob/master/SECURITY.md)
- [Repository](https://github.com/cydran/cydran)

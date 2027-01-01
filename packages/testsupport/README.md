# @cydran/testsupport

Helpers for testing components built with [`@cydran/cydran`](https://www.npmjs.com/package/@cydran/cydran) under Jest.

Its `Harness` starts a component in its own jsdom window, lets the test interact with it through
[Testing Library](https://testing-library.com/) queries, and checks the result.

## Installation

```shell
npm install --save-dev @cydran/testsupport
```

It brings Jest 29 and jsdom with it. For tests written in TypeScript, also install `ts-jest` and `typescript`:

```shell
npm install --save-dev ts-jest@29 typescript@5
```

## Jest settings

The tests run in Jest's jsdom environment, which needs `TextEncoder` and `TextDecoder` defined. In `jest.config.js`:

```js
module.exports = {
  testEnvironment: "jsdom",
  transform: { "^.+\\.ts$": "ts-jest" },
  setupFiles: ["<rootDir>/jest.setup.js"]
};
```

And in `jest.setup.js`:

```js
const { TextEncoder, TextDecoder } = require("util");

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
```

For TypeScript, a `tsconfig.json` with at least:

```json
{
  "compilerOptions": {
    "esModuleInterop": true,
    "strict": true
  }
}
```

## A first test

`counter.spec.ts`:

```ts
import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, test } from "@jest/globals";

class Counter extends Component {
  public count: number;

  constructor() {
    super(`<button data-testid="counter" c-onclick="m().increment()">Clicked {{ m().count }} times</button>`);
    this.count = 0;
  }

  public increment(): void {
    this.count++;
  }
}

describe("Counter", () => {
  test("counts clicks", () => {
    const harness = new Harness<Counter>(() => new Counter()).start();

    harness.forTestId("counter").get().click();

    harness.forTestId("counter").expect().trimmedTextContent().toEqual("Clicked 1 times");
  });
});
```

Run it with `npx jest`. The `Harness` constructor takes a function that creates the component, and its `start()` method
starts it. The `forTestId(...)`, `forText(...)`, `forRole(...)`, and other `for...` methods find elements as Testing
Library does; `get()` returns the element and `expect()` checks its content. The `getComponent()` method returns the
component, and `expectBody()` checks the whole page.

## More

- [Cydran repository](https://github.com/cydran/cydran)
- [User guide](https://github.com/cydran/cydran/blob/master/USER_GUIDE.md)

/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

/**
 * The lifecycle hooks that do nothing, the defaults of the component base classes. The base classes mark them when
 * their modules load, and the component internals check a component's hook against them without importing the base
 * classes, which import the internals.
 */
const DEFAULT_HOOKS: WeakSet<object> = new WeakSet<object>();

function markDefaultHook(hookFn: () => void): void {
	DEFAULT_HOOKS.add(hookFn);
}

function isDefaultHook(hookFn: unknown): boolean {
	return typeof hookFn === "function" && DEFAULT_HOOKS.has(hookFn);
}

export { markDefaultHook, isDefaultHook };

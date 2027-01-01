/*
 * Copyright (c) 2018-2027 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

// Type-checked by types.spec.ts as a consumer of @cydran/cydran, not run. The types below are exported, whether or not
// index.ts lists them, because the framework's public signatures use them.

import type {
	ActionContinuation,
	Attributes,
	BehaviorAttributeConverters,
	DestinationContinuation,
	DigestableSource,
	DigestionCandidate,
	FieldValidations,
	FormOperations,
	IntervalContinuation,
	Mediator,
	RegionContinuation,
	SendContinuation,
	SeriesOperations
} from "@cydran/cydran";

export type Listed = [
	ActionContinuation,
	Attributes,
	BehaviorAttributeConverters,
	DestinationContinuation,
	DigestableSource,
	DigestionCandidate,
	FieldValidations<HTMLElement>,
	FormOperations,
	IntervalContinuation,
	Mediator<string>,
	RegionContinuation,
	SendContinuation,
	SeriesOperations
];

/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { Events, CYDRAN_CHANNEL, CYDRAN_KEY, PropertyKeys, ToComponents, ToContexts } from "CydranConstants";
import {
	PropertyChangeCallback,
	PropertyChangeFallbackCallback,
	PropertyProvider,
	PropertySubscriber,
	PropertyFallBackSubscriber,
	CallBackThisObject,
	MessagePayload,
	InstanceArgument,
	ConstructorArgument,
	LogArgument,
	PropertyValue,
	ModelValue,
	ScopeItem,
	ListItem
} from "CydranTypes";
import ArgumentsResolvers from "argument/ArgumentsResolvers";
import AbstractBehavior from "behavior/AbstractBehavior";
import AbstractValueBehavior from "behavior/AbstractValueBehavior";
import Behavior from "behavior/Behavior";
import DigestableSource from "behavior/DigestableSource";
import BehaviorFlags from "behavior/BehaviorFlags";
import Component from "component/Component";
import ComponentOptions from "component/ComponentOptions";
import ElementComponent from "component/ElementComponent";
import ElementOperations from "component/ElementOperations";
import MetadataContinuation from "component/MetadataContinuation";
import Renderer from "component/Renderer";
import argumentsBuilder from "function/argumentsBuilder";
import { ActionContinuation, Context, Nestable, RegionContinuation, SeriesOperations, Stage } from "context/Context";
import GlobalContextImpl from "context/GlobalContextImpl";
import ForChannelContinuation from "continuation/ForChannelContinuation";
import OnContinuation from "continuation/OnContinuation";
import WatchContinuation from "continuation/WatchContinuation";
import { Filter, FilterBuilder, LimitOffsetFilter, PagedFilter } from "filter/Filter";
import { BiConsumer, BiPredicate, Consumer, Predicate, VarConsumer, VarPredicate } from "interface/Predicate";
import SimpleMap from "interface/SimpleMap";
import Type from "interface/Type";
import Logger from "log/Logger";
import { Appender } from "log/appender/Appender";
import Machine from "machine/Machine";
import MachineBuilder from "machine/MachineBuilder";
import MachineState from "machine/MachineState";
import stateMachineBuilder from "machine/StateMachineBuilder";
import { MutableProperties, Properties } from "properties/Property";
import Scope from "scope/Scope";
import ArgumentsResolversBuilder from "stage/ArgumentsResolversBuilder";
import StageImpl from "stage/StageImpl";
import { defaulted, isDefined, merge, overlay, requireNotNull, requireValid, uuidV4 } from "util/Utils";

import "element/index";
import MessageCallback from "message/MessageCallback";
import Releasable from "interface/ables/Releasable";
import Transmitter from "message/Transmitter";
import Receiver from "message/Receiver";
import getLogger from "log/getLogger";
import Attributes from "component/Attributes";
import BehaviorAttributeConverters from "behavior/BehaviorAttributeConverters";
import DestinationContinuation from "continuation/DestinationContinuation";
import FieldValidations from "validator/FieldValidations";
import FormOperations from "component/FormOperations";
import IntervalContinuation from "continuation/IntervalContinuation";
import Mediator from "mediator/Mediator";
import SendContinuation from "continuation/SendContinuation";

const ORIGINAL_CYDRAN: unknown = window[CYDRAN_KEY];

function noConflict() {
	const currentCydran: unknown = window[CYDRAN_KEY];
	window[CYDRAN_KEY] = ORIGINAL_CYDRAN;

	return currentCydran;
}

// TODO - Move this

function create(
	rootSelector: string,
	properties: SimpleMap<unknown>,
	callback?: (context: Context) => void,
	thisObject?: CallBackThisObject
): Stage {
	return new StageImpl(rootSelector, defaulted(properties, {}), callback, thisObject);
}

requireNotNull(GlobalContextImpl, "GlobalContextImpl");

export {
	// Experimental
	ElementComponent,

	// Starting an app
	create,
	noConflict,

	// Components
	Component,
	ComponentOptions,
	Renderer,
	Nestable,
	ActionContinuation,
	ElementOperations,
	FormOperations,
	IntervalContinuation,
	MetadataContinuation,
	RegionContinuation,
	SeriesOperations,
	WatchContinuation,

	// Behaviors
	AbstractBehavior,
	AbstractValueBehavior,
	Behavior,
	BehaviorFlags,
	DigestableSource,
	Mediator,
	Attributes,
	BehaviorAttributeConverters,
	FieldValidations,

	// Contexts and dependency injection
	Context,
	Stage,
	Scope,
	Type,
	Releasable,
	argumentsBuilder,
	ArgumentsResolvers,
	ArgumentsResolversBuilder,
	PropertyProvider,
	PropertySubscriber,
	PropertyFallBackSubscriber,

	// Messaging
	ToContexts,
	ToComponents,
	Events,
	CYDRAN_CHANNEL,
	Transmitter,
	Receiver,
	MessageCallback,
	OnContinuation,
	ForChannelContinuation,
	SendContinuation,
	DestinationContinuation,

	// Configuration and logging
	Properties,
	MutableProperties,
	PropertyKeys,
	PropertyChangeCallback,
	PropertyChangeFallbackCallback,
	getLogger,
	Logger,
	Appender,

	// Filters
	Filter,
	FilterBuilder,
	LimitOffsetFilter,
	PagedFilter,

	// State machines
	stateMachineBuilder,
	Machine,
	MachineBuilder,
	MachineState,
	Consumer,
	BiConsumer,
	Predicate,
	BiPredicate,
	VarConsumer,
	VarPredicate,

	// Standard types
	CallBackThisObject,
	MessagePayload,
	InstanceArgument,
	ConstructorArgument,
	LogArgument,
	PropertyValue,
	ModelValue,
	ScopeItem,
	ListItem,
	SimpleMap,

	// Utilities
	requireNotNull,
	requireValid,
	isDefined,
	merge,
	overlay,
	uuidV4
};

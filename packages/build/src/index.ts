#!/usr/bin/env node

import path from "path";
import TaskExecutor from './TaskExecutor.js';
import { registerTasks } from './Tasks.js';
import ArgumentsParser from "./ArgumentsParser.js";
import Config from "./Config.js";
import ConfigFactory from './config/ConfigFactory.js';
import { fileURLToPath } from 'node:url';

const filename: string = fileURLToPath(import.meta.url);
const dirname: string = path.dirname(filename);
const appRootPath: string = path.resolve(dirname, "..");

const executor: TaskExecutor = new TaskExecutor();
registerTasks(executor);

const parser: ArgumentsParser = new ArgumentsParser(process.argv);
const configFactory: ConfigFactory = new ConfigFactory(appRootPath);
const config: Config = configFactory.create(parser.getOptions(), parser.getTaskArguments());

const taskName = parser.getTaskName();

(async () => {
	await executor.execute(taskName, config);
})();

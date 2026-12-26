/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import axios from "axios";
import { type Transmitter, type Logger, requireNotNull, ToContexts } from "@cydran/cydran";
import type BlogService from "./BlogService";

class BlogServiceImpl implements BlogService {

	private transmitter: Transmitter;

	private logger: Logger;

	constructor(logger: Logger, transmitter: Transmitter) {
		this.logger = requireNotNull(logger, "logger");
		this.transmitter = requireNotNull(transmitter, "transmitter");
	}

	public load(): void {
		axios
			.get("/static/blog-posts.json")
			.then((response) => {
				this.logger.info(response.data.items);
				this.transmitter.send(ToContexts.GLOBALLY, "blog", "updated", response.data.items);
			})
			.catch((error) => {
				this.transmitter.send(ToContexts.GLOBALLY, "blog", "error", error);
			});
	}

}

export default BlogServiceImpl;

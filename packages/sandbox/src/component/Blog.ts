/*
 * Copyright (c) 2018-2026 The Cydran Team <https://cydran.io/>
 * SPDX-License-Identifier: MIT
 *
 * This file is part of Cydran and is licensed under the MIT License.
 * See the LICENSE file in the package root for details.
 */

import { CYDRAN_CHANNEL, Component, Events, requireNotNull } from "@cydran/cydran";
import TEMPLATE from "./Blog.html?raw";
import type BlogService from "../service/BlogService";

interface Post {

	id: string;

	title: string;

	body: string;

}

class Blog extends Component {

	private blogService: BlogService;

	private idCounter: number;

	private loading: boolean;

	private post!: Post;

	private posts: Post[];

	private provider: () => Component;

	constructor(blogService: BlogService, somethingCool: string, provider: () => Component) {
		super(TEMPLATE, { prefix: "b" });
		this.blogService = requireNotNull(blogService, "blogService");
		this.provider = requireNotNull(provider, "provider");
		this.$c().onMessage(Events.AFTER_PARENT_ADDED).forChannel(CYDRAN_CHANNEL).invoke("load");
		this.$c().onMessage("updated").forChannel("blog").invoke("blogUpdated");
		this.$c().onMessage("error").forChannel("blog").invoke("blogError");
		this.posts = [
			{
				id: "1",
				title: "An immutable post",
				body: "Body text"
			}
		];
		this.idCounter = 0;
		this.loading = false;
		this.resetPost();
		this.$c().getLogger().info(somethingCool);
	}

	public blogUpdated(data: Post[]): void {
		this.$c().getLogger().debug("Blog Updated", data);
		this.posts = data;
		this.loading = false;
	}

	public blogError(error: unknown): void {
		this.$c().getLogger().error("Error updating blog", error);
		this.loading = false;
	}

	public load(): void {
		this.$c().getLogger().info("loading");
		this.blogService.load();
		this.loading = true;
	}

	public add(): void {
		this.posts.push(this.post);
		this.resetPost();
	}

	private resetPost(): void {
		this.post = {
			body: "",
			id: ++this.idCounter + "",
			title: ""
		};
	}

	public handleClick(): void {
		console.log(this.provider());
	}

}

export default Blog;

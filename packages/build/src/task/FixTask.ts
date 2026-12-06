import AbstractCompoundTask from "./AbstractCompoundTask.js";
import FixSourceHeadersTask from "./fix/FixSourceHeadersTask.js";

class FixTask extends AbstractCompoundTask {

	constructor() {
		super("Fix");
		this.add(new FixSourceHeadersTask());
	}

	public getDescription(): string {
		return "Add missing source headers and update their years";
	}

}

export default FixTask;

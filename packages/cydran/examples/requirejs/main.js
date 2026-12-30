requirejs.config({
	paths: {
		"dist": "../../dist"
	}
});

requirejs(["dist/cydran", "App"], function(c, App) {
	c.create("#app", {})
		.addInitializer({}, function(stage) {
			stage.setComponent(new App());
		})
		.start();
});

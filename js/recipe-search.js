(() => {
	"use strict";
	const section = document.getElementById("recipes");
	if (!section) return;
	const recipes = Array.from(section.querySelectorAll("bc-recipe, bf-recipe, bb-recipe"));
	if (recipes.length < 6) return;
	const groups = Array.from(section.querySelectorAll("details.recipe-group"));
	function words(src) {
		const name = src.split("/").pop().replace(/\.[a-z]+$/, "");
		return name.replace(/_/g, " ");
	}
	recipes.forEach(recipe => {
		const names = Array.from(recipe.querySelectorAll("img[src]")).map(image => words(image.getAttribute("src")));
		recipe.dataset.search = (names.join(" ") + " " + (recipe.getAttribute("label") || "")).toLowerCase();
	});
	const wrap = document.createElement("div");
	wrap.className = "recipe-search";
	const label = document.createElement("label");
	label.className = "sr-only";
	label.htmlFor = "recipe-search";
	label.textContent = "Search recipes";
	const input = document.createElement("input");
	input.id = "recipe-search";
	input.type = "search";
	input.placeholder = "Search recipes, for example iron or bamboo";
	input.autocomplete = "off";
	const count = document.createElement("p");
	count.className = "recipe-search-count";
	count.setAttribute("aria-live", "polite");
	wrap.append(label, input, count);
	section.querySelector("h2").after(wrap);
	let timer = 0;
	let saved = null;
	function run() {
		const query = input.value.trim().toLowerCase();
		const tokens = query.split(/\s+/).filter(Boolean);
		if (tokens.length && !saved) saved = groups.map(group => group.open);
		let found = 0;
		recipes.forEach(recipe => {
			const match = tokens.every(token => recipe.dataset.search.includes(token));
			recipe.hidden = !match;
			if (match) found++;
		});
		groups.forEach((group, index) => {
			if (!tokens.length) {
				group.hidden = false;
				if (saved) group.open = saved[index];
				return;
			}
			const matches = group.querySelectorAll("bc-recipe:not([hidden]), bf-recipe:not([hidden]), bb-recipe:not([hidden])").length;
			group.hidden = matches === 0;
			group.open = matches > 0;
		});
		if (!tokens.length) saved = null;
		count.textContent = tokens.length ? found + (found === 1 ? " recipe found" : " recipes found") : "";
	}
	input.addEventListener("input", () => {
		clearTimeout(timer);
		timer = setTimeout(run, 120);
	});
})();

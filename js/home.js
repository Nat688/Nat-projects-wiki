(() => {
	"use strict";
	const input = document.getElementById("project-search");
	const empty = document.getElementById("search-empty");
	const main = document.querySelector("main");
	if (!input || !main) return;
	function filter() {
		const query = input.value.trim().toLowerCase();
		let visible = 0;
		main.classList.toggle("searching", query !== "");
		main.querySelectorAll(".card").forEach(card => {
			const match = query === "" || card.textContent.toLowerCase().includes(query);
			card.hidden = !match;
			if (match) visible++;
		});
		main.querySelectorAll(".section").forEach(section => {
			section.hidden = query !== "" && !section.querySelector(".card:not([hidden])");
		});
		empty.hidden = query === "" || visible > 0;
	}
	input.addEventListener("input", filter);
})();

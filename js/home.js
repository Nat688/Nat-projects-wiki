(() => {
	"use strict";
	const main = document.querySelector("main");
	const input = document.getElementById("project-search");
	const select = document.getElementById("version-filter");
	const empty = document.getElementById("search-empty");
	const chips = Array.from(document.querySelectorAll(".chip"));
	const toggle = document.getElementById("filter-toggle");
	const panel = document.getElementById("filter-panel");
	const badge = document.getElementById("filter-count");
	const clear = document.getElementById("filter-clear");
	if (!main || !input) return;
	let kind = "all";
	function parts(version) {
		return String(version).split(".").filter(part => /^\d+$/.test(part)).map(Number);
	}
	function compare(a, b) {
		for (let i = 0; i < Math.max(a.length, b.length); i++) {
			const diff = (a[i] || 0) - (b[i] || 0);
			if (diff !== 0) return diff;
		}
		return 0;
	}
	function minimum(card) {
		const text = Array.from(card.querySelectorAll(".badge")).map(badge => badge.textContent.trim()).find(value => /^\d+(\.(\d+|x))*\+$/.test(value));
		return text ? parts(text.replace(/\+$/, "")) : null;
	}
	function kindOf(card) {
		if (card.dataset.kind) return card.dataset.kind;
		if (card.closest("#plugins")) return "plugin";
		if (card.closest("#in-development")) return "dev";
		return "datapack";
	}
	function filter() {
		const query = input.value.trim().toLowerCase();
		const version = select && select.value ? parts(select.value) : null;
		const active = query !== "" || kind !== "all" || version !== null;
		const used = (kind !== "all" ? 1 : 0) + (version !== null ? 1 : 0);
		if (badge) {
			badge.hidden = used === 0;
			badge.textContent = used;
		}
		let visible = 0;
		main.classList.toggle("searching", active);
		main.querySelectorAll(".card").forEach(card => {
			let match = kind === "all" || kindOf(card) === kind;
			if (match && query && !card.textContent.toLowerCase().includes(query)) match = false;
			if (match && version) {
				const min = minimum(card);
				if (min && compare(version, min) < 0) match = false;
			}
			card.hidden = !match;
			if (match) visible++;
		});
		main.querySelectorAll(".section").forEach(section => {
			section.hidden = active && !section.querySelector(".card:not([hidden])");
		});
		empty.hidden = !active || visible > 0;
	}
	chips.forEach(chip => {
		chip.addEventListener("click", () => {
			kind = chip.dataset.kind;
			chips.forEach(other => {
				const on = other === chip;
				other.classList.toggle("active", on);
				other.setAttribute("aria-pressed", String(on));
			});
			filter();
		});
	});
	function setKind(value) {
		const chip = chips.find(item => item.dataset.kind === value);
		if (chip) chip.click();
	}
	if (toggle && panel) {
		toggle.addEventListener("click", () => {
			const open = panel.hidden;
			panel.hidden = !open;
			toggle.setAttribute("aria-expanded", String(open));
		});
		document.addEventListener("keydown", event => {
			if (event.key === "Escape" && !panel.hidden) {
				panel.hidden = true;
				toggle.setAttribute("aria-expanded", "false");
				toggle.focus();
			}
		});
	}
	if (clear) {
		clear.addEventListener("click", () => {
			setKind("all");
			if (select) {
				select.value = "";
				select.dispatchEvent(new Event("sync"));
			}
			filter();
		});
	}
	input.addEventListener("input", filter);
	if (select) select.addEventListener("change", filter);
	const wanted = { "#datapacks": "datapack", "#plugins": "plugin", "#in-development": "dev" }[location.hash];
	if (wanted) {
		const chip = chips.find(item => item.dataset.kind === wanted);
		if (chip) chip.click();
	}
	window.addEventListener("load", filter);
})();

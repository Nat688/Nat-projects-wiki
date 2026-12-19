(() => {
	"use strict";
	function build(select) {
		const wrap = document.createElement("div");
		wrap.className = "cs";
		select.parentNode.insertBefore(wrap, select);
		wrap.appendChild(select);
		select.classList.add("cs-native");
		select.tabIndex = -1;
		select.setAttribute("aria-hidden", "true");
		const button = document.createElement("button");
		button.type = "button";
		button.className = "cs-button";
		button.setAttribute("aria-haspopup", "listbox");
		button.setAttribute("aria-expanded", "false");
		button.setAttribute("aria-label", select.dataset.label || "Filter");
		const label = document.createElement("span");
		label.className = "cs-label";
		const arrow = document.createElement("span");
		arrow.className = "cs-arrow";
		arrow.setAttribute("aria-hidden", "true");
		button.append(label, arrow);
		const list = document.createElement("ul");
		list.className = "cs-list";
		list.setAttribute("role", "listbox");
		list.hidden = true;
		wrap.append(button, list);
		let items = [];
		let active = 0;
		function add(option, grouped) {
			const item = document.createElement("li");
			item.className = "cs-option" + (grouped ? " cs-grouped" : "");
			item.setAttribute("role", "option");
			item.dataset.value = option.value;
			item.textContent = option.textContent;
			item.id = "cs-" + items.length + "-" + Math.random().toString(36).slice(2, 7);
			list.appendChild(item);
			items.push(item);
		}
		function sync() {
			const current = select.value;
			const chosen = select.selectedOptions[0];
			label.textContent = chosen ? chosen.textContent : "";
			items.forEach(item => item.setAttribute("aria-selected", String(item.dataset.value === current)));
		}
		function rebuild() {
			list.textContent = "";
			items = [];
			Array.from(select.children).forEach(child => {
				if (child.tagName === "OPTGROUP") {
					const group = document.createElement("li");
					group.className = "cs-group";
					group.setAttribute("role", "presentation");
					group.textContent = child.label;
					list.appendChild(group);
					Array.from(child.children).forEach(option => add(option, true));
				} else {
					add(child, false);
				}
			});
			sync();
		}
		function highlight(index) {
			if (!items.length) return;
			active = Math.min(Math.max(index, 0), items.length - 1);
			items.forEach(item => item.classList.remove("active"));
			items[active].classList.add("active");
			list.setAttribute("aria-activedescendant", items[active].id);
			items[active].scrollIntoView({ block: "nearest" });
		}
		function open() {
			list.hidden = false;
			button.setAttribute("aria-expanded", "true");
			highlight(items.findIndex(item => item.dataset.value === select.value));
		}
		function close(refocus) {
			list.hidden = true;
			button.setAttribute("aria-expanded", "false");
			if (refocus) button.focus();
		}
		function choose(index) {
			const item = items[index];
			if (!item) return;
			select.value = item.dataset.value;
			select.dispatchEvent(new Event("change", { bubbles: true }));
			sync();
			close(true);
		}
		button.addEventListener("click", () => {
			if (list.hidden) open();
			else close();
		});
		button.addEventListener("keydown", event => {
			const key = event.key;
			if (key === "ArrowDown" || key === "ArrowUp") {
				event.preventDefault();
				if (list.hidden) open();
				else highlight(active + (key === "ArrowDown" ? 1 : -1));
			} else if (key === "Enter" || key === " ") {
				event.preventDefault();
				if (list.hidden) open();
				else choose(active);
			} else if (key === "Home" && !list.hidden) {
				event.preventDefault();
				highlight(0);
			} else if (key === "End" && !list.hidden) {
				event.preventDefault();
				highlight(items.length - 1);
			} else if (key === "Escape" || key === "Tab") {
				close(false);
			}
		});
		list.addEventListener("mousedown", event => event.preventDefault());
		list.addEventListener("click", event => {
			const item = event.target.closest(".cs-option");
			if (item) choose(items.indexOf(item));
		});
		list.addEventListener("mousemove", event => {
			const item = event.target.closest(".cs-option");
			if (item) highlight(items.indexOf(item));
		});
		document.addEventListener("click", event => {
			if (!wrap.contains(event.target)) close(false);
		});
		new MutationObserver(rebuild).observe(select, { childList: true, subtree: true });
		select.addEventListener("sync", sync);
		select.addEventListener("change", sync);
		rebuild();
	}
	document.querySelectorAll("select[data-custom-select]").forEach(build);
})();

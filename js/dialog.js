(() => {
	"use strict";
	const COLORS = {
		black: "#000000", dark_blue: "#0000aa", dark_green: "#00aa00", dark_aqua: "#00aaaa", dark_red: "#aa0000", dark_purple: "#aa00aa", gold: "#ffaa00", gray: "#aaaaaa", dark_gray: "#555555", blue: "#5555ff", green: "#55ff55", aqua: "#55ffff", red: "#ff5555", light_purple: "#ff55ff", yellow: "#ffff55", white: "#ffffff"
	};
	function colorOf(name, state) {
		return COLORS[name] || (name ? name : COLORS.white);
	}
	function span(text, color) {
		const element = document.createElement("span");
		element.textContent = text;
		element.style.color = colorOf(color);
		return element;
	}
	function setup(root) {
		let data = window.MC_DIALOGS && window.MC_DIALOGS[root.dataset.dialog];
		if (!data) return;
		const home = data;
		let state = Object.assign({}, data.state);
		let addon = false;
		let timer = 0;
		root.classList.add("mc-dialog-ready");
		root.setAttribute("role", "group");
		root.setAttribute("aria-label", "Interactive example of the " + data.title + " menu");
		const screen = document.createElement("div");
		screen.className = "mc-screen";
		const panel = document.createElement("div");
		panel.className = "mc-panel";
		const title = document.createElement("div");
		title.className = "mc-title";
		title.textContent = data.title;
		const body = document.createElement("p");
		body.className = "mc-body";
		function updateBody() {
			body.textContent = data.body + (addon && data.note ? " " + data.note : "");
		}
		updateBody();
		const grid = document.createElement("div");
		grid.className = "mc-grid";
		grid.style.setProperty("--columns", data.columns);
		const close = document.createElement("button");
		close.type = "button";
		close.className = "mc-btn mc-close";
		close.textContent = data.close;
		panel.append(title, body, grid, close);
		const actionbar = document.createElement("div");
		actionbar.className = "mc-actionbar";
		actionbar.setAttribute("aria-live", "polite");
		const chat = document.createElement("div");
		chat.className = "mc-chat";
		chat.setAttribute("aria-live", "polite");
		screen.append(panel, actionbar, chat);
		const reset = document.createElement("button");
		reset.type = "button";
		reset.className = "mc-reset";
		reset.textContent = "Reset example";
		let toggle = null;
		let box = null;
		if (data.toggle) {
			toggle = document.createElement("label");
			toggle.className = "mc-toggle";
			box = document.createElement("input");
			box.type = "checkbox";
			toggle.append(box, document.createTextNode(data.toggle));
			box.addEventListener("change", () => {
				addon = box.checked;
				updateBody();
				render();
			});
		}
		root.append(...(toggle ? [toggle] : []), screen, reset);
		function labelNodes(parts) {
			return parts.map(part => {
				if (part.v) return span(String(state[part.v]), part.c);
				const color = part.st ? (state[part.st] === 1 ? "green" : "red") : part.c;
				const node = span(part.t, color);
				if (part.b) node.style.fontWeight = "700";
				return node;
			});
		}
		function render(focusIndex) {
			const top = grid.scrollTop;
			grid.textContent = "";
			data.actions.forEach((action, index) => {
				if (action.g && !addon) return;
				const button = document.createElement("button");
				button.type = "button";
				button.className = "mc-btn";
				button.append(...labelNodes(action.l));
				button.title = action.l.map(part => part.v ? state[part.v] : part.t).join("");
				button.dataset.index = index;
				grid.appendChild(button);
			});
			grid.scrollTop = top;
			if (focusIndex !== undefined) {
				const target = grid.querySelector('[data-index="' + focusIndex + '"]');
				if (target) target.focus({ preventScroll: true });
			}
		}
		function open(next) {
			data = next;
			title.textContent = data.title;
			updateBody();
			grid.style.setProperty("--columns", data.columns);
			render();
			grid.scrollTop = 0;
		}
		function show(message) {
			if (!message) return;
			const line = document.createElement("div");
			line.className = "mc-line";
			message.p.forEach(part => {
				line.appendChild(span(part.v ? String(state[part.v]) : part.t, part.c));
			});
			if (message.k === "a") {
				actionbar.textContent = "";
				actionbar.appendChild(line);
				actionbar.classList.add("visible");
				clearTimeout(timer);
				timer = setTimeout(() => actionbar.classList.remove("visible"), 2600);
			} else {
				chat.appendChild(line);
				while (chat.children.length > 4) chat.removeChild(chat.firstChild);
			}
		}
		grid.addEventListener("click", event => {
			const button = event.target.closest(".mc-btn");
			if (!button) return;
			const index = Number(button.dataset.index);
			const action = data.actions[index];
			if (action.s) Object.assign(state, action.s);
			if (action.go) {
				open(window.MC_DIALOGS[action.go]);
				const first = grid.querySelector(".mc-btn");
				if (first) first.focus({ preventScroll: true });
			} else {
				render(index);
			}
			show(action.m);
		});
		close.addEventListener("click", () => {
			panel.classList.add("closed");
			reopen.hidden = false;
			reopen.focus();
		});
		const reopen = document.createElement("button");
		reopen.type = "button";
		reopen.className = "mc-btn mc-reopen";
		reopen.textContent = "Open the menu again";
		reopen.hidden = true;
		reopen.addEventListener("click", () => {
			panel.classList.remove("closed");
			reopen.hidden = true;
			render();
		});
		screen.appendChild(reopen);
		reset.addEventListener("click", () => {
			state = Object.assign({}, data.state);
			addon = false;
			if (box) box.checked = false;
			updateBody();
			chat.textContent = "";
			actionbar.classList.remove("visible");
			panel.classList.remove("closed");
			reopen.hidden = true;
			open(home);
		});
		render();
	}
	function init() {
		document.querySelectorAll(".mc-dialog[data-dialog]").forEach(setup);
	}
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();

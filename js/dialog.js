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
		const fields = document.createElement("div");
		fields.className = "mc-fields";
		function updateBody() {
			body.textContent = "";
			if (Array.isArray(data.body)) data.body.forEach(part => body.appendChild(span(part.t, part.c)));
			else body.textContent = data.body + (addon && data.note ? " " + data.note : "");
			fields.textContent = "";
			(data.inputs || []).forEach(input => {
				const label = document.createElement("label");
				const field = document.createElement("input");
				field.value = input.value;
				label.append(document.createTextNode(input.label), field);
				fields.appendChild(label);
			});
			close.textContent = data.close;
		}
		const grid = document.createElement("div");
		grid.className = "mc-grid";
		grid.style.setProperty("--columns", data.columns);
		const close = document.createElement("button");
		close.type = "button";
		close.className = "mc-btn mc-close";
		panel.append(title, body, fields, grid, close);
		updateBody();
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
				if (part.on) return span(state[part.on] === 1 ? "ON" : "OFF", state[part.on] === 1 ? "green" : "red");
				if (part.v) return span(String(state[part.v]), part.c);
				const color = part.st ? (state[part.st] === 1 ? "green" : "red") : part.c;
				const node = span(part.t, color);
				if (part.b) node.style.fontWeight = "700";
				return node;
			});
		}
		function fit() {
			const buttons = Array.from(grid.children);
			const sized = buttons.some((button, i) => data.actions[i] && data.actions[i].w);
			grid.classList.toggle("sized", sized);
			panel.style.width = "";
			close.style.width = "";
			if (!sized) return;
			const scale = 1.35;
			let widest = 0;
			for (let start = 0; start < buttons.length; start += data.columns) {
				const row = document.createElement("div");
				row.className = "mc-row";
				let total = 0;
				buttons.slice(start, start + data.columns).forEach(button => {
					const width = data.actions[button.dataset.index].w * scale;
					button.style.flex = "0 1 " + width + "px";
					total += width + 6;
					row.appendChild(button);
				});
				widest = Math.max(widest, total);
				grid.appendChild(row);
			}
			panel.style.width = "min(100%, " + Math.max(560, Math.ceil(widest) + 56) + "px)";
			close.style.width = "min(100%, " + (data.closew || 150) * scale + "px)";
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
				button.title = action.l.map(part => part.on ? (state[part.on] === 1 ? "ON" : "OFF") : part.v ? state[part.v] : part.t).join("");
				if (action.tip) button.title = action.tip;
				button.dataset.index = index;
				grid.appendChild(button);
			});
			fit();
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
		function showBar() {
			if (!home.bar) return;
			actionbar.textContent = "";
			home.bar.forEach(part => actionbar.appendChild(span(part.t, part.c)));
			actionbar.classList.toggle("visible", state.ab === 1);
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
			if (action.flip) state[action.flip] = state[action.flip] === 1 ? 0 : 1;
			if (action.go) {
				open(window.MC_DIALOGS[action.go]);
				const first = grid.querySelector(".mc-btn");
				if (first) first.focus({ preventScroll: true });
			} else {
				render(index);
			}
			show(action.flip && state[action.flip] !== 1 ? action.off : action.m);
			if (action.flip) showBar();
		});
		close.addEventListener("click", () => {
			if (data.exit) {
				open(window.MC_DIALOGS[data.exit]);
				return;
			}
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
			showBar();
		});
		render();
		showBar();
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

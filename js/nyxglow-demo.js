(() => {
	"use strict";
	const COLORS = {
		black: "#000000", dark_blue: "#0000aa", dark_green: "#00aa00", dark_aqua: "#00aaaa", dark_red: "#aa0000", dark_purple: "#aa00aa", gold: "#ffaa00", gray: "#aaaaaa", dark_gray: "#555555", blue: "#5555ff", green: "#55ff55", aqua: "#55ffff", red: "#ff5555", light_purple: "#ff55ff", yellow: "#ffff55", white: "#ffffff"
	};
	const SHAPE = "M102 24H154V76H180V154H154V232H131V160H125V232H102V154H76V76H102Z";
	function iconUrl(material) {
		const code = material.charCodeAt(0);
		const folder = code <= 102 ? "a-f" : code <= 109 ? "g-m" : code <= 116 ? "n-t" : "u-z";
		return "../images/item/" + folder + "/" + material + ".png";
	}
	function colorOf(name) {
		return COLORS[name] || name || "#ffffff";
	}
	function span(text, color) {
		const element = document.createElement("span");
		element.textContent = text;
		element.style.color = colorOf(color);
		return element;
	}
	function fill(target, parts, name) {
		parts.forEach(part => {
			const pieces = part.t.split("{name}");
			pieces.forEach((piece, index) => {
				if (piece) target.appendChild(span(piece, part.c));
				if (index < pieces.length - 1) name.forEach(namePart => target.appendChild(span(namePart.t, namePart.c)));
			});
		});
	}
	function setup(root) {
		const data = window.NYXGLOW_DEMO;
		if (!data) return;
		const glows = data.glows;
		const byId = new Map(glows.map(glow => [glow.id, glow]));
		const state = { selected: null, favorites: [], hidden: new Set(), showHidden: false, page: "main", custom: true };
		let timer = 0;
		const layout = document.createElement("div");
		layout.className = "ng-layout";
		const chest = document.createElement("div");
		chest.className = "ng-chest";
		const title = document.createElement("div");
		title.className = "ng-title";
		fill(title, data.title, []);
		const grid = document.createElement("div");
		grid.className = "ng-grid";
		chest.append(title, grid);
		const side = document.createElement("div");
		side.className = "ng-side";
		const preview = document.createElement("div");
		preview.className = "ng-preview";
		preview.innerHTML = '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="' + SHAPE + '"/></svg>';
		const label = document.createElement("p");
		label.className = "ng-current";
		const chat = document.createElement("div");
		chat.className = "ng-chat";
		chat.setAttribute("aria-live", "polite");
		const toggle = document.createElement("label");
		toggle.className = "mc-toggle";
		const box = document.createElement("input");
		box.type = "checkbox";
		box.checked = true;
		toggle.append(box, document.createTextNode("Custom glows enabled"));
		const reset = document.createElement("button");
		reset.type = "button";
		reset.className = "mc-reset";
		reset.textContent = "Reset example";
		side.append(preview, label, chat, toggle, reset);
		layout.append(chest, side);
		const tip = document.createElement("div");
		tip.className = "ng-tooltip";
		tip.hidden = true;
		root.append(layout, tip);
		function avail(glow) {
			return glow.on || state.custom;
		}
		function slotsOf(page) {
			if (page === "favorites") {
				const map = new Map();
				state.favorites.filter(id => avail(byId.get(id))).forEach((id, index) => map.set(data.pageSlots[index], byId.get(id)));
				return map;
			}
			const map = new Map();
			glows.filter(glow => glow.page === page && avail(glow)).forEach(glow => {
				if (!state.hidden.has(glow.id) || state.showHidden) map.set(glow.slot, glow);
			});
			return map;
		}
		function glowItem(glow) {
			const selected = state.selected === glow.id;
			const hidden = state.hidden.has(glow.id);
			const lines = [];
			const lore = data.lore[selected ? "selected" : "available"];
			lore.forEach(line => lines.push(line));
			lines.push([data.lore[state.favorites.includes(glow.id) ? "favorite-remove" : "favorite-add"]][0]);
			lines.push(data.lore[hidden ? "unhide" : "hide"]);
			const name = hidden ? glow.n.concat([{ t: " ", c: "white" }], data.lore["hidden-tag"]) : glow.n;
			return { m: glow.m, n: name, l: lines, selected, glow };
		}
		function itemAt(slot) {
			const current = state.selected ? byId.get(state.selected) : null;
			if (slot === data.current.slot) return { m: current ? current.m : data.current.none, n: data.current.n, l: data.current.l, vars: current ? current.n : [{ t: "None", c: "white" }], selected: !!current };
			const tab = data.tabs.find(item => item.slot === slot);
			if (tab) return { m: tab.m, n: tab.n, l: tab.l, tab: tab.id, active: state.page === tab.id };
			if (slot === data.random.slot) return { m: data.random.m, n: data.random.n, l: data.random.l, random: true };
			if (slot === data.disable.slot) return { m: data.disable.m, n: data.disable.n, l: data.disable.l, off: true };
			if (slot === data.hiddenToggle.slot) {
				const shown = state.showHidden;
				return { m: shown ? data.hiddenToggle.ms : data.hiddenToggle.mh, n: shown ? data.hiddenToggle.ns : data.hiddenToggle.nh, l: data.hiddenToggle.l, reveal: true };
			}
			const map = slotsOf(state.page);
			if (map.has(slot)) return glowItem(map.get(slot));
			if (state.page === "favorites" && slot === data.empty.slot && !state.favorites.filter(id => avail(byId.get(id))).length) return { m: data.empty.m, n: data.empty.n, l: data.empty.l };
			return null;
		}
		function message(parts, name) {
			const line = document.createElement("div");
			fill(line, parts, name);
			chat.appendChild(line);
			while (chat.children.length > 4) chat.removeChild(chat.firstChild);
		}
		function applyGlow() {
			clearInterval(timer);
			const glow = state.selected ? byId.get(state.selected) : null;
			label.textContent = "";
			label.appendChild(document.createTextNode("Your glow: "));
			if (!glow) {
				label.appendChild(span("none", "gray"));
				preview.style.setProperty("--glow", "#5a5d66");
				preview.classList.remove("on");
				return;
			}
			fill(label, glow.n, []);
			preview.classList.add("on");
			let index = 0;
			const set = () => preview.style.setProperty("--glow", colorOf(glow.colors[index % glow.colors.length]));
			set();
			if (glow.colors.length > 1) timer = setInterval(() => {
				index++;
				set();
			}, Math.max(glow.ms, 150));
		}
		function render(focusSlot) {
			grid.textContent = "";
			for (let slot = 0; slot < data.rows * 9; slot++) {
				const item = itemAt(slot) || { m: data.filler, n: [], l: [], filler: true };
				const cell = document.createElement("button");
				cell.type = "button";
				cell.className = "ng-slot" + (item.filler ? " filler" : "") + (item.selected ? " selected" : "") + (item.active ? " active" : "");
				cell.dataset.slot = slot;
				const image = document.createElement("img");
				image.src = iconUrl(item.m);
				image.alt = "";
				cell.appendChild(image);
				if (!item.filler) cell.setAttribute("aria-label", item.n.map(part => part.t).join("").replace("{name}", item.vars ? item.vars.map(part => part.t).join("") : ""));
				else cell.tabIndex = -1;
				cell._item = item;
				grid.appendChild(cell);
			}
			if (focusSlot !== undefined) {
				const target = grid.querySelector('[data-slot="' + focusSlot + '"]');
				if (target) target.focus({ preventScroll: true });
			}
			applyGlow();
		}
		function act(cell, mode) {
			const item = cell._item;
			if (!item || item.filler) return;
			const slot = Number(cell.dataset.slot);
			if (item.tab) state.page = item.tab;
			else if (item.random) {
				const pool = glows.filter(glow => avail(glow) && glow.id !== state.selected);
				state.selected = pool[Math.floor(Math.random() * pool.length)].id;
				message(data.messages.enabled, byId.get(state.selected).n);
			} else if (item.off) {
				state.selected = null;
				message(data.messages.disabled, []);
			} else if (item.reveal) state.showHidden = !state.showHidden;
			else if (item.glow) {
				const glow = item.glow;
				if (mode === "favorite") {
					const at = state.favorites.indexOf(glow.id);
					if (at >= 0) state.favorites.splice(at, 1);
					else state.favorites.push(glow.id);
					message(at >= 0 ? data.messages.favRemoved : data.messages.favAdded, glow.n);
				} else if (mode === "hide") {
					if (state.hidden.has(glow.id)) state.hidden.delete(glow.id);
					else state.hidden.add(glow.id);
				} else if (state.selected === glow.id) {
					state.selected = null;
					message(data.messages.disabled, []);
				} else {
					state.selected = glow.id;
					message(data.messages.enabled, glow.n);
				}
			}
			render(slot);
		}
		function showTip(cell, x, y) {
			const item = cell._item;
			if (!item || item.filler) {
				tip.hidden = true;
				return;
			}
			tip.textContent = "";
			const head = document.createElement("div");
			head.className = "ng-tip-name";
			fill(head, item.n, item.vars || []);
			tip.appendChild(head);
			item.l.forEach(line => {
				const row = document.createElement("div");
				if (line.length) fill(row, line, []);
				else row.innerHTML = "&nbsp;";
				tip.appendChild(row);
			});
			tip.hidden = false;
			const box = tip.getBoundingClientRect();
			const left = Math.min(x + 14, window.innerWidth - box.width - 8);
			tip.style.left = Math.max(8, left) + "px";
			tip.style.top = Math.min(y + 14, window.innerHeight - box.height - 8) + "px";
		}
		grid.addEventListener("mousemove", event => {
			const cell = event.target.closest(".ng-slot");
			if (cell) showTip(cell, event.clientX, event.clientY);
		});
		grid.addEventListener("mouseleave", () => {
			tip.hidden = true;
		});
		grid.addEventListener("focusin", event => {
			const cell = event.target.closest(".ng-slot");
			if (!cell) return;
			const box = cell.getBoundingClientRect();
			showTip(cell, box.right, box.top);
		});
		grid.addEventListener("focusout", () => {
			tip.hidden = true;
		});
		grid.addEventListener("click", event => {
			const cell = event.target.closest(".ng-slot");
			if (cell) act(cell, event.shiftKey ? "hide" : "enable");
		});
		grid.addEventListener("contextmenu", event => {
			const cell = event.target.closest(".ng-slot");
			if (!cell) return;
			event.preventDefault();
			act(cell, "favorite");
		});
		grid.addEventListener("keydown", event => {
			const cell = event.target.closest(".ng-slot");
			if (!cell) return;
			if (event.key === "f" || event.key === "F") act(cell, "favorite");
			if (event.key === "h" || event.key === "H") act(cell, "hide");
		});
		box.addEventListener("change", () => {
			state.custom = box.checked;
			if (!state.custom && state.selected && !byId.get(state.selected).on) state.selected = null;
			render();
		});
		reset.addEventListener("click", () => {
			state.selected = null;
			state.favorites = [];
			state.hidden = new Set();
			state.showHidden = false;
			state.page = "main";
			state.custom = true;
			box.checked = true;
			chat.textContent = "";
			render();
		});
		render();
	}
	document.querySelectorAll("[data-nyxglow-demo]").forEach(setup);
})();

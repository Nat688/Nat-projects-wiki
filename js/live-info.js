(() => {
	"use strict";
	const API = "https://api.modrinth.com/v2/project/";
	const CACHE_HOURS = 6;
	const sources = Array.isArray(window.CHANGELOG_SOURCES) ? window.CHANGELOG_SOURCES : [];
	const overrides = window.LIVE_OVERRIDES || {};
	function slugOf(id) {
		const source = sources.find(item => item.id === id);
		return source ? source.slug : null;
	}
	function parts(version) {
		return /^\d+(\.\d+)*$/.test(version) ? version.split(".").map(Number) : null;
	}
	function compare(a, b) {
		const x = parts(a);
		const y = parts(b);
		for (let i = 0; i < Math.max(x.length, y.length); i++) {
			const diff = (x[i] || 0) - (y[i] || 0);
			if (diff !== 0) return diff;
		}
		return 0;
	}
	function cleanVersion(number) {
		const match = String(number).match(/\d+(\.\d+)+/);
		return match ? match[0] : String(number).replace(/\+.*$/, "");
	}
	function capitalize(text) {
		return text.charAt(0).toUpperCase() + text.slice(1);
	}
	function summarize(versions) {
		const latest = versions.slice().sort((a, b) => new Date(b.date_published) - new Date(a.date_published))[0];
		if (!latest) return null;
		const game = (latest.game_versions || []).filter(version => parts(version)).sort(compare);
		return {
			version: cleanVersion(latest.version_number),
			status: capitalize(latest.version_type || "release"),
			mcMin: game[0] || "",
			mcMax: game[game.length - 1] || ""
		};
	}
	async function load(slug) {
		const key = "live-info:" + slug;
		try {
			const cached = JSON.parse(localStorage.getItem(key));
			if (cached && Date.now() - cached.time < CACHE_HOURS * 3600000) return cached.data;
		} catch (error) {
			localStorage.removeItem(key);
		}
		const response = await fetch(API + encodeURIComponent(slug) + "/version");
		if (!response.ok) throw new Error("HTTP " + response.status);
		const data = summarize(await response.json());
		if (!data) throw new Error("no versions");
		try {
			localStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
		} catch (error) {
			return data;
		}
		return data;
	}
	async function loadProject(slug) {
		const key = "live-project:" + slug;
		try {
			const cached = JSON.parse(localStorage.getItem(key));
			if (cached && Date.now() - cached.time < CACHE_HOURS * 3600000) return cached.data;
		} catch (error) {
			localStorage.removeItem(key);
		}
		const response = await fetch(API + encodeURIComponent(slug));
		if (!response.ok) throw new Error("HTTP " + response.status);
		const project = await response.json();
		const data = { downloads: project.downloads, followers: project.followers, updated: project.updated };
		try {
			localStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
		} catch (error) {
			return data;
		}
		return data;
	}
	function showStats(element, info) {
		const parts = [];
		if (typeof info.downloads === "number") parts.push(new Intl.NumberFormat("en").format(info.downloads) + " downloads");
		if (info.updated) parts.push("Updated " + new Date(info.updated).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }));
		element.textContent = parts.join(" \u00b7 ");
	}
	function apply(root, info) {
		root.querySelectorAll("[data-live]").forEach(element => {
			const kind = element.dataset.live;
			if (kind === "version" && info.version) element.textContent = info.version;
			if (kind === "status" && info.status) element.textContent = info.status;
			if (kind === "mc-min" && info.mcMin) element.textContent = info.mcMin + "+";
			if (kind === "mc-range" && info.mcMin) element.textContent = info.mcMin === info.mcMax ? info.mcMin : info.mcMin + " - " + info.mcMax;
		});
		if (root.classList.contains("card")) syncStatusBadge(root, info.status);
	}
	function syncStatusBadge(card, status) {
		const title = card.querySelector("h3");
		if (!title || !status) return;
		let badge = title.querySelector(".badge.soon");
		if (status === "Release") {
			if (badge) badge.remove();
			return;
		}
		if (!badge) {
			badge = document.createElement("span");
			badge.className = "badge soon";
			title.append(" ", badge);
		}
		badge.textContent = status;
	}
	function updateCounts() {
		document.querySelectorAll("[data-count-of]").forEach(element => {
			const total = document.querySelectorAll(element.dataset.countOf).length;
			element.textContent = total + (total === 1 ? " project" : " projects");
		});
	}
	async function run() {
		updateCounts();
		const roots = Array.from(document.querySelectorAll("[data-project]"));
		roots.forEach(root => {
			const slug = slugOf(root.dataset.project);
			if (!slug) return;
			const button = root.querySelector("[data-modrinth]");
			if (button) {
				button.href = "https://modrinth.com/project/" + encodeURIComponent(slug);
				button.hidden = false;
			}
			const stats = root.querySelector("[data-stats]");
			if (stats) loadProject(slug).then(info => showStats(stats, info)).catch(() => {});
		});
		const slugs = new Map();
		roots.forEach(root => {
			const slug = slugOf(root.dataset.project);
			if (slug && !slugs.has(slug)) slugs.set(slug, load(slug).catch(() => null));
		});
		for (const root of roots) {
			const slug = slugOf(root.dataset.project);
			const loaded = slug ? await slugs.get(slug) : null;
			const info = loaded ? Object.assign({}, loaded, overrides[root.dataset.project] || {}) : null;
			if (info) apply(root, info);
		}
	}
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", run);
	} else {
		run();
	}
})();

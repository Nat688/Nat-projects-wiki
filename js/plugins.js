(() => {
	"use strict";
	const DEFAULT_IMAGE = "images/item/a-f/command_block.png";
	function escapeHtml(value) {
		return String(value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");
	}
	function buildCard(plugin) {
		const image = plugin.image || DEFAULT_IMAGE;
		const imageClass = !plugin.image || plugin.image.indexOf("images/item/") === 0 ? " class=\"pixel\"" : "";
		const badges = ["Plugin"].concat(plugin.platform ? [plugin.platform] : []);
		const versionBadge = plugin.version ? `<span class="badge" data-live="version">${escapeHtml(plugin.version)}</span>` : "";
		const soon = plugin.status && plugin.status.toLowerCase() !== "release" ? `<span class="badge soon">${escapeHtml(plugin.status)}</span>` : "";
		return `<article class="card" data-project="${escapeHtml(plugin.id)}">
			<img src="${escapeHtml(image)}"${imageClass} loading="lazy" decoding="async" alt="${escapeHtml(plugin.name)}">
			<div class="card-content">
				<h3>${escapeHtml(plugin.name)}${soon}</h3>
				<p>${escapeHtml(plugin.description || "")}</p>
				<div class="badges">${badges.map(label => `<span class="badge">${escapeHtml(label)}</span>`).join("")}${versionBadge}</div>
				<a class="card-button" href="plugins/${encodeURIComponent(plugin.id)}.html">View project</a>
			</div>
		</article>`;
	}
	function setup() {
		const list = document.getElementById("plugin-list");
		const empty = document.getElementById("plugin-empty");
		if (!list) return;
		const plugins = Array.isArray(window.PLUGINS) ? window.PLUGINS : [];
		list.innerHTML = plugins.map(buildCard).join("");
		list.hidden = plugins.length === 0;
		if (empty) empty.hidden = plugins.length !== 0;
	}
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", setup);
	} else {
		setup();
	}
})();

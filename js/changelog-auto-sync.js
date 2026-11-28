(() => {
	"use strict";
	const API_BASE = "https://api.modrinth.com/v2/project/";
	function escapeHtml(str) {
		return String(str)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");
	}
	function renderChangelog(raw) {
		const lines = raw.replace(/\r\n/g, "\n").split("\n");
		const htmlParts = [];
		const listStack = [];
		function closeDeeperThan(indent) {
			while (listStack.length && listStack[listStack.length - 1].indent > indent) {
				const level = listStack.pop();
				const ulHtml = `<ul>${level.items.join("")}</ul>`;
				const parent = listStack[listStack.length - 1];
				if (parent) {
					const lastIdx = parent.items.length - 1;
					parent.items[lastIdx] = parent.items[lastIdx].replace(/<\/li>$/, `${ulHtml}</li>`);
				} else {
					htmlParts.push(ulHtml);
				}
			}
		}
		function closeAllLists() {
			closeDeeperThan(-1);
		}
		let quoteLines = [];
		function flushQuote() {
			if (!quoteLines.length) return;
			const body = quoteLines.map(l => inline(l)).join("<br>");
			htmlParts.push(`<blockquote>${body}</blockquote>`);
			quoteLines = [];
		}
		function inline(text) {
			return escapeHtml(text)
				.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
				.replace(/__(.+?)__/g, "<b>$1</b>")
				.replace(/``(.+?)``/g, "<code>$1</code>")
				.replace(/`([^`]+?)`/g, "<code>$1</code>")
				.replace(/(?:^|[^*])\*([^*]+)\*(?!\*)/g, (m, p1) => m.replace(`*${p1}*`, `<i>${p1}</i>`));
		}
		lines.forEach(line => {
			const trimmed = line.trim();
			const quoteMatch = trimmed.match(/^>\s?(.*)$/);
			if (quoteMatch) {
				closeAllLists();
				quoteLines.push(quoteMatch[1]);
				return;
			}
			flushQuote();
			if (!trimmed) { closeAllLists(); return; }
			const heading = trimmed.match(/^#{1,6}\s+(.*)$/);
			if (heading) {
				closeAllLists();
				htmlParts.push(`<p><b>${inline(heading[1])}</b></p>`);
				return;
			}
			const bulletMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
			if (bulletMatch) {
				const indent = bulletMatch[1].replace(/\t/g, "    ").length;
				const content = bulletMatch[2];
				closeDeeperThan(indent);
				let top = listStack[listStack.length - 1];
				if (!top || top.indent < indent) {
					top = { indent, items: [] };
					listStack.push(top);
				}
				top.items.push(`<li>${inline(content)}</li>`);
				return;
			}
			closeAllLists();
			htmlParts.push(`<p>${inline(trimmed)}</p>`);
		});
		flushQuote();
		closeAllLists();
		return htmlParts.join("");
	}
	function existingVersionNumbers(list, projectId) {
		const known = new Set();
		list.querySelectorAll(`.changelog-entry[data-project="${projectId}"]`).forEach(entry => {
			if (entry.dataset.version) {
				known.add(entry.dataset.version);
				return;
			}
			const h3 = entry.querySelector("h3");
			if (h3) known.add(h3.textContent.trim().replace(/^v/i, ""));
		});
		return known;
	}
	function ensureFilterOption(source) {
		const select = document.getElementById("changelog-filter");
		if (!select) return;
		const groupLabel = source.group || "Datapacks";
		let projectGroup = null;
		select.querySelectorAll("optgroup").forEach(g => { if (g.label === groupLabel) projectGroup = g; });
		if (!projectGroup) {
			projectGroup = document.createElement("optgroup");
			projectGroup.label = groupLabel;
			select.appendChild(projectGroup);
		}
		if (projectGroup.querySelector(`option[value="${source.id}"]`)) return;
		const opt = document.createElement("option");
		opt.value = source.id;
		opt.textContent = source.badge;
		projectGroup.appendChild(opt);
	}
	function statusOf(version) {
		return ["release", "beta", "alpha"].includes(version.version_type) ? version.version_type : "release";
	}
	function displayVersion(versionNumber) {
		return String(versionNumber).replace(/\+.*$/, "");
	}
	function isBig(source, version) {
		const list = (window.CHANGELOG_BIG_VERSIONS && window.CHANGELOG_BIG_VERSIONS[source.id]) || [];
		return list.includes(version.version_number);
	}
	function buildEntry(source, version) {
		const article = document.createElement("article");
		article.className = "changelog-entry";
		article.dataset.project = source.id;
		article.dataset.status = statusOf(version);
		const big = isBig(source, version);
		article.dataset.big = big ? "true" : "false";
		article.dataset.version = version.version_number;
		const changelogText = (version.changelog || "").trim();
		article.innerHTML = `
			<div class="changelog-meta">
				<time class="changelog-date" datetime="${escapeHtml(version.date_published || "")}"></time>
				<span class="badge">${escapeHtml(source.badge)}</span>
				${big ? `<span class="tag-new">Big update</span>` : ""}
			</div>
			<h3>v${escapeHtml(displayVersion(version.version_number))}</h3>
			${changelogText ? renderChangelog(changelogText) : ""}
		`;
		return article;
	}
	async function syncSource(list, source) {
		let versions;
		try {
			const res = await fetch(`${API_BASE}${encodeURIComponent(source.slug)}/version`, { cache: "no-store" });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			versions = await res.json();
		} catch (err) {
			console.warn(`[changelog-auto-sync] failed for "${source.slug}":`, err);
			return 0;
		}
		if (!Array.isArray(versions) || versions.length === 0) return 0;
		const wanted = (source.loaders || ["datapack"]).map(l => String(l).toLowerCase());
		versions = versions.filter(v => Array.isArray(v.loaders) && v.loaders.some(l => wanted.includes(String(l).toLowerCase())));
		if (versions.length === 0) return 0;
		const known = existingVersionNumbers(list, source.id);
		let added = 0;
		versions.forEach(version => {
			if (!version || !version.version_number) return;
			if (known.has(version.version_number)) return;
			list.appendChild(buildEntry(source, version));
			known.add(version.version_number);
			added++;
		});
		if (added > 0) ensureFilterOption(source);
		return added;
	}
	async function run() {
		const list = document.getElementById("changelog-list");
		const sources = window.CHANGELOG_SOURCES || [];
		if (!list || sources.length === 0) return;
		const results = await Promise.all(sources.map(source => syncSource(list, source)));
		const totalAdded = results.reduce((a, b) => a + b, 0);
		if (totalAdded > 0 && window.ChangelogUI) {
			window.ChangelogUI.refresh();
		}
	}
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", run);
	} else {
		run();
	}
})();

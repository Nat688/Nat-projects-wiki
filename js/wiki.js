document.querySelectorAll(".copy-command").forEach(command => {
	command.addEventListener("click", async () => {
		const oldText = command.textContent;
		try {
			await navigator.clipboard.writeText(oldText);
		} catch (error) {
			return;
		}
		command.textContent = "Copied to clipboard";
		setTimeout(() => {
			command.textContent = oldText;
		}, 1200);
	});
});
(() => {
	"use strict";
	const page = document.querySelector("main.wiki-page");
	const sections = Array.from(document.querySelectorAll(".wiki-section[id]")).filter(section => section.querySelector("h2"));
	if (!page || sections.length < 3) return;
	const toc = document.createElement("aside");
	toc.className = "toc";
	toc.setAttribute("aria-label", "On this page");
	const title = document.createElement("p");
	title.className = "toc-title";
	title.textContent = "On this page";
	const list = document.createElement("ul");
	const links = new Map();
	sections.forEach(section => {
		const item = document.createElement("li");
		const link = document.createElement("a");
		link.href = "#" + section.id;
		link.textContent = section.querySelector("h2").textContent;
		item.appendChild(link);
		list.appendChild(item);
		links.set(section.id, link);
	});
	toc.append(title, list);
	page.appendChild(toc);
	const spy = new IntersectionObserver(entries => {
		entries.forEach(entry => {
			const link = links.get(entry.target.id);
			if (link) link.classList.toggle("active", entry.isIntersecting);
		});
	}, { rootMargin: "-20% 0px -65% 0px" });
	sections.forEach(section => spy.observe(section));
})();

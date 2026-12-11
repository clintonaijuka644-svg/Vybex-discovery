
/* =========================================
   VYBEX LEARNING HUB - PUBLIC RESOURCES
========================================= */

(() => {
    const SUPABASE_URL =
        "https://qmhhiggazbfekxspcogt.supabase.co";

    const SUPABASE_KEY =
        "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

    const db = window.vybexSupabase ||
        window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        );

    const categories = {
        "health-sciences": "Health Sciences",
        "technology": "Technology",
        "science": "Science",
        "business": "Business",
        "arts-creativity": "Arts & Creativity",
        "general-knowledge": "General Knowledge"
    };

    function escapeHTML(value) {
        return String(value || "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]
        );
    }

    function resourceCard(item) {
        const title = escapeHTML(item.title);
        const description = escapeHTML(item.description);
        const content = escapeHTML(item.content);
        const image = item.cover_image
            ? `<img src="${escapeHTML(item.cover_image)}"
                    alt="${title}"
                    loading="lazy">`
            : "";

        return `
            <article class="vh-resource-card">
                ${image}
                <div class="vh-resource-body">
                    <span class="vh-resource-type">
                        ${escapeHTML(item.content_type)}
                    </span>
                    <h3>${title}</h3>
                    <p>${description}</p>
                    ${content ? `
                        <details>
                            <summary>Read resource</summary>
                            <div class="vh-resource-content">
                                ${content.replace(/\n/g, "<br>")}
                            </div>
                        </details>
                    ` : ""}
                </div>
            </article>
        `;
    }

    function addStyles() {
        if (document.getElementById("vh-public-styles")) return;

        const style = document.createElement("style");
        style.id = "vh-public-styles";

        style.textContent = `
            .vh-resource-list {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(230px, 1fr));
                gap: 15px;
                margin-top: 18px;
            }

            .vh-resource-card {
                overflow: hidden;
                border: 1px solid #303d5d;
                border-radius: 16px;
                background: #11182b;
                color: #fff;
            }

            .vh-resource-card img {
                width: 100%;
                height: 170px;
                object-fit: cover;
                display: block;
            }

            .vh-resource-body {
                padding: 17px;
            }

            .vh-resource-type {
                color: #48dfff;
                font-size: 11px;
                text-transform: uppercase;
                font-weight: bold;
            }

            .vh-resource-body h3 {
                margin: 9px 0;
                font-size: 17px;
            }

            .vh-resource-body p,
            .vh-resource-content {
                color: #b9c6dc;
                font-size: 13px;
                line-height: 1.7;
            }

            .vh-resource-card details {
                margin-top: 13px;
                border-top: 1px solid #303d5d;
                padding-top: 12px;
            }

            .vh-resource-card summary {
                color: #48dfff;
                cursor: pointer;
                font-size: 13px;
                font-weight: bold;
            }

            .vh-resource-content {
                padding-top: 12px;
                overflow-wrap: anywhere;
            }

            .vh-resource-status {
                color: #aebbd3;
                font-size: 13px;
                padding: 15px 0;
            }
        `;

        document.head.appendChild(style);
    }

    async function loadResources(category, container) {
        container.innerHTML =
            '<p class="vh-resource-status">Loading learning resources...</p>';

        let query = db
            .from("learning_resources")
            .select("id,title,description,content,category,content_type,cover_image,published_at,created_at")
            .eq("status", "published")
            .order("published_at", { ascending: false });

        if (category) {
            query = query.eq("category", category);
        }

        const { data, error } = await query;

        if (error) {
            console.error("Learning Hub:", error);
            container.innerHTML =
                '<p class="vh-resource-status">Resources could not be loaded. Please try again later.</p>';
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML =
                '<p class="vh-resource-status">New learning resources will appear here soon.</p>';
            return;
        }

        container.innerHTML = data.map(resourceCard).join("");
    }

    function start() {
        addStyles();

        // Main VYBEX Learning Hub
        const mainLibrary = document.querySelector(
            "#page-learning .learning-resources"
        );

        if (mainLibrary) {
            const heading = mainLibrary.querySelector("h2");
            if (heading) heading.textContent = "Published Learning Resources";

            const oldContent = mainLibrary.querySelector(
                ".learning-empty-state"
            );
            if (oldContent) oldContent.remove();

            let list = document.getElementById(
                "vh-main-resource-list"
            );

            if (!list) {
                list = document.createElement("div");
                list.id = "vh-main-resource-list";
                list.className = "vh-resource-list";
                mainLibrary.appendChild(list);
            }

            loadResources(null, list);
        }

        // Standalone category pages
        const path = location.pathname.toLowerCase();

        let category = null;

        if (path.endsWith("/science.html")) {
            category = "science";
        } else if (path.endsWith("/technology.html")) {
            category = "technology";
        }

        if (category) {
            let section = document.getElementById(
                "vh-category-resources"
            );

            if (!section) {
                section = document.createElement("section");
                section.id = "vh-category-resources";
                section.innerHTML = `
                    <div class="section-heading">
                        <h2>Latest ${categories[category]} Resources</h2>
                        <p>Published learning content from VYBEX.</p>
                    </div>
                    <div class="vh-resource-list"
                         id="vh-category-resource-list"></div>
                `;

                const main = document.querySelector("main");
                if (main) main.appendChild(section);
            }

            const list = document.getElementById(
                "vh-category-resource-list"
            );

            if (list) loadResources(category, list);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();

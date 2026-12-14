
/* =========================================
   VYBEX GAMING UNIVERSE
   Dynamic Supabase Publishing System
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

    window.vybexSupabase = db;

    const content = document.getElementById("gaming-content");
    const tabs = document.querySelectorAll(".gaming-tab");

    if (!content || !tabs.length) return;

    const sections = {
        discover: {
            category: "gaming",
            title: "Discover Gaming 🎮",
            description: "Explore games, gaming culture, platforms and technology."
        },
        news: {
            category: "gaming-news",
            title: "Gaming News 📰",
            description: "Discover the latest gaming industry publications."
        },
        reviews: {
            category: "game-reviews",
            title: "Game Reviews ⭐",
            description: "Explore published game reviews and features."
        },
        guides: {
            category: "gaming-guides",
            title: "Gaming Guides 🕹️",
            description: "Learn through gaming tutorials and educational articles."
        },
        esports: {
            category: "esports",
            title: "Esports 🏆",
            description: "Explore competitive gaming and esports."
        }
    };

    let currentRequest = 0;

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function safeURL(value) {
        try {
            const url = new URL(value);
            return ["https:", "http:"].includes(url.protocol)
                ? url.href
                : "";
        } catch {
            return "";
        }
    }

    function renderArticle(value) {
        return String(value || "").split("\n").map(line => {
            const text = line.trim();

            if (!text) return "";

            const escaped = escapeHTML(text);

            if (text.startsWith("### ")) {
                return `<h3>${escapeHTML(text.slice(4))}</h3>`;
            }

            if (text.startsWith("## ") || text.startsWith("# ")) {
                return `<h2>${escapeHTML(text.replace(/^#+ /, ""))}</h2>`;
            }

            if (text.startsWith("> ")) {
                return `<blockquote>${escapeHTML(text.slice(2))}</blockquote>`;
            }

            if (text.startsWith("- ") || text.startsWith("* ")) {
                return `<p>• ${escapeHTML(text.slice(2))}</p>`;
            }

            return `<p>${escaped
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                .replace(/\*(.*?)\*/g, "<em>$1</em>")}</p>`;
        }).join("");
    }

    function addStyles() {
        if (document.getElementById("gaming-live-styles")) return;

        const style = document.createElement("style");

        style.id = "gaming-live-styles";

        style.textContent = `
            .gaming-resource-list {
                display:grid;
                grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
                gap:15px;
                margin-top:18px;
            }

            .gaming-resource-card {
                background:#101a2e;
                border:1px solid #263653;
                border-radius:16px;
                overflow:hidden;
            }

            .gaming-resource-card img {
                width:100%;
                max-height:190px;
                object-fit:cover;
                display:block;
            }

            .gaming-resource-body {
                padding:17px;
            }

            .gaming-resource-type {
                color:#00d9ff;
                font-size:11px;
                font-weight:bold;
                text-transform:uppercase;
            }

            .gaming-resource-body h3 {
                font-size:17px;
                color:white;
                margin:10px 0;
            }

            .gaming-resource-body p {
                color:#aebbd0;
                font-size:14px;
                line-height:1.7;
            }

            .gaming-resource-card details {
                border-top:1px solid #263653;
                margin-top:13px;
                padding-top:12px;
            }

            .gaming-resource-card summary {
                color:#00d9ff;
                cursor:pointer;
                font-weight:bold;
                font-size:13px;
            }

            .gaming-article-content {
                padding-top:12px;
                color:#d2dced;
                line-height:1.8;
                overflow-wrap:anywhere;
            }

            .gaming-article-content h2,
            .gaming-article-content h3 {
                color:white;
            }

            .gaming-article-content blockquote {
                border-left:3px solid #00c9d8;
                padding:10px 14px;
                background:#14243a;
                margin:14px 0;
            }

            .gaming-status {
                color:#aebbd0;
                padding:20px 5px;
                line-height:1.7;
            }
        `;

        document.head.appendChild(style);
    }

    function resourceCard(item) {
        const imageURL = safeURL(item.cover_image);

        const image = imageURL
            ? `<img src="${escapeHTML(imageURL)}"
                    alt="${escapeHTML(item.title)}"
                    loading="lazy">`
            : "";

        const article = item.content
            ? `<details>
                <summary>Read full article</summary>
                <div class="gaming-article-content">
                    ${renderArticle(item.content)}
                </div>
               </details>`
            : "";

        return `
            <article class="gaming-resource-card">
                ${image}

                <div class="gaming-resource-body">
                    <span class="gaming-resource-type">
                        ${escapeHTML(item.content_type || "Article")}
                    </span>

                    <h3>${escapeHTML(item.title)}</h3>

                    <p>${escapeHTML(item.description || "")}</p>

                    ${article}
                </div>
            </article>
        `;
    }

    async function renderSection(name) {
        const section = sections[name];

        if (!section) return;

        const request = ++currentRequest;

        tabs.forEach(tab => {
            const active = tab.dataset.gaming === name;

            tab.classList.toggle("active", active);

            tab.setAttribute(
                "aria-selected",
                String(active)
            );
        });

        content.innerHTML = `
            <div class="gaming-welcome">
                <h2>${section.title}</h2>
                <p>${section.description}</p>
            </div>

            <p class="gaming-status">
                Loading published content...
            </p>
        `;

        const { data, error } = await db
            .from("learning_resources")
            .select("id,title,description,content,category,content_type,cover_image,published_at,created_at")
            .eq("status", "published")
            .eq("category", section.category)
            .order("published_at", { ascending: false });

        if (request !== currentRequest) return;

        if (error) {
            console.error("VYBEX Gaming:", error);

            content.innerHTML = `
                <p class="gaming-status">
                    Unable to load gaming content.
                    Please try again later.
                </p>
            `;

            return;
        }

        if (!data || data.length === 0) {
            content.innerHTML = `
                <div class="gaming-welcome">
                    <h2>${section.title}</h2>
                    <p>${section.description}</p>
                </div>

                <p class="gaming-status">
                    No published content yet.
                    New articles will automatically appear
                    here when published through the VYBEX
                    Admin Dashboard.
                </p>
            `;

            return;
        }

        content.innerHTML = `
            <div class="gaming-welcome">
                <h2>${section.title}</h2>
                <p>${section.description}</p>
            </div>

            <div class="gaming-resource-list">
                ${data.map(resourceCard).join("")}
            </div>
        `;
    }

    addStyles();

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            renderSection(tab.dataset.gaming);
        });
    });

    renderSection("discover");

})();
       

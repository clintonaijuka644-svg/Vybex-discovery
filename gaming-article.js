/* =====================================
   VYBEX GAMING ARTICLE READER
===================================== */

(() => {
    const SUPABASE_URL =
        "https://qmhhiggazbfekxspcogt.supabase.co";

    const SUPABASE_KEY =
        "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

    const db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    const display = document.getElementById("article-display");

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
                ? url.href : "";
        } catch {
            return "";
        }
    }

    function formatContent(value) {
        return String(value || "").split("\n").map(line => {
            const text = line.trim();

            if (!text) return "";

            const safe = escapeHTML(text);

            if (text.startsWith("### ")) {
                return `<h3>${escapeHTML(text.slice(4))}</h3>`;
            }

            if (text.startsWith("## ")) {
                return `<h2>${escapeHTML(text.slice(3))}</h2>`;
            }

            if (text.startsWith("# ")) {
                return `<h2>${escapeHTML(text.slice(2))}</h2>`;
            }

            if (text.startsWith("> ")) {
                return `<blockquote>${escapeHTML(text.slice(2))}</blockquote>`;
            }

            if (/^[-*] /.test(text)) {
                return `<p>• ${escapeHTML(text.slice(2))}</p>`;
            }

            return `<p>${safe
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                .replace(/\*(.*?)\*/g, "<em>$1</em>")}</p>`;
        }).join("");
    }

    async function loadArticle() {
        const params = new URLSearchParams(window.location.search);
        const id = params.get("id");

        if (!id) {
            display.innerHTML =
                '<p class="loading">No article was selected.</p>';
            return;
        }

        const { data, error } = await db
            .from("learning_resources")
            .select("id,title,description,content,category,content_type,cover_image,published_at")
            .eq("id", id)
            .eq("status", "published")
            .single();

        if (error || !data) {
            display.innerHTML =
                '<p class="loading">Article unavailable. It may have been removed or unpublished.</p>';
            return;
        }

        const image = safeURL(data.cover_image);

// Calculate estimated reading time
const wordCount = (data.content || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const readingTime = Math.max(1, Math.ceil(wordCount / 200));

// Prepare article sharing
const articleLink = window.location.href;

document.title = `${data.title} | VYBEX Gaming`;
        display.innerHTML = `
            ${image ? `
                <img class="article-cover"
                     src="${escapeHTML(image)}"
                     alt="${escapeHTML(data.title)}">
            ` : ""}

            <span class="article-category">
                ${escapeHTML(data.category.replace(/-/g, " "))}
            </span>

            <h1>${escapeHTML(data.title)}</h1>

            <p class="article-description">
                ${escapeHTML(data.description || "")}
            </p>

            <div class="article-meta">
    Published: ${
        data.published_at
        ? new Date(data.published_at).toLocaleDateString()
        : "Recently"
    }
    · ⏱️ ${readingTime} min read
</div>

<div style="margin:20px 0">
    <button id="share-article"
        style="background:#087cf0;color:white;border:0;padding:12px 20px;border-radius:10px;font-weight:bold;cursor:pointer">
        ↗ Share Article
    </button>
    <span id="share-status"
        style="color:#00d9ff;font-size:13px;margin-left:10px"></span>
</div>

            <article class="article-content">
                ${formatContent(data.content)}
            </article>
                `;

        const shareButton = document.getElementById("share-article");
        const shareStatus = document.getElementById("share-status");

        shareButton.addEventListener("click", async () => {
            try {
                if (navigator.share) {
                    await navigator.share({
                        title: data.title,
                        text: data.description || "Read this article on VYBEX.",
                        url: articleLink
                    });
                } else {
                    await navigator.clipboard.writeText(articleLink);
                    shareStatus.textContent = "Link copied successfully!";
                }
            } catch (error) {
                if (error.name !== "AbortError") {
                    shareStatus.textContent = "Unable to share. Try copying the link.";
                }
            }
        });
                       }

    loadArticle();
})();

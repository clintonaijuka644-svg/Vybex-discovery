
/* =================================
   VYBEX GAMING UNIVERSE
================================= */

document.addEventListener("DOMContentLoaded", () => {
    const content = document.getElementById("gaming-content");
    const tabs = document.querySelectorAll(".gaming-tab");

    if (!content || !tabs.length) return;

    const sections = {
        discover: {
            title: "Discover Gaming 🎮",
            description: "Explore the exciting world of video games.",
            items: [
                ["Introduction to Video Games", "Learn what video games are, how they work and why people play them."],
                ["Gaming Genres", "Explore action, adventure, racing, sports, strategy and simulation games."],
                ["Gaming Platforms", "Discover mobile, PC and console gaming."],
                ["History of Video Games", "Explore how video games have evolved over the years."]
            ]
        },

        news: {
            title: "Gaming News 📰",
            description: "Stay informed about developments in the gaming industry.",
            items: [
                ["Industry Updates", "Discover important developments in gaming."],
                ["Upcoming Games", "Explore announcements and upcoming releases."],
                ["Gaming Events", "Learn about gaming events and competitions."]
            ]
        },

        reviews: {
            title: "Game Reviews ⭐",
            description: "Explore games through informative reviews.",
            items: [
                ["Mobile Game Reviews", "Discover mobile gaming experiences."],
                ["PC Game Reviews", "Explore games available on computers."],
                ["Console Game Reviews", "Discover console gaming experiences."]
            ]
        },

        guides: {
            title: "Gaming Guides 🕹️",
            description: "Learn more about games and gaming technology.",
            items: [
                ["Gaming for Beginners", "Understand basic gaming concepts."],
                ["How Games Are Developed", "Discover the process of creating video games."],
                ["Gaming Hardware", "Understand the technology used in gaming."]
            ]
        },

        esports: {
            title: "Esports 🏆",
            description: "Explore the world of competitive gaming.",
            items: [
                ["Introduction to Esports", "Understand competitive video gaming."],
                ["Esports Tournaments", "Learn how gaming competitions work."],
                ["Careers in Esports", "Discover opportunities in the esports industry."]
            ]
        }
    };

    function renderSection(name) {
        const section = sections[name];
        if (!section) return;

        tabs.forEach(tab => {
            const active = tab.dataset.gaming === name;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });

        content.innerHTML = `
            <div class="gaming-welcome">
                <h2>${section.title}</h2>
                <p>${section.description}</p>
            </div>

            <div class="gaming-topic-list">
                ${section.items.map(item => `
                    <article class="gaming-topic">
                        <h3>${item[0]}</h3>
                        <p>${item[1]}</p>
                        <span>COMING SOON</span>
                    </article>
                `).join("")}
            </div>
        `;
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            renderSection(tab.dataset.gaming);
        });
    });

    renderSection("discover");
});
          

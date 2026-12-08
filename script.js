
/* =================================
   VYBEX PAGE NAVIGATION SYSTEM
================================= */

document.addEventListener("DOMContentLoaded", () => {

    const navigationLinks = document.querySelectorAll(
        ".main-navigation .nav-link[data-page]"
    );

    const pages = document.querySelectorAll(
        ".page-view[data-view]"
    );

    function showPage(pageName) {

        const targetPage = Array.from(pages).find(
            page => page.dataset.view === pageName
        );

        if (!targetPage) {
            return;
        }

        // Show the selected page
        pages.forEach(page => {
            page.classList.toggle(
                "active",
                page === targetPage
            );
        });

        // Highlight the selected navigation link
        navigationLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.page === pageName
            );
        });

        // Return to the top of the page
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // Handle sidebar navigation
    navigationLinks.forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const pageName = link.dataset.page;

            showPage(pageName);

            history.pushState(
                { page: pageName },
                "",
                "#" + pageName
            );

        });

    });

    // Handle browser back and forward buttons
    window.addEventListener("popstate", () => {

        const pageName = location.hash.substring(1);

        showPage(pageName || "home");

    });

    // Open the correct page when the website loads
    const initialPage = location.hash.substring(1);

    showPage(initialPage || "home");

});


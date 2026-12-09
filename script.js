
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

/* EXPLORE CATEGORY SEARCH */

const exploreForm = document.getElementById("explore-search-form");
const exploreInput = document.getElementById("explore-search-input");
const exploreStatus = document.getElementById("explore-search-status");

if (exploreForm && exploreInput && exploreStatus) {

    const exploreCards = document.querySelectorAll(
        "#page-explore .explore-card"
    );

    function filterExploreCategories() {

        const query = exploreInput.value.trim().toLowerCase();
        let matches = 0;

        exploreCards.forEach(card => {

            const content = card.textContent.toLowerCase();
            const isMatch = content.includes(query);

            card.hidden = !isMatch;

            if (isMatch) matches++;

        });

        if (!query) {
            exploreStatus.textContent = "";
        } else if (matches === 0) {
            exploreStatus.textContent = "No matching categories found.";
        } else {
            exploreStatus.textContent =
                matches + " matching categories found.";
        }
    }

    exploreInput.addEventListener("input", filterExploreCategories);

    exploreForm.addEventListener("submit", event => {
        event.preventDefault();
        filterExploreCategories();
    });

}

/* VYBEX MUSIC GENRE FILTER */

const musicGenreButtons = document.querySelectorAll(
    ".music-genre-btn"
);

const musicGenreStatus = document.getElementById(
    "music-genre-status"
);

const musicCatalogueCards = document.querySelectorAll(
    ".music-catalogue-card"
);

if (musicGenreButtons.length && musicGenreStatus) {

    function filterMusicByGenre(genre) {

        let visibleTracks = 0;

        musicCatalogueCards.forEach(card => {

            const matches =
                genre === "all" || card.dataset.genre === genre;

            card.hidden = !matches;

            if (matches) visibleTracks++;

        });

        if (genre === "all") {
            musicGenreStatus.textContent =
                visibleTracks + " demo tracks in the music catalogue.";
        } else if (visibleTracks > 0) {
            const selectedButton = Array.from(musicGenreButtons)
                .find(button => button.dataset.genre === genre);

            musicGenreStatus.textContent =
                visibleTracks + " demo track(s) in " +
                selectedButton.textContent.trim() + ".";
        } else {
            musicGenreStatus.textContent =
                "No tracks in this genre yet. More music is coming soon.";
        }
    }

    musicGenreButtons.forEach(button => {

        button.addEventListener("click", () => {

            const genre = button.dataset.genre;

            musicGenreButtons.forEach(item => {
                item.classList.toggle("active", item === button);
            });

            filterMusicByGenre(genre);

        });

    });

    filterMusicByGenre("all");

}

   
/* VYBEX MUSIC TRACK SELECTION */

const playerTrackTitle = document.getElementById("player-track-title");
const playerArtistName = document.getElementById("player-artist-name");
const playerArtwork = document.querySelector(".player-artwork");
const playerAudioStatus = document.querySelector(".player-audio-status");

musicCatalogueCards.forEach(card => {

    card.addEventListener("click", () => {

        const title = card.dataset.trackTitle;
        const artist = card.dataset.trackArtist;
        const artwork = card.querySelector(".music-track-art");

        if (playerTrackTitle) {
            playerTrackTitle.textContent = title;
        }

        if (playerArtistName) {
            playerArtistName.textContent = artist;
        }

        if (playerArtwork && artwork) {
            playerArtwork.innerHTML = "";
            playerArtwork.appendChild(artwork.cloneNode(true));
        }

        if (playerAudioStatus) {
            playerAudioStatus.textContent = "AUDIO COMING SOON";
        }

    });

});
   

});

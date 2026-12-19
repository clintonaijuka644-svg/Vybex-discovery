/* VYBEX DISCOVERY SUPABASE CONNECTION */

const VYBEX_SUPABASE_URL =
    "https://qmhhiggazbfekxspcogt.supabase.co";

const VYBEX_SUPABASE_KEY =
    "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

const vybexSupabase = window.supabase.createClient(
    VYBEX_SUPABASE_URL,
    VYBEX_SUPABASE_KEY
);
window.vybexSupabase = vybexSupabase;

/* END SUPABASE CONNECTION */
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
// PROTECT AND ROUTE SUBSCRIPTION PAGE
if (pageName === "subscriptions" ||
    pageName.startsWith("subscriptions/")) {

    const selectedPackage = pageName.split("/")[1];

    if (!["plus", "premium", "elite"].includes(selectedPackage)) {
        alert(
            "VYBEX Subscription Access\n\n" +
            "Please choose a membership package first.\n\n" +
            "Select Plus, Premium or Elite to continue."
        );

        history.replaceState(
            { page: "membership-benefits" },
            "",
            "#membership-benefits"
        );

        pageName = "membership-benefits";

    } else {
        window.vybexSelectedPackage = selectedPackage;
        pageName = "subscriptions";
    }

}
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
        // SHOW ONLY THE SELECTED SUBSCRIPTION PACKAGE
if (pageName === "subscriptions") {
    document.querySelectorAll(
        "#page-subscriptions .subscription-package"
    ).forEach(packageSection => {

        packageSection.hidden =
            packageSection.dataset.package !==
            window.vybexSelectedPackage;

    });
}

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
    
// CONNECT HEADER SHORTCUT BUTTONS

const headerNotificationsButton =
    document.getElementById("notifications-button");

const headerProfileButton =
    document.getElementById("header-profile-button");

if (headerNotificationsButton) {
    headerNotificationsButton.addEventListener("click", () => {
        showPage("notifications");
        history.pushState(
            { page: "notifications" },
            "",
            "#notifications"
        );
    });
}

if (headerProfileButton) {
    headerProfileButton.addEventListener("click", () => {
        showPage("profile");
        history.pushState(
            { page: "profile" },
            "",
            "#profile"
        );
    });
}
const headerCreateButton = document.getElementById("create-button");

if (headerCreateButton) {
    headerCreateButton.addEventListener("click", () => {
        showPage("create");
        history.pushState(
            { page: "create" },
            "",
            "#create"
        );
    });
    }
// END HEADER SHORTCUT CONNECTIONS
    
    // HANDLE PACKAGE SUBSCRIPTION BUTTONS
document.querySelectorAll('a[href^="#subscriptions/"]').forEach(link => {

    link.addEventListener("click", event => {
        event.preventDefault();

        const route = link.getAttribute("href").substring(1);

        showPage(route);

        history.pushState(
            { page: route },
            "",
            "#" + route
        );
    });

});
    
/* VYBEX PLAN SELECTION AND TEST CHECKOUT */

let vybexCheckoutSelection = null;
    
/* COUNTRY AND CURRENCY PREFERENCE */

const vybexCurrencies = {
    UG: "UGX — Ugandan Shilling",
    US: "USD — US Dollar",
    GB: "GBP — British Pound",
    KE: "KES — Kenyan Shilling",
    TZ: "TZS — Tanzanian Shilling",
    RW: "RWF — Rwandan Franc",
    NG: "NGN — Nigerian Naira",
    GH: "GHS — Ghanaian Cedi",
    ZA: "ZAR — South African Rand",
    IN: "INR — Indian Rupee",
    CA: "CAD — Canadian Dollar",
    AU: "AUD — Australian Dollar",
    AE: "AED — UAE Dirham",
    OTHER: "Currency determined by payment provider"
};

const countrySelect = document.getElementById(
    "checkout-country-select"
);

const currencyNote = document.getElementById(
    "checkout-currency-note"
);

function detectVybexCountry() {
    const timezone = Intl.DateTimeFormat()
        .resolvedOptions().timeZone;

    if (timezone === "Africa/Kampala") return "UG";

    try {
        const region = new Intl.Locale(
            navigator.language
        ).region;

        if (region && vybexCurrencies[region]) {
            return region;
        }
    } catch (error) {
        // Use the default country below.
    }

    return "UG";
}

function updateVybexCurrency() {
    if (!countrySelect || !currencyNote) return;

    const country = countrySelect.value;

    currencyNote.textContent =
        "Currency preference: " + vybexCurrencies[country] +
        ". Final conversion depends on the payment provider.";
}

if (countrySelect) {
    countrySelect.value = detectVybexCountry();

    countrySelect.addEventListener("change", () => {
        updateVybexCurrency();
    });

    updateVybexCurrency();
}

/* END COUNTRY AND CURRENCY PREFERENCE */
    

document.querySelectorAll(".plan-select").forEach(button => {

    button.addEventListener("click", async () => {

        const packageName = button.dataset.package;
        const planName = button.dataset.plan;
        const duration = button.dataset.duration;
        const price = Number(button.dataset.price);
        // REQUEST SECURE TEST CHECKOUT
const { data: sessionData } =
    await vybexSupabase.auth.getSession();

const accessToken = sessionData.session?.access_token;

if (!accessToken) {
    alert("Please sign in before continuing.");
    return;
}

const { data: checkoutData, error: checkoutError } =
    await vybexSupabase.functions.invoke("create-payment", {
        body: {
            packageName,
            planName
        }
    });

if (checkoutError || !checkoutData?.success) {
    alert(
        checkoutData?.error ||
        checkoutError?.message ||
        "Could not validate your subscription."
    );
    return;
}

document.getElementById("payment-method-status").textContent =
    "Plan verified for test checkout. No payment has been processed.";

        vybexCheckoutSelection = {
            packageName,
            planName,
            duration,
            price
        };

        document.getElementById("checkout-package").textContent =
            "VYBEX " + packageName;

        document.getElementById("checkout-plan").textContent =
            planName + " Plan · " + duration;

        document.getElementById("checkout-price").textContent =
    "UGX " + price.toLocaleString("en-UG");

document.getElementById("checkout-reference-note").textContent =
    "Reference price in UGX. Your payment provider will determine any supported currency conversion.";

updateVybexCurrency();

        document.getElementById("checkout-back-link").href =
            "#subscriptions/" + packageName.toLowerCase();

        document.getElementById("payment-method-status").textContent =
            "Choose a payment method to preview the test checkout.";

        document.querySelectorAll(".payment-method").forEach(method => {
            method.classList.remove("selected");
        });

        showPage("payment-methods");

        history.pushState(
            { page: "payment-methods" },
            "",
            "#payment-methods"
        );

    });

});


/* PAYMENT METHOD PREVIEW — NO REAL TRANSACTIONS */

document.querySelectorAll(".payment-method").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".payment-method").forEach(method => {
            method.classList.remove("selected");
        });

        button.classList.add("selected");

        const methodName = button.dataset.paymentMethod;

        document.getElementById("payment-method-status").textContent =
            methodName +
            " selected for preview. Live payment processing is not connected yet.";

    });

});

/* END VYBEX PLAN SELECTION AND TEST CHECKOUT */
    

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

/* VYBEX MUSIC GENRE FILTER AND SEARCH */

const musicGenreButtons = document.querySelectorAll(".music-genre-btn");
const musicGenreStatus = document.getElementById("music-genre-status");
const musicCatalogueCards = document.querySelectorAll(".music-catalogue-card");
const musicSearchInput = document.getElementById("vybex-music-search");
const musicSearchStatus = document.getElementById("vybex-music-search-status");

let activeMusicGenre = "all";
let musicSearchQuery = "";

function filterVybexMusic() {
    let visibleTracks = 0;

    musicCatalogueCards.forEach(card => {
        const genre = (card.dataset.genre || "").toLowerCase();
        const title = (card.dataset.trackTitle || "").toLowerCase();
        const artist = (card.dataset.trackArtist || "").toLowerCase();

        const matchesGenre =
            activeMusicGenre === "all" || genre === activeMusicGenre;

        const matchesSearch =
            !musicSearchQuery ||
            title.includes(musicSearchQuery) ||
            artist.includes(musicSearchQuery) ||
            genre.includes(musicSearchQuery);

        const visible = matchesGenre && matchesSearch;
        card.hidden = !visible;

        if (visible) visibleTracks++;
    });

    if (musicGenreStatus) {
        if (visibleTracks === 0) {
            musicGenreStatus.textContent = "No matching tracks found.";
        } else {
            musicGenreStatus.textContent =
                visibleTracks + " track(s) found in the catalogue.";
        }
    }

    if (musicSearchStatus) {
        musicSearchStatus.textContent = musicSearchQuery
            ? visibleTracks + " search result(s) found."
            : "Search the VYBEX music catalogue.";
    }
}

musicGenreButtons.forEach(button => {
    button.addEventListener("click", () => {
        activeMusicGenre = button.dataset.genre || "all";

        musicGenreButtons.forEach(item => {
            item.classList.toggle("active", item === button);
        });

        filterVybexMusic();
    });
});

if (musicSearchInput) {
    musicSearchInput.addEventListener("input", () => {
        musicSearchQuery = musicSearchInput.value.trim().toLowerCase();
        filterVybexMusic();
    });
}

filterVybexMusic();


   

/* VYBEX MUSIC TRACK SELECTION */

const playerTrackTitle = document.getElementById("player-track-title");
const playerArtistName = document.getElementById("player-artist-name");
const playerArtwork = document.querySelector(".player-artwork");
const playerAudioStatus = document.querySelector(".player-audio-status");

const playerPlayButton = document.querySelector(".player-play-button");
const playerProgress = document.getElementById("player-progress");
const playerCurrentTime = document.getElementById("player-current-time");
const playerDuration = document.getElementById("player-duration");

// TEST AUDIO URL — replace this later with an original or licensed track URL.
const vybexAudio = new Audio(
    "https://loremfile.dev/mp3/sample.mp3"
);

vybexAudio.preload = "metadata";

function formatPlayerTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

/* LOAD SELECTED VYBEX MUSIC TRACK */

musicCatalogueCards.forEach(card => {
    card.addEventListener("click", () => {

        const trackTitle =
            card.dataset.trackTitle || "Untitled Track";

        const trackArtist =
            card.dataset.trackArtist || "Unknown Artist";

        if (playerTrackTitle) {
            playerTrackTitle.textContent = trackTitle;
        }

        if (playerArtistName) {
            playerArtistName.textContent = trackArtist;
        }

        const artwork = card.querySelector(".music-track-art");

        if (playerArtwork && artwork) {
            playerArtwork.innerHTML = "";
            playerArtwork.appendChild(artwork.cloneNode(true));
        }

        vybexAudio.pause();
        vybexAudio.currentTime = 0;
        vybexAudio.load();

        if (playerAudioStatus) {
            playerAudioStatus.textContent = "TEST AUDIO READY";
        }

        if (playerPlayButton) {
            playerPlayButton.disabled = false;
            playerPlayButton.textContent = "▶";
            playerPlayButton.setAttribute("aria-label", "Play music");
        }

        if (playerProgress) {
            playerProgress.disabled = false;
            playerProgress.value = 0;
        }

        if (playerCurrentTime) {
            playerCurrentTime.textContent = "0:00";
        }

        if (playerDuration) {
            playerDuration.textContent = "0:00";
        }

        const playerSection =
            document.querySelector(".music-player-section");

        if (playerSection) {
            playerSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});


// Play and pause.
if (playerPlayButton) {
    playerPlayButton.disabled = false;

    playerPlayButton.addEventListener("click", async () => {
        try {
            if (vybexAudio.paused) {
                await vybexAudio.play();
            } else {
                vybexAudio.pause();
            }
        } catch (error) {
            if (playerAudioStatus) {
                playerAudioStatus.textContent = "PLAYBACK UNAVAILABLE";
            }
        }
    });
}

// Update play button and status.
vybexAudio.addEventListener("play", () => {
    if (playerPlayButton) {
        playerPlayButton.textContent = "Ⅱ";
        playerPlayButton.setAttribute("aria-label", "Pause music");
    }

    if (playerAudioStatus) {
        playerAudioStatus.textContent = "NOW PLAYING";
    }
});

vybexAudio.addEventListener("pause", () => {
    if (playerPlayButton) {
        playerPlayButton.textContent = "▶";
        playerPlayButton.setAttribute("aria-label", "Play music");
    }

    if (playerAudioStatus && !vybexAudio.ended) {
        playerAudioStatus.textContent = "PAUSED";
    }
});

// Load duration.
vybexAudio.addEventListener("loadedmetadata", () => {
    if (playerDuration) {
        playerDuration.textContent = formatPlayerTime(vybexAudio.duration);
    }
});

// Update progress while playing.
vybexAudio.addEventListener("timeupdate", () => {
    if (playerCurrentTime) {
        playerCurrentTime.textContent = formatPlayerTime(vybexAudio.currentTime);
    }

    if (playerProgress && Number.isFinite(vybexAudio.duration)) {
        playerProgress.value =
            (vybexAudio.currentTime / vybexAudio.duration) * 100;
    }
});

// Allow seeking through the audio.
if (playerProgress) {
    playerProgress.disabled = false;

    playerProgress.addEventListener("input", () => {
        if (Number.isFinite(vybexAudio.duration)) {
            vybexAudio.currentTime =
                (Number(playerProgress.value) / 100) * vybexAudio.duration;
        }
    });
}

// Playback finished.
vybexAudio.addEventListener("ended", () => {
    if (playerPlayButton) {
        playerPlayButton.textContent = "▶";
    }

    if (playerAudioStatus) {
        playerAudioStatus.textContent = "PLAYBACK ENDED";
    }
});

// Audio loading or connection error.
vybexAudio.addEventListener("error", () => {
    if (!vybexUsingExternalMusic && playerAudioStatus) {
        playerAudioStatus.textContent = "AUDIO COULD NOT LOAD";
    }
});

/* MANUAL MUSIC TRACK URL + EXTERNAL MUSIC EMBEDS */
    let vybexUsingExternalMusic = false;

const manualTrackForm = document.getElementById("manual-track-form");

if (manualTrackForm) {
    const embedArea = document.createElement("div");
    embedArea.id = "external-music-embed";
    embedArea.style.display = "none";
    embedArea.style.marginTop = "16px";
    manualTrackForm.insertAdjacentElement("afterend", embedArea);

    manualTrackForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const title = document.getElementById("manual-track-title").value.trim();
        const artist = document.getElementById("manual-track-artist").value.trim();
        const enteredUrl = document.getElementById("manual-track-url").value.trim();

        try {
            const parsedUrl = new URL(enteredUrl);

            if (parsedUrl.protocol !== "https:") {
                throw new Error("Please use a secure HTTPS link.");
            }

            const isSongLink =
                parsedUrl.hostname === "song.link" ||
                parsedUrl.hostname === "www.song.link" ||
                parsedUrl.hostname === "album.link" ||
                parsedUrl.hostname === "www.album.link";

            vybexAudio.pause();
            embedArea.innerHTML = "";
            embedArea.style.display = "none";

            if (isSongLink) {
                vybexUsingExternalMusic = true;
                const embedFrame = document.createElement("iframe");

                embedFrame.src =
                    "https://embed.odesli.co/?url=" +
                    encodeURIComponent(parsedUrl.href) +
                    "&theme=dark";

                embedFrame.title = "External music player";
                embedFrame.width = "100%";
                embedFrame.height = "160";
                embedFrame.style.border = "0";
                embedFrame.style.borderRadius = "12px";
                embedFrame.loading = "lazy";
                embedFrame.allow = "autoplay; encrypted-media";

                embedArea.appendChild(embedFrame);
                embedArea.style.display = "block";

                if (playerAudioStatus) {
                    playerAudioStatus.textContent = "EXTERNAL MUSIC PLAYER";
                }

                if (playerTrackTitle) playerTrackTitle.textContent = title;
                if (playerArtistName) playerArtistName.textContent = artist;

                if (playerPlayButton) {
                    playerPlayButton.disabled = true;
                }

                if (playerProgress) {
                    playerProgress.disabled = true;
                    playerProgress.value = 0;
                }

            } else {
                vybexUsingExternalMusic = false;
                vybexAudio.src = parsedUrl.href;
                vybexAudio.load();

                if (playerTrackTitle) playerTrackTitle.textContent = title;
                if (playerArtistName) playerArtistName.textContent = artist;

                if (playerAudioStatus) {
                    playerAudioStatus.textContent = "DIRECT AUDIO READY";
                }

                if (playerPlayButton) {
                    playerPlayButton.disabled = false;
                    playerPlayButton.textContent = "▶";
                }

                if (playerProgress) {
                    playerProgress.disabled = false;
                    playerProgress.value = 0;
                }
            }

            if (playerCurrentTime) playerCurrentTime.textContent = "0:00";
            if (playerDuration) playerDuration.textContent = "0:00";

        } catch (error) {
            if (playerAudioStatus) {
                playerAudioStatus.textContent =
                    error.message || "INVALID MUSIC LINK";
            }
        }
    });
}

                          
    
   /* =================================
   VYBEX PROFILE EDITOR
================================= */

/* VYBEX PROFILE SECTION TABS */

function showProfileTab(tabName) {
    document.querySelectorAll("[data-profile-section]").forEach(section => {
        section.hidden = section.dataset.profileSection !== tabName;
    });

    document.querySelectorAll("[data-profile-tab]").forEach(button => {
        const active = button.dataset.profileTab === tabName;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
    });
}

document.querySelectorAll("[data-profile-tab]").forEach(button => {
    button.addEventListener("click", () => {
        showProfileTab(button.dataset.profileTab);
    });
});

showProfileTab("overview");

/* END VYBEX PROFILE SECTION TABS */
    
const profileEditButton = document.getElementById("profile-edit-button");
const profileEditPanel = document.getElementById("profile-edit-panel");
const profileEditForm = document.getElementById("profile-edit-form");
const profileCancelButton = document.getElementById("profile-cancel-button");

const profileName = document.getElementById("profile-display-name");
const profileUsername = document.getElementById("profile-username");
const profileBio = document.getElementById("profile-bio");
const profileAvatarLetter = document.getElementById("profile-avatar-letter");
const aboutText = document.querySelector("#page-profile .profile-about p");

const editName = document.getElementById("edit-profile-name");
const editUsername = document.getElementById("edit-profile-username");
const editBio = document.getElementById("edit-profile-bio");

const editLocation = document.getElementById("edit-profile-location");
const editInterests = document.getElementById("edit-profile-interests");

const profileLocation = document.getElementById("profile-location");
const profileInterests = document.getElementById("profile-interests");
   
const PROFILE_STORAGE_KEY = "vybexUserProfile";


const defaultProfile = {
    name: "Your Name",
    username: "yourusername",
    bio: "Welcome to your VYBEX profile.",
    location: "",
    interests: ""
};


let currentProfile = { ...defaultProfile };

try {
    const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);

    if (savedProfile) {
        currentProfile = {
            ...defaultProfile,
            ...JSON.parse(savedProfile)
        };
    }
} catch (error) {
    console.log("Profile storage unavailable.");
}

function displayProfile(profile) {

    profileName.textContent = profile.name;
    profileUsername.textContent = "@" + profile.username;
    profileBio.textContent = profile.bio || "No introduction added yet.";
   
profileLocation.textContent = profile.location || "Not added";
profileInterests.textContent = profile.interests || "Not added";
   

    profileAvatarLetter.textContent =
        profile.name.charAt(0).toUpperCase() || "V";

    if (aboutText) {
        aboutText.textContent = profile.bio || "No introduction added yet.";
    }
}

displayProfile(currentProfile);

if (profileEditButton && profileEditPanel && profileEditForm) {

    profileEditButton.addEventListener("click", () => {

        editName.value = currentProfile.name;
        editUsername.value = currentProfile.username;
        editBio.value = currentProfile.bio;
       
editLocation.value = currentProfile.location || "";
editInterests.value = currentProfile.interests || "";
       
        showProfileTab("account");
        profileEditPanel.hidden = false;

        profileEditPanel.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    });

    profileCancelButton.addEventListener("click", () => {
    showProfileTab("overview");
});

    profileEditForm.addEventListener("submit", async event => {

    event.preventDefault();

    const name = editName.value.trim();
    const username = editUsername.value
        .trim()
        .replace(/^@+/, "")
        .toLowerCase();

    const bio = editBio.value.trim();
    const location = editLocation.value.trim();
    const interests = editInterests.value.trim();

    if (!name || !username) {
        alert("Please enter your name and username.");
        return;
    }

    if (!/^[a-z0-9_.]+$/.test(username)) {
        alert("Username can only contain letters, numbers, dots and underscores.");
        return;
    }

    const { data: userData, error: userError } =
        await vybexSupabase.auth.getUser();

    if (userError || !userData.user) {
        alert("Please sign in before saving your profile.");
        return;
    }

    const saveButton = profileEditForm.querySelector(
        'button[type="submit"]'
    );

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {

        const { error } = await vybexSupabase
            .from("vybex_profiles")
            .upsert({
                id: userData.user.id,
                display_name: name,
                username: username,
                bio: bio,
                location: location,
                interests: interests,
                updated_at: new Date().toISOString()
            }, {
                onConflict: "id"
            });

        if (error) throw error;

        currentProfile = {
            name,
            username,
            bio,
            location,
            interests
        };

        displayProfile(currentProfile);

        localStorage.setItem(
            PROFILE_STORAGE_KEY,
            JSON.stringify(currentProfile)
        );

        showProfileTab("overview");

        alert("Your VYBEX profile has been saved!");

    } catch (error) {

        alert("Profile could not be saved: " + error.message);

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";

    }

});

}

/* VYBEX PROFILE PHOTO */

const profilePhotoButton = document.getElementById("profile-photo-button");
const profilePhotoInput = document.getElementById("profile-photo-input");
const profileAvatar = document.getElementById("profile-avatar");

const headerAvatar = document.getElementById("header-avatar");

function syncHeaderAvatar(photo) {
    if (!headerAvatar) return;

    if (photo) {
        headerAvatar.src = photo;
        headerAvatar.style.display = "block";
    } else {
        headerAvatar.removeAttribute("src");
        headerAvatar.style.display = "none";
    }
}
    
if (profilePhotoButton && profilePhotoInput && profileAvatar) {

    profilePhotoButton.addEventListener("click", () => {
        profilePhotoInput.click();
    });

    profilePhotoInput.addEventListener("change", () => {

        const file = profilePhotoInput.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            return;
        }

        const reader = new FileReader();

        reader.onload = event => {

            profileAvatar.innerHTML = "";

            const image = document.createElement("img");
            image.src = event.target.result;
            image.alt = "Profile photo";

            image.style.width = "100%";
            image.style.height = "100%";
            image.style.objectFit = "cover";
            image.style.borderRadius = "50%";

            profileAvatar.appendChild(image);
            syncHeaderAvatar(event.target.result);

            try {
                localStorage.setItem(
                    "vybexProfilePhoto",
                    event.target.result
                );
            } catch (error) {
                alert("Photo is too large to save on this device. Try a smaller image.");
            }
        };

        reader.readAsDataURL(file);

    });
}

/* VYBEX COVER PHOTO UPLOAD */

const profileCoverButton = document.getElementById("profile-cover-button");
const profileCoverInput = document.getElementById("profile-cover-input");
const profileCover = document.getElementById("profile-cover");

if (profileCoverButton && profileCoverInput && profileCover) {

    profileCoverButton.addEventListener("click", () => {
        profileCoverInput.click();
    });

    profileCoverInput.addEventListener("change", () => {

        const file = profileCoverInput.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            return;
        }

        const reader = new FileReader();

        reader.onload = event => {

            profileCover.style.backgroundImage =
                `url("${event.target.result}")`;

            profileCover.style.backgroundSize = "cover";
            profileCover.style.backgroundPosition = "center";

            try {
                localStorage.setItem(
                    "vybexCoverPhoto",
                    event.target.result
                );
            } catch (error) {
                alert("Cover photo is too large to save. Try a smaller image.");
            }
        };

        reader.readAsDataURL(file);

    });
}

/* END VYBEX COVER PHOTO UPLOAD */
   
/* RESTORE SAVED COVER PHOTO */

try {
    const savedCover = localStorage.getItem("vybexCoverPhoto");

    if (savedCover && profileCover) {
        profileCover.style.backgroundImage = `url("${savedCover}")`;
        profileCover.style.backgroundSize = "cover";
        profileCover.style.backgroundPosition = "center";
        
    }
} catch (error) {
    console.log("Saved cover photo unavailable.");
}

/* END RESTORE SAVED COVER PHOTO */
   
/* END VYBEX PROFILE PHOTO */
   
/* RESTORE SAVED PROFILE PHOTO */

try {
    const savedPhoto = localStorage.getItem("vybexProfilePhoto");

    if (savedPhoto && profileAvatar) {
        profileAvatar.innerHTML = "";

        const image = document.createElement("img");
        image.src = savedPhoto;
        image.alt = "Profile photo";
        image.style.width = "100%";
        image.style.height = "100%";
        image.style.objectFit = "cover";
        image.style.borderRadius = "50%";

        profileAvatar.appendChild(image);
        syncHeaderAvatar(savedPhoto);
    }
} catch (error) {
    console.log("Saved profile photo unavailable.");
}

/* END RESTORE SAVED PROFILE PHOTO */
   
/* END PROFILE EDITOR */
    
/* VYBEX SUPABASE AUTHENTICATION */

const authForm = document.getElementById("vybex-auth-form");
const authEmail = document.getElementById("vybex-auth-email");
const authPassword = document.getElementById("vybex-auth-password");
const authSubmit = document.getElementById("vybex-auth-submit");
const authToggle = document.getElementById("vybex-auth-toggle");
const authSignout = document.getElementById("vybex-signout");
    const profilePanelSignout = document.getElementById(
    "profile-panel-signout"
);
const authStatus = document.getElementById("vybex-auth-status");

let isSignInMode = false;

function updateAuthMessage(message) {
    if (authStatus) authStatus.textContent = message;
}
async function loadVybexProfile(userId) {

    const { data, error } = await vybexSupabase
        .from("vybex_profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

    if (error) {
        updateAuthMessage("Could not load your profile: " + error.message);
        return;
    }

    if (!data) {
        currentProfile = { ...defaultProfile };
        displayProfile(currentProfile);
        return;
    }

    currentProfile = {
        name: data.display_name || "Your Name",
        username: data.username || "yourusername",
        bio: data.bio || "",
        location: data.location || "",
        interests: data.interests || ""
    };

    displayProfile(currentProfile);

        }
function updateAuthInterface(session) {

    const signedIn = !!session;
    const profilePage = document.getElementById("page-profile");

    if (profilePage) {
        profilePage.classList.toggle("is-authenticated", signedIn);
    }

    if (authSubmit) authSubmit.hidden = signedIn;
    if (authToggle) authToggle.hidden = signedIn;
    if (authEmail) authEmail.disabled = signedIn;
    if (authPassword) authPassword.disabled = signedIn;
    if (authSignout) authSignout.hidden = !signedIn;
    if (profilePanelSignout) {
    profilePanelSignout.hidden = !signedIn;
    }
    

    updateAuthMessage(
        signedIn
            ? "Signed in successfully: " + session.user.email
            : "You are currently signed out."
    );

    if (signedIn) {
        loadVybexProfile(session.user.id);
    }
}

if (authForm) {

    authToggle.addEventListener("click", () => {
        isSignInMode = !isSignInMode;

        authSubmit.textContent = isSignInMode
            ? "Sign In"
            : "Create Account";

        authToggle.textContent = isSignInMode
            ? "New to VYBEX? Create an account"
            : "Already have an account? Sign in";

        updateAuthMessage("");
    });

    authForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = authEmail.value.trim();
        const password = authPassword.value;

        authSubmit.disabled = true;
        updateAuthMessage("Please wait...");

        try {
            let result;

            if (isSignInMode) {
                result = await vybexSupabase.auth.signInWithPassword({
                    email,
                    password
                });
            } else {
                result = await vybexSupabase.auth.signUp({
    email,
    password,
    options: {
        emailRedirectTo:
            "https://clintonaijuka644-svg.github.io/Vybex-discovery/"
    }
});
            }

            if (result.error) throw result.error;

            if (isSignInMode) {
                updateAuthInterface(result.data.session);
            } else if (result.data.session) {
                updateAuthInterface(result.data.session);
            } else {
                updateAuthMessage(
                    "Account created. Please check your email to confirm your account."
                );
            }

        } catch (error) {
            updateAuthMessage(
                error.message || "Authentication failed. Please try again."
            );
        } finally {
            authSubmit.disabled = false;
        }
    });

    authSignout.addEventListener("click", async () => {
        const { error } = await vybexSupabase.auth.signOut();

        if (error) {
            updateAuthMessage("Sign out failed. Please try again.");
            return;
        }

        updateAuthInterface(null);
    });

    vybexSupabase.auth.getSession().then(({ data, error }) => {
        if (error) {
            updateAuthMessage("Could not check your account session.");
            return;
        }

        updateAuthInterface(data.session);
    });
    profilePanelSignout.addEventListener("click", async () => {

    const { error } = await vybexSupabase.auth.signOut();

    if (error) {
        updateAuthMessage("Sign out failed: " + error.message);
        return;
    }

    updateAuthInterface(null);

});

}

/* END VYBEX SUPABASE AUTHENTICATION */
    
/* =====================================
   VYBEX AI STUDIO ENGINE CONNECTION
===================================== */


const aiStudioInput = document.getElementById("ai-idea-input");
const aiStudioMode = document.getElementById("ai-studio-mode");
const aiStudioProvider = document.getElementById("ai-studio-provider");
const aiStudioGenerate = document.getElementById("ai-studio-generate");
const aiStudioClear = document.getElementById("ai-studio-clear");
const aiStudioResult = document.getElementById("ai-result-area");
const aiStudioActions = document.getElementById("ai-result-actions");

let lastAIStudioPrompt = "";
let lastAIStudioOutput = "";
    const recentCreationsKey = "vybexAIRecentCreations";

function getRecentCreations() {
    try {
        return JSON.parse(localStorage.getItem(recentCreationsKey)) || [];
    } catch {
        return [];
    }
}

function saveRecentCreation(prompt, output, mode) {
    const creations = getRecentCreations();

    creations.unshift({
        prompt,
        output,
        mode,
        date: new Date().toLocaleString()
    });

    localStorage.setItem(
        recentCreationsKey,
        JSON.stringify(creations.slice(0, 10))
    );

    displayRecentCreations();
}

function displayRecentCreations() {
    const container = document.getElementById("recent-creations-list");
    if (!container) return;

    const creations = getRecentCreations();
    container.innerHTML = "";

    if (!creations.length) {
        container.textContent = "Your creative journey starts here.";
        return;
    }

    creations.forEach(item => {
        const card = document.createElement("div");
        const title = document.createElement("h3");
        const details = document.createElement("p");
        const output = document.createElement("p");

        title.textContent = item.prompt;
        details.textContent = item.mode + " • " + item.date;
        output.textContent = item.output;

        const openButton = document.createElement("button");
openButton.type = "button";
openButton.textContent = "Open Creation";

openButton.addEventListener("click", () => {
    const result = aiStudioResult.querySelector(".ai-result-placeholder");

    result.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Your Saved Creation";

    const savedOutput = document.createElement("p");
    savedOutput.textContent = item.output;
    savedOutput.style.whiteSpace = "pre-wrap";

    result.append(heading, savedOutput);

    lastAIStudioPrompt = item.prompt;
    lastAIStudioOutput = item.output;
    aiStudioActions.hidden = false;
});

const reuseButton = document.createElement("button");
reuseButton.type = "button";
reuseButton.textContent = "Reuse Prompt";

reuseButton.addEventListener("click", () => {
    aiStudioInput.value = item.prompt;
    aiStudioMode.value = item.mode;
    aiStudioInput.focus();
});

card.append(title, details, output, openButton, reuseButton);
        container.appendChild(card);
    });
}
displayRecentCreations();
async function runVybexAIStudio() {
    const prompt = aiStudioInput?.value.trim();
    const content = aiStudioResult.querySelector(".ai-result-placeholder");

    if (!prompt) {
        content.textContent = "Please describe what you want to create.";
        aiStudioInput?.focus();
        return;
    }

    aiStudioGenerate.disabled = true;
    aiStudioGenerate.textContent = "Generating...";
    content.textContent = "VYBEX AI Studio is processing your request...";

    try {
        const { data, error } = await vybexSupabase.functions.invoke(
            "vybex-ai-studio",
            {
                body: {
                    prompt,
                    mode: aiStudioMode.value,
                    provider: aiStudioProvider.value
                }
            }
        );

        if (error) throw error;
        if (!data || !data.success) {
            throw new Error(data?.error || "Generation failed.");
        }

        lastAIStudioPrompt = prompt;
        lastAIStudioOutput = data.output || "No output received.";

        content.innerHTML = "";

        const heading = document.createElement("h3");
        heading.textContent = "Your VYBEX Creation";

        const provider = document.createElement("p");
        provider.textContent = "Model: " + data.provider;

        const output = document.createElement("p");
        output.style.whiteSpace = "pre-wrap";
        output.textContent = lastAIStudioOutput;

        content.append(heading, provider, output);
        saveRecentCreation(prompt, lastAIStudioOutput, aiStudioMode.value);
        aiStudioActions.hidden = false;

        } catch (error) {
        console.error("VYBEX AI Studio:", error);

        let detail = error?.message || String(error);

        try {
            if (error?.context?.clone) {
                const responseBody = await error.context.clone().json();
                detail =
                    responseBody?.error ||
                    responseBody?.message ||
                    JSON.stringify(responseBody);
            }
        } catch (parseError) {
            console.log("Could not read detailed error response.");
        }

        content.textContent = "AI Studio Error: " + detail;
        aiStudioActions.hidden = true;

    } finally {
        aiStudioGenerate.disabled = false;
        aiStudioGenerate.textContent = "✧ Generate";
    }
}

aiStudioGenerate?.addEventListener("click", runVybexAIStudio);

aiStudioClear?.addEventListener("click", () => {
    aiStudioInput.value = "";
    lastAIStudioPrompt = "";
    lastAIStudioOutput = "";
    aiStudioResult.querySelector(".ai-result-placeholder").innerHTML =
        "<span>✦</span><h3>Your creative space</h3><p>Your AI-generated results will appear here.</p>";
    aiStudioActions.hidden = true;
});

document.getElementById("ai-copy-result")?.addEventListener("click", async () => {
    if (!lastAIStudioOutput) return;

    try {
        await navigator.clipboard.writeText(lastAIStudioOutput);
        document.getElementById("ai-copy-result").textContent = "Copied!";
    } catch {
        document.getElementById("ai-copy-result").textContent = "Copy unavailable";
    }
});

document.getElementById("ai-regenerate")?.addEventListener("click", () => {
    if (lastAIStudioPrompt) {
        aiStudioInput.value = lastAIStudioPrompt;
        runVybexAIStudio();
    }
});

document.querySelectorAll("[data-ai-mode]").forEach(button => {
    button.addEventListener("click", () => {
        aiStudioMode.value = button.dataset.aiMode;
        aiStudioInput.focus();
    });
});

/* END VYBEX AI STUDIO ENGINE CONNECTION */

    

});
/* =================================
   VYBEX GAMING CENTRE
================================= */

(function initVybexGaming() {
    const gamingContent = document.getElementById("gaming-content");
    const gamingTabs = document.querySelectorAll(".gaming-tab");

    if (!gamingContent || !gamingTabs.length) return;

    const gamingSections = {
        discover: {
            title: "Discover Gaming 🎮",
            description: "Explore the world of video games, gaming culture and new experiences.",
            items: [
                ["Gaming for Beginners", "Learn what gaming is and discover different types of games."],
                ["Popular Gaming Genres", "Explore action, adventure, sports, racing, strategy and simulation games."],
                ["The World of Gaming", "Discover how gaming connects people around the world."]
            ]
        },
        news: {
            title: "Gaming News 📰",
            description: "Stay informed about developments in the gaming world.",
            items: [
                ["Gaming Industry Updates", "Updates and developments from the global gaming industry."],
                ["New Game Releases", "Discover newly released and upcoming games."],
                ["Gaming Events", "Explore gaming events and competitions."]
            ]
        },
        reviews: {
            title: "Game Reviews ⭐",
            description: "Explore informative discussions about different games.",
            items: [
                ["Game Features", "Understand gameplay, graphics and game design."],
                ["Mobile Game Reviews", "Explore games designed for mobile devices."],
                ["PC and Console Games", "Discover gaming experiences across different platforms."]
            ]
        },
        guides: {
            title: "Gaming Guides 🕹️",
            description: "Build your gaming knowledge through helpful guides.",
            items: [
                ["Gaming Basics", "Understand gaming terms and concepts."],
                ["Game Development", "Discover how video games are created."],
                ["Gaming Technology", "Learn about the technology behind modern games."]
            ]
        },
        esports: {
            title: "Esports 🏆",
            description: "Discover competitive gaming and esports culture.",
            items: [
                ["Introduction to Esports", "Understand competitive video gaming."],
                ["Esports Competitions", "Learn about organised gaming tournaments."],
                ["Careers in Esports", "Explore careers in the competitive gaming industry."]
            ]
        }
    };

    function showGamingSection(section) {
        const data = gamingSections[section];
        if (!data) return;

        gamingTabs.forEach(tab => {
            const active = tab.dataset.gaming === section;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });

        gamingContent.innerHTML = `
            <div class="gaming-welcome">
                <h3>${data.title}</h3>
                <p>${data.description}</p>
            </div>
            <div class="gaming-topic-list">
                ${data.items.map(item => `
                    <article class="gaming-topic">
                        <h3>${item[0]}</h3>
                        <p>${item[1]}</p>
                        <span>Coming soon</span>
                    </article>
                `).join("")}
            </div>
        `;
    }

    gamingTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            showGamingSection(tab.dataset.gaming);
        });
    });

    showGamingSection("discover");
})();


/* =================================
   VYBEX PERSONAL PROFILE POSTS
================================= */

(function initVybexPosts() {
    const supabase = window.vybexSupabase;

    const form = document.getElementById("vybex-post-form");
    const textarea = document.getElementById("vybex-post-content");
    const counter = document.getElementById("vybex-post-counter");
    const fileInput = document.getElementById("vybex-media-file");
    const preview = document.getElementById("vybex-media-preview");
    const publishButton = document.getElementById("vybex-publish-button");
    const status = document.getElementById("vybex-post-status");
    const profilePosts = document.getElementById("vybex-profile-posts");

    if (!supabase || !form || !textarea || !profilePosts) return;
    
    // VYBEX FULL-SCREEN POST VIEWER
    const viewer = document.getElementById("vybex-post-viewer");
    const viewerMedia = document.getElementById("vybex-viewer-media");
    const viewerCaption = document.getElementById("vybex-viewer-caption");
    const viewerClose = document.getElementById("vybex-viewer-close");
    const viewerLike = document.getElementById("vybex-viewer-like");
    const viewerLikeCount = document.getElementById("vybex-viewer-like-count");
    const viewerReact = document.getElementById("vybex-viewer-react");
    const viewerReactions = document.getElementById("vybex-viewer-reactions");
    const viewerShare = document.getElementById("vybex-viewer-share");
    const viewerCommentList = document.getElementById("vybex-viewer-comment-list");
    const viewerCommentForm = document.getElementById("vybex-viewer-comment-form");
    const viewerCommentInput = document.getElementById("vybex-viewer-comment-input");
    const viewerStatus = document.getElementById("vybex-viewer-status");

    let activeViewerPost = null;

    async function refreshPostReactions(postId) {
        const { count, error } = await supabase
            .from("vybex_post_reactions")
            .select("*", { count: "exact", head: true })
            .eq("post_id", postId);

        if (error) {
            console.error("Reaction count error:", error);
            return;
        }

        viewerLikeCount.textContent = count || 0;
    }

    async function openPostViewer(post) {
        if (!viewer || !viewerMedia) return;

        activeViewerPost = post;
        viewerMedia.replaceChildren();

        if (post.mediaUrl && post.mediaType === "image") {
            const image = document.createElement("img");
            image.src = post.mediaUrl;
            image.alt = "VYBEX post image";
            viewerMedia.appendChild(image);

        } else if (post.mediaUrl && post.mediaType === "video") {
            const video = document.createElement("video");
            video.src = post.mediaUrl;
            video.controls = true;
            video.autoplay = true;
            video.playsInline = true;
            viewerMedia.appendChild(video);
        }

        viewerCaption.textContent = post.content || "";
        viewerStatus.textContent = "";

        viewer.hidden = false;
        document.body.style.overflow = "hidden";

        await loadComments(post.id, viewerCommentList);
        await refreshPostReactions(post.id);

        const { data: authData } = await supabase.auth.getUser();

        if (authData?.user) {
            const { data: reaction } = await supabase
                .from("vybex_post_reactions")
                .select("reaction")
                .eq("post_id", post.id)
                .eq("user_id", authData.user.id)
                .maybeSingle();

            viewerLike.classList.toggle(
                "active",
                reaction?.reaction === "like"
            );
        }
    }

    function closePostViewer() {
        if (!viewer) return;

        const video = viewerMedia.querySelector("video");
        if (video) {
            video.pause();
            video.removeAttribute("src");
            video.load();
        }

        viewer.hidden = true;
        viewerMedia.replaceChildren();
        document.body.style.overflow = "";
        activeViewerPost = null;
    }

    if (viewerClose) {
        viewerClose.addEventListener("click", closePostViewer);
    }

    if (viewerLike) {
        viewerLike.addEventListener("click", async () => {
            if (!activeViewerPost) return;

            const { data: authData } = await supabase.auth.getUser();
            const user = authData?.user;

            if (!user) {
                viewerStatus.textContent = "Please sign in to like posts.";
                return;
            }

            const { data: existing } = await supabase
                .from("vybex_post_reactions")
                .select("id, reaction")
                .eq("post_id", activeViewerPost.id)
                .eq("user_id", user.id)
                .maybeSingle();

            let result;

            if (existing?.reaction === "like") {
                result = await supabase
                    .from("vybex_post_reactions")
                    .delete()
                    .eq("id", existing.id);
            } else {
                result = await supabase
                    .from("vybex_post_reactions")
                    .upsert({
                        post_id: activeViewerPost.id,
                        user_id: user.id,
                        reaction: "like"
                    }, { onConflict: "post_id,user_id" });
            }

            if (result.error) {
                viewerStatus.textContent = "Unable to update like.";
                console.error(result.error);
                return;
            }

            viewerLike.classList.toggle(
                "active",
                existing?.reaction !== "like"
            );

            await refreshPostReactions(activeViewerPost.id);
        });
    }

    if (viewerReact && viewerReactions) {
        viewerReact.addEventListener("click", () => {
            viewerReactions.hidden = !viewerReactions.hidden;
        });

        viewerReactions.querySelectorAll("[data-reaction]").forEach(button => {
            button.addEventListener("click", async () => {
                if (!activeViewerPost) return;

                const { data: authData } = await supabase.auth.getUser();
                const user = authData?.user;

                if (!user) {
                    viewerStatus.textContent = "Please sign in to react.";
                    return;
                }

                const { error } = await supabase
                    .from("vybex_post_reactions")
                    .upsert({
                        post_id: activeViewerPost.id,
                        user_id: user.id,
                        reaction: button.dataset.reaction
                    }, { onConflict: "post_id,user_id" });

                if (error) {
                    viewerStatus.textContent = "Unable to save reaction.";
                    console.error(error);
                    return;
                }

                viewerReactions.hidden = true;
                await refreshPostReactions(activeViewerPost.id);
                viewerStatus.textContent = "Reaction saved!";
            });
        });
    }

    if (viewerCommentForm) {
        viewerCommentForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!activeViewerPost) return;

            const message = viewerCommentInput.value.trim();
            if (!message) return;

            const { data: authData } = await supabase.auth.getUser();
            const user = authData?.user;

            if (!user) {
                viewerStatus.textContent = "Please sign in to comment.";
                return;
            }

            const { error } = await supabase
                .from("vybex_post_comments")
                .insert({
                    post_id: activeViewerPost.id,
                    user_id: user.id,
                    content: message
                });

            if (error) {
                viewerStatus.textContent = "Unable to post comment.";
                console.error(error);
                return;
            }

            viewerCommentInput.value = "";
            viewerStatus.textContent = "Comment posted!";
            await loadComments(activeViewerPost.id, viewerCommentList);
        });
    }

    if (viewerShare) {
        viewerShare.addEventListener("click", async () => {
            if (!activeViewerPost) return;

            const shareData = {
                title: "VYBEX post",
                text: activeViewerPost.content || "Check out this VYBEX post!",
                url: window.location.href
            };

            try {
                if (navigator.share) {
                    await navigator.share(shareData);
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(shareData.url);
                    viewerStatus.textContent = "Link copied!";
                } else {
                    viewerStatus.textContent = "Sharing is unavailable here.";
                }
            } catch (error) {
                if (error.name !== "AbortError") {
                    viewerStatus.textContent = "Unable to share this post.";
                }
            }
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && viewer && !viewer.hidden) {
            closePostViewer();
        }
    });
    // END VYBEX FULL-SCREEN POST VIEWER
    

    textarea.addEventListener("input", () => {
        if (counter) {
            counter.textContent = `${textarea.value.length} / 2000`;
        }
    });

    async function loadComments(postId, commentList) {
        commentList.replaceChildren();

        const { data: comments, error } = await supabase
            .from("vybex_post_comments")
            .select("id, user_id, content, created_at")
            .eq("post_id", postId)
            .order("created_at", { ascending: true });

        if (error) {
            commentList.textContent = "Unable to load comments.";
            return;
        }

        if (!comments || comments.length === 0) {
            commentList.textContent = "No comments yet.";
            return;
        }

        const ids = [...new Set(comments.map(item => item.user_id))];

        const { data: profiles } = await supabase
            .from("vybex_profiles")
            .select("id, display_name, username")
            .in("id", ids);

        const names = new Map(
            (profiles || []).map(item => [item.id, item])
        );

        comments.forEach(item => {
            const profile = names.get(item.user_id);

            const comment = document.createElement("div");
            comment.className = "vybex-comment";

            const name = document.createElement("strong");
            name.textContent =
                profile?.display_name ||
                profile?.username ||
                "VYBEX Member";

            const message = document.createElement("p");
            message.textContent = item.content;

            comment.append(name, message);
            commentList.appendChild(comment);
        });
    }

    
async function loadMyPosts() {
    profilePosts.replaceChildren();
    profilePosts.classList.add("vybex-post-gallery");

    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    if (!user) return;

    const { data: posts, error } = await supabase
        .from("vybex_posts")
        .select("id, user_id, content, media_path, media_type, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("VYBEX posts loading error:", error);
        return;
    }

    if (!posts || posts.length === 0) {
        profilePosts.textContent = "";
        return;
    }

    for (const post of posts) {
        const article = document.createElement("article");
        article.className = "vybex-gallery-item";

        let mediaUrl = null;

        if (post.media_path) {
            const { data, error: signedError } = await supabase.storage
                .from("vybex-media")
                .createSignedUrl(post.media_path, 3600);

            if (!signedError) mediaUrl = data?.signedUrl;
        }

        const card = document.createElement("button");
        card.type = "button";
        card.className = "vybex-post-card";

        if (mediaUrl && post.media_type === "image") {
            const image = document.createElement("img");
            image.src = mediaUrl;
            image.alt = "VYBEX photo post";
            image.loading = "lazy";
            card.appendChild(image);

        } else if (mediaUrl && post.media_type === "video") {
            const video = document.createElement("video");
            video.src = mediaUrl;
            video.preload = "metadata";
            video.muted = true;
            video.playsInline = true;
            card.appendChild(video);

            const playIcon = document.createElement("span");
            playIcon.className = "vybex-video-play-icon";
            playIcon.textContent = "▶";
            card.appendChild(playIcon);

        } else {
            const placeholder = document.createElement("span");
            placeholder.className = "vybex-text-post-icon";
            placeholder.textContent = "✦";
            card.appendChild(placeholder);
        }

        card.setAttribute("aria-label", "Open post");

        const details = document.createElement("div");
        details.className = "vybex-post-details";
        details.hidden = true;

        const date = document.createElement("time");
        date.dateTime = post.created_at;
        date.textContent = new Date(post.created_at).toLocaleString();

        details.appendChild(date);

        if (post.content) {
            const caption = document.createElement("p");
            caption.textContent = post.content;
            details.appendChild(caption);
        }

        if (mediaUrl && post.media_type === "video") {
            const fullVideo = document.createElement("video");
            fullVideo.src = mediaUrl;
            fullVideo.controls = true;
            fullVideo.preload = "metadata";
            fullVideo.playsInline = true;
            fullVideo.className = "vybex-post-detail-video";
            details.appendChild(fullVideo);
        }

        const commentSection = document.createElement("div");
        commentSection.className = "vybex-comment-section";

        const heading = document.createElement("h4");
        heading.textContent = "Comments";

        const commentList = document.createElement("div");
        commentList.className = "vybex-comment-list";

        const commentForm = document.createElement("form");
        commentForm.className = "vybex-comment-form";

        const commentInput = document.createElement("textarea");
        commentInput.placeholder = "Write a comment...";
        commentInput.maxLength = 1000;
        commentInput.required = true;

        const commentButton = document.createElement("button");
        commentButton.type = "submit";
        commentButton.textContent = "Comment";

        const commentStatus = document.createElement("p");
        commentStatus.className = "vybex-comment-status";

        commentForm.append(commentInput, commentButton);
        commentSection.append(
            heading,
            commentList,
            commentForm,
            commentStatus
        );

        details.appendChild(commentSection);

        card.addEventListener("click", () => {
            details.hidden = !details.hidden;

            if (!details.hidden) {
                loadComments(post.id, commentList);
            }
        });

        commentForm.addEventListener("submit", async event => {
            event.preventDefault();

            const message = commentInput.value.trim();
            if (!message) return;

            commentButton.disabled = true;

            try {
                const { data: currentUser } = await supabase.auth.getUser();

                if (!currentUser?.user) {
                    commentStatus.textContent = "Please sign in to comment.";
                    return;
                }

                const { error } = await supabase
                    .from("vybex_post_comments")
                    .insert({
                        post_id: post.id,
                        user_id: currentUser.user.id,
                        content: message
                    });

                if (error) throw error;

                commentInput.value = "";
                commentStatus.textContent = "Comment added!";
                await loadComments(post.id, commentList);

            } catch (error) {
                console.error("Comment error:", error);
                commentStatus.textContent = "Unable to add comment.";
            } finally {
                commentButton.disabled = false;
            }
        });

        article.append(card, details);
        profilePosts.appendChild(article);
    }
            }
        
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const content = textarea.value.trim();
        const file = fileInput?.files?.[0] || null;

        if (!content && !file) {
            status.textContent = "Write a caption or choose a photo or video.";
            return;
        }

        if (content.length > 2000) {
            status.textContent = "Your caption is too long.";
            return;
        }

        if (file) {
            if (!file.type.startsWith("image/") &&
                !file.type.startsWith("video/")) {
                status.textContent = "Please choose a valid image or video.";
                return;
            }

            if (file.size > 50 * 1024 * 1024) {
                status.textContent = "The selected file is larger than 50 MB.";
                return;
            }
        }

        publishButton.disabled = true;
        publishButton.textContent = "Publishing...";
        status.textContent = "";

        let uploadedPath = null;

        try {
            const { data: authData, error: authError } =
                await supabase.auth.getUser();

            if (authError || !authData?.user) {
                throw new Error("Please sign in before publishing.");
            }

            const user = authData.user;

            let mediaType = null;

            if (file) {
                mediaType = file.type.startsWith("image/")
                    ? "image"
                    : "video";

                const extension = file.name.split(".").pop()
                    .toLowerCase().replace(/[^a-z0-9]/g, "");

                const safeExtension = extension || (
                    mediaType === "image" ? "jpg" : "mp4"
                );

                uploadedPath =
                    `${user.id}/${Date.now()}_${crypto.randomUUID()}.${safeExtension}`;

                const { error: uploadError } = await supabase.storage
                    .from("vybex-media")
                    .upload(uploadedPath, file, {
                        cacheControl: "3600",
                        upsert: false,
                        contentType: file.type
                    });

                if (uploadError) throw uploadError;
            }

            const { error: postError } = await supabase
                .from("vybex_posts")
                .insert({
                    user_id: user.id,
                    content: content || null,
                    media_path: uploadedPath,
                    media_type: mediaType
                });

            if (postError) throw postError;

            textarea.value = "";

            if (counter) counter.textContent = "0 / 2000";

            if (fileInput) {
                fileInput.value = "";
                fileInput.dispatchEvent(new Event("change"));
            }

            status.textContent = "Your post has been published!";
            await loadMyPosts();

        } catch (error) {
            console.error("VYBEX publishing error:", error);

            if (uploadedPath) {
                await supabase.storage
                    .from("vybex-media")
                    .remove([uploadedPath]);
            }

            status.textContent =
                error?.message || "Publishing failed. Please try again.";

        } finally {
            publishButton.disabled = false;
            publishButton.textContent = "Publish post";
        }
    });

    document.querySelectorAll('[data-page="profile"]').forEach(link => {
        link.addEventListener("click", loadMyPosts);
    });

    supabase.auth.onAuthStateChange(() => {
        loadMyPosts();
    });

    loadMyPosts();
})();

/* END VYBEX PERSONAL PROFILE POSTS */

/* VYBEX MEDIA FILE PREVIEW */

(function initVybexMediaPreview() {
    const fileInput = document.getElementById("vybex-media-file");
    const preview = document.getElementById("vybex-media-preview");

    if (!fileInput || !preview) return;

    let previewUrl = null;

    fileInput.addEventListener("change", () => {
        preview.replaceChildren();

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        const file = fileInput.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/") &&
            !file.type.startsWith("video/")) {
            preview.textContent = "Please choose an image or video.";
            fileInput.value = "";
            return;
        }

        previewUrl = URL.createObjectURL(file);

        let media;

        if (file.type.startsWith("image/")) {
            media = document.createElement("img");
            media.alt = "Selected image preview";
        } else {
            media = document.createElement("video");
            media.controls = true;
            media.muted = true;
        }

        media.src = previewUrl;
        preview.appendChild(media);
    });
})();

/* END VYBEX MEDIA FILE PREVIEW */



/* =================================
   VYBEX CONNECTIONS
================================= */

(() => {
    "use strict";

    const supabase = window.vybexSupabase;

    const discoverArea = document.querySelector(
        "#connections-discover .connection-people-grid"
    );

    const requestsArea = document.querySelector(
        "#connections-requests"
    );

    const tabs = document.querySelectorAll(
        "#page-connections .connection-tab"
    );

    if (!supabase || !discoverArea || !requestsArea) {
        console.error("VYBEX Connections could not initialize.");
        return;
    }

    let currentUser = null;
    let profiles = [];

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    function statusMessage(message) {
        let element = document.getElementById(
            "vybex-connections-status"
        );

        if (!element) {
            element = document.createElement("p");
            element.id = "vybex-connections-status";
            element.className = "connections-status";

            document.querySelector(
                "#page-connections .page-heading"
            )?.appendChild(element);
        }

        element.textContent = message;
    }

    function emptyState(title, description) {
        return `
            <div class="connection-empty-state">
                <span>◎</span>
                <h3>${escapeHTML(title)}</h3>
                <p>${escapeHTML(description)}</p>
            </div>`;
    }

    function switchTab(name) {
        tabs.forEach(tab => {
            const active = tab.dataset.tab === name;
            tab.classList.toggle("active", active);
        });

        document.querySelectorAll(
            "#page-connections .connections-content"
        ).forEach(section => {
            section.hidden =
                section.id !== "connections-" + name;
        });

        if (name === "discover") loadDiscover();
        if (name === "requests") loadRequests();
    }

    async function getConnections() {
        const { data, error } = await supabase
            .from("vybex_connections")
            .select("id, requester_id, recipient_id, status")
            .or(
                `requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`
            );

        if (error) throw error;

        return data || [];
    }

    async function loadDiscover() {
        if (!currentUser) {
            discoverArea.innerHTML = emptyState(
                "Sign in to discover people",
                "Create or sign in to your VYBEX account to connect."
            );
            return;
        }

        discoverArea.innerHTML = emptyState(
            "Finding people...",
            "Loading VYBEX community profiles."
        );

        try {
            const [profileResult, connections] = await Promise.all([
                supabase
                    .from("vybex_profiles")
                    .select("id, display_name, username, bio, country, interests, avatar_url")
                    .neq("id", currentUser.id),

                getConnections()
            ]);

            if (profileResult.error) throw profileResult.error;

            const unavailable = new Set();

            connections.forEach(connection => {
                if (
                    connection.status === "pending" ||
                    connection.status === "accepted"
                ) {
                    unavailable.add(
                        connection.requester_id === currentUser.id
                            ? connection.recipient_id
                            : connection.requester_id
                    );
                }
            });

            profiles = (profileResult.data || []).filter(
                profile => !unavailable.has(profile.id)
            );

            if (!profiles.length) {
                discoverArea.innerHTML = emptyState(
                    "Your community is growing",
                    "There are no new profiles to discover right now."
                );
                return;
            }

            discoverArea.innerHTML = profiles.map(profile => `
                <article class="connection-person-card">
                    <div class="connection-person-avatar">
    ${profile.avatar_url && /^https?:\/\//i.test(profile.avatar_url)
        ? `<img src="${escapeHTML(profile.avatar_url)}" alt="Profile photo">`
        : "◎"}
</div>
                    <h3>${escapeHTML(
                        profile.display_name ||
                        profile.username ||
                        "VYBEX Member"
                    )}</h3>
                    <p class="connection-person-username">
                        ${profile.username
                            ? "@" + escapeHTML(profile.username)
                            : "VYBEX member"}
                    </p>
                    <p>${escapeHTML(profile.bio || "Discovering the world on VYBEX.")}</p>
                    <p class="connection-person-location">
                        ${escapeHTML(profile.country || "")}
                    </p>
                    ${profile.interests
    ? `<p class="connection-person-interests">
        Interests: ${escapeHTML(
            Array.isArray(profile.interests)
                ? profile.interests.join(", ")
                : profile.interests
        )}
    </p>`
    : ""}
                    <button
                        type="button"
                        class="connection-action-button"
                        data-connect="${escapeHTML(profile.id)}"
                    >
                        Connect
                    </button>
                </article>
            `).join("");

        } catch (error) {
            discoverArea.innerHTML = emptyState(
                "Could not load profiles",
                error.message
            );
        }
    }

    async function sendRequest(targetId, button) {
        if (!currentUser) {
            statusMessage("Please sign in first.");
            return;
        }

        button.disabled = true;
        button.textContent = "Sending...";

        const { error } = await supabase
            .from("vybex_connections")
            .insert({
                requester_id: currentUser.id,
                recipient_id: targetId,
                status: "pending"
            });

        if (error) {
            statusMessage(
                "Could not send request: " + error.message
            );
            button.disabled = false;
            button.textContent = "Connect";
            return;
        }

        statusMessage("Connection request sent.");
        await loadDiscover();
    }

    async function loadRequests() {
        if (!currentUser) {
            requestsArea.innerHTML = emptyState(
                "Sign in to view requests",
                "Your connection requests will appear here."
            );
            return;
        }

        requestsArea.innerHTML = `
            <h2>Friendship Requests</h2>
            ${emptyState("Loading requests...", "Please wait.")}
        `;

        try {
            const { data, error } = await supabase
                .from("vybex_connections")
                .select("id, requester_id, recipient_id, status")
                .eq("recipient_id", currentUser.id)
                .eq("status", "pending");

            if (error) throw error;

            const incoming = data || [];

            const { data: outgoing, error: outgoingError } =
                await supabase
                    .from("vybex_connections")
                    .select("id, requester_id, recipient_id, status")
                    .eq("requester_id", currentUser.id)
                    .eq("status", "pending");

            if (outgoingError) throw outgoingError;

            if (!incoming.length && !(outgoing || []).length) {
                requestsArea.innerHTML = `
                    <h2>Friendship Requests</h2>
                    ${emptyState(
                        "No requests yet",
                        "New connection requests will appear here."
                    )}`;
                return;
            }

            const ids = incoming.map(item => item.requester_id);

            let profileMap = {};

            if (ids.length) {
                const { data: people, error: peopleError } =
                    await supabase
                        .from("vybex_profiles")
                        .select("id, display_name, username")
                        .in("id", ids);

                if (peopleError) throw peopleError;

                profileMap = Object.fromEntries(
                    (people || []).map(person => [person.id, person])
                );
            }

            requestsArea.innerHTML = `
                <h2>Friendship Requests</h2>
                <div class="connection-requests-list">
                    ${incoming.map(item => {
                        const person = profileMap[item.requester_id] || {};
                        return `
                            <article class="connection-request-card">
                                <div>
                                    <h3>${escapeHTML(
                                        person.display_name ||
                                        person.username ||
                                        "VYBEX Member"
                                    )}</h3>
                                    <p>${person.username
                                        ? "@" + escapeHTML(person.username)
                                        : "Connection request"}</p>
                                </div>
                                <div class="connection-request-actions">
                                    <button
                                        type="button"
                                        data-accept="${escapeHTML(item.id)}"
                                    >Accept</button>
                                    <button
                                        type="button"
                                        data-reject="${escapeHTML(item.id)}"
                                    >Decline</button>
                                </div>
                            </article>`;
                    }).join("")}
                </div>
                <h3 class="connection-outgoing-heading">
                    Sent requests
                </h3>
                <p>${(outgoing || []).length} pending request(s).</p>
            `;

        } catch (error) {
            requestsArea.innerHTML = emptyState(
                "Could not load requests",
                error.message
            );
        }
    }

    async function respondToRequest(id, status, button) {
        button.disabled = true;

        const { error } = await supabase
            .from("vybex_connections")
            .update({ status })
            .eq("id", id)
            .eq("recipient_id", currentUser.id)
            .eq("status", "pending");

        if (error) {
            statusMessage(
                "Could not update request: " + error.message
            );
            button.disabled = false;
            return;
        }

        statusMessage(
            status === "accepted"
                ? "Connection accepted."
                : "Request declined."
        );

        await loadRequests();
    }

    discoverArea.addEventListener("click", event => {
        const button = event.target.closest("[data-connect]");
        if (!button) return;

        sendRequest(button.dataset.connect, button);
    });

    requestsArea.addEventListener("click", event => {
        const accept = event.target.closest("[data-accept]");
        const reject = event.target.closest("[data-reject]");

        if (accept) {
            respondToRequest(
                accept.dataset.accept,
                "accepted",
                accept
            );
        }

        if (reject) {
            respondToRequest(
                reject.dataset.reject,
                "rejected",
                reject
            );
        }
    });

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            switchTab(tab.dataset.tab);
        });
    });

    async function initialize() {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
            statusMessage("Could not check your sign-in status.");
            return;
        }

        currentUser = data.session?.user || null;
        loadDiscover();
    }

    supabase.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;
        loadDiscover();
    });

    initialize();

})();
 

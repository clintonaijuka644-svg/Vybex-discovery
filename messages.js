
/* =================================
   VYBEX PRIVATE MESSAGING
================================= */

(() => {
    "use strict";

    const supabase = window.vybexSupabase;
    const list = document.getElementById("messages-list");
    const chatArea = document.querySelector(
        "#page-messages .messages-chat-area"
    );
    const search = document.getElementById("message-search");
    const newButton = document.querySelector(
        "#page-messages .messages-sidebar-header button"
    );

    if (!supabase || !list || !chatArea) {
        console.error("VYBEX Messages could not initialize.");
        return;
    }

    let currentUser = null;
    let conversations = [];
    let activeConversation = null;
    let realtimeChannel = null;
   let typingTimer = null;
   let dailyResetTimer = null;

function startDailyResetCountdown(dayEnd) {
    if (dailyResetTimer) {
        clearInterval(dailyResetTimer);
    }

    const updateTimer = () => {
        const target = document.getElementById(
            "vybex-reset-countdown"
        );

        if (!target) {
            clearInterval(dailyResetTimer);
            dailyResetTimer = null;
            return;
        }

        const remaining = Math.max(
            0,
            Math.floor((dayEnd.getTime() - Date.now()) / 1000)
        );

        const hours = String(Math.floor(remaining / 3600)).padStart(2, "0");
        const minutes = String(Math.floor((remaining % 3600) / 60)).padStart(2, "0");
        const seconds = String(remaining % 60).padStart(2, "0");

        target.textContent = `${hours}:${minutes}:${seconds}`;

        if (remaining === 0) {
            clearInterval(dailyResetTimer);
            dailyResetTimer = null;
            refreshDailyAllowance();
        }
    };

    updateTimer();
    dailyResetTimer = setInterval(updateTimer, 1000);
}

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    function showStatus(message) {
        let element = document.getElementById(
            "vybex-message-status"
        );

        if (!element) {
            element = document.createElement("p");
            element.id = "vybex-message-status";
            element.className = "messages-status";

            document.querySelector(
                "#page-messages .page-heading"
            )?.appendChild(element);
        }

        element.textContent = message;
    }

    function otherUserId(conversation) {
        return conversation.user_one === currentUser.id
            ? conversation.user_two
            : conversation.user_one;
    }

    async function getProfiles(ids) {
        if (!ids.length) return {};

        const { data, error } = await supabase
            .from("vybex_profiles")
            .select("id, display_name, username")
            .in("id", ids);

        if (error) throw error;

        return Object.fromEntries(
            (data || []).map(profile => [profile.id, profile])
        );
    }

    function renderConversationList() {
        const query = (search?.value || "")
            .trim()
            .toLowerCase();

        const filtered = conversations.filter(item => {
            const profile = item.profile || {};

            return !query || [
                profile.display_name,
                profile.username
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(query)
            );
        });

        if (!filtered.length) {
            list.innerHTML = `
                <div class="messages-empty">
                    <span>✉</span>
                    <h3>No conversations yet</h3>
                    <p>Your accepted connections will appear here.</p>
                </div>`;
            return;
        }

        list.innerHTML = filtered.map(item => {
            const profile = item.profile || {};
            const name = profile.display_name ||
                profile.username || "VYBEX member";
const preview = !item.lastMessage
    ? "Start a conversation"
    : item.lastMessage.message_type === "voice"
        ? "🎤 Voice message"
        : item.lastMessage.message_text;
            return `
                <button
                    type="button"
                    class="vybex-conversation-item ${
                        activeConversation === item.id ? "active" : ""
                    }"
                    data-conversation-id="${escapeHTML(item.id)}"
                >
                    <span class="vybex-message-avatar">
                        ${escapeHTML(name.charAt(0).toUpperCase())}
                    </span>
                    <span class="vybex-conversation-copy">
                        <strong>${escapeHTML(name)}</strong>
                        <small>${escapeHTML(preview)}</small>
                    </span>
                </button>`;
        }).join("");

        list.querySelectorAll("[data-conversation-id]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    openConversation(button.dataset.conversationId);
                });
            });
    }

    function showEmptyChat() {
        chatArea.innerHTML = `
            <div class="messages-chat-empty">
                <div class="messages-chat-icon">✉</div>
                <h2>Your conversations start here</h2>
                <p>
                    Choose New message to contact one of your
                    accepted connections.
                </p>
            </div>`;
    }
async function refreshDailyAllowance() {
    const target = document.getElementById(
        "vybex-daily-allowance"
    );

    if (!target || !currentUser) return;

    target.textContent = "Checking today's messaging allowance...";

    try {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Africa/Kampala",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const date = Object.fromEntries(
            parts.map(part => [part.type, part.value])
        );

        const dayStart = new Date(
            `${date.year}-${date.month}-${date.day}T00:00:00+03:00`
        );

        const start = dayStart.toISOString();
const dayEnd = new Date(
    dayStart.getTime() + 86400000
);
const end = dayEnd.toISOString();

        const [membership, texts, voices] = await Promise.all([
            supabase
                .from("vybex_memberships")
                .select("plan_status, premium_expires_at")
                .eq("user_id", currentUser.id)
                .maybeSingle(),

            supabase
                .from("vybex_messages")
                .select("id", { count: "exact", head: true })
                .eq("sender_id", currentUser.id)
                .eq("message_type", "text")
                .gte("created_at", start)
                .lt("created_at", end),

            supabase
                .from("vybex_messages")
                .select("id", { count: "exact", head: true })
                .eq("sender_id", currentUser.id)
                .eq("message_type", "voice")
                .gte("created_at", start)
                .lt("created_at", end)
        ]);

        if (membership.error || texts.error || voices.error) {
            throw new Error("Could not retrieve your messaging allowance.");
        }

        const plan = membership.data;
        const premium = plan?.plan_status === "premium" &&
            (!plan.premium_expires_at ||
             new Date(plan.premium_expires_at) > new Date());

        if (premium) {
    target.innerHTML = "♛ Premium · Unlimited messaging";

    if (dailyResetTimer) {
        clearInterval(dailyResetTimer);
        dailyResetTimer = null;
    }

    return;
        }

        const textLeft = Math.max(0, 3 - (texts.count || 0));
        const voiceLeft = Math.max(0, 1 - (voices.count || 0));
target.innerHTML = `
    <div>
        Free allowance today:
        ${textLeft}/3 text messages ·
        ${voiceLeft}/1 voice note remaining
    </div>
    <div class="vybex-reset-line">
        Resets in <strong id="vybex-reset-countdown">00:00:00</strong>
        <small>Uganda time</small>
    </div>
`;

startDailyResetCountdown(dayEnd);
    } catch (error) {
        target.textContent = "Daily messaging allowance unavailable.";
        console.error(error);
    }
                               }
    async function loadConversations() {
        if (!currentUser) {
            conversations = [];

            list.innerHTML = `
                <div class="messages-empty">
                    <span>🔒</span>
                    <h3>Sign in to view messages</h3>
                    <p>Your private conversations are available after signing in.</p>
                </div>`;

            chatArea.innerHTML = `
                <div class="messages-chat-empty">
                    <h2>Private messaging</h2>
                    <p>Sign in to continue.</p>
                </div>`;

            showStatus("");
            return;
        }

        showStatus("Loading your conversations...");

        const { data, error } = await supabase
            .from("vybex_conversations")
            .select("id, user_one, user_two, created_at")
            .or(
                `user_one.eq.${currentUser.id},user_two.eq.${currentUser.id}`
            )
            .order("created_at", { ascending: false });

        if (error) {
            showStatus("Could not load conversations: " + error.message);
            return;
        }

        const rows = data || [];
        let profiles = {};

        try {
            profiles = await getProfiles([
                ...new Set(rows.map(otherUserId))
            ]);
        } catch (error) {
            showStatus("Could not load member profiles: " + error.message);
            return;
        }

        let messages = [];
        const ids = rows.map(row => row.id);

        if (ids.length) {
            const result = await supabase
                .from("vybex_messages").select("id, conversation_id, sender_id, message_text, message_type, created_at, delivered_at, read_at")
                .in("conversation_id", ids)
                .order("created_at", { ascending: false });

            if (!result.error) {
                messages = result.data || [];
            }
        }

        conversations = rows.map(row => ({
            ...row,
            profile: profiles[otherUserId(row)] || {},
            lastMessage: messages.find(
                message => message.conversation_id === row.id
            ) || null
        }));

        showStatus("");
        renderConversationList();

        if (activeConversation &&
            conversations.some(row => row.id === activeConversation)) {
            await openConversation(activeConversation);
        } else if (!conversations.length) {
            showEmptyChat();
        }
    }


async function loadMessages(conversationId) {
    const target = document.getElementById(
        "vybex-chat-messages"
    );

    if (!target || !currentUser) return;

    const { data, error } = await supabase
        .from("vybex_messages")
        .select("id, sender_id, message_text, message_type, voice_path, voice_duration_seconds, created_at, delivered_at, read_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

    if (error) {
        target.textContent =
            "Could not load messages: " + error.message;
        return;
    }

    const messages = data || [];

    const unreadIds = messages
        .filter(message =>
            message.sender_id !== currentUser.id &&
            !message.read_at
        )
        .map(message => message.id);

    if (unreadIds.length) {
        const now = new Date().toISOString();

        const { error: receiptError } = await supabase
            .from("vybex_messages")
            .update({
                delivered_at: now,
                read_at: now
            })
            .in("id", unreadIds);

        if (!receiptError) {
            messages.forEach(message => {
                if (unreadIds.includes(message.id)) {
                    message.delivered_at = now;
                    message.read_at = now;
                }
            });
        }
    }

    const renderedMessages = await Promise.all(
        messages.map(async message => {
            const mine = message.sender_id === currentUser.id;

            const receipt = !mine ? "" : (
                message.read_at
                    ? '<span class="vybex-message-receipt read">✓✓</span>'
                    : message.delivered_at
                        ? '<span class="vybex-message-receipt delivered">✓✓</span>'
                        : '<span class="vybex-message-receipt sent">✓</span>'
            );

            let content = "";

            if (
                message.message_type === "voice" &&
                message.voice_path
            ) {
                const { data: audioData, error: audioError } =
                    await supabase.storage
                        .from("vybex-voice-messages")
                        .createSignedUrl(message.voice_path, 3600);

                content = audioError
                    ? "<p>Voice message unavailable.</p>"
                    : `
                        <audio controls preload="none"
                            src="${escapeHTML(audioData.signedUrl)}">
                        </audio>
                        <p>🎤 Voice message · ${
                            Number(message.voice_duration_seconds) || 0
                        } sec</p>
                    `;
            } else {
                content = `<p>${escapeHTML(message.message_text)}</p>`;
            }

            return `
                <div class="vybex-message-bubble ${mine ? "mine" : "theirs"}">
                    ${content}
                    <small>
                        ${new Date(message.created_at).toLocaleString()}
                        ${receipt}
                    </small>
                </div>
            `;
        })
    );

    target.innerHTML = renderedMessages.join("") || `
        <p class="messages-status">
            No messages yet. Start the conversation.
        </p>`;

    target.scrollTop = target.scrollHeight;
}



function subscribeToConversation(id) {
    if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
        .channel("vybex-messages-" + id)
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "vybex_messages",
                filter: "conversation_id=eq." + id
            },
            () => loadMessages(id)
        )
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "vybex_messages",
                filter: "conversation_id=eq." + id
            },
            () => loadMessages(id)
        )
        .on(
            "broadcast",
            { event: "typing" },
            ({ payload }) => {
                if (!payload || payload.user_id === currentUser?.id) {
                    return;
                }

                const indicator = document.getElementById(
                    "vybex-typing-indicator"
                );

                if (indicator) {
                    indicator.textContent = payload.is_typing
                        ? "Typing..."
                        : "";
                }
            }
        )
        .subscribe();
}


let mediaRecorder = null;
let voiceChunks = [];
let voiceStream = null;
let voiceBlob = null;
let voiceDuration = 0;
let voicePreviewUrl = null;
let voiceStartedAt = 0;

async function toggleVoiceRecording() {
    const button = document.getElementById("vybex-record-voice");
    if (!button) return;

    if (mediaRecorder?.state === "recording") {
        mediaRecorder.stop();
        button.textContent = "🎙";
        return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        showStatus("Voice recording is not supported by this browser.");
        return;
    }

    try {
        voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });

        const types = [
            "audio/webm;codecs=opus",
            "audio/ogg;codecs=opus",
            "audio/mp4"
        ];

        const mimeType = types.find(type => MediaRecorder.isTypeSupported(type));

        mediaRecorder = mimeType
            ? new MediaRecorder(voiceStream, { mimeType })
            : new MediaRecorder(voiceStream);

        voiceChunks = [];
        voiceStartedAt = Date.now();

        mediaRecorder.ondataavailable = event => {
            if (event.data.size) voiceChunks.push(event.data);
        };

        mediaRecorder.onstop = () => {
            voiceBlob = new Blob(voiceChunks, {
                type: mediaRecorder.mimeType || "audio/webm"
            });

            voiceDuration = Math.max(
                1,
                Math.round((Date.now() - voiceStartedAt) / 1000)
            );

            if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
            voicePreviewUrl = URL.createObjectURL(voiceBlob);

            const preview = document.getElementById("vybex-voice-preview");
            const sendButton = document.getElementById("vybex-send-voice");

            if (preview) {
                preview.src = voicePreviewUrl;
                preview.hidden = false;
            }

            if (sendButton) sendButton.hidden = false;

            voiceStream?.getTracks().forEach(track => track.stop());
            voiceStream = null;

            showStatus("Voice note ready. Listen before sending.");
        };

        mediaRecorder.start();
        button.textContent = "■";
        showStatus("Recording... Tap ■ to stop.");
    } catch (error) {
        voiceStream?.getTracks().forEach(track => track.stop());
        voiceStream = null;
        showStatus("Microphone unavailable: " + error.message);
    }
}

async function sendVoiceMessage() {
    if (!voiceBlob || !activeConversation || !currentUser) return;

    const button = document.getElementById("vybex-send-voice");
    if (button) button.disabled = true;

    const extension = voiceBlob.type.includes("ogg") ? "ogg"
        : voiceBlob.type.includes("mp4") ? "m4a" : "webm";

    const path = activeConversation + "/" + currentUser.id + "/" +
        crypto.randomUUID() + "." + extension;

    try {
        const { error: uploadError } = await supabase.storage
            .from("vybex-voice-messages")
            .upload(path, voiceBlob, {
                contentType: voiceBlob.type
            });

        if (uploadError) throw uploadError;

        const { error } = await supabase.from("vybex_messages").insert({
            conversation_id: activeConversation,
            sender_id: currentUser.id,
            message_text: "🎤 Voice message",
            message_type: "voice",
            voice_path: path,
            voice_duration_seconds: voiceDuration
        });

        if (error) {
            await supabase.storage.from("vybex-voice-messages").remove([path]);
            throw error;
        }

        voiceBlob = null;
        voiceDuration = 0;

        const preview = document.getElementById("vybex-voice-preview");
        if (preview) {
            preview.pause();
            preview.removeAttribute("src");
            preview.hidden = true;
        }

        if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
        voicePreviewUrl = null;

        if (button) button.hidden = true;

        showStatus("Voice message sent.");
        await loadMessages(activeConversation);
        await loadConversations();
       await refreshDailyAllowance();

} catch (error) {
    if (error.message.includes("Daily free voice limit")) {
        showStatus("You've used your 1 free voice note today. VYBEX Premium unlocks unlimited voice messaging.");
    } else {
        showStatus("Voice message not sent: " + error.message);
    }
} finally {
        if (button) button.disabled = false;
    }
           }
               
    async function openConversation(id) {
        const conversation = conversations.find(
            item => item.id === id
        );

        if (!conversation) return;

        activeConversation = id;
        renderConversationList();

        const profile = conversation.profile || {};
        const name = profile.display_name ||
            profile.username || "VYBEX member";

        chatArea.innerHTML = `
            <div class="vybex-chat-panel">
                <div class="vybex-chat-header">
                    <strong>${escapeHTML(name)}</strong>
                    <small>
                        @${escapeHTML(profile.username || "member")}
                    </small>
                </div>
                <div
    id="vybex-typing-indicator"
    class="vybex-typing-indicator"
></div>


                <div
                    class="vybex-chat-messages"
                    id="vybex-chat-messages"
                >
                    <p>Loading messages...</p>
                </div>
                <div
    id="vybex-daily-allowance"
    class="vybex-daily-allowance"
>
    Checking today's messaging allowance...
</div>

                
<div
    class="vybex-voice-preview-wrap"
>
    <audio
        id="vybex-voice-preview"
        controls
        hidden
    ></audio>
</div>

<form
    class="vybex-chat-form"
    id="vybex-chat-form"
>
    <button
        type="button"
        id="vybex-record-voice"
        title="Record voice message"
    >🎙</button>

    <input
        id="vybex-chat-input"
        maxlength="5000"
        autocomplete="off"
        placeholder="Write a message..."
    >

    <button type="submit">Send</button>

    <button
        type="button"
        id="vybex-send-voice"
        hidden
    >Send voice</button>
</form>

            </div>`;// CHAT BUTTON EVENT LISTENERS
const chatForm = document.getElementById("vybex-chat-form");

chatForm?.addEventListener("submit", sendMessage);

chatForm?.querySelector('button[type="submit"]')
    ?.addEventListener("click", sendMessage);

document.getElementById("vybex-record-voice")
    ?.addEventListener("click", toggleVoiceRecording);

document.getElementById("vybex-send-voice")
    ?.addEventListener("click", sendVoiceMessage);
// END CHAT BUTTON EVENT LISTENERS

        await loadMessages(id);
       await refreshDailyAllowance();



const chatInput = document.getElementById(
    "vybex-chat-input"
);

chatInput?.addEventListener("input", () => {
    if (!realtimeChannel || !currentUser) return;

    clearTimeout(typingTimer);

    realtimeChannel.send({
        type: "broadcast",
        event: "typing",
        payload: {
            user_id: currentUser.id,
            is_typing: chatInput.value.trim().length > 0
        }
    });

    typingTimer = setTimeout(() => {
        realtimeChannel?.send({
            type: "broadcast",
            event: "typing",
            payload: {
                user_id: currentUser.id,
                is_typing: false
            }
        });
    }, 1500);
});

subscribeToConversation(id);
       refreshDailyAllowance();
    }

    async function sendMessage(event) {
    event.preventDefault();
       showStatus("TEST: Send button handler reached.");

    const input = document.getElementById("vybex-chat-input");
    const form = document.getElementById("vybex-chat-form");
    const button = form?.querySelector('button[type="submit"]');

    const messageText = input?.value.trim();

    if (!messageText || !activeConversation || !currentUser) {
        showStatus("Enter a message and open a conversation first.");
        return;
    }

    if (button) button.disabled = true;

    try {
        const { error } = await supabase
            .from("vybex_messages")
            .insert({
                conversation_id: activeConversation,
                sender_id: currentUser.id,
                message_text: messageText,
                message_type: "text"
            });

        if (error) throw error;

        input.value = "";

        await loadMessages(activeConversation);
        await loadConversations();
        await refreshDailyAllowance();

        showStatus("Message sent successfully.");
    } catch (error) {
        console.error("VYBEX send error:", error);

        if (error.message?.includes("Daily free text limit")) {
            showStatus("You've used your 3 free text messages today.");
        } else {
            showStatus("Message not sent: " + error.message);
        }
    } finally {
        if (button) button.disabled = false;
    }
    }

    async function showAcceptedConnections() {
        if (!currentUser) {
            showStatus("Please sign in first.");
            return;
        }

        showStatus("Loading accepted connections...");

        const { data: links, error } = await supabase
            .from("vybex_connections")
            .select("requester_id, recipient_id")
            .eq("status", "accepted")
            .or(
                `requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`
            );

        if (error) {
            showStatus("Could not load connections: " + error.message);
            return;
        }

        const ids = [...new Set((links || []).map(link =>
            link.requester_id === currentUser.id
                ? link.recipient_id
                : link.requester_id
        ))];

        if (!ids.length) {
            chatArea.innerHTML = `
                <div class="messages-chat-empty">
                    <h2>No accepted connections yet</h2>
                    <p>
                        You can message someone after they accept
                        your VYBEX connection request.
                    </p>
                </div>`;
            showStatus("");
            return;
        }

        let profiles;

        try {
            profiles = await getProfiles(ids);
        } catch (error) {
            showStatus("Could not load profiles: " + error.message);
            return;
        }

        chatArea.innerHTML = `
            <div class="vybex-new-chat">
                <h2>Start a conversation</h2>
                <p>Only accepted connections can be messaged.</p>
                <div id="vybex-accepted-list"></div>
            </div>`;

        const target = document.getElementById(
            "vybex-accepted-list"
        );

        ids.forEach(id => {
            const profile = profiles[id] || {};
            const name = profile.display_name ||
                profile.username || "VYBEX member";

            const button = document.createElement("button");
            button.type = "button";
            button.className = "vybex-start-chat";
            button.textContent = name +
                (profile.username ? "  @" + profile.username : "");

            button.addEventListener("click", () => {
                startConversation(id);
            });

            target.appendChild(button);
        });

        showStatus("");
    }

    async function startConversation(otherId) {
        const pair = [currentUser.id, otherId].sort();

        const { data: existing, error: findError } = await supabase
            .from("vybex_conversations")
            .select("id")
            .eq("user_one", pair[0])
            .eq("user_two", pair[1])
            .maybeSingle();

        if (findError) {
            showStatus("Could not check conversation: " + findError.message);
            return;
        }

        let conversationId = existing?.id;

        if (!conversationId) {
            const { data, error } = await supabase
                .from("vybex_conversations")
                .insert({
                    user_one: pair[0],
                    user_two: pair[1]
                })
                .select("id")
                .single();

            if (error) {
                showStatus("Could not start conversation: " + error.message);
                return;
            }

            conversationId = data.id;
        }

        await loadConversations();
        await openConversation(conversationId);
    }


newButton?.addEventListener(
    "click",
    showAcceptedConnections
);

    search?.addEventListener(
       
        "input",
        renderConversationList
    );

    supabase.auth.getSession().then(({ data, error }) => {
        if (error) {
            showStatus("Could not check sign-in status.");
            return;
        }

        currentUser = data.session?.user || null;
        loadConversations();
    });

    supabase.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null;
        activeConversation = null;

        if (realtimeChannel) {
            supabase.removeChannel(realtimeChannel);
            realtimeChannel = null;
        }

        loadConversations();
    });

})();
                               

// --- Supabase Configuration ---
const SUPABASE_URL = 'https://rkmsomwlhlsxfoqueyza.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJrbXNvbXdsaGxzeGZvcXVleXphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIwODg3MTAsImV4cCI6MjA4NzY2NDcxMH0.KG6qS93ndM3KYyp5pw8utSHJUSoVMv7SUUZ9cCDbIVo';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Konstanten ---
const MS_PER_MINUTE = 60000;
const MS_PER_HOUR   = 3600000;
const MS_PER_DAY    = 86400000;
const IMG_MAX_PX    = 1280;
const IMG_QUALITY   = 0.84;
const CAPTION_MAX   = 300;
const DISPLAY_NAME_MAX = 40;
const MSG_MAX_LENGTH = 1000;
const FEED_POST_LIMIT = 200;
const FEED_PAGE_SIZE = 15;

// --- Wöchentliche Foto-Impulse (52 kuratierte Themen, deterministisch nach KW) ---
const WEEKLY_PROMPTS = [
    'Ein ruhiger Neuanfang', 'Warmes Licht im Winter', 'Dein Lieblingsgetränk diese Woche', 'Etwas, das dich lächeln ließ',
    'Ein Blick aus deinem Fenster', 'Unterwegs am Morgen', 'Ein Detail, das sonst niemand sieht', 'Kleine Auszeit',
    'Farben im Alltag', 'Dein Lieblingsort gerade', 'Ein Moment in Bewegung', 'Licht & Schatten',
    'Frühlingsboten', 'Was auf deinem Tisch liegt', 'Ein Weg, den du oft gehst', 'Wolken & Himmel',
    'Etwas Handgemachtes', 'Sonntagsgefühl', 'Ein unerwarteter Moment', 'Grün um dich herum',
    'Abendstimmung', 'Ein Gespräch oder Treffen', 'Wasser in jeder Form', 'Etwas Altes, etwas Neues',
    'Sommersonne', 'Lieblingsessen der Woche', 'Draußen unterwegs', 'Ein stiller Augenblick',
    'Spiegelungen', 'Musik oder Geräuschkulisse', 'Dein Highlight der Woche', 'Goldene Stunde',
    'Architektur & Linien', 'Natur ganz nah', 'Unterwegs mit Freunden', 'Ein Buch, Film oder Gedanke',
    'Spätsommerlicht', 'Ein neuer Blickwinkel', 'Herbstfarben', 'Gemütlichkeit drinnen',
    'Regen oder Nebel', 'Etwas Warmes', 'Kleine Routine', 'Abendlicht in der Stadt',
    'Dankbarkeit der Woche', 'Kontraste', 'Ein ruhiger Abend', 'Vorfreude',
    'Lichter in der Dunkelheit', 'Wintermoment', 'Lieblingserinnerung', 'Abschied vom Jahr'
];

const REACTION_EMOJIS = ['🔥', '😍', '😂', '🤯'];
const MOOD_TAGS = ['☕ Entspannt', '🌿 Draußen', '✨ Highlight', '🎉 Unterwegs', '🍽 Genuss', '🌧 Gemütlich'];
const MONTH_NAMES_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const ANALOG_FILTERS = {
    none:  { label: 'Original',  css: 'none' },
    warm:  { label: 'Warm Film', css: 'contrast(1.04) saturate(1.12) sepia(0.16) brightness(1.02)' },
    bw:    { label: 'S/W',       css: 'grayscale(1) contrast(1.12) brightness(1.02)' },
    matte: { label: 'Matte',     css: 'contrast(0.92) brightness(1.05) saturate(0.88) sepia(0.08)' }
};
const VAPID_PUBLIC_KEY = 'BNDzAhw0sdnUsaxTYC1AX4qKQCv48QIGlmkSThik7B9lgvVL6a1kpuWuNB0-aRv6uQ4C2QXlZgLZiUc01rx_Lew';

// --- App State ---
const state = {
    currentView: 'feed',
    currentUser: null,
    isAuthenticated: false,
    posts: [],
    profilePosts: [],
    following: new Set(),
    closeFriends: new Set(),
    followingProfiles: [],
    suggestedUsers: [],
    reactionsByPost: {},
    reactionDetailsByPost: {},
    commentLikesMap: {},
    currentCommentsList: [],
    feedFilter: 'all',
    feedVisibleCount: FEED_PAGE_SIZE,
    profileTab: 'grid',
    mosaicYear: new Date().getFullYear(),
    lastProfileContext: null,
    chatReplyPost: null,
    uploadCrop: 'original',
    uploadFilter: 'none',
    uploadZoom: 1,
    uploadPanX: 0,
    uploadPanY: 0,
    uploadRotate: 0,
    uploadTaggedUsers: [],
    editTaggedUsers: [],
    wrappedYear: new Date().getFullYear(),
    wrappedSlide: 0,
    weeklyReminderOptIn: true,
    pushEnabled: false,
    pushBusy: false,
    isAdmin: false,
    adminData: null,
    adminFilter: 'all',
    adminSort: 'active',
    adminSearch: '',
    lastSeenPingAt: 0,
    pendingDeepLink: null,
    themeMode: 'system',
    weeklyPostDone: false,
    lastPostTimestamp: null,
    nextPostAvailable: null,
    focusedPostId: null,
    viewingUsername: null,
    conversations: [],
    currentConversationId: null,
    pendingPartner: null,
    messageSubscription: null,
    badgeSubscription: null,
    notificationSubscription: null
};

let currentModalPostId = null;
let currentCommentPostId = null;
let currentEditPostId = null;
let selectedPreviewUrl = null;
let selectedFile = null;
let selectedIsCamera = false;
let selectedAvatarFile = null;
let selectedAvatarPreviewUrl = null;
let toastTimer = null;
let searchTimeout = null;
let mentionTimeout = null;
const lastTapMap = new Map();
const singleTapTimerMap = new Map();

// --- Theme Switcher (System / Hell / Dunkel) ---
function applyTheme(mode, persist = true) {
    const valid = (mode === 'light' || mode === 'dark') ? mode : 'system';
    state.themeMode = valid;
    if (valid === 'system') {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', valid);
    }
    if (persist) {
        try { localStorage.setItem('wicture_theme', valid); } catch (e) {}
    }
    if (state.currentView === 'profile' && state.lastProfileContext && state.lastProfileContext.isOwnProfile) {
        const { userProfile, userPosts, followersCount, followingCount } = state.lastProfileContext;
        const el = document.getElementById('profileContent');
        if (el) el.innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, true);
    }
}

(function initSavedTheme() {
    try {
        const saved = localStorage.getItem('wicture_theme');
        if (saved === 'light' || saved === 'dark') {
            state.themeMode = saved;
            document.documentElement.setAttribute('data-theme', saved);
        }
    } catch (e) {}
})();

// --- Security & Utility Helpers ---
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, (match) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[match]));
}

function sanitizeColor(color) {
    return (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim()))
        ? color.trim()
        : '#1E7B88';
}

function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (/^(https?:\/\/|data:image\/|blob:|\.\/|\/)/i.test(trimmed)) return trimmed;
    return '';
}

function autoResizeTextarea(el, maxHeight) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, maxHeight) + 'px';
}

function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
        toastTimer = null;
    }, 2600);
}

function renderAvatarInner(avatarUrl, displayName, username) {
    const safeUrl = sanitizeUrl(avatarUrl);
    if (safeUrl) {
        return `<img src="${escapeHTML(safeUrl)}" alt="Avatar von ${escapeHTML(username || displayName || '')}" loading="lazy">`;
    }
    const initial = (displayName || username || '?').trim().charAt(0).toUpperCase() || '?';
    return escapeHTML(initial);
}

function renderUserListItem(user, clickAction) {
    const color = sanitizeColor(user.user_color);
    const displayName = user.display_name || user.username || '?';
    return `
        <div class="search-result-item" data-username="${escapeHTML(user.username || '')}" onclick="${clickAction}">
            <div class="avatar" style="background: ${color}22; color: ${color};">
                ${renderAvatarInner(user.avatar_url, displayName, user.username)}
            </div>
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHTML(displayName)}</div>
                <div style="color: var(--color-text-secondary); font-size: 12px;">@${escapeHTML(user.username || '')}</div>
            </div>
        </div>
    `;
}

// --- ISO Week, Prompt & Streak Helpers (DST- & Jahreswechsel-sicher) ---
function getISOWeekInfo(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const isoYear = d.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const week = Math.ceil((((d - yearStart) / MS_PER_DAY) + 1) / 7);
    return { week, year: isoYear };
}

function getISOWeekKey(date = new Date()) {
    const { week, year } = getISOWeekInfo(date);
    return `${year}-${week}`;
}

function getWeeklyPrompt(date = new Date()) {
    const { week } = getISOWeekInfo(date);
    return WEEKLY_PROMPTS[(week - 1) % WEEKLY_PROMPTS.length];
}

function getWeekStorageLabel(date = new Date()) {
    const { week, year } = getISOWeekInfo(date);
    return `Woche ${week}, ${year}`;
}

function getShortKWLabel(timestamp) {
    const { week } = getISOWeekInfo(new Date(timestamp));
    return `KW ${week}`;
}

function getStartOfWeekDate(date = new Date()) {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.getFullYear(), date.getMonth(), diff, 0, 0, 0, 0);
}

function getStartOfCurrentWeek() {
    return getStartOfWeekDate(new Date()).getTime();
}

function getEndOfCurrentWeek() {
    const start = getStartOfWeekDate(new Date());
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7, 0, 0, 0, 0).getTime();
}

function getFriendlyWeekLabel(timestamp) {
    const nowStart = getStartOfWeekDate(new Date());
    const postDate = new Date(timestamp);
    const postStart = getStartOfWeekDate(postDate);

    if (postStart.getTime() === nowStart.getTime()) return 'Diese Woche';

    const prevWeekStart = new Date(nowStart.getFullYear(), nowStart.getMonth(), nowStart.getDate() - 7, 0, 0, 0, 0);
    if (postStart.getTime() === prevWeekStart.getTime()) return 'Letzte Woche';

    return getWeekStorageLabel(postDate);
}

function calculateWeeklyStreak(posts) {
    if (!posts || posts.length === 0) return 0;
    const postedWeeks = new Set(posts.map(p => getISOWeekKey(new Date(p.timestamp))));
    const cursor = getStartOfWeekDate(new Date());
    cursor.setHours(12, 0, 0, 0); // Mittagszeit -> immun gegen Zeitumstellung

    if (!postedWeeks.has(getISOWeekKey(cursor))) {
        cursor.setDate(cursor.getDate() - 7);
    }

    let streak = 0;
    while (postedWeeks.has(getISOWeekKey(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
}

function renderHeaderWeekPill() {
    const pill = document.getElementById('headerWeekPill');
    if (!pill) return;
    const { week } = getISOWeekInfo(new Date());
    pill.textContent = getFestiveSeasonInfo().active ? `KW ${week} ❄️` : `KW ${week}`;
}

function updateUploadNavIndicator() {
    const circle = document.getElementById('uploadNavCircle');
    if (!circle) return;
    if (state.weeklyPostDone) {
        circle.classList.add('posted-done');
        circle.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
            </svg>
        `;
    } else {
        circle.classList.remove('posted-done');
        circle.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
        `;
    }
}

function getMyPostThisWeek() {
    if (!state.currentUser) return null;
    const weekStart = getStartOfCurrentWeek();
    const curKey = getISOWeekKey(new Date());
    return state.posts.find(p =>
        String(p.user.id) === String(state.currentUser.id) &&
        (p.timestamp >= weekStart || getISOWeekKey(new Date(p.timestamp)) === curKey)
    ) || null;
}

function checkWeeklyLimit() {
    if (!state.currentUser) {
        state.weeklyPostDone = false;
        updateUploadNavIndicator();
        return;
    }
    const myPost = getMyPostThisWeek();
    state.weeklyPostDone = Boolean(myPost);
    if (myPost) {
        state.lastPostTimestamp = myPost.timestamp;
        state.nextPostAvailable = getEndOfCurrentWeek();
    }
    updateUploadNavIndicator();
}

function timeAgo(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / MS_PER_MINUTE);
    const hours = Math.floor(diff / MS_PER_HOUR);
    const days = Math.floor(diff / MS_PER_DAY);
    if (mins < 1) return 'Gerade eben';
    if (mins < 60) return mins + ' Min.';
    if (hours < 24) return hours + ' Std.';
    if (days < 7) return days + ' T.';
    return Math.floor(days / 7) + ' Wo.';
}

function formatCountdown(targetTs) {
    const diff = targetTs - Date.now();
    if (diff <= 0) return 'Jetzt verfügbar!';
    const days = Math.floor(diff / MS_PER_DAY);
    const hours = Math.floor((diff % MS_PER_DAY) / MS_PER_HOUR);
    if (days > 0) return `${days}T ${hours}Std`;
    const mins = Math.floor((diff % MS_PER_HOUR) / MS_PER_MINUTE);
    return `${hours}Std ${mins}Min`;
}

// --- Post Lookup Helper ---
function mapDbPost(post, likedIdsSet) {
    const postComments = [...(post.comments || [])];
    postComments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const ts = new Date(post.timestamp).getTime();

    return {
        id: String(post.id),
        user: {
            id: String(post.user_id),
            username: post.username || '',
            displayName: post.display_name || post.username || '',
            color: sanitizeColor(post.user_color),
            avatarUrl: post.avatar_url || ''
        },
        image: post.image_url || '',
        caption: post.caption || '',
        tag: post.tag || '',
        taggedUsers: Array.isArray(post.tagged_users) ? post.tagged_users : [],
        likes: post.likes || 0,
        liked: likedIdsSet ? likedIdsSet.has(String(post.id)) : false,
        timestamp: ts,
        weekLabel: post.week_label || getWeekStorageLabel(new Date(ts)),
        isCamera: Boolean(post.is_camera),
        recentComments: postComments.slice(-2),
        commentCount: postComments.length
    };
}

function getPostById(postId) {
    const idStr = String(postId);
    return state.posts.find(p => String(p.id) === idStr)
        || state.profilePosts.find(p => String(p.id) === idStr)
        || null;
}

function updatePostInState(postId, updater) {
    const idStr = String(postId);
    [state.posts, state.profilePosts].forEach(list => {
        const item = list.find(p => String(p.id) === idStr);
        if (item) updater(item);
    });
}

// --- Share, Deep-Links & Invite Helpers ---
function getPersonalInviteUrl() {
    if (state.currentUser && state.currentUser.username) {
        return `https://wicture.app/#invite-${encodeURIComponent(state.currentUser.username)}`;
    }
    return 'https://wicture.app';
}

async function inviteFriends() {
    const inviteUrl = getPersonalInviteUrl();
    const shareData = {
        title: 'Wicture – Ein Foto pro Woche',
        text: 'Komm zu Wicture! Ein Foto pro Woche statt Social-Media-Stress – über meinen Link sind wir direkt verbunden 📸',
        url: inviteUrl
    };
    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(`${shareData.text}\n${inviteUrl}`);
            showToast('Persönlicher Einladungslink kopiert! 🔗');
        } else {
            showToast(`Teile deinen Link: ${inviteUrl}`);
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') showToast('Teilen abgebrochen.');
    }
}

async function sharePost(postId) {
    const post = getPostById(postId);
    if (!post) return;
    const deepUrl = `https://wicture.app/#post-${encodeURIComponent(post.id)}`;
    const shareData = {
        title: `Wicture von @${post.user.username}`,
        text: `Schau dir das Wochenfoto (${getShortKWLabel(post.timestamp)}) von @${post.user.username} auf Wicture an 📸`,
        url: deepUrl
    };
    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(`${shareData.text} – ${deepUrl}`);
            showToast('Direktlink kopiert! 🔗');
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') showToast('Teilen nicht verfügbar.');
    }
}

// --- Fullscreen Photo Lightbox ---
function openLightboxImageUrl(url, metaText = '', captionText = '') {
    const safeUrl = sanitizeUrl(url);
    if (!safeUrl) return;
    const modal = document.getElementById('lightboxModal');
    const img = document.getElementById('lightboxImg');
    const meta = document.getElementById('lightboxMeta');
    const text = document.getElementById('lightboxText');
    if (!modal || !img) return;

    img.src = safeUrl;
    img.alt = metaText || 'Foto';
    if (meta) meta.textContent = metaText || '';
    if (text) text.textContent = captionText || '';

    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'lightbox' }, '', '');
}

function openLightbox(postId) {
    const post = getPostById(postId);
    if (!post) return;
    const tagPart = post.tag ? ` · ${post.tag}` : '';
    openLightboxImageUrl(
        post.image,
        `@${post.user.username} · ${getShortKWLabel(post.timestamp)}${tagPart}`,
        post.caption || ''
    );
}

function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (modal) modal.classList.remove('open');
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (document.getElementById('wrappedModal').classList.contains('open')) closeWrappedModal();
        else if (document.getElementById('lightboxModal').classList.contains('open')) closeLightbox();
    }
});

// --- Double-Tap to Like / Single-Tap to Lightbox ---
function handleImageTap(el, postId) {
    const now = Date.now();
    const key = String(postId);
    const last = lastTapMap.get(key) || 0;
    lastTapMap.set(key, now);

    if (now - last < 310) {
        lastTapMap.delete(key);
        const prevTimer = singleTapTimerMap.get(key);
        if (prevTimer) {
            clearTimeout(prevTimer);
            singleTapTimerMap.delete(key);
        }
        const burst = el.querySelector('.heart-burst');
        if (burst) {
            burst.classList.remove('animate');
            void burst.offsetWidth;
            burst.classList.add('animate');
        }
        const post = getPostById(postId);
        if (post && !post.liked) {
            toggleLike(postId);
        }
    } else {
        const prevTimer = singleTapTimerMap.get(key);
        if (prevTimer) clearTimeout(prevTimer);
        const timer = setTimeout(() => {
            singleTapTimerMap.delete(key);
            openLightbox(postId);
        }, 320);
        singleTapTimerMap.set(key, timer);
    }
}

// --- Emoji Reactions ---
function getPostReactionState(postId, emoji) {
    const map = state.reactionsByPost[String(postId)];
    if (!map || !map[emoji]) return { count: 0, reacted: false };
    return map[emoji];
}

function renderReactionBarHtml(postId) {
    const postIdEsc = escapeHTML(String(postId));
    let totalCount = 0;
    const pillsHtml = REACTION_EMOJIS.map(emoji => {
        const r = getPostReactionState(postId, emoji);
        totalCount += r.count || 0;
        return `
            <button type="button" class="reaction-pill ${r.reacted ? 'active' : ''}"
                data-post-id="${postIdEsc}" data-emoji="${emoji}"
                onclick="toggleReaction(this.dataset.postId, this.dataset.emoji)"
                aria-label="Reaktion ${emoji}">
                <span>${emoji}</span>${r.count > 0 ? `<span>${r.count}</span>` : ''}
            </button>
        `;
    }).join('');

    return `
        <div class="reaction-bar" data-reaction-post="${postIdEsc}">
            ${pillsHtml}
            ${totalCount > 0 ? `<button type="button" class="reaction-who-btn" data-post-id="${postIdEsc}" onclick="openReactionsList(this.dataset.postId)">Wer? (${totalCount})</button>` : ''}
        </div>
    `;
}

async function openReactionsList(postId) {
    const modal = document.getElementById('usersModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'users' }, '', '');
    document.getElementById('usersModalTitle').textContent = 'Reaktionen ✨';
    const listContainer = document.getElementById('usersModalList');
    listContainer.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: var(--color-text-secondary); font-size: 13px;">Lade Reaktionen...</div>';

    try {
        const { data: rows, error } = await supabaseClient
            .from('post_reactions')
            .select('user_id, emoji')
            .eq('post_id', postId);
        if (error) throw error;
        if (!rows || rows.length === 0) {
            listContainer.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: var(--color-text-secondary); font-size: 13px;">Noch keine Reaktionen.</div>';
            return;
        }

        const byUser = new Map();
        for (const r of rows) {
            const uid = String(r.user_id);
            if (!byUser.has(uid)) byUser.set(uid, []);
            byUser.get(uid).push(r.emoji);
        }

        const userIds = [...byUser.keys()];
        const { data: usersData, error: uErr } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url')
            .in('id', userIds);
        if (uErr) throw uErr;

        const usersMap = new Map((usersData || []).map(u => [String(u.id), u]));
        listContainer.innerHTML = userIds.map(uid => {
            const u = usersMap.get(uid);
            if (!u) return '';
            const color = sanitizeColor(u.user_color);
            const emojis = (byUser.get(uid) || []).join(' ');
            return `
                <div class="search-result-item" data-username="${escapeHTML(u.username || '')}" onclick="closeUsersModal(); closePostModal(); viewUserProfile(this.dataset.username)">
                    <div class="avatar" style="background: ${color}22; color: ${color};">
                        ${renderAvatarInner(u.avatar_url, u.display_name, u.username)}
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; font-size: 14px;">${escapeHTML(u.display_name || u.username)}</div>
                        <div style="font-size: 12px; color: var(--color-text-secondary);">@${escapeHTML(u.username || '')}</div>
                    </div>
                    <div style="font-size: 18px; letter-spacing: 2px;">${escapeHTML(emojis)}</div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error('Reaktionen-Liste Fehler:', err);
        listContainer.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: var(--color-error); font-size: 13px;">Fehler beim Laden.</div>';
    }
}

function syncPostReactionsUI(postId) {
    const idStr = String(postId);
    document.querySelectorAll('.reaction-bar').forEach(bar => {
        if (bar.dataset.reactionPost !== idStr) return;
        bar.outerHTML = renderReactionBarHtml(idStr);
    });
}

async function toggleReaction(postId, emoji) {
    if (!state.currentUser || !REACTION_EMOJIS.includes(emoji)) return;
    const idStr = String(postId);
    if (!state.reactionsByPost[idStr]) state.reactionsByPost[idStr] = {};
    const current = state.reactionsByPost[idStr][emoji] || { count: 0, reacted: false };
    const wasReacted = current.reacted;

    state.reactionsByPost[idStr][emoji] = {
        count: Math.max(0, current.count + (wasReacted ? -1 : 1)),
        reacted: !wasReacted
    };
    syncPostReactionsUI(idStr);

    try {
        if (!wasReacted) {
            const { error } = await supabaseClient
                .from('post_reactions')
                .insert([{ post_id: postId, user_id: state.currentUser.id, emoji }]);
            if (error) throw error;
            const post = getPostById(postId);
            if (post) sendNotification(post.user.id, 'reaction', postId);
        } else {
            const { error } = await supabaseClient
                .from('post_reactions')
                .delete()
                .match({ post_id: postId, user_id: state.currentUser.id, emoji });
            if (error) throw error;
        }
    } catch (err) {
        console.error('Reaktion Fehler:', err);
        state.reactionsByPost[idStr][emoji] = current;
        syncPostReactionsUI(idStr);
        showToast('Reaktionen sind noch nicht in Supabase aktiviert.');
    }
}

// --- History API (Android "Zurück" Button) ---
window.addEventListener('popstate', (event) => {
    if (document.getElementById('wrappedModal').classList.contains('open')) {
        closeWrappedModal();
        return;
    }
    if (document.getElementById('legalModal').classList.contains('open')) {
        closeLegalModal();
        return;
    }
    if (document.getElementById('lightboxModal').classList.contains('open')) {
        closeLightbox();
        return;
    }
    if (document.getElementById('adminModal').classList.contains('open')) {
        closeAdminDashboard();
        return;
    }
    if (document.getElementById('nudgeModal').classList.contains('open')) {
        closeNudgeModal();
        return;
    }
    if (document.getElementById('chatModal').classList.contains('open')) {
        closeChatModal();
        return;
    }
    if (document.getElementById('editCaptionModal').classList.contains('open')) {
        closeEditCaptionModal();
        return;
    }
    if (document.getElementById('editProfileModal').classList.contains('open')) {
        closeEditProfileModal();
        return;
    }
    if (document.getElementById('notificationsModal').classList.contains('open')) {
        closeNotifications();
        return;
    }
    if (document.getElementById('usersModal').classList.contains('open')) {
        closeUsersModal();
        return;
    }
    if (document.getElementById('commentsModal').classList.contains('open')) {
        closeComments();
        return;
    }
    if (document.getElementById('postModal').classList.contains('open')) {
        closePostModal();
        return;
    }
    if (document.getElementById('searchModal').classList.contains('open')) {
        closeSearch();
        return;
    }

    if (event.state && event.state.view === 'userProfile' && event.state.username) {
        viewUserProfile(event.state.username, false);
    } else if (event.state && event.state.view) {
        switchView(event.state.view, false);
    } else if (state.currentView !== 'feed') {
        switchView('feed', false);
    }
});

// --- Shared Post Card Renderer (Editorial 2.5) ---
function renderPostCard(post, { inModal = false, isPriority = false } = {}) {
    const isOwner = state.currentUser && String(post.user.id) === String(state.currentUser.id);
    const color = sanitizeColor(post.user.color);
    const safeImg = sanitizeUrl(post.image);
    const postIdEsc = escapeHTML(String(post.id));
    const kwStamp = getShortKWLabel(post.timestamp);
    const userClick = inModal
        ? `closePostModal(); viewUserProfile(this.dataset.username)`
        : `viewUserProfile(this.dataset.username)`;
    const editClick = inModal
        ? `closePostModal(); editPost(this.dataset.postId)`
        : `editPost(this.dataset.postId)`;
    const deleteClick = inModal
        ? `deletePost(this.dataset.postId, true)`
        : `deletePost(this.dataset.postId, false)`;
    const taggedUsers = Array.isArray(post.taggedUsers) ? post.taggedUsers : [];

    return `
        <article class="post-card ${inModal ? 'in-modal' : ''}" data-post-id="${postIdEsc}">
            <div class="post-header">
                <div class="post-user-trigger" data-username="${escapeHTML(post.user.username)}" onclick="${userClick}">
                    <div class="avatar" style="background: ${color}22; color: ${color};">
                        ${renderAvatarInner(post.user.avatarUrl, post.user.displayName, post.user.username)}
                    </div>
                    <div class="post-user-info">
                        <div class="post-username">${escapeHTML(post.user.username)}</div>
                        <div class="post-meta">
                            <span>${timeAgo(post.timestamp)}</span>
                            <span>·</span>
                            <span class="post-kw-stamp">${escapeHTML(kwStamp)}</span>
                            ${post.isCamera ? `
                                <span class="source-badge live">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                                        <circle cx="12" cy="13" r="4"/>
                                    </svg>
                                    LIVE
                                </span>
                            ` : `
                                <span class="source-badge gallery">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                                        <circle cx="8.5" cy="8.5" r="1.5"/>
                                        <polyline points="21 15 16 10 5 21"/>
                                    </svg>
                                    GALERIE
                                </span>
                            `}
                        </div>
                    </div>
                </div>

                ${isOwner ? `
                    <div class="post-owner-actions">
                        <button type="button" class="btn-icon" data-post-id="${postIdEsc}" onclick="${editClick}" style="color: var(--color-text-secondary); width: 32px; height: 32px;" title="Beitrag bearbeiten" aria-label="Beitrag bearbeiten">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 17px; height: 17px;">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button type="button" class="btn-icon" data-post-id="${postIdEsc}" onclick="${deleteClick}" style="color: var(--color-error); width: 32px; height: 32px;" title="Post löschen" aria-label="Post löschen">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                ` : ''}
            </div>

            <div class="post-image-frame">
                <div class="post-image-container" data-post-id="${postIdEsc}" onclick="handleImageTap(this, this.dataset.postId)">
                    <img src="${escapeHTML(safeImg)}" alt="Foto von ${escapeHTML(post.user.displayName)}" ${isPriority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
                    <button type="button" class="post-zoom-btn" data-post-id="${postIdEsc}" onclick="event.stopPropagation(); openLightbox(this.dataset.postId)" aria-label="Vollbild">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="14" height="14">
                            <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
                            <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                        </svg>
                    </button>
                    <svg class="heart-burst" width="84" height="84" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </div>
            </div>

            <div class="post-actions">
                <button type="button" class="action-btn ${post.liked ? 'liked' : ''}" data-post-id="${postIdEsc}" onclick="toggleLike(this.dataset.postId)" aria-label="Gefällt mir">
                    <svg viewBox="0 0 24 24" fill="${post.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </button>
                <button type="button" class="action-btn" data-post-id="${postIdEsc}" onclick="openComments(this.dataset.postId)" aria-label="Kommentare">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    ${post.commentCount > 0 ? `<span>${post.commentCount}</span>` : ''}
                </button>
                ${!isOwner ? `
                    <button type="button" class="action-btn"
                        data-post-id="${postIdEsc}"
                        onclick="replyToPostInChat(this.dataset.postId)" aria-label="Auf Foto im Chat antworten" title="Im Chat antworten">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13"/>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                        </svg>
                    </button>
                ` : ''}
                <button type="button" class="action-btn share-btn" data-post-id="${postIdEsc}" onclick="sharePost(this.dataset.postId)" aria-label="Teilen">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                        <polyline points="16 6 12 2 8 6"/>
                        <line x1="12" y1="2" x2="12" y2="15"/>
                    </svg>
                </button>
            </div>

            ${renderReactionBarHtml(post.id)}

            <div class="like-count" data-post-id="${postIdEsc}" onclick="openLikesList(this.dataset.postId)">${post.likes} Gefällt mir</div>
            ${post.tag ? `<div class="post-tag-pill">${escapeHTML(post.tag)}</div>` : ''}
            ${taggedUsers.length > 0 ? `
                <div class="post-tagged-people">
                    <span>👥 Mit</span>
                    ${taggedUsers.map((tu, idx) => `<span class="post-tagged-link" data-username="${escapeHTML(tu.username || '')}" onclick="${userClick}">@${escapeHTML(tu.username || '')}</span>${idx < taggedUsers.length - 1 ? '<span>,</span>' : ''}`).join('')}
                </div>
            ` : ''}
            <div class="post-caption"><strong>${escapeHTML(post.user.username)}</strong> ${highlightMentions(post.caption)}</div>

            ${post.commentCount > 2 ? `
                <div class="post-more-comments" data-post-id="${postIdEsc}" onclick="openComments(this.dataset.postId)">
                    Alle ${post.commentCount} Kommentare ansehen
                </div>
            ` : ''}

            ${post.recentComments && post.recentComments.length > 0 ? `
                <div class="post-recent-comments">
                    ${post.recentComments.map(c => `
                        <div class="post-recent-comment">
                            <strong>${escapeHTML(c.username)}</strong> ${highlightMentions(c.content)}
                        </div>
                    `).join('')}
                </div>
            ` : '<div style="padding-bottom: 10px;"></div>'}
        </article>
    `;
}

// --- Rendering Views ---
function applyWeeklyPromptToCaption() {
    const input = document.getElementById('captionInput');
    const counter = document.getElementById('captionCounter');
    if (!input) return;
    const prompt = getWeeklyPrompt();
    input.value = prompt;
    if (counter) counter.textContent = String(prompt.length);
    input.focus();
}

function selectUploadMoodTag(btn) {
    const input = document.getElementById('uploadTagInput');
    if (!input) return;
    const val = btn.dataset.mood || '';
    const wasSelected = btn.classList.contains('selected');
    document.querySelectorAll('.upload-tag-chip').forEach(c => c.classList.remove('selected'));
    if (wasSelected) {
        input.value = '';
    } else {
        btn.classList.add('selected');
        input.value = val;
    }
}

function renderUpload() {
    const container = document.getElementById('uploadArea');
    if (!state.currentUser) return;
    checkWeeklyLimit();
    const { week } = getISOWeekInfo(new Date());
    const prompt = getWeeklyPrompt();

    if (state.weeklyPostDone) {
        const myPost = getMyPostThisWeek();
        const safeImg = myPost ? sanitizeUrl(myPost.image) : '';
        container.innerHTML = `
            <div class="upload-disabled">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <h3>KW ${week} ist im Kasten ✨</h3>
                <p>Du hast deinen Moment für diese Woche bereits festgehalten.</p>
                ${myPost && safeImg ? `
                    <div class="this-week-mini-post" data-post-id="${escapeHTML(myPost.id)}" onclick="openPostModal(this.dataset.postId)">
                        <img src="${escapeHTML(safeImg)}" alt="Dein Wochenfoto">
                    </div>
                ` : ''}
                <div class="countdown-timer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 15px; height: 15px;">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    Nächstes Foto in ${formatCountdown(state.nextPostAvailable)}
                </div>
            </div>
        `;
        return;
    }

    const safePreview = sanitizeUrl(selectedPreviewUrl);
    container.innerHTML = `
        <div class="upload-prompt-card">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                <span class="weekly-prompt-tag">Impuls für KW ${week} (freiwillig)</span>
            </div>
            <div class="weekly-prompt-text">„${escapeHTML(prompt)}“</div>
        </div>

        <div id="dropzoneContainer" class="upload-dropzone" style="${safePreview ? 'display: none;' : ''}">
            <svg class="dropzone-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="12" cy="12" r="3.5"/>
                <circle cx="17.5" cy="6.5" r="1"/>
            </svg>
            <h3>Dein Foto für KW ${week}</h3>
            <p>Ein Bild pro Woche – mach jetzt ein Live-Foto oder wähle deinen Lieblingsmoment aus der Galerie.</p>

            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 22px;">
                <button type="button" class="btn btn-primary" onclick="document.getElementById('cameraInput').click()" style="display: flex; align-items: center; justify-content: center; gap: 8px; padding: 13px; width: 100%;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 18px; height: 18px;">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                        <circle cx="12" cy="13" r="4"/>
                    </svg>
                    Kamera (Live)
                </button>
                <button type="button" class="btn btn-secondary" onclick="document.getElementById('fileInput').click()" style="display: flex; align-items: center; justify-content: center; gap: 8px; padding: 13px; width: 100%;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 18px; height: 18px;">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <polyline points="21 15 16 10 5 21"/>
                    </svg>
                    Aus Galerie wählen
                </button>
            </div>
        </div>

        <div id="uploadPreview" class="upload-preview ${safePreview ? 'active' : ''}">
            <div class="crop-canvas-wrap" id="cropCanvasWrap">
                <canvas id="cropPreviewCanvas"></canvas>
                <div class="crop-drag-hint" id="cropDragHint" style="display: none;">👆 Ziehen zum Ausrichten</div>
            </div>
            <div class="upload-edit-bar">
                <div class="upload-edit-row">
                    <span class="upload-edit-label">Format</span>
                    <div class="upload-edit-pills" id="uploadCropPills">
                        ${[['original', 'Original'], ['4:5', '4:5'], ['1:1', '1:1']].map(([id, label]) => `
                            <button type="button" class="upload-edit-pill ${state.uploadCrop === id ? 'active' : ''}" data-crop="${id}" onclick="setUploadCrop(this.dataset.crop)">${label}</button>
                        `).join('')}
                    </div>
                </div>
                <div class="upload-edit-row">
                    <span class="upload-edit-label">Zoom</span>
                    <input type="range" id="uploadZoomSlider" class="crop-zoom-slider" min="1" max="3" step="0.05" value="${state.uploadZoom || 1}" oninput="setUploadZoom(this.value)" aria-label="Zoom">
                    <button type="button" class="upload-edit-pill" onclick="rotateUploadImage()" title="Um 90° drehen">↻ 90°</button>
                    <button type="button" class="upload-edit-pill" onclick="resetUploadCrop()" title="Zurücksetzen">Reset</button>
                </div>
                <div class="upload-edit-row">
                    <span class="upload-edit-label">Look</span>
                    <div class="upload-edit-pills" id="uploadFilterPills">
                        ${Object.entries(ANALOG_FILTERS).map(([id, cfg]) => `
                            <button type="button" class="upload-edit-pill ${state.uploadFilter === id ? 'active' : ''}" data-filter="${id}" onclick="setUploadFilter(this.dataset.filter)">${cfg.label}</button>
                        `).join('')}
                    </div>
                </div>
            </div>
            <button type="button" class="prompt-chip-btn" onclick="applyWeeklyPromptToCaption()">✨ Impuls als Text übernehmen</button>
            <div style="position: relative;">
                <textarea id="captionInput" class="upload-caption-input" maxlength="${CAPTION_MAX}" placeholder="Erzähl kurz, was dahintersteckt (mit @name zum Erwähnen)..." oninput="document.getElementById('captionCounter').textContent = this.value.length; handleCaptionMentionInput(this, 'uploadCaptionMentionDropdown')"></textarea>
                <div class="tag-search-dropdown" id="uploadCaptionMentionDropdown"></div>
            </div>
            <div class="char-counter"><span id="captionCounter">0</span>/${CAPTION_MAX}</div>
            <div class="upload-tag-section">
                <input type="text" id="uploadTagInput" class="form-input" maxlength="35" placeholder="📍 Ort oder Stimmung (optional, z. B. Gardasee)">
                <div class="upload-tag-chips">
                    ${MOOD_TAGS.map(m => `<button type="button" class="upload-tag-chip" data-mood="${escapeHTML(m)}" onclick="selectUploadMoodTag(this)">${escapeHTML(m)}</button>`).join('')}
                </div>
                <div class="people-tag-box">
                    <input type="text" id="uploadPeopleTagInput" class="form-input" maxlength="30" placeholder="👥 Personen markieren (z. B. Lisa)..." oninput="searchPeopleForTag(this.value, 'upload')">
                    <div class="tag-search-dropdown" id="uploadPeopleTagDropdown"></div>
                    <div class="people-tag-chips" id="uploadPeopleTagChips"></div>
                </div>
            </div>
            <div class="upload-actions">
                <button type="button" class="btn btn-secondary" onclick="cancelUpload()">Abbrechen</button>
                <button type="button" id="postBtn" class="btn btn-primary" onclick="submitPost()">Posten</button>
            </div>
        </div>
    `;
    renderTaggedPeopleChips('upload');
    bindCropCanvasEvents();
    if (safePreview && cropSourceImg) drawCropPreviewCanvas();
}

function renderWeeklyBanner() {
    const banner = document.getElementById('weeklyBanner');
    if (!state.currentUser) {
        banner.innerHTML = '';
        return;
    }
    checkWeeklyLimit();
    const { week } = getISOWeekInfo(new Date());
    const prompt = getWeeklyPrompt();
    const festive = getFestiveSeasonInfo();
    const festiveRibbonHtml = festive.active
        ? `<div class="festive-ribbon"><span class="festive-ribbon-icon" aria-hidden="true">${festive.icon}</span><span>${escapeHTML(festive.ribbonText)}</span></div>`
        : '';

    if (state.weeklyPostDone) {
        const myPost = getMyPostThisWeek();
        banner.innerHTML = `
            ${festiveRibbonHtml}
            <div class="weekly-banner-top">
                <div class="weekly-icon posted">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                </div>
                <div class="weekly-info">
                    <h3>KW ${week} erledigt ✓</h3>
                    <p>Nächstes Foto in ${formatCountdown(state.nextPostAvailable)}</p>
                </div>
                ${myPost ? `
                    <button type="button" class="btn btn-secondary" style="padding: 7px 12px; font-size: 12px; border-radius: 999px;" data-post-id="${escapeHTML(myPost.id)}" onclick="openPostModal(this.dataset.postId)">Ansehen</button>
                ` : ''}
            </div>
        `;
    } else {
        banner.innerHTML = `
            ${festiveRibbonHtml}
            <div class="weekly-banner-top">
                <div class="weekly-icon can-post">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <circle cx="12" cy="12" r="3.5"/>
                        <circle cx="17.5" cy="6.5" r="1"/>
                    </svg>
                </div>
                <div class="weekly-info">
                    <h3>Dein Foto für KW ${week} wartet</h3>
                    <p>1 Moment pro Woche – noch offen</p>
                </div>
                <button type="button" class="weekly-cta-btn" onclick="switchView('upload')">Posten</button>
            </div>
            <div class="weekly-prompt-strip">
                <span class="weekly-prompt-tag">Impuls</span>
                <span class="weekly-prompt-text">„${escapeHTML(prompt)}“</span>
            </div>
        `;
    }
}

// --- Weekly Check-In Rail & Nudge ---
function getNudgeStorageKey(targetUserId) {
    return `wicture_nudge_${getISOWeekKey(new Date())}_${targetUserId}`;
}

function hasNudgedThisWeek(targetUserId) {
    try {
        return localStorage.getItem(getNudgeStorageKey(targetUserId)) === '1';
    } catch (e) {
        return false;
    }
}

function renderWeeklyCheckinRail() {
    const wrap = document.getElementById('weeklyCheckinRail');
    if (!wrap) return;
    if (!state.currentUser) {
        wrap.innerHTML = '';
        return;
    }

    const weekStart = getStartOfCurrentWeek();
    const curKey = getISOWeekKey(new Date());
    const postedMap = new Map();

    for (const p of state.posts) {
        if (p.timestamp >= weekStart || getISOWeekKey(new Date(p.timestamp)) === curKey) {
            const uid = String(p.user.id);
            if (!postedMap.has(uid)) postedMap.set(uid, p);
        }
    }

    // Eigene Karte + alle gefolgten Freunde sammeln
    const friendMap = new Map();
    for (const f of state.followingProfiles) {
        friendMap.set(String(f.id), f);
    }
    for (const p of state.posts) {
        const uid = String(p.user.id);
        if (state.following.has(uid) && !friendMap.has(uid)) {
            friendMap.set(uid, {
                id: uid,
                username: p.user.username,
                displayName: p.user.displayName,
                color: p.user.color,
                avatarUrl: p.user.avatarUrl
            });
        }
    }

    const friends = Array.from(friendMap.values());
    if (friends.length === 0) {
        wrap.innerHTML = '';
        return;
    }

    const postedFriends = friends.filter(f => postedMap.has(String(f.id)));
    const pendingFriends = friends.filter(f => !postedMap.has(String(f.id)));
    const ordered = [...postedFriends, ...pendingFriends];

    const myPost = postedMap.get(String(state.currentUser.id));
    const postedTotal = postedFriends.length + (myPost ? 1 : 0);
    const totalCount = friends.length + 1;

    const selfColor = sanitizeColor(state.currentUser.color);
    const selfHtml = `
        <button type="button" class="checkin-item ${myPost ? '' : 'is-pending'}"
            onclick="${myPost ? `openPostModal('${escapeHTML(myPost.id)}')` : `switchView('upload')`}">
            <div class="checkin-ring ${myPost ? 'posted' : 'pending'}">
                <div class="checkin-avatar" style="background: ${selfColor}22; color: ${selfColor};">
                    ${renderAvatarInner(state.currentUser.avatarUrl, state.currentUser.displayName, state.currentUser.username)}
                </div>
                <span class="checkin-badge ${myPost ? 'done' : 'nudge'}">${myPost ? '✓' : '+'}</span>
            </div>
            <span class="checkin-name">Du</span>
        </button>
    `;

    const friendsHtml = ordered.map(friend => {
        const fid = String(friend.id);
        const post = postedMap.get(fid);
        const color = sanitizeColor(friend.color);
        const nudged = hasNudgedThisWeek(fid);
        if (post) {
            return `
                <button type="button" class="checkin-item" data-post-id="${escapeHTML(post.id)}" onclick="openPostModal(this.dataset.postId)">
                    <div class="checkin-ring posted">
                        <div class="checkin-avatar" style="background: ${color}22; color: ${color};">
                            ${renderAvatarInner(friend.avatarUrl, friend.displayName, friend.username)}
                        </div>
                        <span class="checkin-badge done">✓</span>
                    </div>
                    <span class="checkin-name">${escapeHTML(friend.username)}</span>
                </button>
            `;
        }
        return `
            <button type="button" class="checkin-item is-pending" data-uid="${escapeHTML(fid)}" onclick="openNudgeModal(this.dataset.uid)">
                <div class="checkin-ring pending">
                    <div class="checkin-avatar" style="background: ${color}22; color: ${color};">
                        ${renderAvatarInner(friend.avatarUrl, friend.displayName, friend.username)}
                    </div>
                    <span class="checkin-badge nudge">${nudged ? '✓' : '👋'}</span>
                </div>
                <span class="checkin-name">${escapeHTML(friend.username)}</span>
            </button>
        `;
    }).join('');

    wrap.innerHTML = `
        <div class="checkin-rail-header">
            <span>Diese Woche</span>
            <span class="checkin-rail-count">${postedTotal} von ${totalCount} geteilt</span>
        </div>
        <div class="checkin-rail">
            ${selfHtml}
            ${friendsHtml}
        </div>
    `;
}

function openNudgeModal(userId) {
    const uidStr = String(userId);
    let friend = state.followingProfiles.find(f => String(f.id) === uidStr);
    if (!friend) {
        const fromPost = state.posts.find(p => String(p.user.id) === uidStr);
        if (fromPost) friend = fromPost.user;
    }
    if (!friend) return;
    const modal = document.getElementById('nudgeModal');
    const content = document.getElementById('nudgeModalContent');
    const color = sanitizeColor(friend.color);
    const { week } = getISOWeekInfo(new Date());
    const alreadyNudged = hasNudgedThisWeek(friend.id);

    content.innerHTML = `
        <div class="profile-avatar" style="width: 68px; height: 68px; margin: 0 auto 14px; background: ${color}22; color: ${color}; border-style: dashed;">
            ${renderAvatarInner(friend.avatarUrl, friend.displayName, friend.username)}
        </div>
        <h3 style="font-family: var(--font-family-editorial); font-size: 19px; margin-bottom: 6px;">${escapeHTML(friend.displayName)}</h3>
        <p style="font-size: 13px; color: var(--color-text-secondary); margin-bottom: 20px; line-height: 1.45;">
            @${escapeHTML(friend.username)} hat für KW ${week} noch kein Wochenfoto geteilt.
        </p>
        <div style="display: flex; flex-direction: column; gap: 8px;">
            <button type="button" id="nudgeSendBtn" class="btn btn-primary" ${alreadyNudged ? 'disabled' : ''}
                data-uid="${escapeHTML(String(friend.id))}"
                data-username="${escapeHTML(friend.username)}"
                onclick="sendNudge(this.dataset.uid, this.dataset.username)">
                ${alreadyNudged ? 'Diese Woche bereits angestupst ✓' : 'Freundlich anstupsen 👋'}
            </button>
            <button type="button" class="btn btn-secondary"
                data-username="${escapeHTML(friend.username)}"
                onclick="closeNudgeModal(); viewUserProfile(this.dataset.username)">
                Profil ansehen
            </button>
            <button type="button" onclick="closeNudgeModal()" style="background: none; border: none; color: var(--color-text-secondary); font-size: 13px; padding: 6px; cursor: pointer; font-family: inherit;">
                Schließen
            </button>
        </div>
    `;

    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'nudge' }, '', '');
}

function closeNudgeModal() {
    const modal = document.getElementById('nudgeModal');
    if (modal) modal.classList.remove('open');
}

async function sendNudge(targetUserId, targetUsername) {
    if (!state.currentUser || hasNudgedThisWeek(targetUserId)) return;
    const btn = document.getElementById('nudgeSendBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Wird angestupst...'; }

    try {
        const { error } = await supabaseClient.from('notifications').insert([{
            user_id: targetUserId,
            actor_id: state.currentUser.id,
            type: 'nudge',
            post_id: null
        }]);
        if (error) throw error;

        try { localStorage.setItem(getNudgeStorageKey(targetUserId), '1'); } catch (e) {}
        closeNudgeModal();
        renderWeeklyCheckinRail();
        showToast(`@${targetUsername} angestupst 👋`);
    } catch (err) {
        console.error('Nudge Fehler:', err);
        if (btn) { btn.disabled = false; btn.textContent = 'Freundlich anstupsen 👋'; }
        showToast('Anstupsen derzeit nicht aktiv.');
    }
}

// --- Weekly Recap Card (Vorwoche) ---
function getPrevWeekKey() {
    const d = getStartOfWeekDate(new Date());
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - 7);
    const info = getISOWeekInfo(d);
    return { key: `${info.year}-${info.week}`, week: info.week, year: info.year };
}

function dismissWeeklyRecap(weekKey) {
    try { localStorage.setItem('wicture_recap_dismissed_' + weekKey, '1'); } catch (e) {}
    const el = document.getElementById('weeklyRecapCard');
    if (el) el.innerHTML = '';
}

function renderWeeklyRecap() {
    const wrap = document.getElementById('weeklyRecapCard');
    if (!wrap) return;
    if (!state.currentUser) {
        wrap.innerHTML = '';
        return;
    }

    const prev = getPrevWeekKey();
    try {
        if (localStorage.getItem('wicture_recap_dismissed_' + prev.key) === '1') {
            wrap.innerHTML = '';
            return;
        }
    } catch (e) {}

    const prevPosts = state.posts.filter(p =>
        (String(p.user.id) === String(state.currentUser.id) || state.following.has(String(p.user.id))) &&
        getISOWeekKey(new Date(p.timestamp)) === prev.key
    );

    if (prevPosts.length === 0) {
        wrap.innerHTML = '';
        return;
    }

    const totalLikes = prevPosts.reduce((s, p) => s + (p.likes || 0), 0);
    const topPost = [...prevPosts].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0];
    const safeThumb = sanitizeUrl(topPost.image);

    wrap.innerHTML = `
        <div class="weekly-recap-card">
            ${safeThumb ? `<img class="recap-thumb" src="${escapeHTML(safeThumb)}" alt="Highlight KW ${prev.week}" data-post-id="${escapeHTML(topPost.id)}" onclick="openPostModal(this.dataset.postId)">` : ''}
            <div class="recap-body" data-post-id="${escapeHTML(topPost.id)}" onclick="openPostModal(this.dataset.postId)">
                <div class="recap-eyebrow">Rückblick · KW ${prev.week}</div>
                <div class="recap-title">${prevPosts.length} ${prevPosts.length === 1 ? 'Wochenfoto' : 'Wochenfotos'} · ${totalLikes} Likes</div>
                <div class="recap-meta">Highlight von @${escapeHTML(topPost.user.username)} ansehen →</div>
            </div>
            <button type="button" class="btn-icon" style="width: 30px; height: 30px; color: var(--color-text-secondary);" data-key="${escapeHTML(prev.key)}" onclick="dismissWeeklyRecap(this.dataset.key)" aria-label="Rückblick schließen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        </div>
    `;
}

// --- Wicture 2.4: Push Nudge, Monthly Recap / Year Wrapped, Time Capsule Memory, Suggested People & Archive ZIP ---
function dismissPushNudge() {
    try { localStorage.setItem('wicture_push_nudge_dismissed', '1'); } catch (e) {}
    const el = document.getElementById('pushNudgeCard');
    if (el) el.innerHTML = '';
}

function dismissAvatarNudge() {
    try { localStorage.setItem('wicture_avatar_nudge_dismissed', '1'); } catch (e) {}
    const el = document.getElementById('pushNudgeCard');
    if (el) el.innerHTML = '';
}

function renderPushNudgeCard() {
    const el = document.getElementById('pushNudgeCard');
    if (!el) return;
    if (!state.currentUser) {
        el.innerHTML = '';
        return;
    }

    let pushDismissed = false;
    let avatarDismissed = false;
    try {
        pushDismissed = localStorage.getItem('wicture_push_nudge_dismissed') === '1';
        avatarDismissed = localStorage.getItem('wicture_avatar_nudge_dismissed') === '1';
    } catch (e) {}

    const iosBrowser = isIosBrowserWithoutPwa();
    const canShowPush = !state.pushEnabled
        && !pushDismissed
        && !(typeof Notification !== 'undefined' && Notification.permission === 'denied')
        && (iosBrowser || isWebPushSupported());

    if (canShowPush) {
        el.innerHTML = `
            <div class="feed-highlight-card">
                <div style="font-size: 24px; line-height: 1; flex-shrink: 0;">🔔</div>
                <div class="feed-highlight-body">
                    <div class="feed-highlight-eyebrow">Ruhige Benachrichtigungen</div>
                    <div class="feed-highlight-title">${iosBrowser ? 'Als App sichern für Push-Nachrichten' : 'Nichts Wichtiges verpassen'}</div>
                    <div class="feed-highlight-sub">${iosBrowser
                        ? 'Tippe in Safari auf Teilen → „Zum Home-Bildschirm“, dann kannst du ruhige Pushs einschalten.'
                        : 'Nur Chat, Kommentare, Anstupsen & Wochenstart – kein Like-Gebimmel.'}</div>
                    <div class="feed-highlight-actions">
                        ${iosBrowser
                            ? `<button type="button" class="collage-btn story-btn" onclick="dismissPushNudge()">Verstanden</button>`
                            : `<button type="button" class="collage-btn story-btn" onclick="togglePushNotifications()">Aktivieren</button>
                               <button type="button" class="collage-btn" onclick="dismissPushNudge()">Später</button>`}
                    </div>
                </div>
            </div>
        `;
        return;
    }

    if (!state.currentUser.avatarUrl && !avatarDismissed) {
        el.innerHTML = `
            <div class="feed-highlight-card">
                <div style="font-size: 24px; line-height: 1; flex-shrink: 0;">📷</div>
                <div class="feed-highlight-body">
                    <div class="feed-highlight-eyebrow">Dein Profil</div>
                    <div class="feed-highlight-title">Profilbild hinzufügen?</div>
                    <div class="feed-highlight-sub">Damit deine Freunde dich im Feed und bei Kommentaren direkt erkennen.</div>
                    <div class="feed-highlight-actions">
                        <button type="button" class="collage-btn story-btn" onclick="openEditProfileModal()">Bild wählen</button>
                        <button type="button" class="collage-btn" onclick="dismissAvatarNudge()">Später</button>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    el.innerHTML = '';
}

function getMonthlyRecapContext() {
    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth(); // 0..11
    const year = now.getFullYear();

    // Jahres-Wrapped zwischen 20. Dez und 7. Jan
    if ((month === 11 && day >= 20) || (month === 0 && day <= 7)) {
        const targetYear = month === 0 ? year - 1 : year;
        return {
            mode: 'year',
            key: `year_${targetYear}`,
            year: targetYear,
            label: `Wicture Wrapped ${targetYear}`,
            eyebrow: `✨ Jahresrückblick ${targetYear}`
        };
    }

    // Monatsrückblick an den ersten 10 Tagen jedes Monats (z. B. 1. Dezember -> November!)
    if (day <= 10) {
        const prevDate = new Date(year, month - 1, 1);
        const pYear = prevDate.getFullYear();
        const pMonth = prevDate.getMonth();
        return {
            mode: 'month',
            key: `month_${pYear}_${pMonth + 1}`,
            year: pYear,
            monthIndex: pMonth,
            monthName: MONTH_NAMES_DE[pMonth],
            label: `Dein ${MONTH_NAMES_DE[pMonth]} ${pYear}`,
            eyebrow: `🗓️ Monatsrückblick · ${MONTH_NAMES_DE[pMonth]}`
        };
    }
    return null;
}

function dismissMonthlyRecap(key) {
    try { localStorage.setItem('wicture_monthly_dismissed_' + key, '1'); } catch (e) {}
    const el = document.getElementById('monthlyRecapCard');
    if (el) el.innerHTML = '';
}

function getPostsForRecapContext(ctx, ownOnly = false) {
    if (!ctx || !state.currentUser) return [];
    const myId = String(state.currentUser.id);
    return state.posts.filter(p => {
        const isOwn = String(p.user.id) === myId;
        if (ownOnly && !isOwn) return false;
        if (!ownOnly && !isOwn && !state.following.has(String(p.user.id))) return false;
        const d = new Date(p.timestamp);
        if (ctx.mode === 'year') return d.getFullYear() === ctx.year;
        return d.getFullYear() === ctx.year && d.getMonth() === ctx.monthIndex;
    });
}

function renderMonthlyRecap() {
    const wrap = document.getElementById('monthlyRecapCard');
    if (!wrap) return;
    if (!state.currentUser) {
        wrap.innerHTML = '';
        return;
    }
    const ctx = getMonthlyRecapContext();
    if (!ctx) {
        wrap.innerHTML = '';
        return;
    }
    try {
        if (localStorage.getItem('wicture_monthly_dismissed_' + ctx.key) === '1') {
            wrap.innerHTML = '';
            return;
        }
    } catch (e) {}

    const ownPosts = getPostsForRecapContext(ctx, true);
    const circlePosts = getPostsForRecapContext(ctx, false);
    if (ownPosts.length === 0 && circlePosts.length < 2) {
        wrap.innerHTML = '';
        return;
    }

    const targetList = ownPosts.length > 0 ? ownPosts : circlePosts;
    const totalLikes = targetList.reduce((s, p) => s + (p.likes || 0), 0);
    const topPost = [...targetList].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0];
    const safeThumb = topPost ? sanitizeUrl(topPost.image) : '';

    wrap.innerHTML = `
        <div class="feed-highlight-card monthly">
            ${safeThumb ? `<img class="feed-highlight-thumb" src="${escapeHTML(safeThumb)}" alt="${escapeHTML(ctx.label)}" data-post-id="${escapeHTML(topPost.id)}" onclick="openPostModal(this.dataset.postId)">` : ''}
            <div class="feed-highlight-body">
                <div class="feed-highlight-eyebrow">${escapeHTML(ctx.eyebrow)}</div>
                <div class="feed-highlight-title">${escapeHTML(ctx.label)}</div>
                <div class="feed-highlight-sub">
                    ${ownPosts.length > 0
                        ? `${ownPosts.length} eigene ${ownPosts.length === 1 ? 'Woche' : 'Wochen'} · ${totalLikes} Likes`
                        : `${circlePosts.length} Momente im Freundeskreis · ${totalLikes} Likes`}
                </div>
                <div class="feed-highlight-actions">
                    ${ctx.mode === 'year' && ownPosts.length > 0
                        ? `<button type="button" class="collage-btn story-btn" data-year="${ctx.year}" onclick="openWrappedModal(Number(this.dataset.year))">✨ Wrapped starten</button>
                           <button type="button" class="collage-btn" onclick="exportMonthlyStoryCard()">📲 Story-Karte</button>`
                        : ownPosts.length > 0
                            ? `<button type="button" class="collage-btn story-btn" onclick="exportMonthlyStoryCard()">📲 Story-Karte (9:16)</button>`
                            : `<button type="button" class="collage-btn story-btn" data-post-id="${escapeHTML(topPost.id)}" onclick="openPostModal(this.dataset.postId)">Highlight ansehen</button>`}
                </div>
            </div>
            <button type="button" class="btn-icon" style="width: 30px; height: 30px; color: var(--color-text-secondary); align-self: flex-start;" data-key="${escapeHTML(ctx.key)}" onclick="dismissMonthlyRecap(this.dataset.key)" aria-label="Rückblick schließen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        </div>
    `;
}

// --- Interaktives 4-Slide Jahres-Wrapped ---
function openWrappedModal(year = new Date().getFullYear()) {
    if (!state.currentUser) return;
    state.wrappedYear = year;
    state.wrappedSlide = 0;
    const modal = document.getElementById('wrappedModal');
    if (!modal) return;
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'wrapped' }, '', '');
    renderWrappedSlide();
}

function closeWrappedModal() {
    const modal = document.getElementById('wrappedModal');
    if (modal) modal.classList.remove('open');
}

function wrappedStep(delta) {
    const next = state.wrappedSlide + delta;
    if (next < 0) return;
    if (next > 3) {
        closeWrappedModal();
        return;
    }
    state.wrappedSlide = next;
    renderWrappedSlide();
}

function renderWrappedSlide() {
    if (!state.currentUser) return;
    const year = state.wrappedYear || new Date().getFullYear();
    const slide = state.wrappedSlide || 0;
    const myId = String(state.currentUser.id);

    // Alle eigenen Posts des Jahres (aus state.posts + state.profilePosts dedupliziert)
    const seen = new Set();
    const ownYearPosts = [];
    [...(state.posts || []), ...(state.profilePosts || [])].forEach(p => {
        if (String(p.user.id) !== myId) return;
        if (seen.has(String(p.id))) return;
        const info = getISOWeekInfo(new Date(p.timestamp));
        if (info.year === year) {
            seen.add(String(p.id));
            ownYearPosts.push(p);
        }
    });
    ownYearPosts.sort((a, b) => b.timestamp - a.timestamp);

    const totalWeeks = getISOWeekInfo(new Date(year, 11, 28)).week;
    const weekSet = new Set(ownYearPosts.map(p => getISOWeekInfo(new Date(p.timestamp)).week));
    const totalLikes = ownYearPosts.reduce((s, p) => s + (p.likes || 0), 0);
    const totalComments = ownYearPosts.reduce((s, p) => s + (p.commentCount || 0), 0);

    // Längste zusammenhängende Wochen-Serie in diesem Jahr
    const sortedWeeks = [...weekSet].sort((a, b) => a - b);
    let longestStreak = 0, curStreak = 0, prevW = -10;
    for (const w of sortedWeeks) {
        curStreak = (w === prevW + 1) ? curStreak + 1 : 1;
        if (curStreak > longestStreak) longestStreak = curStreak;
        prevW = w;
    }

    const topPost = [...ownYearPosts].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0] || null;

    // Häufigste Stimmung/Tag
    const tagCounts = new Map();
    ownYearPosts.forEach(p => {
        const t = (p.tag || '').trim();
        if (t) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
    const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

    const progEl = document.getElementById('wrappedProgressRow');
    if (progEl) {
        progEl.innerHTML = [0, 1, 2, 3].map(i => `<div class="wrapped-progress-seg ${i <= slide ? 'active' : ''}"></div>`).join('');
    }
    const topLbl = document.getElementById('wrappedTopLabel');
    if (topLbl) topLbl.textContent = `WICTURE WRAPPED · ${year}`;

    const stage = document.getElementById('wrappedStage');
    const nav = document.getElementById('wrappedNav');
    if (!stage || !nav) return;

    if (ownYearPosts.length === 0) {
        stage.innerHTML = `
            <div class="wrapped-kicker">Dein Jahr ${year}</div>
            <div class="wrapped-title">Noch ganz ruhig in ${year} 📸</div>
            <div class="wrapped-sub">Sobald du deine ersten Wochenfotos geteilt hast, wartet hier dein persönlicher Jahresrückblick.</div>
        `;
        nav.innerHTML = `<button type="button" class="wrapped-nav-btn primary" onclick="closeWrappedModal()">Zurück</button>`;
        return;
    }

    if (slide === 0) {
        stage.innerHTML = `
            <div class="wrapped-kicker">Dein Jahr in Zahlen</div>
            <div class="wrapped-title">${weekSet.size} echte ${weekSet.size === 1 ? 'Woche' : 'Wochen'} in ${year}</div>
            <div class="wrapped-sub">Ein ruhiger Blick zurück auf deine festgehaltenen Momente – ganz ohne Algorithmus.</div>
            <div class="wrapped-stats-grid">
                <div class="wrapped-stat-box">
                    <div class="wrapped-stat-num">${weekSet.size} / ${totalWeeks}</div>
                    <div class="wrapped-stat-lbl">Wochen festgehalten</div>
                </div>
                <div class="wrapped-stat-box">
                    <div class="wrapped-stat-num">🔥 ${longestStreak}</div>
                    <div class="wrapped-stat-lbl">Längste Serie (Wochen)</div>
                </div>
                <div class="wrapped-stat-box">
                    <div class="wrapped-stat-num">❤️ ${totalLikes}</div>
                    <div class="wrapped-stat-lbl">Likes erhalten</div>
                </div>
                <div class="wrapped-stat-box">
                    <div class="wrapped-stat-num">💬 ${totalComments}</div>
                    <div class="wrapped-stat-lbl">Kommentare</div>
                </div>
            </div>
        `;
    } else if (slide === 1) {
        const safeImg = topPost ? sanitizeUrl(topPost.image) : '';
        const kwStr = topPost ? getShortKWLabel(topPost.timestamp) : '';
        stage.innerHTML = `
            <div class="wrapped-kicker">Dein Highlight-Moment ${year}</div>
            <div class="wrapped-title">Meistgeliktes Foto ⭐</div>
            ${safeImg ? `<img class="wrapped-hero-img" src="${escapeHTML(safeImg)}" alt="Top Foto ${year}">` : ''}
            <div style="font-size: 13px; font-weight: 700; color: #7ee8f2; margin-bottom: 4px;">
                ${escapeHTML(kwStr)} · ❤️ ${topPost.likes || 0} Likes${topPost.tag ? ` · ${escapeHTML(topPost.tag)}` : ''}
            </div>
            <div class="wrapped-sub">${escapeHTML(topPost.caption || 'Dein Lieblingsmoment des Jahres')}</div>
        `;
    } else if (slide === 2) {
        let cells = '';
        for (let w = 1; w <= totalWeeks; w++) {
            cells += `<span class="wrapped-mosaic-cell ${weekSet.has(w) ? 'on' : ''}"></span>`;
        }
        stage.innerHTML = `
            <div class="wrapped-kicker">52-Wochen-Mosaik</div>
            <div class="wrapped-title">Dein ${year} auf einen Blick</div>
            <div class="wrapped-mosaic-grid">${cells}</div>
            ${topTags.length > 0 ? `
                <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-bottom: 10px;">
                    ${topTags.map(([t, c]) => `<span style="background: rgba(255,255,255,0.14); padding: 5px 11px; border-radius: 99px; font-size: 12px; font-weight: 600;">${escapeHTML(t)} (${c}×)</span>`).join('')}
                </div>
            ` : ''}
            <div class="wrapped-sub">Jedes leuchtende Feld ist eine Woche, die du für immer festgehalten hast.</div>
        `;
    } else {
        stage.innerHTML = `
            <div class="wrapped-kicker">Danke für ein echtes ${year} ✨</div>
            <div class="wrapped-title">Auf ${year + 1}, Woche für Woche!</div>
            <div class="wrapped-sub" style="margin-bottom: 22px;">Teile deine 9:16-Jahreskarte mit deinen Freunden oder lade sie über deinen Link für ${year + 1} ein.</div>
            <button type="button" class="wrapped-nav-btn primary" style="width: 100%; max-width: 300px; margin-bottom: 10px;" onclick="exportWrappedStoryCard(${year})">
                📲 9:16-Jahreskarte teilen
            </button>
            <button type="button" class="wrapped-nav-btn" style="width: 100%; max-width: 300px;" onclick="inviteFriends()">
                🤝 Freunde für ${year + 1} einladen
            </button>
        `;
    }

    nav.innerHTML = `
        <button type="button" class="wrapped-nav-btn" onclick="wrappedStep(-1)" ${slide === 0 ? 'disabled' : ''}>← Zurück</button>
        <button type="button" class="wrapped-nav-btn primary" onclick="wrappedStep(1)">${slide === 3 ? 'Fertig ✨' : 'Weiter →'}</button>
    `;
}

async function exportWrappedStoryCard(year) {
    if (!state.currentUser) return;
    const prevCtx = {
        mode: 'year',
        key: `year_${year}`,
        year: year,
        label: `Wicture Wrapped ${year}`,
        eyebrow: `WICTURE WRAPPED  ·  ${year}`
    };
    const ownPosts = getPostsForRecapContext(prevCtx, true);
    if (!ownPosts.length) return showToast(`Keine eigenen Fotos in ${year}.`);
    // Temporarily set wrappedYear context and reuse exportMonthlyStoryCard for year
    await exportYearWrappedImage(year, ownPosts);
}

async function exportYearWrappedImage(year, ownPosts) {
    showToast(`Jahreskarte ${year} wird erstellt...`);
    try {
        const pickCount = ownPosts.length >= 9 ? 9 : ownPosts.length >= 6 ? 6 : ownPosts.length >= 4 ? 4 : ownPosts.length;
        const posts = ownPosts.slice(0, pickCount);
        const totalLikes = ownPosts.reduce((s, p) => s + (p.likes || 0), 0);
        const totalWeeks = getISOWeekInfo(new Date(year, 11, 28)).week;
        const weekSet = new Set(ownPosts.map(p => getISOWeekInfo(new Date(p.timestamp)).week));

        const W = 1080, H = 1920, pad = 72, innerW = W - pad * 2;
        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx2d = canvas.getContext('2d');

        const bgGrad = ctx2d.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#132D33');
        bgGrad.addColorStop(0.55, '#194D57');
        bgGrad.addColorStop(1, '#142022');
        ctx2d.fillStyle = bgGrad;
        ctx2d.fillRect(0, 0, W, H);

        ctx2d.fillStyle = '#7EE8F2';
        ctx2d.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText(`WICTURE WRAPPED  ·  ${year}`, pad, 132);

        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.font = '600 62px Georgia, serif';
        ctx2d.fillText(`Mein Jahr ${year}`, pad, 208);

        ctx2d.fillStyle = 'rgba(255,255,255,0.82)';
        ctx2d.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText(`@${state.currentUser.username}  ·  ${weekSet.size} / ${totalWeeks} Wochen  ·  ❤️ ${totalLikes}`, pad, 260);

        const cardX = pad, cardY = 304, cardW = innerW, cardH = 1044;
        ctx2d.save();
        drawRoundedRectPath(ctx2d, cardX, cardY, cardW, cardH, 34);
        ctx2d.fillStyle = 'rgba(255,255,255,0.10)';
        ctx2d.fill();
        ctx2d.lineWidth = 2;
        ctx2d.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx2d.stroke();
        ctx2d.restore();

        const images = await Promise.all(posts.map(p => loadCrossOriginImage(sanitizeUrl(p.image)).catch(() => null)));
        const boxX = cardX + 26, boxY = cardY + 26, boxW = cardW - 52, boxH = cardH - 52;
        const rects = [];
        if (pickCount === 1) {
            rects.push({ x: boxX, y: boxY, w: boxW, h: boxH });
        } else if (pickCount === 2) {
            const gap = 22, rh = Math.floor((boxH - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: rh }, { x: boxX, y: boxY + rh + gap, w: boxW, h: rh });
        } else if (pickCount === 3) {
            const gap = 22, topH = 510, botH = boxH - topH - gap, halfW = Math.floor((boxW - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: topH }, { x: boxX, y: boxY + topH + gap, w: halfW, h: botH }, { x: boxX + halfW + gap, y: boxY + topH + gap, w: halfW, h: botH });
        } else {
            const cols = pickCount === 9 ? 3 : 2, rows = Math.ceil(pickCount / cols), gap = pickCount === 9 ? 18 : 22;
            const tw = Math.floor((boxW - gap * (cols - 1)) / cols), th = Math.floor((boxH - gap * (rows - 1)) / rows);
            for (let i = 0; i < pickCount; i++) rects.push({ x: boxX + (i % cols) * (tw + gap), y: boxY + Math.floor(i / cols) * (th + gap), w: tw, h: th });
        }

        rects.forEach((rect, idx) => {
            const img = images[idx], post = posts[idx];
            ctx2d.save();
            drawRoundedRectPath(ctx2d, rect.x, rect.y, rect.w, rect.h, 20);
            ctx2d.clip();
            ctx2d.fillStyle = 'rgba(255,255,255,0.12)';
            ctx2d.fillRect(rect.x, rect.y, rect.w, rect.h);
            if (img) {
                const scale = Math.max(rect.w / img.naturalWidth, rect.h / img.naturalHeight);
                const sw = img.naturalWidth * scale, sh = img.naturalHeight * scale;
                ctx2d.drawImage(img, rect.x + (rect.w - sw) / 2, rect.y + (rect.h - sh) / 2, sw, sh);
            }
            const kwLabel = getShortKWLabel(post.timestamp);
            ctx2d.font = '700 22px -apple-system, BlinkMacSystemFont, sans-serif';
            const pillW = ctx2d.measureText(kwLabel).width + 26;
            drawRoundedRectPath(ctx2d, rect.x + 14, rect.y + rect.h - 52, pillW, 36, 18);
            ctx2d.fillStyle = 'rgba(19,45,51,0.78)';
            ctx2d.fill();
            ctx2d.fillStyle = '#FFFFFF';
            ctx2d.fillText(kwLabel, rect.x + 27, rect.y + rect.h - 27);
            ctx2d.restore();
        });

        // 52-week mosaic strip
        const mCardY = 1380, mCardH = 236;
        drawRoundedRectPath(ctx2d, cardX, mCardY, cardW, mCardH, 28);
        ctx2d.fillStyle = 'rgba(255,255,255,0.10)';
        ctx2d.fill();
        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.font = '700 24px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText(`52-Wochen-Mosaik ${year}`, cardX + 32, mCardY + 46);
        const mCols = 13, mGap = 10, mPadX = 32;
        const mCellW = Math.floor((cardW - mPadX * 2 - mGap * (mCols - 1)) / mCols);
        for (let w = 1; w <= totalWeeks; w++) {
            const c = (w - 1) % mCols, r = Math.floor((w - 1) / mCols);
            drawRoundedRectPath(ctx2d, cardX + mPadX + c * (mCellW + mGap), mCardY + 68 + r * (28 + mGap), mCellW, 28, 7);
            ctx2d.fillStyle = weekSet.has(w) ? '#5EEAD4' : 'rgba(255,255,255,0.16)';
            ctx2d.fill();
        }

        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = 'rgba(255,255,255,0.78)';
        ctx2d.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText('Ein Foto pro Woche. Nicht mehr, nicht weniger.', W / 2, 1698);
        drawRoundedRectPath(ctx2d, (W - 340) / 2, 1738, 340, 76, 38);
        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.fill();
        ctx2d.fillStyle = '#132D33';
        ctx2d.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText('wicture.app', W / 2, 1787);
        ctx2d.textAlign = 'left';

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.93));
        const fileName = `wicture_wrapped_${year}_${state.currentUser.username}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `Wicture Wrapped ${year}`, text: `Mein Jahr ${year} auf Wicture ✨ ${getPersonalInviteUrl()}` });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = fileName; a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast(`Jahreskarte ${year} gespeichert! ✨`);
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') showToast('Jahreskarte konnte nicht erstellt werden.');
    }
}

async function exportMonthlyStoryCard(customYear = null, customMonthIndex = null) {
    if (!state.currentUser) return;
    let ctx = getMonthlyRecapContext();
    if (customYear !== null && customMonthIndex !== null) {
        ctx = {
            mode: 'month',
            key: `month_${customYear}_${customMonthIndex + 1}`,
            year: customYear,
            monthIndex: customMonthIndex,
            monthName: MONTH_NAMES_DE[customMonthIndex],
            label: `Mein ${MONTH_NAMES_DE[customMonthIndex]} ${customYear}`,
            eyebrow: `WICTURE  ·  ${MONTH_NAMES_DE[customMonthIndex].toUpperCase()} ${customYear}`
        };
    }
    if (!ctx) {
        const prev = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
        ctx = {
            mode: 'month',
            key: `month_${prev.getFullYear()}_${prev.getMonth() + 1}`,
            year: prev.getFullYear(),
            monthIndex: prev.getMonth(),
            monthName: MONTH_NAMES_DE[prev.getMonth()],
            label: `Mein ${MONTH_NAMES_DE[prev.getMonth()]} ${prev.getFullYear()}`,
            eyebrow: `WICTURE  ·  ${MONTH_NAMES_DE[prev.getMonth()].toUpperCase()} ${prev.getFullYear()}`
        };
    }

    const ownPosts = getPostsForRecapContext(ctx, true);
    if (!ownPosts.length) {
        showToast('Keine eigenen Fotos in diesem Zeitraum.');
        return;
    }

    showToast(`${ctx.mode === 'year' ? 'Jahres' : 'Monats'}-Story wird erstellt...`);
    try {
        const pickCount = ownPosts.length >= 9 ? 9 : ownPosts.length >= 6 ? 6 : ownPosts.length >= 4 ? 4 : ownPosts.length;
        const posts = ownPosts.slice(0, pickCount);
        const totalLikes = ownPosts.reduce((s, p) => s + (p.likes || 0), 0);

        const W = 1080;
        const H = 1920;
        const pad = 72;
        const innerW = W - pad * 2;

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx2d = canvas.getContext('2d');

        ctx2d.fillStyle = '#F4F2EC';
        ctx2d.fillRect(0, 0, W, H);

        const g1 = ctx2d.createRadialGradient(W - 80, 140, 40, W - 80, 140, 560);
        g1.addColorStop(0, 'rgba(30, 123, 136, 0.12)');
        g1.addColorStop(1, 'rgba(30, 123, 136, 0)');
        ctx2d.fillStyle = g1;
        ctx2d.fillRect(0, 0, W, H);

        const g2 = ctx2d.createRadialGradient(120, H - 200, 40, 120, H - 200, 560);
        g2.addColorStop(0, 'rgba(217, 119, 6, 0.09)');
        g2.addColorStop(1, 'rgba(217, 119, 6, 0)');
        ctx2d.fillStyle = g2;
        ctx2d.fillRect(0, 0, W, H);

        ctx2d.fillStyle = '#1E7B88';
        ctx2d.font = '700 25px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText(
            ctx.mode === 'year' ? `WICTURE WRAPPED  ·  ${ctx.year}` : `WICTURE  ·  ${ctx.monthName.toUpperCase()} ${ctx.year}`,
            pad, 132
        );

        ctx2d.fillStyle = '#132D33';
        ctx2d.font = '600 60px Georgia, serif';
        ctx2d.fillText(ctx.mode === 'year' ? `Mein Jahr ${ctx.year}` : `Mein ${ctx.monthName}`, pad, 208);

        ctx2d.fillStyle = '#606A6F';
        ctx2d.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText(`@${state.currentUser.username}  ·  ${ownPosts.length} ${ownPosts.length === 1 ? 'Wochenfoto' : 'Wochenfotos'}  ·  ❤️ ${totalLikes}`, pad, 260);

        const cardX = pad;
        const cardY = 310;
        const cardW = innerW;
        const cardH = 1220;
        ctx2d.save();
        drawRoundedRectPath(ctx2d, cardX, cardY, cardW, cardH, 34);
        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.fill();
        ctx2d.lineWidth = 2;
        ctx2d.strokeStyle = '#E6E3DA';
        ctx2d.stroke();
        ctx2d.restore();

        const images = await Promise.all(posts.map(p => loadCrossOriginImage(sanitizeUrl(p.image)).catch(() => null)));
        const boxX = cardX + 28;
        const boxY = cardY + 28;
        const boxW = cardW - 56;
        const boxH = cardH - 56;

        const rects = [];
        if (pickCount === 1) {
            rects.push({ x: boxX, y: boxY, w: boxW, h: boxH });
        } else if (pickCount === 2) {
            const gap = 24;
            const rh = Math.floor((boxH - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: rh });
            rects.push({ x: boxX, y: boxY + rh + gap, w: boxW, h: rh });
        } else if (pickCount === 3) {
            const gap = 24;
            const topH = 600;
            const botH = boxH - topH - gap;
            const halfW = Math.floor((boxW - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: topH });
            rects.push({ x: boxX, y: boxY + topH + gap, w: halfW, h: botH });
            rects.push({ x: boxX + halfW + gap, y: boxY + topH + gap, w: halfW, h: botH });
        } else {
            const cols = pickCount === 9 ? 3 : 2;
            const rows = Math.ceil(pickCount / cols);
            const gap = pickCount === 9 ? 20 : 24;
            const tw = Math.floor((boxW - gap * (cols - 1)) / cols);
            const th = Math.floor((boxH - gap * (rows - 1)) / rows);
            for (let i = 0; i < pickCount; i++) {
                rects.push({ x: boxX + (i % cols) * (tw + gap), y: boxY + Math.floor(i / cols) * (th + gap), w: tw, h: th });
            }
        }

        rects.forEach((rect, idx) => {
            const img = images[idx];
            const post = posts[idx];
            ctx2d.save();
            drawRoundedRectPath(ctx2d, rect.x, rect.y, rect.w, rect.h, 22);
            ctx2d.clip();
            ctx2d.fillStyle = '#E6E3DA';
            ctx2d.fillRect(rect.x, rect.y, rect.w, rect.h);
            if (img) {
                const scale = Math.max(rect.w / img.naturalWidth, rect.h / img.naturalHeight);
                const sw = img.naturalWidth * scale;
                const sh = img.naturalHeight * scale;
                ctx2d.drawImage(img, rect.x + (rect.w - sw) / 2, rect.y + (rect.h - sh) / 2, sw, sh);
            }
            const kwLabel = getShortKWLabel(post.timestamp);
            ctx2d.font = '700 22px -apple-system, BlinkMacSystemFont, sans-serif';
            const pillW = ctx2d.measureText(kwLabel).width + 28;
            const pillH = 38;
            const px = rect.x + 16;
            const py = rect.y + rect.h - pillH - 16;
            drawRoundedRectPath(ctx2d, px, py, pillW, pillH, 19);
            ctx2d.fillStyle = 'rgba(19, 45, 51, 0.72)';
            ctx2d.fill();
            ctx2d.fillStyle = '#FFFFFF';
            ctx2d.fillText(kwLabel, px + 14, py + 26);
            ctx2d.restore();
        });

        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = '#606A6F';
        ctx2d.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText('Ein Foto pro Woche. Nicht mehr, nicht weniger.', W / 2, 1660);

        const badgeW = 340;
        const badgeH = 76;
        drawRoundedRectPath(ctx2d, (W - badgeW) / 2, 1706, badgeW, badgeH, 38);
        ctx2d.fillStyle = '#1E7B88';
        ctx2d.fill();
        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx2d.fillText('wicture.app', W / 2, 1755);
        ctx2d.textAlign = 'left';

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.93));
        if (!blob) throw new Error('Export fehlgeschlagen');

        const slug = ctx.mode === 'year' ? `wrapped_${ctx.year}` : `${ctx.monthName.toLowerCase()}_${ctx.year}`;
        const fileName = `wicture_${slug}_${state.currentUser.username}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        const inviteUrl = getPersonalInviteUrl();

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: ctx.label,
                text: `${ctx.label} auf Wicture 📸 ${inviteUrl}`
            });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast('Rückblick-Story gespeichert! 📲');
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') {
            console.error('Monats-Story Fehler:', err);
            showToast('Story-Karte konnte nicht erstellt werden.');
        }
    }
}

function dismissMemoryCard(dayKey) {
    try { localStorage.setItem('wicture_memory_dismissed_' + dayKey, '1'); } catch (e) {}
    const el = document.getElementById('memoryCard');
    if (el) el.innerHTML = '';
}

function renderMemoryCard() {
    const wrap = document.getElementById('memoryCard');
    if (!wrap) return;
    if (!state.currentUser) {
        wrap.innerHTML = '';
        return;
    }
    const today = new Date();
    const dayKey = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    try {
        if (localStorage.getItem('wicture_memory_dismissed_' + dayKey) === '1') {
            wrap.innerHTML = '';
            return;
        }
    } catch (e) {}

    const cutoff = Date.now() - 21 * MS_PER_DAY;
    const myId = String(state.currentUser.id);
    const candidates = state.posts.filter(p => String(p.user.id) === myId && p.timestamp <= cutoff);
    if (!candidates.length) {
        wrap.innerHTML = '';
        return;
    }

    // Bevorzuge "Vor 1 Jahr" (±7 Tage), sonst deterministische Tages-Erinnerung
    const oneYearAgo = Date.now() - 365 * MS_PER_DAY;
    const yearAgoMatch = candidates.find(p => Math.abs(p.timestamp - oneYearAgo) <= 7 * MS_PER_DAY);
    let picked = yearAgoMatch;
    if (!picked) {
        const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
        picked = candidates[seed % candidates.length];
    }

    const weeksAgo = Math.max(3, Math.round((Date.now() - picked.timestamp) / (7 * MS_PER_DAY)));
    const safeThumb = sanitizeUrl(picked.image);
    const kwStr = getShortKWLabel(picked.timestamp);
    const capPreview = picked.caption ? picked.caption.slice(0, 68) + (picked.caption.length > 68 ? '…' : '') : 'Tippe, um deinen Moment nochmal anzusehen →';

    wrap.innerHTML = `
        <div class="feed-highlight-card memory">
            ${safeThumb ? `<img class="feed-highlight-thumb" src="${escapeHTML(safeThumb)}" alt="Erinnerung ${escapeHTML(kwStr)}" data-post-id="${escapeHTML(picked.id)}" onclick="openPostModal(this.dataset.postId)">` : ''}
            <div class="feed-highlight-body" data-post-id="${escapeHTML(picked.id)}" onclick="openPostModal(this.dataset.postId)" style="cursor: pointer;">
                <div class="feed-highlight-eyebrow">🕰️ Zeitkapsel · ${yearAgoMatch ? 'Vor 1 Jahr' : `Vor ${weeksAgo} Wochen`} (${escapeHTML(kwStr)})</div>
                <div class="feed-highlight-title">Weißt du noch?</div>
                <div class="feed-highlight-sub">${escapeHTML(capPreview)}</div>
            </div>
            <button type="button" class="btn-icon" style="width: 30px; height: 30px; color: var(--color-text-secondary); align-self: flex-start;" data-day="${escapeHTML(dayKey)}" onclick="dismissMemoryCard(this.dataset.day)" aria-label="Erinnerung schließen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        </div>
    `;
}

async function loadSuggestedUsers() {
    if (!state.currentUser) {
        state.suggestedUsers = [];
        return;
    }
    try {
        const myId = String(state.currentUser.id);
        const followingArr = [...state.following];

        const [recentRes, fofRes] = await Promise.all([
            supabaseClient
                .from('users')
                .select('id, username, display_name, avatar_url, user_color, created_at')
                .order('created_at', { ascending: false })
                .limit(40),
            followingArr.length > 0
                ? supabaseClient
                    .from('follows')
                    .select('following_id')
                    .in('follower_id', followingArr)
                    .limit(200)
                : Promise.resolve({ data: [] })
        ]);

        const mutualCounts = {};
        (fofRes.data || []).forEach(r => {
            const fid = String(r.following_id);
            if (fid !== myId && !state.following.has(fid)) {
                mutualCounts[fid] = (mutualCounts[fid] || 0) + 1;
            }
        });

        const candidates = (recentRes.data || [])
            .filter(u => String(u.id) !== myId && !state.following.has(String(u.id)))
            .map(u => ({
                ...u,
                mutualCount: mutualCounts[String(u.id)] || 0
            }))
            .sort((a, b) => {
                if (b.mutualCount !== a.mutualCount) return b.mutualCount - a.mutualCount;
                return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            })
            .slice(0, 12);

        state.suggestedUsers = candidates;
        renderExplorePeople();
    } catch (e) {
        console.error('Vorschläge konnten nicht geladen werden:', e);
    }
}

function renderExplorePeople() {
    const wrap = document.getElementById('explorePeopleSection');
    if (!wrap) return;
    const list = (state.suggestedUsers || []).filter(u => !state.following.has(String(u.id)));
    if (!state.currentUser || list.length === 0) {
        wrap.innerHTML = '';
        return;
    }

    wrap.innerHTML = `
        <div class="explore-people-section">
            <div class="explore-people-header">
                <span>🤝 Neu &amp; Freunde deiner Freunde</span>
                <span style="font-weight: 500; font-size: 11px;">${list.length} Vorschläge</span>
            </div>
            <div class="explore-people-rail">
                ${list.map(u => {
                    const color = sanitizeColor(u.user_color);
                    const uname = escapeHTML(u.username || '');
                    const dname = escapeHTML(u.display_name || u.username || '');
                    const sub = u.mutualCount > 0
                        ? `${u.mutualCount} ${u.mutualCount === 1 ? 'gemeinsam' : 'gemeinsame'}`
                        : 'Neu bei Wicture';
                    return `
                        <div class="explore-person-card">
                            <div class="explore-person-avatar" style="background: ${color}22; color: ${color};"
                                data-username="${uname}" onclick="viewUserProfile(this.dataset.username)">
                                ${renderAvatarInner(u.avatar_url, u.display_name, u.username)}
                            </div>
                            <div class="explore-person-name" data-username="${uname}" onclick="viewUserProfile(this.dataset.username)">${dname}</div>
                            <div class="explore-person-sub">${escapeHTML(sub)}</div>
                            <button type="button" class="explore-follow-btn"
                                data-uid="${escapeHTML(String(u.id))}"
                                data-username="${uname}"
                                onclick="followSuggestedUser(this)">Folgen</button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

async function followSuggestedUser(btn) {
    if (!state.currentUser || !btn || btn.disabled) return;
    const uid = btn.dataset.uid;
    const username = btn.dataset.username;
    if (!uid || state.following.has(String(uid))) return;

    btn.disabled = true;
    btn.textContent = '✓ Folgt';
    btn.classList.add('following');

    try {
        const { error } = await supabaseClient
            .from('follows')
            .insert([{ follower_id: state.currentUser.id, following_id: uid }]);
        if (error) throw error;

        state.following.add(String(uid));
        const userObj = (state.suggestedUsers || []).find(u => String(u.id) === String(uid));
        if (userObj && !state.followingProfiles.some(p => String(p.id) === String(uid))) {
            state.followingProfiles.push({
                id: String(userObj.id),
                username: userObj.username,
                displayName: userObj.display_name || userObj.username,
                color: sanitizeColor(userObj.user_color),
                avatarUrl: userObj.avatar_url || ''
            });
        }
        sendNotification(uid, 'follow', null);
        renderWeeklyCheckinRail();
        renderFeed();
        showToast(`Du folgst jetzt @${username} ✨`);
    } catch (err) {
        console.error('Vorschlag-Follow Fehler:', err);
        btn.disabled = false;
        btn.textContent = 'Folgen';
        btn.classList.remove('following');
        showToast('Konnte nicht folgen.');
    }
}

function openLegalModal() {
    const m = document.getElementById('legalModal');
    if (m) m.classList.add('open');
}

function closeLegalModal() {
    const m = document.getElementById('legalModal');
    if (m) m.classList.remove('open');
}

// --- Zero-Dependency ZIP Builder (Store Method) für Fotoarchiv-Download ---
function crc32Bytes(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
        crc ^= bytes[i];
        for (let j = 0; j < 8; j++) {
            crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
        }
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildZipBlob(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
        const crc = crc32Bytes(data);
        const size = data.length;

        const localHeader = new ArrayBuffer(30 + nameBytes.length);
        const lv = new DataView(localHeader);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8
        lv.setUint16(8, 0, true);      // Store
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        new Uint8Array(localHeader, 30).set(nameBytes);

        localParts.push(new Uint8Array(localHeader), data);

        const centralHeader = new ArrayBuffer(46 + nameBytes.length);
        const cv = new DataView(centralHeader);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        new Uint8Array(centralHeader, 46).set(nameBytes);

        centralParts.push(new Uint8Array(centralHeader));
        offset += 30 + nameBytes.length + size;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
}

async function downloadMyPhotoArchive() {
    if (!state.currentUser) return;
    showToast('Dein Fotoarchiv wird gepackt... 📦');

    try {
        const { data: myPosts, error } = await supabaseClient
            .from('posts')
            .select('id, image_url, caption, tag, timestamp')
            .eq('user_id', state.currentUser.id)
            .order('timestamp', { ascending: false });

        if (error) throw error;
        if (!myPosts || !myPosts.length) {
            showToast('Du hast noch keine Fotos zum Exportieren.');
            return;
        }

        const entries = [];
        const journalLines = [
            `Wicture Fotoarchiv – @${state.currentUser.username}`,
            `Exportiert am ${new Date().toLocaleDateString('de-DE')}`,
            `Anzahl Fotos: ${myPosts.length}`,
            '='.repeat(44),
            ''
        ];

        const usedNames = new Set();
        for (let i = 0; i < myPosts.length; i++) {
            const p = myPosts[i];
            const d = new Date(p.timestamp);
            const info = getISOWeekInfo(d);
            const kwPad = String(info.week).padStart(2, '0');
            let fileName = `${info.year}_KW${kwPad}_wicture.jpg`;
            let suffix = 2;
            while (usedNames.has(fileName)) {
                fileName = `${info.year}_KW${kwPad}_${suffix++}_wicture.jpg`;
            }
            usedNames.add(fileName);

            const dateStr = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
            journalLines.push(`${fileName}  |  ${dateStr} (KW ${info.week})`);
            if (p.tag) journalLines.push(`  Tag: ${p.tag}`);
            if (p.caption) journalLines.push(`  Text: ${p.caption}`);
            journalLines.push('');

            const safeUrl = sanitizeUrl(p.image_url);
            if (safeUrl) {
                try {
                    const res = await fetch(safeUrl);
                    if (res.ok) {
                        const buf = await res.arrayBuffer();
                        entries.push({ name: `fotos/${fileName}`, data: new Uint8Array(buf) });
                    }
                } catch (imgErr) {
                    console.warn('Bild beim Archivieren übersprungen:', fileName, imgErr);
                }
            }
        }

        entries.unshift({
            name: 'wicture_tagebuch.txt',
            data: new TextEncoder().encode(journalLines.join('\n'))
        });

        const zipBlob = buildZipBlob(entries);
        const zipName = `wicture_archiv_${state.currentUser.username}_${new Date().getFullYear()}.zip`;
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = zipName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        showToast(`Archiv mit ${entries.length - 1} Fotos heruntergeladen! 📦`);
    } catch (err) {
        console.error('Archiv-Download Fehler:', err);
        showToast('Archiv konnte nicht erstellt werden.');
    }
}

// --- Feed Filter & Feed Renderer ---
function setFeedFilter(filter) {
    state.feedFilter = filter;
    state.feedVisibleCount = FEED_PAGE_SIZE;
    renderFeed();
}

function loadMoreFeedPosts() {
    state.feedVisibleCount += FEED_PAGE_SIZE;
    renderFeed();
}

function renderFeed() {
    const container = document.getElementById('feedContainer');
    const filterBar = document.getElementById('feedFilterBar');
    if (!state.currentUser) {
        container.innerHTML = '';
        if (filterBar) filterBar.innerHTML = '';
        return;
    }

    const allFeedPosts = state.posts.filter(post =>
        String(post.user.id) === String(state.currentUser.id) ||
        state.following.has(String(post.user.id)) ||
        (state.focusedPostId && String(post.id) === String(state.focusedPostId))
    );

    const weekStart = getStartOfCurrentWeek();
    const curKey = getISOWeekKey(new Date());
    const thisWeekPosts = allFeedPosts.filter(p => p.timestamp >= weekStart || getISOWeekKey(new Date(p.timestamp)) === curKey);
    const hasCloseFriends = state.closeFriends.size > 0;
    const closePosts = hasCloseFriends
        ? allFeedPosts.filter(p => String(p.user.id) === String(state.currentUser.id) || state.closeFriends.has(String(p.user.id)))
        : [];

    if (!hasCloseFriends && state.feedFilter === 'close') {
        state.feedFilter = 'all';
    }

    if (filterBar) {
        if (allFeedPosts.length > 0) {
            filterBar.innerHTML = `
                <div class="segmented-control" role="tablist">
                    <button type="button" class="segmented-btn ${state.feedFilter === 'all' ? 'active' : ''}" onclick="setFeedFilter('all')">Alle</button>
                    <button type="button" class="segmented-btn ${state.feedFilter === 'week' ? 'active' : ''}" onclick="setFeedFilter('week')">KW ${getISOWeekInfo(new Date()).week} (${thisWeekPosts.length})</button>
                    ${hasCloseFriends ? `<button type="button" class="segmented-btn ${state.feedFilter === 'close' ? 'active' : ''}" onclick="setFeedFilter('close')">⭐ Enger Kreis</button>` : ''}
                </div>
            `;
        } else {
            filterBar.innerHTML = '';
        }
    }

    const feedPosts = state.feedFilter === 'week'
        ? thisWeekPosts
        : state.feedFilter === 'close'
            ? closePosts
            : allFeedPosts;

    if (allFeedPosts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <circle cx="12" cy="12" r="3.5"/>
                </svg>
                <h3>Dein Feed ist noch leer</h3>
                <p>Teile dein erstes Wochenfoto oder folge Freunden im Entdecken-Tab.</p>
                <div style="display: flex; gap: 10px; justify-content: center; margin-top: 18px;">
                    <button type="button" class="btn btn-primary" style="flex: 0 1 auto;" onclick="switchView('explore')">Entdecken</button>
                    <button type="button" class="btn btn-secondary" onclick="inviteFriends()">Freunde einladen</button>
                </div>
            </div>
        `;
        return;
    }

    if (feedPosts.length === 0 && (state.feedFilter === 'week' || state.feedFilter === 'close')) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>${state.feedFilter === 'close' ? 'Noch keine Fotos im engen Kreis' : 'Diese Woche noch ganz ruhig'}</h3>
                <p>${state.feedFilter === 'close' ? 'Markiere Freunde im Profil mit ⭐ für deinen engen Kreis.' : 'Sobald du oder deine Freunde ein Foto für diese Woche teilen, erscheint es hier.'}</p>
                <button type="button" class="btn btn-secondary" style="margin-top: 16px;" onclick="setFeedFilter('all')">Alle ansehen</button>
            </div>
        `;
        return;
    }

    // Ensure deep-linked focusedPostId is always within visible slice
    let visibleLimit = state.feedVisibleCount || FEED_PAGE_SIZE;
    if (state.focusedPostId) {
        const focusedIdx = feedPosts.findIndex(p => String(p.id) === String(state.focusedPostId));
        if (focusedIdx >= visibleLimit) {
            visibleLimit = focusedIdx + 1;
            state.feedVisibleCount = visibleLimit;
        }
    }
    const visiblePosts = feedPosts.slice(0, visibleLimit);
    const remainingCount = feedPosts.length - visiblePosts.length;

    const { week } = getISOWeekInfo(new Date());
    let currentGroupLabel = '';
    let caughtUpInserted = false;
    let html = '';

    visiblePosts.forEach((post, idx) => {
        const groupLabel = getFriendlyWeekLabel(post.timestamp);
        if (groupLabel !== currentGroupLabel) {
            if (currentGroupLabel === 'Diese Woche' && !caughtUpInserted) {
                caughtUpInserted = true;
                html += `
                    <div class="feed-caught-up">
                        <div class="feed-caught-up-title">Du bist für KW ${week} up to date ✨</div>
                        <div class="feed-caught-up-sub">Alles darunter kommt aus früheren Wochen</div>
                    </div>
                `;
            }
            currentGroupLabel = groupLabel;
            html += `
                <div class="feed-week-divider">
                    <span class="week-badge">${escapeHTML(currentGroupLabel)}</span>
                </div>
            `;
        }
        html += renderPostCard(post, { inModal: false, isPriority: idx < 2 });
    });

    if (currentGroupLabel === 'Diese Woche' && !caughtUpInserted) {
        html += `
            <div class="feed-caught-up">
                <div class="feed-caught-up-title">Du bist für KW ${week} up to date ✨</div>
                <div class="feed-caught-up-sub">Kein Endlos-Scrollen – schau nächste Woche wieder rein</div>
            </div>
        `;
    }

    if (remainingCount > 0) {
        html += `
            <div class="feed-load-more-wrap">
                <button type="button" class="btn btn-secondary feed-load-more-btn" onclick="loadMoreFeedPosts()">
                    Ältere Wochen laden (noch ${remainingCount})
                </button>
            </div>
        `;
    }

    container.innerHTML = html;
}

function renderExplore() {
    const container = document.getElementById('exploreGrid');
    const subtitle = document.getElementById('exploreSubtitle');
    if (!state.currentUser) {
        container.innerHTML = '';
        const peopleEl = document.getElementById('explorePeopleSection');
        if (peopleEl) peopleEl.innerHTML = '';
        return;
    }

    renderExplorePeople();
    if (!state.suggestedUsers || state.suggestedUsers.length === 0) {
        loadSuggestedUsers();
    }

    const { week } = getISOWeekInfo(new Date());
    const currentWeekLabel = getWeekStorageLabel(new Date());
    const weekStart = getStartOfCurrentWeek();
    const curKey = getISOWeekKey(new Date());

    if (subtitle) {
        subtitle.textContent = `Top-Momente in KW ${week} · „${getWeeklyPrompt()}“`;
    }

    const trendingPosts = state.posts
        .filter(post => post.weekLabel === currentWeekLabel || post.timestamp >= weekStart || getISOWeekKey(new Date(post.timestamp)) === curKey)
        .sort((a, b) => b.likes - a.likes);

    if (trendingPosts.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
                </svg>
                <h3>Noch keine Fotos in KW ${week}</h3>
                <p>Sei diese Woche der Erste und teile deinen Moment!</p>
                ${!state.weeklyPostDone ? `<button type="button" class="btn btn-primary" style="margin-top: 16px;" onclick="switchView('upload')">Foto posten</button>` : ''}
            </div>
        `;
        return;
    }

    container.innerHTML = trendingPosts.map((post, idx) => {
        const isHero = idx === 0 && trendingPosts.length >= 2;
        return `
            <div class="explore-card ${isHero ? 'hero' : ''}" data-post-id="${escapeHTML(post.id)}" onclick="openPostModal(this.dataset.postId)">
                <img src="${escapeHTML(sanitizeUrl(post.image))}" alt="Foto von ${escapeHTML(post.user.username)}" loading="lazy">
                <div class="explore-card-gradient"></div>
                ${isHero ? `<div class="explore-rank-badge">★ Top-Foto KW ${week}</div>` : ''}
                <div class="explore-card-footer">
                    <div class="explore-author">
                        <span class="explore-author-name">@${escapeHTML(post.user.username)}</span>
                    </div>
                    <div class="explore-likes-pill">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                        <span>${post.likes}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// --- 52-Week Year Mosaic & Collage Export ---
function changeMosaicYear(delta) {
    const nextYear = (state.mosaicYear || getISOWeekInfo(new Date()).year) + delta;
    state.mosaicYear = nextYear;
    if (state.lastProfileContext) {
        const { userProfile, userPosts, followersCount, followingCount, isOwnProfile } = state.lastProfileContext;
        const content = document.getElementById('profileContent');
        if (content) {
            content.innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile);
        }
    }
}

function renderYearMosaic(userPosts, isOwnProfile) {
    const { week: currentWeek, year: nowYear } = getISOWeekInfo(new Date());
    const yearsSet = new Set([nowYear]);
    for (const post of userPosts) {
        yearsSet.add(getISOWeekInfo(new Date(post.timestamp)).year);
    }
    const availableYears = [...yearsSet].sort((a, b) => a - b);
    const minYear = availableYears[0];
    const maxYear = availableYears[availableYears.length - 1];

    let displayYear = state.mosaicYear || nowYear;
    if (displayYear < minYear || displayYear > maxYear) {
        displayYear = nowYear;
        state.mosaicYear = displayYear;
    }

    const totalWeeks = getISOWeekInfo(new Date(displayYear, 11, 28)).week;
    const weekPostMap = new Map();

    for (const post of userPosts) {
        const info = getISOWeekInfo(new Date(post.timestamp));
        if (info.year === displayYear && !weekPostMap.has(info.week)) {
            weekPostMap.set(info.week, post);
        }
    }

    const postedCount = weekPostMap.size;
    const isCurrentYear = displayYear === nowYear;
    let cellsHtml = '';
    for (let w = 1; w <= totalWeeks; w++) {
        const post = weekPostMap.get(w);
        if (post) {
            cellsHtml += `<button type="button" class="mosaic-cell posted" title="KW ${w}, ${displayYear}" aria-label="Foto aus KW ${w}" data-post-id="${escapeHTML(post.id)}" onclick="openPostModal(this.dataset.postId)"></button>`;
        } else if (isCurrentYear && w === currentWeek) {
            const action = isOwnProfile ? `onclick="switchView('upload')"` : '';
            cellsHtml += `<button type="button" class="mosaic-cell current-open" title="KW ${w} (Aktuelle Woche)" aria-label="Aktuelle Woche KW ${w}" ${action}></button>`;
        } else if (!isCurrentYear || w < currentWeek) {
            cellsHtml += `<span class="mosaic-cell past-empty" title="KW ${w}, ${displayYear}"></span>`;
        } else {
            cellsHtml += `<span class="mosaic-cell future" title="KW ${w}, ${displayYear}"></span>`;
        }
    }

    return `
        <div class="year-mosaic-card">
            <div class="year-mosaic-header">
                <div class="year-switcher">
                    ${availableYears.length > 1 ? `<button type="button" class="year-switch-btn" onclick="changeMosaicYear(-1)" ${displayYear <= minYear ? 'disabled' : ''} aria-label="Vorheriges Jahr">◀</button>` : ''}
                    <span class="year-mosaic-title">Jahr ${displayYear} in Wochen</span>
                    ${availableYears.length > 1 ? `<button type="button" class="year-switch-btn" onclick="changeMosaicYear(1)" ${displayYear >= maxYear ? 'disabled' : ''} aria-label="Nächstes Jahr">▶</button>` : ''}
                </div>
                <span class="year-mosaic-meta">${postedCount} / ${totalWeeks} Wochen</span>
            </div>
            <div class="year-mosaic-grid">${cellsHtml}</div>
            <div class="year-mosaic-footer">
                <div class="mosaic-legend">
                    <span><i class="mosaic-legend-dot" style="background: var(--color-primary);"></i>Gepostet</span>
                    ${isCurrentYear ? `<span><i class="mosaic-legend-dot" style="border: 1.5px solid var(--color-primary);"></i>KW ${currentWeek}</span>` : ''}
                </div>
                ${isOwnProfile && userPosts.length >= 1 ? `
                    <div class="mosaic-actions">
                        ${postedCount > 0 ? `
                            <button type="button" class="collage-btn story-btn" data-year="${displayYear}" onclick="openWrappedModal(Number(this.dataset.year))">
                                ✨ Wrapped
                            </button>
                        ` : ''}
                        <button type="button" class="collage-btn" onclick="exportStoryCard()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
                                <rect x="6" y="2" width="12" height="20" rx="2.5"/>
                                <line x1="10" y1="18" x2="14" y2="18"/>
                            </svg>
                            Story-Karte
                        </button>
                        ${userPosts.length >= 2 ? `
                            <button type="button" class="collage-btn" onclick="exportProfileCollage()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13">
                                    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                                    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                                </svg>
                                Collage
                            </button>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

function loadCrossOriginImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
    });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

async function exportProfileCollage() {
    const ctxData = state.lastProfileContext;
    if (!ctxData || !ctxData.userPosts || ctxData.userPosts.length < 2) {
        showToast('Mindestens 2 Fotos für eine Collage nötig.');
        return;
    }

    showToast('Collage wird erstellt...');
    try {
        const posts = ctxData.userPosts.slice(0, ctxData.userPosts.length >= 9 ? 9 : 4);
        const cols = posts.length >= 9 ? 3 : 2;
        const rows = Math.ceil(posts.length / cols);

        const W = 1080;
        const pad = 48;
        const gap = 18;
        const headerH = 140;
        const footerH = 110;
        const cellSize = Math.floor((W - pad * 2 - gap * (cols - 1)) / cols);
        const H = headerH + rows * cellSize + (rows - 1) * gap + footerH;

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#F4F2EC';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#132D33';
        ctx.font = '600 44px Georgia, serif';
        ctx.fillText('Wicture', pad, 76);

        ctx.fillStyle = '#1E7B88';
        ctx.font = '600 24px -apple-system, sans-serif';
        const { year } = getISOWeekInfo(new Date());
        ctx.fillText(`@${ctxData.userProfile.username} · ${posts.length} Wochenmomente ${year}`, pad, 114);

        const images = await Promise.all(posts.map(p => loadCrossOriginImage(sanitizeUrl(p.image)).catch(() => null)));

        images.forEach((img, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = pad + col * (cellSize + gap);
            const y = headerH + row * (cellSize + gap);

            ctx.save();
            drawRoundedRectPath(ctx, x, y, cellSize, cellSize, 18);
            ctx.clip();

            ctx.fillStyle = '#E6E3DA';
            ctx.fillRect(x, y, cellSize, cellSize);

            if (img) {
                const scale = Math.max(cellSize / img.naturalWidth, cellSize / img.naturalHeight);
                const sw = img.naturalWidth * scale;
                const sh = img.naturalHeight * scale;
                ctx.drawImage(img, x + (cellSize - sw) / 2, y + (cellSize - sh) / 2, sw, sh);
            }
            ctx.restore();
        });

        ctx.fillStyle = '#606A6F';
        ctx.font = '500 24px -apple-system, sans-serif';
        ctx.fillText('Ein Foto pro Woche · wicture.app', pad, H - 46);

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
        if (!blob) throw new Error('Canvas-Export fehlgeschlagen');

        const fileName = `wicture_${ctxData.userProfile.username}_${year}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Meine Wicture Collage' });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast('Collage gespeichert! 📸');
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') {
            console.error('Collage-Export Fehler:', err);
            showToast('Collage konnte nicht erstellt werden.');
        }
    }
}

async function exportStoryCard() {
    const ctxData = state.lastProfileContext;
    if (!ctxData || !ctxData.userPosts || ctxData.userPosts.length < 1) {
        showToast('Mindestens 1 Foto für eine Story-Karte nötig.');
        return;
    }

    showToast('Story-Karte (9:16) wird erstellt...');
    try {
        const allPosts = ctxData.userPosts;
        const pickCount = allPosts.length >= 9 ? 9 : allPosts.length >= 6 ? 6 : allPosts.length >= 4 ? 4 : allPosts.length;
        const posts = allPosts.slice(0, pickCount);
        const { week: currentWeek, year: currentYear } = getISOWeekInfo(new Date());
        const totalWeeks = getISOWeekInfo(new Date(currentYear, 11, 28)).week;
        const streak = calculateWeeklyStreak(allPosts);

        const weekSet = new Set();
        for (const p of allPosts) {
            const info = getISOWeekInfo(new Date(p.timestamp));
            if (info.year === currentYear) weekSet.add(info.week);
        }

        const W = 1080;
        const H = 1920;
        const pad = 72;
        const innerW = W - pad * 2; // 936

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        // Warm editorial cream background + soft ambient glow
        ctx.fillStyle = '#F4F2EC';
        ctx.fillRect(0, 0, W, H);

        const g1 = ctx.createRadialGradient(W - 80, 140, 40, W - 80, 140, 560);
        g1.addColorStop(0, 'rgba(30, 123, 136, 0.10)');
        g1.addColorStop(1, 'rgba(30, 123, 136, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);

        const g2 = ctx.createRadialGradient(120, H - 180, 40, 120, H - 180, 540);
        g2.addColorStop(0, 'rgba(217, 119, 6, 0.08)');
        g2.addColorStop(1, 'rgba(217, 119, 6, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);

        // Header
        ctx.fillStyle = '#1E7B88';
        ctx.font = '700 25px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(`WICTURE  ·  ${currentYear}`, pad, 132);

        const headline = pickCount === 1
            ? 'Mein Wochenmoment'
            : pickCount <= 3
                ? `Meine ${pickCount} Wochen`
                : pickCount === 4
                    ? 'Meine letzten 4 Wochen'
                    : pickCount === 6
                        ? 'Meine letzten 6 Wochen'
                        : `Mein Jahr in Wictures`;

        ctx.fillStyle = '#132D33';
        ctx.font = '600 60px Georgia, serif';
        ctx.fillText(headline, pad, 206);

        const statsParts = [`@${ctxData.userProfile.username}`, `${weekSet.size} / ${totalWeeks} Wochen`];
        if (streak > 0) statsParts.push(`🔥 ${streak} ${streak === 1 ? 'Woche' : 'Wochen'}`);
        ctx.fillStyle = '#606A6F';
        ctx.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(statsParts.join('  ·  '), pad, 258);

        // Photo Showcase Card
        const cardX = pad;
        const cardY = 304;
        const cardW = innerW;
        const cardH = 1044;
        ctx.save();
        drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 34);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#E6E3DA';
        ctx.stroke();
        ctx.restore();

        const images = await Promise.all(posts.map(p => loadCrossOriginImage(sanitizeUrl(p.image)).catch(() => null)));

        const boxX = cardX + 28;
        const boxY = cardY + 28;
        const boxW = cardW - 56; // 880
        const boxH = cardH - 56; // 988

        // Compute dynamic editorial tile rects
        const rects = [];
        if (pickCount === 1) {
            const heroH = posts[0].caption ? 860 : boxH;
            rects.push({ x: boxX, y: boxY, w: boxW, h: heroH });
        } else if (pickCount === 2) {
            const gap = 24;
            const rh = Math.floor((boxH - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: rh });
            rects.push({ x: boxX, y: boxY + rh + gap, w: boxW, h: rh });
        } else if (pickCount === 3) {
            const gap = 24;
            const topH = 510;
            const botH = boxH - topH - gap;
            const halfW = Math.floor((boxW - gap) / 2);
            rects.push({ x: boxX, y: boxY, w: boxW, h: topH });
            rects.push({ x: boxX, y: boxY + topH + gap, w: halfW, h: botH });
            rects.push({ x: boxX + halfW + gap, y: boxY + topH + gap, w: halfW, h: botH });
        } else {
            const cols = pickCount === 9 ? 3 : 2;
            const rows = Math.ceil(pickCount / cols);
            const gap = pickCount === 9 ? 20 : 24;
            const tw = Math.floor((boxW - gap * (cols - 1)) / cols);
            const th = Math.floor((boxH - gap * (rows - 1)) / rows);
            for (let i = 0; i < pickCount; i++) {
                const c = i % cols;
                const r = Math.floor(i / cols);
                rects.push({ x: boxX + c * (tw + gap), y: boxY + r * (th + gap), w: tw, h: th });
            }
        }

        rects.forEach((rect, idx) => {
            const img = images[idx];
            const post = posts[idx];
            ctx.save();
            drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 22);
            ctx.clip();

            ctx.fillStyle = '#E6E3DA';
            ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

            if (img) {
                const scale = Math.max(rect.w / img.naturalWidth, rect.h / img.naturalHeight);
                const sw = img.naturalWidth * scale;
                const sh = img.naturalHeight * scale;
                ctx.drawImage(img, rect.x + (rect.w - sw) / 2, rect.y + (rect.h - sh) / 2, sw, sh);
            }

            // KW corner pill
            const kwLabel = getShortKWLabel(post.timestamp);
            ctx.font = '700 22px -apple-system, BlinkMacSystemFont, sans-serif';
            const pillW = ctx.measureText(kwLabel).width + 28;
            const pillH = 38;
            const px = rect.x + 16;
            const py = rect.y + rect.h - pillH - 16;
            drawRoundedRectPath(ctx, px, py, pillW, pillH, 19);
            ctx.fillStyle = 'rgba(19, 45, 51, 0.72)';
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(kwLabel, px + 14, py + 26);

            ctx.restore();
        });

        // Caption preview for single-photo story card
        if (pickCount === 1 && posts[0].caption) {
            const rawCap = String(posts[0].caption).replace(/\s+/g, ' ').trim();
            const clipped = rawCap.length > 56 ? `${rawCap.slice(0, 53)}…` : rawCap;
            ctx.fillStyle = '#132D33';
            ctx.font = '500 28px Georgia, serif';
            ctx.fillText(`„${clipped}“`, boxX + 8, boxY + 920);
            if (posts[0].tag) {
                ctx.fillStyle = '#1E7B88';
                ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
                ctx.fillText(posts[0].tag, boxX + 8, boxY + 962);
            }
        }

        // 52-Week Live Mosaic Card
        const mCardY = 1380;
        const mCardH = 240;
        ctx.save();
        drawRoundedRectPath(ctx, cardX, mCardY, cardW, mCardH, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#E6E3DA';
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#132D33';
        ctx.font = '700 24px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(`Jahr ${currentYear} in Wochen`, cardX + 32, mCardY + 46);

        ctx.fillStyle = '#1E7B88';
        ctx.font = '700 24px -apple-system, BlinkMacSystemFont, sans-serif';
        const rightMeta = `${weekSet.size} / ${totalWeeks}`;
        const rightMetaW = ctx.measureText(rightMeta).width;
        ctx.fillText(rightMeta, cardX + cardW - 32 - rightMetaW, mCardY + 46);

        const mCols = 13;
        const mGap = 10;
        const mPadX = 32;
        const mCellW = Math.floor((cardW - mPadX * 2 - mGap * (mCols - 1)) / mCols);
        const mCellH = 28;
        const mStartY = mCardY + 68;

        for (let w = 1; w <= totalWeeks; w++) {
            const idx = w - 1;
            const col = idx % mCols;
            const row = Math.floor(idx / mCols);
            const cx = cardX + mPadX + col * (mCellW + mGap);
            const cy = mStartY + row * (mCellH + mGap);

            drawRoundedRectPath(ctx, cx, cy, mCellW, mCellH, 7);
            if (weekSet.has(w)) {
                ctx.fillStyle = '#1E7B88';
                ctx.fill();
            } else if (w === currentWeek) {
                ctx.fillStyle = 'rgba(30, 123, 136, 0.16)';
                ctx.fill();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = '#1E7B88';
                ctx.stroke();
            } else if (w < currentWeek) {
                ctx.fillStyle = '#E8E4DC';
                ctx.fill();
            } else {
                ctx.fillStyle = '#F3F0EA';
                ctx.fill();
            }
        }

        // Editorial Footer + Brand Pill
        ctx.textAlign = 'center';
        ctx.fillStyle = '#606A6F';
        ctx.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText('Ein Foto pro Woche. Nicht mehr, nicht weniger.', W / 2, 1702);

        const badgeW = 340;
        const badgeH = 76;
        const badgeX = (W - badgeW) / 2;
        const badgeY = 1742;
        drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 38);
        ctx.fillStyle = '#1E7B88';
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText('wicture.app', W / 2, badgeY + 49);
        ctx.textAlign = 'left';

        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.93));
        if (!blob) throw new Error('Story-Export fehlgeschlagen');

        const fileName = `wicture_story_${ctxData.userProfile.username}_${currentYear}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        const inviteUrl = getPersonalInviteUrl();

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: 'Meine Wicture Story',
                text: `Mein Wochenrückblick auf Wicture 📸 ${inviteUrl}`
            });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            showToast('Story-Karte (9:16) gespeichert! 📲');
        }
    } catch (err) {
        if (err && err.name !== 'AbortError') {
            console.error('Story-Export Fehler:', err);
            showToast('Story-Karte konnte nicht erstellt werden.');
        }
    }
}

function setProfileTab(tab) {
    state.profileTab = tab;
    if (state.lastProfileContext) {
        const { userProfile, userPosts, followersCount, followingCount, isOwnProfile } = state.lastProfileContext;
        const content = document.getElementById('profileContent');
        if (content) {
            content.innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile);
        }
    }
}

function renderProfileTimeline(userPosts) {
    let currentMonth = '';
    let html = '<div class="profile-timeline">';

    for (const post of userPosts) {
        const d = new Date(post.timestamp);
        const monthLabel = d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
        if (monthLabel !== currentMonth) {
            currentMonth = monthLabel;
            html += `<div class="timeline-month-heading">${escapeHTML(monthLabel)}</div>`;
        }
        const dateStr = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
        html += `
            <div class="timeline-card" data-post-id="${escapeHTML(post.id)}" onclick="openPostModal(this.dataset.postId)">
                <img class="timeline-thumb" src="${escapeHTML(sanitizeUrl(post.image))}" alt="Foto aus ${escapeHTML(getShortKWLabel(post.timestamp))}" loading="lazy">
                <div class="timeline-body">
                    <div>
                        <span class="week-badge" style="margin-bottom: 6px;">${escapeHTML(getShortKWLabel(post.timestamp))} · ${dateStr}</span>
                        <div class="timeline-caption">${escapeHTML(post.caption)}</div>
                    </div>
                    <div class="timeline-meta">
                        <span>❤️ ${post.likes}</span>
                        <span>💬 ${post.commentCount}</span>
                        <span>${post.tag ? escapeHTML(post.tag) : (post.isCamera ? '📷 Live' : '🖼 Galerie')}</span>
                    </div>
                </div>
            </div>
        `;
    }

    html += '</div>';
    return html;
}

async function toggleCloseFriend(targetUserId, targetUsername) {
    if (!state.currentUser) return;
    const idStr = String(targetUserId);
    const wasClose = state.closeFriends.has(idStr);
    if (wasClose) state.closeFriends.delete(idStr);
    else state.closeFriends.add(idStr);

    if (state.lastProfileContext) {
        const { userProfile, userPosts, followersCount, followingCount, isOwnProfile } = state.lastProfileContext;
        document.getElementById('profileContent').innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile);
    }
    renderFeed();

    try {
        const { error } = await supabaseClient
            .from('follows')
            .update({ is_close_friend: !wasClose })
            .match({ follower_id: state.currentUser.id, following_id: targetUserId });
        if (error) throw error;
        showToast(!wasClose ? `@${targetUsername} im engen Kreis ⭐` : `@${targetUsername} aus engem Kreis entfernt`);
    } catch (err) {
        console.error('Enger Kreis Fehler:', err);
        if (wasClose) state.closeFriends.add(idStr);
        else state.closeFriends.delete(idStr);
        if (state.lastProfileContext) {
            const { userProfile, userPosts, followersCount, followingCount, isOwnProfile } = state.lastProfileContext;
            document.getElementById('profileContent').innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile);
        }
        renderFeed();
        showToast('Enger Kreis noch nicht in Supabase aktiviert.');
    }
}

async function toggleWeeklyReminder() {
    if (!state.currentUser) return;
    const nextVal = !state.weeklyReminderOptIn;
    state.weeklyReminderOptIn = nextVal;
    const sw = document.getElementById('reminderToggleSwitch');
    if (sw) sw.classList.toggle('on', nextVal);

    try {
        const { error } = await supabaseClient
            .from('users')
            .update({ weekly_reminder_opt_in: nextVal })
            .eq('id', state.currentUser.id);
        if (error) throw error;
        showToast(nextVal ? 'Sonntags-Erinnerung aktiviert 🔔' : 'Sonntags-Erinnerung pausiert');
    } catch (err) {
        console.error('Reminder-Setting Fehler:', err);
        state.weeklyReminderOptIn = !nextVal;
        if (sw) sw.classList.toggle('on', !nextVal);
        showToast('Einstellung noch nicht in Supabase aktiviert.');
    }
}

// --- Web Push Benachrichtigungen (VAPID) ---
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

function isIosBrowserWithoutPwa() {
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    return isIos && !isStandalone;
}

function isWebPushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function updatePushSwitchUI() {
    renderPushNudgeCard();
    const sw = document.getElementById('pushToggleSwitch');
    if (!sw) return;
    sw.classList.toggle('on', Boolean(state.pushEnabled));
    sw.setAttribute('aria-checked', state.pushEnabled ? 'true' : 'false');
}

async function persistPushSubscription(sub) {
    if (!state.currentUser || !sub) return;
    const subJson = sub.toJSON ? sub.toJSON() : sub;
    const endpoint = subJson && subJson.endpoint;
    const p256dh = subJson && subJson.keys && subJson.keys.p256dh;
    const auth = subJson && subJson.keys && subJson.keys.auth;
    if (!endpoint || !p256dh || !auth) throw new Error('Ungültige Push-Subscription');

    const { error: rpcError } = await supabaseClient.rpc('save_push_subscription', {
        p_endpoint: endpoint,
        p_p256dh: p256dh,
        p_auth: auth
    });
    if (!rpcError) return;

    // Fallback, falls die RPC-Funktion noch nicht eingespielt wurde
    await supabaseClient
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', endpoint)
        .eq('user_id', state.currentUser.id);
    const { error: insertError } = await supabaseClient
        .from('push_subscriptions')
        .insert([{
            user_id: state.currentUser.id,
            endpoint,
            p256dh,
            auth
        }]);
    if (insertError) throw insertError;
}

async function removePushSubscriptionFromDb(endpoint) {
    if (!endpoint || !state.currentUser) return;
    const { error: rpcError } = await supabaseClient.rpc('delete_push_subscription', {
        p_endpoint: endpoint
    });
    if (!rpcError) return;

    await supabaseClient
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', endpoint)
        .eq('user_id', state.currentUser.id);
}

async function syncPushSubscriptionState() {
    if (!state.currentUser || !isWebPushSupported()) {
        state.pushEnabled = false;
        updatePushSwitchUI();
        return;
    }
    try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub && Notification.permission === 'granted') {
            state.pushEnabled = true;
            updatePushSwitchUI();
            await persistPushSubscription(sub).catch(() => {});
        } else {
            state.pushEnabled = false;
            updatePushSwitchUI();
        }
    } catch (e) {
        state.pushEnabled = false;
        updatePushSwitchUI();
    }
}

async function togglePushNotifications() {
    if (!state.currentUser || state.pushBusy) return;

    if (!state.pushEnabled) {
        if (isIosBrowserWithoutPwa()) {
            showToast('Auf dem iPhone zuerst über Teilen → „Zum Home-Bildschirm“ öffnen.');
            return;
        }
        if (!isWebPushSupported()) {
            showToast('Push wird von diesem Browser leider nicht unterstützt.');
            return;
        }
    }

    state.pushBusy = true;
    try {
        const reg = await navigator.serviceWorker.ready;

        if (state.pushEnabled) {
            const existingSub = await reg.pushManager.getSubscription();
            if (existingSub) {
                await removePushSubscriptionFromDb(existingSub.endpoint).catch(() => {});
                await existingSub.unsubscribe().catch(() => {});
            }
            state.pushEnabled = false;
            updatePushSwitchUI();
            showToast('Push-Benachrichtigungen pausiert');
        } else {
            const permission = Notification.permission === 'granted'
                ? 'granted'
                : await Notification.requestPermission();

            if (permission !== 'granted') {
                state.pushEnabled = false;
                updatePushSwitchUI();
                showToast(permission === 'denied'
                    ? 'Benachrichtigungen sind in den Browser-Einstellungen blockiert.'
                    : 'Benachrichtigungen wurden nicht erlaubt.');
                return;
            }

            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
                });
            }

            await persistPushSubscription(sub);
            state.pushEnabled = true;
            updatePushSwitchUI();
            showToast('Push-Benachrichtigungen aktiviert 🔔');
        }
    } catch (err) {
        console.error('Push-Toggle Fehler:', err);
        showToast('Push konnte gerade nicht gespeichert werden.');
    } finally {
        state.pushBusy = false;
    }
}

async function cleanupPushOnLogout() {
    if (!isWebPushSupported() || !state.currentUser) return;
    try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
            await removePushSubscriptionFromDb(sub.endpoint).catch(() => {});
        }
    } catch (e) {}
}

// --- Admin Dashboard (serverseitig über Supabase is_admin RPC geschützt) ---
async function checkAdminStatus() {
    if (!state.currentUser) {
        state.isAdmin = false;
        return;
    }
    try {
        const { data, error } = await supabaseClient.rpc('is_current_user_admin');
        state.isAdmin = !error && data === true;
        if (state.isAdmin && state.currentView === 'profile' && state.lastProfileContext && state.lastProfileContext.isOwnProfile) {
            const { userProfile, userPosts, followersCount, followingCount, isOwnProfile } = state.lastProfileContext;
            const content = document.getElementById('profileContent');
            if (content) content.innerHTML = renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile);
        }
    } catch (e) {
        state.isAdmin = false;
    }
}

function openAdminDashboard() {
    if (!state.isAdmin) return;
    const modal = document.getElementById('adminModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'admin' }, '', '');
    loadAdminDashboard(false);
}

function closeAdminDashboard() {
    const modal = document.getElementById('adminModal');
    if (modal) modal.classList.remove('open');
}

async function loadAdminDashboard(forceToast = false) {
    if (!state.isAdmin) return;
    const statsEl = document.getElementById('adminStatsContainer');
    const listEl = document.getElementById('adminUsersList');
    if (!state.adminData && listEl) {
        listEl.innerHTML = '<div style="text-align: center; padding: 40px 16px; color: var(--color-text-secondary); font-size: 13px;">Lade Admin-Daten...</div>';
    }

    try {
        const { data, error } = await supabaseClient.rpc('get_admin_dashboard');
        if (error) throw error;
        if (!data) throw new Error('Kein Zugriff');
        state.adminData = data;
        renderAdminDashboard();
        if (forceToast) showToast('Admin-Daten aktualisiert ✅');
    } catch (err) {
        console.error('Admin-Dashboard Fehler:', err);
        if (statsEl) statsEl.innerHTML = '';
        if (listEl) {
            listEl.innerHTML = '<div style="text-align: center; padding: 40px 16px; color: var(--color-text-secondary); font-size: 13px;">Admin-Funktion in Supabase noch nicht eingerichtet oder kein Zugriff.</div>';
        }
    }
}

function touchLastSeen(force = false) {
    if (!state.currentUser) return;
    const now = Date.now();
    if (!force && now - state.lastSeenPingAt < 5 * MS_PER_MINUTE) return;
    state.lastSeenPingAt = now;
    supabaseClient.rpc('touch_last_seen').then(() => {}).catch(() => {});
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.isAuthenticated) {
        touchLastSeen(false);
    }
});

function setAdminFilter(filter) {
    state.adminFilter = filter;
    renderAdminDashboard();
}

function setAdminSort(sortMode) {
    state.adminSort = sortMode;
    renderAdminDashboard();
}

function setAdminSearch(query) {
    state.adminSearch = (query || '').trim().toLowerCase();
    renderAdminDashboard();
}

async function copyAdminEmail(email) {
    if (!email) return;
    try {
        await navigator.clipboard.writeText(email);
        showToast('E-Mail kopiert 📋');
    } catch (e) {
        showToast(email);
    }
}

function getFilteredAdminUsers() {
    const data = state.adminData;
    if (!data || !Array.isArray(data.users)) return [];
    const users = data.users;
    const sevenDaysAgo = Date.now() - 7 * MS_PER_DAY;
    const fourteenDaysAgo = Date.now() - 14 * MS_PER_DAY;
    const q = state.adminSearch;

    const filtered = users.filter(u => {
        const activeIso = u.last_active_at || u.last_sign_in_at;
        const activeTs = activeIso ? new Date(activeIso).getTime() : 0;
        if (state.adminFilter === 'posted' && !u.posted_this_week) return false;
        if (state.adminFilter === 'open' && u.posted_this_week) return false;
        if (state.adminFilter === 'push' && !(u.push_devices > 0)) return false;
        if (state.adminFilter === 'zero' && (u.posts_count || 0) > 0) return false;
        if (state.adminFilter === 'inactive' && activeTs >= fourteenDaysAgo) return false;
        if (state.adminFilter === 'new' && (!u.created_at || new Date(u.created_at).getTime() < sevenDaysAgo)) return false;
        if (q) {
            const hay = `${u.display_name || ''} ${u.username || ''} ${u.email || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    filtered.sort((a, b) => {
        if (state.adminSort === 'posts') {
            return (b.posts_count || 0) - (a.posts_count || 0);
        }
        if (state.adminSort === 'newest') {
            return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        }
        const aTs = new Date(a.last_active_at || a.last_sign_in_at || a.created_at || 0).getTime();
        const bTs = new Date(b.last_active_at || b.last_sign_in_at || b.created_at || 0).getTime();
        return bTs - aTs;
    });

    return filtered;
}

async function exportAdminFilteredEmails() {
    const emails = getFilteredAdminUsers()
        .map(u => (u.email || '').trim())
        .filter(Boolean);
    const unique = [...new Set(emails)];
    if (!unique.length) return showToast('Keine E-Mails in dieser Auswahl.');
    try {
        await navigator.clipboard.writeText(unique.join(', '));
        showToast(`${unique.length} E-Mail-Adressen kopiert 📋`);
    } catch (e) {
        showToast('Kopieren fehlgeschlagen.');
    }
}

function openProfileFromAdmin(username) {
    if (!username) return;
    closeAdminDashboard();
    viewUserProfile(username);
}

function formatAdminDate(isoStr) {
    if (!isoStr) return '—';
    try {
        return new Date(isoStr).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
    } catch (e) {
        return '—';
    }
}

function formatAdminAgo(prefix, isoStr, fallback) {
    const ts = isoStr ? new Date(isoStr).getTime() : NaN;
    if (!Number.isFinite(ts)) return fallback;
    const ago = timeAgo(ts);
    return ago === 'Gerade eben' ? `${prefix} gerade eben` : `${prefix} vor ${ago}`;
}

function renderAdminDashboard() {
    const data = state.adminData;
    if (!data) return;

    const stats = data.stats || {};
    const users = Array.isArray(data.users) ? data.users : [];
    const trend = Array.isArray(data.weekly_trend) ? data.weekly_trend : [];
    const kw = stats.current_week || getISOWeekInfo(new Date()).week;
    const totalUsers = stats.total_users || users.length;
    const postedWeek = stats.posted_this_week || 0;
    const weekPct = totalUsers > 0 ? Math.round((postedWeek / totalUsers) * 100) : 0;
    const pushUsers = stats.push_users || 0;
    const pushPct = totalUsers > 0 ? Math.round((pushUsers / totalUsers) * 100) : 0;

    const statsEl = document.getElementById('adminStatsContainer');
    if (statsEl) {
        const maxBar = Math.max(1, ...trend.map(t => t.count || 0));
        const trendHtml = trend.length ? `
            <div class="admin-chart-card">
                <div class="admin-chart-header">
                    <span>📈 Fotos pro Woche (letzte ${trend.length} Wochen)</span>
                    <span style="font-size: 11px; color: var(--color-text-secondary); font-weight: 500;">Max ${maxBar}</span>
                </div>
                <div class="admin-chart-bars">
                    ${trend.map(t => {
                        const pct = Math.max(6, Math.round(((t.count || 0) / maxBar) * 100));
                        return `
                            <div class="admin-bar-col ${t.is_current ? 'current' : ''}">
                                <span class="admin-bar-count">${t.count || 0}</span>
                                <div class="admin-bar-track">
                                    <div class="admin-bar-fill" style="height: ${t.count > 0 ? pct : 4}%;"></div>
                                </div>
                                <span class="admin-bar-label">${escapeHTML(t.label || '')}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        ` : '';

        statsEl.innerHTML = `
            <div class="admin-stats-grid">
                <div class="admin-stat-card">
                    <div class="admin-stat-label">Nutzer gesamt</div>
                    <div class="admin-stat-value">${totalUsers}</div>
                    <div class="admin-stat-sub">+${stats.new_users_7d || 0} in 7 Tagen</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-label">Aktiv in KW ${kw}</div>
                    <div class="admin-stat-value">${postedWeek}</div>
                    <div class="admin-stat-sub">${weekPct}% haben gepostet</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-label">Push aktiviert</div>
                    <div class="admin-stat-value">${pushUsers}</div>
                    <div class="admin-stat-sub">${pushPct}% (${stats.push_devices || 0} Geräte)</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-label">Fotos gesamt</div>
                    <div class="admin-stat-value">${stats.total_posts || 0}</div>
                    <div class="admin-stat-sub">${stats.total_comments || 0} Komm. · ${stats.total_messages || 0} Chats</div>
                </div>
            </div>

            <div class="admin-feature-strip">
                <span class="admin-feature-pill">❤️ ${stats.total_likes || 0} Likes</span>
                <span class="admin-feature-pill">🔥 ${stats.total_reactions || 0} Reaktionen</span>
                <span class="admin-feature-pill">👋 ${stats.total_nudges || 0} Anstupser</span>
                <span class="admin-feature-pill">🏷️ ${stats.total_tagged_posts || 0} Tags</span>
                <span class="admin-feature-pill">⭐ ${stats.total_close_friends || 0} Enger Kreis</span>
            </div>

            ${trendHtml}
        `;
    }

    const sevenDaysAgo = Date.now() - 7 * MS_PER_DAY;
    const fourteenDaysAgo = Date.now() - 14 * MS_PER_DAY;
    const chips = [
        { id: 'all', label: `Alle (${users.length})` },
        { id: 'posted', label: `✅ KW ${kw} (${users.filter(u => u.posted_this_week).length})` },
        { id: 'open', label: `⏳ Offen (${users.filter(u => !u.posted_this_week).length})` },
        { id: 'push', label: `🔔 Push (${users.filter(u => u.push_devices > 0).length})` },
        { id: 'zero', label: `🌱 0 Fotos (${users.filter(u => (u.posts_count || 0) === 0).length})` },
        { id: 'inactive', label: `💤 >14T (${users.filter(u => { const t = new Date(u.last_active_at || u.last_sign_in_at || 0).getTime(); return t < fourteenDaysAgo; }).length})` },
        { id: 'new', label: `🆕 Neu (${users.filter(u => u.created_at && new Date(u.created_at).getTime() >= sevenDaysAgo).length})` }
    ];

    const chipsEl = document.getElementById('adminFilterChips');
    if (chipsEl) {
        chipsEl.innerHTML = chips.map(c => `
            <button type="button" class="admin-filter-chip ${state.adminFilter === c.id ? 'active' : ''}"
                data-filter="${c.id}" onclick="setAdminFilter(this.dataset.filter)">${c.label}</button>
        `).join('');
    }

    const filtered = getFilteredAdminUsers();

    const subEl = document.getElementById('adminSubControls');
    if (subEl) {
        const sorts = [
            { id: 'active', label: 'Zuletzt aktiv' },
            { id: 'newest', label: 'Neueste' },
            { id: 'posts', label: 'Meiste Fotos' }
        ];
        subEl.innerHTML = `
            <div class="admin-sort-group">
                ${sorts.map(s => `
                    <button type="button" class="admin-sort-btn ${state.adminSort === s.id ? 'active' : ''}"
                        data-sort="${s.id}" onclick="setAdminSort(this.dataset.sort)">${s.label}</button>
                `).join('')}
            </div>
            <button type="button" class="admin-copy-btn" onclick="exportAdminFilteredEmails()">📋 ${filtered.length} E-Mails</button>
        `;
    }

    const listEl = document.getElementById('adminUsersList');
    if (!listEl) return;

    if (!filtered.length) {
        listEl.innerHTML = '<div style="text-align: center; padding: 32px 16px; color: var(--color-text-secondary); font-size: 13px;">Keine Nutzer für diesen Filter gefunden.</div>';
        return;
    }

    listEl.innerHTML = filtered.map(u => {
        const color = sanitizeColor(u.user_color);
        const usernameEsc = escapeHTML(u.username || '');
        const displayNameEsc = escapeHTML(u.display_name || u.username || 'Unbekannt');
        const emailEsc = escapeHTML(u.email || 'Keine E-Mail');
        const activeText = formatAdminAgo('Aktiv', u.last_active_at || u.last_sign_in_at, 'Noch keine Aktivität');
        const lastPostText = u.last_post_at ? formatAdminAgo('Foto', u.last_post_at, '') : 'Noch kein Foto';
        const regDate = formatAdminDate(u.created_at);

        return `
            <div class="admin-user-card">
                <div class="admin-user-top">
                    <div class="admin-user-avatar" style="background: ${color}22; color: ${color};"
                        data-username="${usernameEsc}" onclick="openProfileFromAdmin(this.dataset.username)">
                        ${renderAvatarInner(u.avatar_url, u.display_name, u.username)}
                    </div>
                    <div class="admin-user-info">
                        <div class="admin-user-name" data-username="${usernameEsc}" onclick="openProfileFromAdmin(this.dataset.username)">
                            ${displayNameEsc} ${u.is_admin ? '<span style="font-size: 11px; color: var(--color-primary);">🛡️</span>' : ''}
                        </div>
                        <div class="admin-user-sub">@${usernameEsc} · Seit ${regDate} · ${escapeHTML(activeText)}</div>
                    </div>
                </div>

                <div class="admin-email-row">
                    <span class="admin-email-text">${emailEsc}</span>
                    ${u.email ? `<button type="button" class="admin-copy-btn" data-email="${emailEsc}" onclick="copyAdminEmail(this.dataset.email)">Kopieren</button>` : ''}
                </div>

                <div class="admin-badges-row">
                    <span class="admin-badge ${u.posted_this_week ? 'good' : 'warn'}">${u.posted_this_week ? `✅ KW ${kw}` : '⏳ Offen'}</span>
                    <span class="admin-badge">📸 ${u.posts_count || 0} (${escapeHTML(lastPostText)})</span>
                    <span class="admin-badge ${u.push_devices > 0 ? 'good' : ''}">${u.push_devices > 0 ? `🔔 Push (${u.push_devices})` : '🔕 Kein Push'}</span>
                    <span class="admin-badge">${u.weekly_reminder_opt_in ? '📧 So-Mail' : '📧 So-Aus'}</span>
                    <span class="admin-badge">${u.newsletter_opt_in !== false ? '📰 News an' : '📰 News aus'}</span>
                    <span class="admin-badge">👥 ${u.followers_count || 0}</span>
                </div>
            </div>
        `;
    }).join('');
}

function renderProfileMarkup(userProfile, userPosts, followersCount, followingCount, isOwnProfile) {
    const color = sanitizeColor(userProfile.color);
    const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
    const activeWeeks = new Set(userPosts.map(p => p.weekLabel)).size;
    const streak = calculateWeeklyStreak(userPosts);
    const isFollowing = !isOwnProfile && state.following.has(String(userProfile.id));
    const isCloseFriend = isFollowing && state.closeFriends.has(String(userProfile.id));

    return `
        ${!isOwnProfile ? `
            <div style="padding: 10px 16px; border-bottom: 1px solid var(--color-card-border); display: flex; align-items: center; gap: 10px; background: var(--color-surface); position: sticky; top: 0; z-index: 10;">
                <button type="button" class="btn-icon" onclick="switchView('feed')" aria-label="Zurück" style="width: 34px; height: 34px; margin-left: -8px;">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
                    </svg>
                </button>
                <h2 style="font-size: 16px; font-weight: 700;">@${escapeHTML(userProfile.username)}</h2>
            </div>
        ` : ''}

        <div class="profile-card">
            <div class="profile-header">
                <div class="profile-avatar" style="background: ${color}22; color: ${color};">
                    ${renderAvatarInner(userProfile.avatarUrl, userProfile.displayName, userProfile.username)}
                </div>
                <div class="profile-stats">
                    <div class="stat">
                        <div class="stat-number">${userPosts.length}</div>
                        <div class="stat-label">Fotos</div>
                    </div>
                    <div class="stat">
                        <div class="stat-number">${totalLikes}</div>
                        <div class="stat-label">Likes</div>
                    </div>
                    <div class="stat">
                        <div class="stat-number">${activeWeeks}</div>
                        <div class="stat-label">Wochen</div>
                    </div>
                </div>
            </div>

            <div class="profile-bio">
                ${isOwnProfile ? `
                    <button type="button" onclick="handleLogout()" class="btn-icon" style="position: absolute; right: 12px; top: -6px; color: var(--color-error);" title="Abmelden" aria-label="Abmelden">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                    </button>
                ` : ''}

                <div class="profile-name-row" style="${isOwnProfile ? 'padding-right: 40px;' : ''}">
                    <h3>${escapeHTML(userProfile.displayName)}</h3>
                    ${streak > 0 ? `<span class="streak-pill">🔥 ${streak} ${streak === 1 ? 'Woche' : 'Wochen'}</span>` : ''}
                </div>
                <p style="font-size: 12px; margin-bottom: 8px;">@${escapeHTML(userProfile.username)}</p>
                <p style="white-space: pre-wrap;">${escapeHTML(userProfile.bio || '📸 Ein Foto pro Woche. Nicht mehr, nicht weniger.')}</p>

                <div style="display: flex; gap: 16px; margin-top: 12px; font-size: 13px;">
                    <div data-uid="${escapeHTML(String(userProfile.id))}" onclick="openUsersList('followers', this.dataset.uid)" style="cursor: pointer;">
                        <span style="font-weight: 700;">${followersCount || 0}</span> <span style="color: var(--color-text-secondary);">Follower</span>
                    </div>
                    <div data-uid="${escapeHTML(String(userProfile.id))}" onclick="openUsersList('following', this.dataset.uid)" style="cursor: pointer;">
                        <span style="font-weight: 700;">${followingCount || 0}</span> <span style="color: var(--color-text-secondary);">Folgt</span>
                    </div>
                </div>

                ${isOwnProfile ? `
                    <div class="profile-action-row">
                        <button type="button" class="btn btn-secondary" style="flex: 1; padding: 9px 12px; font-size: 13px;" onclick="openEditProfileModal()">
                            Profil bearbeiten
                        </button>
                        <button type="button" class="btn btn-primary" style="flex: 1; padding: 9px 12px; font-size: 13px;" onclick="inviteFriends()">
                            Freunde einladen
                        </button>
                    </div>
                ` : `
                    <div class="profile-action-row">
                        <button type="button" class="btn ${isFollowing ? 'btn-secondary' : 'btn-primary'}"
                            style="flex: 1; padding: 9px 12px; font-size: 13px;"
                            data-uid="${escapeHTML(String(userProfile.id))}"
                            data-username="${escapeHTML(userProfile.username)}"
                            onclick="toggleFollow(this.dataset.uid, this.dataset.username)">
                            ${isFollowing ? 'Entfolgen' : 'Folgen'}
                        </button>
                        ${isFollowing ? `
                            <button type="button" class="btn btn-secondary close-friend-btn ${isCloseFriend ? 'is-close' : ''}"
                                data-uid="${escapeHTML(String(userProfile.id))}"
                                data-username="${escapeHTML(userProfile.username)}"
                                onclick="toggleCloseFriend(this.dataset.uid, this.dataset.username)"
                                title="${isCloseFriend ? 'Aus engem Kreis entfernen' : 'Zu engem Kreis hinzufügen'}"
                                aria-label="Enger Kreis">
                                ${isCloseFriend ? '★' : '☆'}
                            </button>
                        ` : ''}
                        <button type="button" class="btn btn-secondary" style="flex: 1; padding: 9px 12px; font-size: 13px;"
                            data-chat-uid="${escapeHTML(String(userProfile.id))}"
                            data-chat-user="${escapeHTML(userProfile.username)}"
                            data-chat-name="${escapeHTML(userProfile.displayName)}"
                            data-chat-color="${color}"
                            data-chat-avatar="${escapeHTML(sanitizeUrl(userProfile.avatarUrl))}"
                            onclick="startChatFromBtn(this)">
                            💬 Nachricht
                        </button>
                    </div>
                `}
            </div>
        </div>

        ${renderYearMosaic(userPosts, isOwnProfile)}

        ${isOwnProfile ? `
            <div class="profile-prefs-card">
                <div class="pref-row">
                    <span>Design</span>
                    <div class="segmented-control">
                        <button type="button" class="segmented-btn ${state.themeMode === 'system' ? 'active' : ''}" onclick="applyTheme('system')">System</button>
                        <button type="button" class="segmented-btn ${state.themeMode === 'light' ? 'active' : ''}" onclick="applyTheme('light')">Hell</button>
                        <button type="button" class="segmented-btn ${state.themeMode === 'dark' ? 'active' : ''}" onclick="applyTheme('dark')">Dunkel</button>
                    </div>
                </div>
                <div class="pref-row">
                    <span>Sonntags-Erinnerung (Mail)</span>
                    <button type="button" id="reminderToggleSwitch" class="toggle-switch ${state.weeklyReminderOptIn ? 'on' : ''}"
                        onclick="toggleWeeklyReminder()" role="switch" aria-checked="${state.weeklyReminderOptIn ? 'true' : 'false'}" aria-label="Sonntags-Erinnerung umschalten"></button>
                </div>
                <div class="pref-row">
                    <div style="display: flex; flex-direction: column; gap: 2px; padding-right: 10px;">
                        <span>Push-Benachrichtigungen</span>
                        <span style="font-size: 11px; font-weight: 400; color: var(--color-text-secondary);">${isIosBrowserWithoutPwa() ? 'Auf iOS zuerst zum Home-Bildschirm hinzufügen' : 'Chat, Kommentare, Anstupsen, Follower &amp; Wochenstart'}</span>
                    </div>
                    <button type="button" id="pushToggleSwitch" class="toggle-switch ${state.pushEnabled ? 'on' : ''}"
                        onclick="togglePushNotifications()" role="switch" aria-checked="${state.pushEnabled ? 'true' : 'false'}" aria-label="Push-Benachrichtigungen umschalten"></button>
                </div>
                ${userPosts.length > 0 ? `
                    <div class="pref-row">
                        <div style="display: flex; flex-direction: column; gap: 2px; padding-right: 10px;">
                            <span>📦 Mein Fotoarchiv</span>
                            <span style="font-size: 11px; font-weight: 400; color: var(--color-text-secondary);">Alle ${userPosts.length} eigenen Fotos + Tagebuch als ZIP</span>
                        </div>
                        <button type="button" class="collage-btn" onclick="downloadMyPhotoArchive()">ZIP laden</button>
                    </div>
                ` : ''}
                ${state.isAdmin ? `
                    <div class="pref-row">
                        <div style="display: flex; flex-direction: column; gap: 2px; padding-right: 10px;">
                            <span>🛡️ Admin-Dashboard</span>
                            <span style="font-size: 11px; font-weight: 400; color: var(--color-text-secondary);">Nutzer, Aktivität, Push- &amp; Wochenstatus</span>
                        </div>
                        <button type="button" class="collage-btn story-btn" onclick="openAdminDashboard()">Öffnen</button>
                    </div>
                ` : ''}
                <div class="pref-row" style="justify-content: center; padding-top: 8px;">
                    <button type="button" class="legal-link-btn" onclick="openLegalModal()">Impressum &amp; Datenschutz</button>
                </div>
            </div>
        ` : ''}

        ${userPosts.length > 0 ? `
            <div class="profile-tabs-row">
                <div class="segmented-control" role="tablist">
                    <button type="button" class="segmented-btn ${state.profileTab === 'grid' ? 'active' : ''}" onclick="setProfileTab('grid')">Raster</button>
                    <button type="button" class="segmented-btn ${state.profileTab === 'timeline' ? 'active' : ''}" onclick="setProfileTab('timeline')">Chronik</button>
                </div>
                <span style="font-size: 12px; color: var(--color-text-secondary);">${userPosts.length} ${userPosts.length === 1 ? 'Foto' : 'Fotos'}</span>
            </div>

            ${state.profileTab === 'timeline' ? renderProfileTimeline(userPosts) : `
                <div class="profile-grid">
                    ${userPosts.map(post => `
                        <div class="grid-item" data-post-id="${escapeHTML(post.id)}" onclick="openPostModal(this.dataset.postId)">
                            <img src="${escapeHTML(sanitizeUrl(post.image))}" alt="Foto von ${escapeHTML(userProfile.username)}" loading="lazy">
                            <span class="grid-kw-pill">${escapeHTML(getShortKWLabel(post.timestamp))}</span>
                            <div class="grid-item-overlay">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="none">
                                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                                </svg>
                                ${post.likes}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        ` : `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <circle cx="12" cy="12" r="3.5"/>
                </svg>
                <h3>Noch keine Fotos</h3>
                <p>${isOwnProfile ? 'Poste dein erstes Wochenfoto!' : 'Dieser Nutzer hat noch keine Fotos gepostet.'}</p>
            </div>
        `}
    `;
}

async function fetchProfilePosts(userId) {
    const { data, error } = await supabaseClient
        .from('posts')
        .select('*, comments(username, content, created_at)')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false });

    if (error || !data) {
        return state.posts.filter(p => String(p.user.id) === String(userId));
    }

    const likedIds = new Set(state.posts.filter(p => p.liked).map(p => String(p.id)));
    const mapped = data.map(post => mapDbPost(post, likedIds));
    state.profilePosts = mapped;
    return mapped;
}

async function renderProfile() {
    const content = document.getElementById('profileContent');
    if (!state.currentUser) {
        content.innerHTML = '';
        return;
    }

    state.viewingUsername = null;
    content.innerHTML = '<div style="padding: 60px 20px; text-align: center; color: var(--color-text-secondary);">Lade Profil...</div>';

    try {
        const [myPosts, followersRes, followingRes] = await Promise.all([
            fetchProfilePosts(state.currentUser.id),
            supabaseClient.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', state.currentUser.id),
            supabaseClient.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', state.currentUser.id)
        ]);

        state.lastProfileContext = {
            userProfile: state.currentUser,
            userPosts: myPosts,
            followersCount: followersRes.count || 0,
            followingCount: followingRes.count || 0,
            isOwnProfile: true
        };

        content.innerHTML = renderProfileMarkup(
            state.currentUser,
            myPosts,
            followersRes.count || 0,
            followingRes.count || 0,
            true
        );
    } catch (e) {
        console.error('Fehler beim Laden des eigenen Profils:', e);
        content.innerHTML = '<div style="padding: 40px; text-align: center; color: var(--color-error);">Fehler beim Laden des Profils.</div>';
    }
}

async function viewUserProfile(username, pushHistory = true) {
    if (!state.currentUser || !username) return;
    if (username === state.currentUser.username) {
        switchView('profile', pushHistory);
        return;
    }

    state.currentView = 'profile';
    state.viewingUsername = username;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.bottom-nav-item').forEach(b => b.classList.remove('active'));
    document.getElementById('profileView').classList.add('active');
    document.querySelector('.bottom-nav-item[data-view="profile"]').classList.add('active');

    if (pushHistory) {
        history.pushState({ view: 'userProfile', username }, '', `#user-${encodeURIComponent(username)}`);
    }

    const content = document.getElementById('profileContent');
    content.innerHTML = '<div style="padding: 60px 20px; text-align: center; color: var(--color-text-secondary);">Lade Profil...</div>';

    try {
        const { data: userProfile, error } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url, bio')
            .eq('username', username)
            .single();

        if (error) throw error;

        const [userPosts, followersRes, followingRes] = await Promise.all([
            fetchProfilePosts(userProfile.id),
            supabaseClient.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userProfile.id),
            supabaseClient.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userProfile.id)
        ]);

        const normalizedUser = {
            id: String(userProfile.id),
            username: userProfile.username,
            displayName: userProfile.display_name || userProfile.username,
            color: sanitizeColor(userProfile.user_color),
            avatarUrl: userProfile.avatar_url || '',
            bio: userProfile.bio || ''
        };

        state.lastProfileContext = {
            userProfile: normalizedUser,
            userPosts,
            followersCount: followersRes.count || 0,
            followingCount: followingRes.count || 0,
            isOwnProfile: false
        };

        content.innerHTML = renderProfileMarkup(
            normalizedUser,
            userPosts,
            followersRes.count || 0,
            followingRes.count || 0,
            false
        );
    } catch (error) {
        console.error('Fehler beim Laden des Profils:', error);
        content.innerHTML = '<div style="padding: 40px; text-align: center; color: var(--color-error);">Fehler beim Laden des Profils.</div>';
    }
}

// --- Notifications ---
async function sendNotification(targetUserId, type, postId = null) {
    if (!state.currentUser || String(targetUserId) === String(state.currentUser.id)) return;

    try {
        const { error } = await supabaseClient.from('notifications').insert([{
            user_id: targetUserId,
            actor_id: state.currentUser.id,
            type,
            post_id: postId || null
        }]);
        if (error) console.error('Benachrichtigung konnte nicht gesendet werden:', error);
    } catch (e) {
        console.error('Fehler in sendNotification:', e);
    }
}

async function loadNotifications() {
    if (!state.currentUser) return;
    try {
        const { data, error } = await supabaseClient
            .from('notifications')
            .select(`
                *,
                actor:users!fk_notif_actor(username, display_name, avatar_url, user_color)
            `)
            .eq('user_id', state.currentUser.id)
            .order('created_at', { ascending: false })
            .limit(30);

        if (error) {
            console.error('Benachrichtigungen konnten nicht geladen werden:', error);
            return;
        }

        const hasUnread = data.some(n => !n.is_read);
        document.getElementById('notificationDot').style.display = hasUnread ? 'block' : 'none';

        const list = document.getElementById('notificationsList');
        if (data.length === 0) {
            list.innerHTML = '<div style="text-align: center; color: var(--color-text-secondary); padding: 40px 20px;">Noch keine neuen Aktivitäten. 📭</div>';
            return;
        }

        list.innerHTML = data.map(n => {
            if (!n.actor) return '';
            const text = n.type === 'like'
                ? 'hat dein Foto gelikt ❤️'
                : n.type === 'comment'
                    ? 'hat kommentiert 💬'
                    : n.type === 'mention'
                        ? 'hat dich erwähnt 🔔'
                        : n.type === 'tag'
                            ? 'hat dich in einem Wochenfoto markiert 📸'
                            : n.type === 'nudge'
                                ? 'hat dich für dein Wochenfoto angestupst 👋'
                                : n.type === 'reaction'
                                    ? 'hat auf dein Foto reagiert ✨'
                                    : 'folgt dir jetzt 👤';

            const color = sanitizeColor(n.actor.user_color);
            const hasPost = Boolean(n.post_id);
            const clickAction = n.type === 'nudge'
                ? `closeNotifications(); switchView('upload')`
                : hasPost
                    ? 'closeNotifications(); openPostModal(this.dataset.postId)'
                    : 'closeNotifications(); viewUserProfile(this.dataset.username)';

            return `
                <div class="search-result-item"
                    data-post-id="${hasPost ? escapeHTML(String(n.post_id)) : ''}"
                    data-username="${escapeHTML(n.actor.username || '')}"
                    style="${n.is_read ? 'opacity: 0.7;' : 'background: rgba(30, 123, 136, 0.06); padding: 12px 10px; border-radius: 10px;'}"
                    onclick="${clickAction}">
                    <div class="avatar" style="background: ${color}22; color: ${color};">
                        ${renderAvatarInner(n.actor.avatar_url, n.actor.display_name, n.actor.username)}
                    </div>
                    <div style="flex: 1; font-size: 13px; line-height: 1.4;">
                        <strong>${escapeHTML(n.actor.username)}</strong> ${text}
                        <div style="color: var(--color-text-secondary); font-size: 11px; margin-top: 2px;">${timeAgo(new Date(n.created_at).getTime())}</div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Fehler beim Laden der Benachrichtigungen:', error);
    }
}

async function openNotifications() {
    const modal = document.getElementById('notificationsModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    document.getElementById('notificationDot').style.display = 'none';
    if (!wasOpen) history.pushState({ modal: 'notifications' }, '', '');

    await loadNotifications();

    if (!state.currentUser) return;
    try {
        await supabaseClient
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', state.currentUser.id)
            .or('is_read.eq.false,is_read.is.null');
    } catch (e) {
        console.error('Fehler beim Markieren als gelesen:', e);
    }
}

function closeNotifications() {
    document.getElementById('notificationsModal').classList.remove('open');
    loadNotifications();
}

// --- Follow & Like ---
async function toggleFollow(targetUserId, targetUsername) {
    if (!state.currentUser) return;
    const targetIdStr = String(targetUserId);
    const isFollowing = state.following.has(targetIdStr);
    const prevFollowingProfiles = [...state.followingProfiles];

    if (isFollowing) {
        state.following.delete(targetIdStr);
        state.closeFriends.delete(targetIdStr);
        state.followingProfiles = state.followingProfiles.filter(f => String(f.id) !== targetIdStr);
    } else {
        state.following.add(targetIdStr);
        if (state.lastProfileContext && String(state.lastProfileContext.userProfile.id) === targetIdStr) {
            const p = state.lastProfileContext.userProfile;
            if (!state.followingProfiles.some(f => String(f.id) === targetIdStr)) {
                state.followingProfiles.push({
                    id: targetIdStr,
                    username: p.username,
                    displayName: p.displayName,
                    color: p.color,
                    avatarUrl: p.avatarUrl
                });
            }
        }
    }

    viewUserProfile(targetUsername, false);
    renderWeeklyCheckinRail();
    renderFeed();

    try {
        if (isFollowing) {
            const { error } = await supabaseClient
                .from('follows')
                .delete()
                .match({ follower_id: state.currentUser.id, following_id: targetUserId });
            if (error) throw error;
        } else {
            const { error } = await supabaseClient
                .from('follows')
                .insert([{ follower_id: state.currentUser.id, following_id: targetUserId }]);
            if (error) throw error;
            sendNotification(targetUserId, 'follow', null);
        }
    } catch (error) {
        console.error('Fehler beim Folgen:', error);
        if (isFollowing) state.following.add(targetIdStr);
        else state.following.delete(targetIdStr);
        state.followingProfiles = prevFollowingProfiles;
        viewUserProfile(targetUsername, false);
        renderWeeklyCheckinRail();
        renderFeed();
        showToast('Fehler beim Folgen.');
    }
}

function syncPostLikeUI(postId) {
    const post = getPostById(postId);
    if (!post) return;
    const idStr = String(postId);
    document.querySelectorAll('.post-card').forEach(card => {
        if (card.dataset.postId !== idStr) return;
        const likeBtn = card.querySelector('.action-btn[aria-label="Gefällt mir"]');
        if (likeBtn) {
            likeBtn.classList.toggle('liked', Boolean(post.liked));
            const svg = likeBtn.querySelector('svg');
            if (svg) svg.setAttribute('fill', post.liked ? 'currentColor' : 'none');
        }
        const countEl = card.querySelector('.like-count');
        if (countEl) countEl.textContent = `${post.likes} Gefällt mir`;
    });
    if (state.currentView === 'explore') renderExplore();
}

async function toggleLike(postId) {
    if (!state.currentUser) return;
    const post = getPostById(postId);
    if (!post) return;

    const userId = state.currentUser.id;
    const isCurrentlyLiked = post.liked;
    const delta = isCurrentlyLiked ? -1 : 1;

    updatePostInState(postId, (p) => {
        p.liked = !isCurrentlyLiked;
        p.likes = Math.max(0, (p.likes || 0) + delta);
    });

    syncPostLikeUI(postId);

    try {
        if (!isCurrentlyLiked) {
            const { error } = await supabaseClient
                .from('post_likes')
                .insert([{ post_id: postId, user_id: userId }]);
            if (error) throw error;
            sendNotification(post.user.id, 'like', postId);
        } else {
            const { error } = await supabaseClient
                .from('post_likes')
                .delete()
                .match({ post_id: postId, user_id: userId });
            if (error) throw error;
        }
    } catch (error) {
        console.error('Fehler beim Speichern des Likes:', error);
        updatePostInState(postId, (p) => {
            p.liked = isCurrentlyLiked;
            p.likes = Math.max(0, (p.likes || 0) - delta);
        });
        syncPostLikeUI(postId);
        showToast('Fehler: Konnte nicht gelikt werden.');
    }
}

// --- Image Handling & Upload ---
function revokeSelectedPreview() {
    if (selectedPreviewUrl) {
        URL.revokeObjectURL(selectedPreviewUrl);
        selectedPreviewUrl = null;
    }
}

// --- Interaktiver Foto-Zuschnitt (Touch-Drag, Zoom, 90° Drehen) & Personen-Markierung ---
let cropSourceImg = null;
let cropDragging = false;
let cropLastX = 0;
let cropLastY = 0;
let cropPinchDist = 0;
let cropPinchStartZoom = 1;
let tagSearchTimeout = null;
let captionMentionTimeout = null;

function buildRotatedCanvas(img, rotateDeg) {
    const deg = ((rotateDeg || 0) % 360 + 360) % 360;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const swapped = (deg === 90 || deg === 270);
    const c = document.createElement('canvas');
    c.width = swapped ? natH : natW;
    c.height = swapped ? natW : natH;
    const ctx = c.getContext('2d');
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
    return c;
}

function computeCropRect(rotW, rotH, cropMode, zoom, panX, panY) {
    const z = Math.max(1, Math.min(3, Number(zoom) || 1));
    const px = Math.max(-1, Math.min(1, Number(panX) || 0));
    const py = Math.max(-1, Math.min(1, Number(panY) || 0));
    const curRatio = rotW / rotH;
    const targetRatio = cropMode === '1:1' ? 1 : cropMode === '4:5' ? 0.8 : curRatio;

    let baseW = rotW;
    let baseH = rotH;
    if (curRatio > targetRatio) {
        baseH = rotH;
        baseW = rotH * targetRatio;
    } else if (curRatio < targetRatio) {
        baseW = rotW;
        baseH = rotW / targetRatio;
    }

    const sw = baseW / z;
    const sh = baseH / z;
    const maxSlackX = Math.max(0, rotW - sw);
    const maxSlackY = Math.max(0, rotH - sh);
    const sx = (maxSlackX / 2) * (1 - px);
    const sy = (maxSlackY / 2) * (1 - py);

    return { sx, sy, sw, sh, maxSlackX, maxSlackY };
}

function drawCropPreviewCanvas(showGrid = false) {
    const canvas = document.getElementById('cropPreviewCanvas');
    if (!canvas || !cropSourceImg) return;
    const rotCanvas = buildRotatedCanvas(cropSourceImg, state.uploadRotate);
    const { sx, sy, sw, sh, maxSlackX, maxSlackY } = computeCropRect(
        rotCanvas.width, rotCanvas.height,
        state.uploadCrop, state.uploadZoom, state.uploadPanX, state.uploadPanY
    );

    const maxPreview = 640;
    let outW = sw, outH = sh;
    if (outW > outH) {
        if (outW > maxPreview) { outH = Math.round(outH * (maxPreview / outW)); outW = maxPreview; }
    } else if (outH > maxPreview) {
        outW = Math.round(outW * (maxPreview / outH)); outH = maxPreview;
    }
    outW = Math.max(1, Math.round(outW));
    outH = Math.max(1, Math.round(outH));

    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    const filterCss = (ANALOG_FILTERS[state.uploadFilter] && ANALOG_FILTERS[state.uploadFilter].css) || 'none';
    const canNative = state.uploadFilter !== 'none' && typeof ctx.filter === 'string';
    if (canNative) ctx.filter = filterCss;
    ctx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
    if (canNative) ctx.filter = 'none';
    else if (state.uploadFilter !== 'none') {
        try { applyPixelAnalogFilter(ctx, outW, outH, state.uploadFilter); } catch (e) {}
    }

    // Dezentes Drittel-Raster beim Ausrichten
    if (showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        for (let i = 1; i <= 2; i++) {
            const gx = (outW / 3) * i;
            const gy = (outH / 3) * i;
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, outH); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(outW, gy); ctx.stroke();
        }
        ctx.restore();
    }

    const hint = document.getElementById('cropDragHint');
    if (hint) {
        hint.style.display = (maxSlackX > 4 || maxSlackY > 4) && !showGrid ? 'block' : 'none';
    }
}

function bindCropCanvasEvents() {
    const wrap = document.getElementById('cropCanvasWrap');
    if (!wrap || wrap.dataset.bound === '1') return;
    wrap.dataset.bound = '1';

    const applyDragDelta = (dx, dy) => {
        if (!cropSourceImg) return;
        const canvas = document.getElementById('cropPreviewCanvas');
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const swapped = ((state.uploadRotate || 0) % 180) !== 0;
        const rotW = swapped ? (cropSourceImg.naturalHeight || cropSourceImg.height) : (cropSourceImg.naturalWidth || cropSourceImg.width);
        const rotH = swapped ? (cropSourceImg.naturalWidth || cropSourceImg.width) : (cropSourceImg.naturalHeight || cropSourceImg.height);
        const { sw, sh, maxSlackX, maxSlackY } = computeCropRect(rotW, rotH, state.uploadCrop, state.uploadZoom, state.uploadPanX, state.uploadPanY);

        if (maxSlackX > 1) {
            const deltaX = (2 * dx * (sw / rect.width)) / maxSlackX;
            state.uploadPanX = Math.max(-1, Math.min(1, state.uploadPanX + deltaX));
        }
        if (maxSlackY > 1) {
            const deltaY = (2 * dy * (sh / rect.height)) / maxSlackY;
            state.uploadPanY = Math.max(-1, Math.min(1, state.uploadPanY + deltaY));
        }
        drawCropPreviewCanvas(true);
    };

    wrap.addEventListener('mousedown', (e) => {
        if (!cropSourceImg) return;
        cropDragging = true;
        cropLastX = e.clientX;
        cropLastY = e.clientY;
        wrap.classList.add('dragging');
        drawCropPreviewCanvas(true);
    });
    window.addEventListener('mousemove', (e) => {
        if (!cropDragging) return;
        const dx = e.clientX - cropLastX;
        const dy = e.clientY - cropLastY;
        cropLastX = e.clientX;
        cropLastY = e.clientY;
        applyDragDelta(dx, dy);
    });
    window.addEventListener('mouseup', () => {
        if (!cropDragging) return;
        cropDragging = false;
        const w = document.getElementById('cropCanvasWrap');
        if (w) w.classList.remove('dragging');
        drawCropPreviewCanvas(false);
    });

    wrap.addEventListener('touchstart', (e) => {
        if (!cropSourceImg) return;
        if (e.touches.length === 2) {
            cropDragging = false;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            cropPinchDist = Math.hypot(dx, dy) || 1;
            cropPinchStartZoom = state.uploadZoom || 1;
        } else if (e.touches.length === 1) {
            cropDragging = true;
            cropLastX = e.touches[0].clientX;
            cropLastY = e.touches[0].clientY;
            wrap.classList.add('dragging');
            drawCropPreviewCanvas(true);
        }
    }, { passive: true });

    wrap.addEventListener('touchmove', (e) => {
        if (!cropSourceImg) return;
        if (e.touches.length === 2 && cropPinchDist > 0) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const nextZoom = Math.max(1, Math.min(3, cropPinchStartZoom * (dist / cropPinchDist)));
            state.uploadZoom = Math.round(nextZoom * 20) / 20;
            const slider = document.getElementById('uploadZoomSlider');
            if (slider) slider.value = state.uploadZoom;
            drawCropPreviewCanvas(true);
        } else if (cropDragging && e.touches.length === 1) {
            e.preventDefault();
            const dx = e.touches[0].clientX - cropLastX;
            const dy = e.touches[0].clientY - cropLastY;
            cropLastX = e.touches[0].clientX;
            cropLastY = e.touches[0].clientY;
            applyDragDelta(dx, dy);
        }
    }, { passive: false });

    wrap.addEventListener('touchend', () => {
        cropDragging = false;
        cropPinchDist = 0;
        wrap.classList.remove('dragging');
        drawCropPreviewCanvas(false);
    });
}

function updateUploadPreviewAppearance() {
    document.querySelectorAll('#uploadCropPills .upload-edit-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.crop === state.uploadCrop);
    });
    document.querySelectorAll('#uploadFilterPills .upload-edit-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === state.uploadFilter);
    });
    const slider = document.getElementById('uploadZoomSlider');
    if (slider) slider.value = state.uploadZoom || 1;
    drawCropPreviewCanvas(false);
}

function setUploadCrop(cropMode) {
    state.uploadCrop = ['original', '4:5', '1:1'].includes(cropMode) ? cropMode : 'original';
    updateUploadPreviewAppearance();
}

function setUploadZoom(val) {
    state.uploadZoom = Math.max(1, Math.min(3, parseFloat(val) || 1));
    drawCropPreviewCanvas(false);
}

function rotateUploadImage() {
    state.uploadRotate = ((state.uploadRotate || 0) + 90) % 360;
    drawCropPreviewCanvas(false);
}

function resetUploadCrop() {
    state.uploadCrop = 'original';
    state.uploadZoom = 1;
    state.uploadPanX = 0;
    state.uploadPanY = 0;
    state.uploadRotate = 0;
    state.uploadFilter = 'none';
    updateUploadPreviewAppearance();
}

function setUploadFilter(filterMode) {
    state.uploadFilter = ANALOG_FILTERS[filterMode] ? filterMode : 'none';
    updateUploadPreviewAppearance();
}

// --- Personen markieren & @Erwähnungen in Bildunterschriften ---
function renderTaggedPeopleChips(mode) {
    const list = mode === 'edit' ? state.editTaggedUsers : state.uploadTaggedUsers;
    const el = document.getElementById(mode === 'edit' ? 'editPeopleTagChips' : 'uploadPeopleTagChips');
    if (!el) return;
    el.innerHTML = (list || []).map(u => `
        <span class="people-tag-chip">
            @${escapeHTML(u.username)}
            <button type="button" data-uid="${escapeHTML(String(u.id))}" data-mode="${mode}" onclick="removeTaggedPerson(this.dataset.uid, this.dataset.mode)" aria-label="Markierung entfernen">×</button>
        </span>
    `).join('');
}

function addTaggedPerson(userObj, mode) {
    const key = mode === 'edit' ? 'editTaggedUsers' : 'uploadTaggedUsers';
    const list = state[key] || [];
    if (list.length >= 10) {
        showToast('Maximal 10 Personen pro Foto.');
        return;
    }
    if (!list.some(u => String(u.id) === String(userObj.id))) {
        list.push({
            id: String(userObj.id),
            username: userObj.username,
            display_name: userObj.display_name || userObj.username
        });
        state[key] = list;
    }
    const input = document.getElementById(mode === 'edit' ? 'editPeopleTagInput' : 'uploadPeopleTagInput');
    const dd = document.getElementById(mode === 'edit' ? 'editPeopleTagDropdown' : 'uploadPeopleTagDropdown');
    if (input) input.value = '';
    if (dd) { dd.innerHTML = ''; dd.classList.remove('open'); }
    renderTaggedPeopleChips(mode);
}

function removeTaggedPerson(uid, mode) {
    const key = mode === 'edit' ? 'editTaggedUsers' : 'uploadTaggedUsers';
    state[key] = (state[key] || []).filter(u => String(u.id) !== String(uid));
    renderTaggedPeopleChips(mode);
}

function searchPeopleForTag(rawQuery, mode) {
    const dd = document.getElementById(mode === 'edit' ? 'editPeopleTagDropdown' : 'uploadPeopleTagDropdown');
    if (!dd || !state.currentUser) return;
    const q = (rawQuery || '').replace(/^@+/, '').trim();
    if (tagSearchTimeout) clearTimeout(tagSearchTimeout);
    if (!q) {
        dd.innerHTML = '';
        dd.classList.remove('open');
        return;
    }
    tagSearchTimeout = setTimeout(async () => {
        try {
            const { data } = await supabaseClient
                .from('users')
                .select('id, username, display_name, user_color, avatar_url')
                .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
                .neq('id', state.currentUser.id)
                .limit(6);

            const currentList = (mode === 'edit' ? state.editTaggedUsers : state.uploadTaggedUsers) || [];
            const taken = new Set(currentList.map(u => String(u.id)));
            const matches = (data || []).filter(u => !taken.has(String(u.id)));
            if (!matches.length) {
                dd.innerHTML = '';
                dd.classList.remove('open');
                return;
            }
            dd.innerHTML = matches.map(u => {
                const color = sanitizeColor(u.user_color);
                return `
                    <div class="mention-item"
                        data-uid="${escapeHTML(String(u.id))}"
                        data-username="${escapeHTML(u.username || '')}"
                        data-dname="${escapeHTML(u.display_name || u.username || '')}"
                        data-mode="${mode}"
                        onclick="addTaggedPerson({ id: this.dataset.uid, username: this.dataset.username, display_name: this.dataset.dname }, this.dataset.mode)">
                        <div class="mention-avatar" style="background: ${color}22; color: ${color};">${renderAvatarInner(u.avatar_url, u.display_name, u.username)}</div>
                        <div>
                            <div style="font-size: 13px; font-weight: 600;">${escapeHTML(u.display_name || u.username)}</div>
                            <div style="font-size: 11px; color: var(--color-text-secondary);">@${escapeHTML(u.username || '')}</div>
                        </div>
                    </div>
                `;
            }).join('');
            dd.classList.add('open');
        } catch (e) {}
    }, 220);
}

function handleCaptionMentionInput(textarea, dropdownId) {
    const dd = document.getElementById(dropdownId);
    if (!dd || !state.currentUser) return;
    const cursorPos = textarea.selectionStart;
    const textBefore = textarea.value.substring(0, cursorPos);
    const match = textBefore.match(/@([a-zA-Z0-9_]+)$/);

    if (captionMentionTimeout) clearTimeout(captionMentionTimeout);
    if (!match || !match[1]) {
        dd.innerHTML = '';
        dd.classList.remove('open');
        return;
    }
    const query = match[1];
    captionMentionTimeout = setTimeout(async () => {
        try {
            const { data } = await supabaseClient
                .from('users')
                .select('id, username, display_name, user_color, avatar_url')
                .ilike('username', query + '%')
                .neq('id', state.currentUser.id)
                .limit(5);
            if (!data || !data.length) {
                dd.innerHTML = '';
                dd.classList.remove('open');
                return;
            }
            dd.innerHTML = data.map(u => {
                const color = sanitizeColor(u.user_color);
                return `
                    <div class="mention-item"
                        data-textarea="${escapeHTML(textarea.id)}"
                        data-dropdown="${escapeHTML(dropdownId)}"
                        data-username="${escapeHTML(u.username || '')}"
                        onclick="insertCaptionMention(this.dataset.textarea, this.dataset.dropdown, this.dataset.username)">
                        <div class="mention-avatar" style="background: ${color}22; color: ${color};">${renderAvatarInner(u.avatar_url, u.display_name, u.username)}</div>
                        <div>
                            <div style="font-size: 13px; font-weight: 600;">@${escapeHTML(u.username || '')}</div>
                            <div style="font-size: 11px; color: var(--color-text-secondary);">${escapeHTML(u.display_name || '')}</div>
                        </div>
                    </div>
                `;
            }).join('');
            dd.classList.add('open');
        } catch (e) {}
    }, 220);
}

function insertCaptionMention(textareaId, dropdownId, username) {
    const input = document.getElementById(textareaId);
    const dd = document.getElementById(dropdownId);
    if (input) {
        const cursorPos = input.selectionStart;
        const textBefore = input.value.substring(0, cursorPos);
        const match = textBefore.match(/@([a-zA-Z0-9_]*)$/);
        if (match) {
            const before = input.value.substring(0, cursorPos - match[0].length);
            const after = input.value.substring(cursorPos);
            input.value = before + '@' + username + ' ' + after;
            const newPos = before.length + username.length + 2;
            input.focus();
            input.setSelectionRange(newPos, newPos);
            const counter = document.getElementById(textareaId === 'editCaptionInput' ? 'editCaptionCounter' : 'captionCounter');
            if (counter) counter.textContent = input.value.length;
        }
    }
    if (dd) { dd.innerHTML = ''; dd.classList.remove('open'); }
}

async function notifyTaggedAndMentionedUsers(postId, taggedUsers, captionText, skipIds = new Set()) {
    if (!state.currentUser || !postId) return;
    const myId = String(state.currentUser.id);
    const notified = new Set([...skipIds, myId]);

    for (const tu of (taggedUsers || [])) {
        const uid = String(tu.id);
        if (!notified.has(uid)) {
            notified.add(uid);
            sendNotification(uid, 'tag', postId);
        }
    }

    const mentionMatches = [...String(captionText || '').matchAll(/@([a-zA-Z0-9_]{3,15})/g)].map(m => m[1]);
    const uniqueUsernames = [...new Set(mentionMatches)];
    if (uniqueUsernames.length > 0) {
        try {
            const { data } = await supabaseClient
                .from('users')
                .select('id, username')
                .in('username', uniqueUsernames);
            for (const u of (data || [])) {
                const uid = String(u.id);
                if (!notified.has(uid)) {
                    notified.add(uid);
                    sendNotification(uid, 'tag', postId);
                }
            }
        } catch (e) {}
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        showToast('Bitte wähle eine Bilddatei aus.');
        e.target.value = '';
        return;
    }

    revokeSelectedPreview();
    selectedFile = file;
    selectedIsCamera = (e.target.id === 'cameraInput');
    selectedPreviewUrl = URL.createObjectURL(file);
    state.uploadCrop = 'original';
    state.uploadFilter = 'none';
    state.uploadZoom = 1;
    state.uploadPanX = 0;
    state.uploadPanY = 0;
    state.uploadRotate = 0;

    const dropzoneContainer = document.getElementById('dropzoneContainer');
    const preview = document.getElementById('uploadPreview');

    if (dropzoneContainer) dropzoneContainer.style.display = 'none';
    if (preview) preview.classList.add('active');

    const img = new Image();
    img.onload = () => {
        cropSourceImg = img;
        bindCropCanvasEvents();
        updateUploadPreviewAppearance();
    };
    img.src = selectedPreviewUrl;
    e.target.value = '';
}

document.getElementById('fileInput').addEventListener('change', handleFileSelect);
document.getElementById('cameraInput').addEventListener('change', handleFileSelect);

function cancelUpload() {
    revokeSelectedPreview();
    selectedFile = null;
    selectedIsCamera = false;
    cropSourceImg = null;
    state.uploadCrop = 'original';
    state.uploadFilter = 'none';
    state.uploadZoom = 1;
    state.uploadPanX = 0;
    state.uploadPanY = 0;
    state.uploadRotate = 0;
    state.uploadTaggedUsers = [];
    renderUpload();
}

function applyPixelAnalogFilter(ctx, width, height, filterMode) {
    if (!filterMode || filterMode === 'none') return;
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (filterMode === 'bw') {
            let gray = 0.299 * r + 0.587 * g + 0.114 * b;
            gray = (gray - 128) * 1.12 + 132;
            r = g = b = gray;
        } else if (filterMode === 'warm') {
            r = (r * 1.07 + 6 - 128) * 1.04 + 128;
            g = (g * 1.02 + 2 - 128) * 1.04 + 128;
            b = (b * 0.92 - 2 - 128) * 1.04 + 128;
        } else if (filterMode === 'matte') {
            r = (r - 128) * 0.90 + 136;
            g = (g - 128) * 0.90 + 134;
            b = (b - 128) * 0.88 + 130;
        }
        d[i] = Math.max(0, Math.min(255, r));
        d[i + 1] = Math.max(0, Math.min(255, g));
        d[i + 2] = Math.max(0, Math.min(255, b));
    }
    ctx.putImageData(imgData, 0, 0);
}

function compressImage(file, maxWidth, maxHeight, quality, cropMode = 'original', filterMode = 'none', cropOpts = null) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            const opts = cropOpts || {};
            const rotCanvas = buildRotatedCanvas(img, opts.rotate || 0);
            const { sx, sy, sw, sh } = computeCropRect(
                rotCanvas.width, rotCanvas.height,
                cropMode,
                opts.zoom || 1,
                opts.panX || 0,
                opts.panY || 0
            );

            let width = sw;
            let height = sh;

            if (width > height) {
                if (width > maxWidth) {
                    height = Math.round(height * (maxWidth / width));
                    width = maxWidth;
                }
            } else if (height > maxHeight) {
                width = Math.round(width * (maxHeight / height));
                height = maxHeight;
            }
            width = Math.max(1, Math.round(width));
            height = Math.max(1, Math.round(height));

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');

            const filterCss = (ANALOG_FILTERS[filterMode] && ANALOG_FILTERS[filterMode].css) || 'none';
            const canNativeFilter = filterMode !== 'none' && typeof ctx.filter === 'string';
            if (canNativeFilter) {
                ctx.filter = filterCss;
            }
            ctx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, width, height);
            if (canNativeFilter) {
                ctx.filter = 'none';
            } else if (filterMode !== 'none') {
                try { applyPixelAnalogFilter(ctx, width, height, filterMode); } catch (e) {}
            }

            canvas.toBlob((blob) => {
                if (!blob) {
                    reject(new Error('Bild konnte nicht komprimiert werden'));
                    return;
                }
                const newFileName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
                resolve(new File([blob], newFileName, {
                    type: 'image/jpeg',
                    lastModified: Date.now()
                }));
            }, 'image/jpeg', quality);
        };
        img.onerror = (err) => {
            URL.revokeObjectURL(objectUrl);
            reject(err);
        };
        img.src = objectUrl;
    });
}

async function submitPost() {
    if (!selectedFile || !state.currentUser) return;

    checkWeeklyLimit();
    if (state.weeklyPostDone) {
        showToast('Du hast diese Woche bereits ein Foto gepostet.');
        renderUpload();
        return;
    }

    const captionEl = document.getElementById('captionInput');
    const rawCaption = captionEl ? captionEl.value.trim() : '';
    if (rawCaption.length > CAPTION_MAX) {
        showToast(`Bildunterschrift darf max. ${CAPTION_MAX} Zeichen lang sein.`);
        return;
    }

    const postBtn = document.getElementById('postBtn');
    postBtn.disabled = true;
    postBtn.textContent = 'Wird optimiert...';

    let uploadedFilePath = null;

    try {
        const compressedFile = await compressImage(
            selectedFile,
            IMG_MAX_PX,
            IMG_MAX_PX,
            IMG_QUALITY,
            state.uploadCrop,
            state.uploadFilter,
            {
                zoom: state.uploadZoom,
                panX: state.uploadPanX,
                panY: state.uploadPanY,
                rotate: state.uploadRotate
            }
        );

        postBtn.textContent = 'Wird hochgeladen...';
        const fileName = `${state.currentUser.username}_${Date.now()}.jpg`;
        const filePath = `posts/${fileName}`;

        const { error: uploadError } = await supabaseClient
            .storage
            .from('wicture-images')
            .upload(filePath, compressedFile, { contentType: 'image/jpeg' });

        if (uploadError) throw uploadError;
        uploadedFilePath = filePath;

        const { data: publicUrlData } = supabaseClient
            .storage
            .from('wicture-images')
            .getPublicUrl(filePath);

        postBtn.textContent = 'Wird gespeichert...';
        const now = new Date();
        const tagEl = document.getElementById('uploadTagInput');
        const rawTag = tagEl ? tagEl.value.trim().slice(0, 35) : '';
        const taggedSnapshot = [...(state.uploadTaggedUsers || [])];

        const postData = {
            user_id: state.currentUser.id,
            username: state.currentUser.username,
            display_name: state.currentUser.displayName,
            user_color: state.currentUser.color,
            avatar_url: state.currentUser.avatarUrl,
            image_url: publicUrlData.publicUrl,
            caption: rawCaption || 'Mein Wochenfoto 📸',
            likes: 0,
            timestamp: now.toISOString(),
            week_label: getWeekStorageLabel(now),
            is_camera: selectedIsCamera
        };
        if (rawTag) postData.tag = rawTag;
        if (taggedSnapshot.length > 0) postData.tagged_users = taggedSnapshot;

        let { data: insertedPost, error: insertError } = await supabaseClient
            .from('posts')
            .insert([postData])
            .select('id')
            .single();

        // Fallback, falls Spalte tagged_users oder tag in Supabase noch nicht angelegt wurde
        if (insertError && postData.tagged_users && String(insertError.message || '').toLowerCase().includes('tagged_users')) {
            delete postData.tagged_users;
            const retry = await supabaseClient.from('posts').insert([postData]).select('id').single();
            insertedPost = retry.data;
            insertError = retry.error;
        }
        if (insertError && postData.tag && String(insertError.message || '').toLowerCase().includes('tag')) {
            delete postData.tag;
            const retry = await supabaseClient.from('posts').insert([postData]).select('id').single();
            insertedPost = retry.data;
            insertError = retry.error;
        }

        if (insertError) throw insertError;

        if (insertedPost && insertedPost.id) {
            notifyTaggedAndMentionedUsers(insertedPost.id, taggedSnapshot, postData.caption);
        }

        await loadPostsFromSupabase();

        revokeSelectedPreview();
        selectedFile = null;
        selectedIsCamera = false;
        cropSourceImg = null;
        state.uploadCrop = 'original';
        state.uploadFilter = 'none';
        state.uploadZoom = 1;
        state.uploadPanX = 0;
        state.uploadPanY = 0;
        state.uploadRotate = 0;
        state.uploadTaggedUsers = [];
        showToast('Wochenfoto gepostet! 🎉');
        switchView('feed');
    } catch (error) {
        console.error('Fehler beim Upload:', error);
        if (uploadedFilePath) {
            supabaseClient.storage.from('wicture-images').remove([uploadedFilePath]).catch(() => {});
        }
        const isWeeklyLimit = error && error.message && error.message.toLowerCase().includes('diese woche bereits');
        if (isWeeklyLimit) {
            showToast('Du hast diese Woche bereits ein Foto gepostet.');
            await loadPostsFromSupabase();
            renderUpload();
        } else {
            showToast('Fehler beim Posten. Versuche es erneut.');
            postBtn.disabled = false;
            postBtn.textContent = 'Posten';
        }
    }
}

// --- Navigation ---
function switchView(viewName, pushHistory = true) {
    state.currentView = viewName;
    if (viewName !== 'profile') state.viewingUsername = null;

    if (pushHistory) {
        const currentUrl = new URL(window.location);
        if (currentUrl.hash !== `#${viewName}`) {
            history.pushState({ view: viewName }, '', `#${viewName}`);
        }
    }

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.bottom-nav-item').forEach(b => b.classList.remove('active'));

    const viewEl = document.getElementById(viewName + 'View');
    if (!viewEl) return;
    viewEl.classList.add('active');
    const navItem = document.querySelector(`.bottom-nav-item[data-view="${viewName}"]`);
    if (navItem) navItem.classList.add('active');

    if (!state.currentUser) return;

    if (viewName === 'feed') { renderWeeklyBanner(); renderPushNudgeCard(); renderMonthlyRecap(); renderWeeklyRecap(); renderMemoryCard(); renderWeeklyCheckinRail(); renderFeed(); }
    if (viewName === 'explore') renderExplore();
    if (viewName === 'upload') renderUpload();
    if (viewName === 'profile') renderProfile();
    if (viewName === 'messages') loadConversations();
}

document.querySelectorAll('.bottom-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.dataset.view === 'feed') state.focusedPostId = null;
        switchView(btn.dataset.view);
    });
});

// --- Load Data from Supabase ---
async function loadPostsFromSupabase() {
    if (!state.currentUser) return;
    try {
        const [postsRes, likesRes, followsRes] = await Promise.all([
            supabaseClient
                .from('posts')
                .select('*, comments(username, content, created_at)')
                .order('timestamp', { ascending: false })
                .limit(FEED_POST_LIMIT),
            supabaseClient
                .from('post_likes')
                .select('post_id')
                .eq('user_id', state.currentUser.id),
            supabaseClient
                .from('follows')
                .select('following_id, is_close_friend')
                .eq('follower_id', state.currentUser.id)
        ]);

        if (postsRes.error) throw postsRes.error;
        if (likesRes.error) throw likesRes.error;

        let followsData = followsRes.data || [];
        if (followsRes.error) {
            const fallbackFollows = await supabaseClient
                .from('follows')
                .select('following_id')
                .eq('follower_id', state.currentUser.id);
            if (fallbackFollows.error) throw fallbackFollows.error;
            followsData = fallbackFollows.data || [];
        }

        const myLikedPostIds = new Set((likesRes.data || []).map(like => String(like.post_id)));
        const followingIds = followsData.map(f => String(f.following_id));
        state.following = new Set(followingIds);
        state.closeFriends = new Set(followsData.filter(f => f.is_close_friend).map(f => String(f.following_id)));
        state.posts = (postsRes.data || []).map(post => mapDbPost(post, myLikedPostIds));

        const postIds = state.posts.map(p => p.id);

        // Sofort rendern, sobald Posts, Likes & Follows da sind (eliminiert 2. Roundtrip-Waterfall)
        renderHeaderWeekPill();
        renderWeeklyBanner();
        renderPushNudgeCard();
        renderMonthlyRecap();
        renderWeeklyRecap();
        renderMemoryCard();
        renderFeed();
        if (state.currentView === 'explore') renderExplore();

        // Sekundärdaten (Check-in-Profile & Reaktionen) parallel im Hintergrund nachladen
        if (followingIds.length > 0) {
            supabaseClient
                .from('users')
                .select('id, username, display_name, user_color, avatar_url')
                .in('id', followingIds)
                .then(({ data }) => {
                    state.followingProfiles = (data || []).map(u => ({
                        id: String(u.id),
                        username: u.username || '',
                        displayName: u.display_name || u.username || '',
                        color: sanitizeColor(u.user_color),
                        avatarUrl: u.avatar_url || ''
                    }));
                    if (state.currentView === 'feed') renderWeeklyCheckinRail();
                })
                .catch(() => {});
        } else {
            state.followingProfiles = [];
            renderWeeklyCheckinRail();
        }

        if (postIds.length > 0) {
            supabaseClient
                .from('post_reactions')
                .select('post_id, user_id, emoji')
                .in('post_id', postIds)
                .then(({ data, error }) => {
                    const map = {};
                    if (!error && data) {
                        const myUid = String(state.currentUser.id);
                        for (const row of data) {
                            const pid = String(row.post_id);
                            if (!map[pid]) map[pid] = {};
                            if (!map[pid][row.emoji]) map[pid][row.emoji] = { count: 0, reacted: false };
                            map[pid][row.emoji].count++;
                            if (String(row.user_id) === myUid) map[pid][row.emoji].reacted = true;
                        }
                    }
                    state.reactionsByPost = map;
                    document.querySelectorAll('.reaction-bar').forEach(bar => {
                        const pid = bar.dataset.reactionPost;
                        if (pid) bar.outerHTML = renderReactionBarHtml(pid);
                    });
                })
                .catch(() => { state.reactionsByPost = {}; });
        } else {
            state.reactionsByPost = {};
        }

        setTimeout(() => loadSuggestedUsers(), 120);
    } catch (error) {
        console.error('Fehler beim Laden der Posts:', error);
        showToast('Fehler beim Laden der Posts.');
    }
}

// --- Comments & @Mentions ---
async function loadCommentsForPost(postId) {
    const list = document.getElementById('commentsList');
    try {
        const { data, error } = await supabaseClient
            .from('comments')
            .select('id, username, display_name, user_color, avatar_url, content, created_at, user_id')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        const comments = data || [];
        state.currentCommentsList = comments;

        const likesMap = {};
        if (comments.length > 0 && state.currentUser) {
            try {
                const cIds = comments.map(c => c.id);
                const { data: clData, error: clErr } = await supabaseClient
                    .from('comment_likes')
                    .select('comment_id, user_id')
                    .in('comment_id', cIds);
                if (!clErr && clData) {
                    const myUid = String(state.currentUser.id);
                    for (const row of clData) {
                        const cid = String(row.comment_id);
                        if (!likesMap[cid]) likesMap[cid] = { count: 0, liked: false };
                        likesMap[cid].count++;
                        if (String(row.user_id) === myUid) likesMap[cid].liked = true;
                    }
                }
            } catch (e) {}
        }
        state.commentLikesMap = likesMap;

        renderComments(comments);
        return comments;
    } catch (error) {
        console.error('Fehler beim Laden der Kommentare:', error);
        list.innerHTML = '<div style="text-align: center; color: var(--color-error); padding: 40px 20px;">Fehler beim Laden.</div>';
        return null;
    }
}

async function openComments(postId) {
    currentCommentPostId = String(postId);
    const modal = document.getElementById('commentsModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'comments' }, '', '');

    document.getElementById('commentsList').innerHTML =
        '<div style="text-align: center; color: var(--color-text-secondary); padding: 40px 20px;">Lade Kommentare...</div>';

    await loadCommentsForPost(postId);
}

function closeComments() {
    document.getElementById('commentsModal').classList.remove('open');
    hideMentionDropdown();
    currentCommentPostId = null;
}

function handleCommentInput(e) {
    const input = e.target;
    autoResizeTextarea(input, 100);

    const cursorPos = input.selectionStart;
    const textBefore = input.value.substring(0, cursorPos);
    const mentionMatch = textBefore.match(/@([a-zA-Z0-9_]+)$/);

    if (mentionTimeout) clearTimeout(mentionTimeout);

    if (mentionMatch && mentionMatch[1].length > 0) {
        const query = mentionMatch[1];
        mentionTimeout = setTimeout(() => searchMentionUsers(query), 250);
    } else {
        hideMentionDropdown();
    }
}

function handleCommentKeydown(e) {
    if (e.key === 'Escape') hideMentionDropdown();
}

async function searchMentionUsers(query) {
    if (!state.currentUser) return;
    const { data } = await supabaseClient
        .from('users')
        .select('id, username, display_name, user_color, avatar_url')
        .ilike('username', query + '%')
        .neq('id', state.currentUser.id)
        .limit(5);

    if (data && data.length > 0) showMentionDropdown(data);
    else hideMentionDropdown();
}

function showMentionDropdown(users) {
    const dropdown = document.getElementById('mentionDropdown');
    if (!dropdown) return;
    dropdown.innerHTML = users.map(u => {
        const color = sanitizeColor(u.user_color);
        return `
            <div class="mention-item" data-username="${escapeHTML(u.username)}" onclick="insertMention(this.dataset.username)">
                <div class="mention-avatar" style="background: ${color}22; color: ${color};">
                    ${renderAvatarInner(u.avatar_url, u.display_name, u.username)}
                </div>
                <div>
                    <div style="font-weight: 600; font-size: 13px;">${escapeHTML(u.display_name || u.username)}</div>
                    <div style="font-size: 12px; color: var(--color-text-secondary);">@${escapeHTML(u.username)}</div>
                </div>
            </div>
        `;
    }).join('');
    dropdown.style.display = 'block';
}

function hideMentionDropdown() {
    const dropdown = document.getElementById('mentionDropdown');
    if (dropdown) dropdown.style.display = 'none';
}

function insertMention(username) {
    const input = document.getElementById('newCommentInput');
    const cursorPos = input.selectionStart;
    const textBefore = input.value.substring(0, cursorPos);
    const mentionMatch = textBefore.match(/@([a-zA-Z0-9_]*)$/);
    if (mentionMatch) {
        const before = input.value.substring(0, cursorPos - mentionMatch[0].length);
        const after = input.value.substring(cursorPos);
        input.value = before + '@' + username + ' ' + after;
        const newPos = before.length + username.length + 2;
        input.focus();
        input.setSelectionRange(newPos, newPos);
    }
    hideMentionDropdown();
}

function highlightMentions(text) {
    return escapeHTML(text).replace(
        /@([a-zA-Z0-9_]+)/g,
        '<span class="mention-link" data-username="$1" onclick="viewUserByUsername(this.dataset.username)">@$1</span>'
    );
}

async function viewUserByUsername(username) {
    const { data } = await supabaseClient
        .from('users')
        .select('username')
        .eq('username', username)
        .maybeSingle();

    if (data) {
        closeComments();
        closePostModal();
        viewUserProfile(data.username);
    } else {
        showToast('Nutzer nicht gefunden.');
    }
}

function renderComments(comments) {
    const list = document.getElementById('commentsList');
    if (comments.length === 0) {
        list.innerHTML = '<div style="text-align: center; color: var(--color-text-secondary); padding: 40px 20px;">Noch keine Kommentare.<br>Sei der Erste! 💬</div>';
        return;
    }

    list.innerHTML = comments.map(c => {
        const color = sanitizeColor(c.user_color);
        const cidStr = String(c.id);
        const isOwn = state.currentUser && String(c.user_id) === String(state.currentUser.id);
        const likeInfo = state.commentLikesMap[cidStr] || { count: 0, liked: false };
        return `
            <div class="comment-item">
                <div class="comment-avatar" data-username="${escapeHTML(c.username)}" onclick="viewUserByUsername(this.dataset.username)" style="background: ${color}22; color: ${color};">
                    ${renderAvatarInner(c.avatar_url, c.display_name, c.username)}
                </div>
                <div class="comment-content">
                    <strong data-username="${escapeHTML(c.username)}" onclick="viewUserByUsername(this.dataset.username)">${escapeHTML(c.username)}</strong>
                    ${highlightMentions(c.content)}
                    <div class="comment-meta-row">
                        <span class="comment-meta" style="margin-top: 0;">${timeAgo(new Date(c.created_at).getTime())}</span>
                        <button type="button" class="comment-like-btn ${likeInfo.liked ? 'liked' : ''}"
                            data-comment-id="${escapeHTML(cidStr)}" onclick="toggleCommentLike(this.dataset.commentId)" aria-label="Kommentar liken">
                            ${likeInfo.liked ? '❤️' : '🤍'}${likeInfo.count > 0 ? ` <span>${likeInfo.count}</span>` : ''}
                        </button>
                    </div>
                </div>
                ${isOwn ? `
                    <button type="button" data-comment-id="${escapeHTML(cidStr)}" onclick="deleteComment(this.dataset.commentId)" class="btn-icon" style="position: absolute; right: 0; top: 0; width: 28px; height: 28px; color: var(--color-text-secondary);" title="Kommentar löschen" aria-label="Kommentar löschen">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');

    list.scrollTop = list.scrollHeight;
}

async function toggleCommentLike(commentId) {
    if (!state.currentUser || !commentId) return;
    const cidStr = String(commentId);
    const prev = state.commentLikesMap[cidStr] || { count: 0, liked: false };
    const nextLiked = !prev.liked;
    const nextCount = Math.max(0, prev.count + (nextLiked ? 1 : -1));
    state.commentLikesMap[cidStr] = { count: nextCount, liked: nextLiked };
    renderComments(state.currentCommentsList || []);

    try {
        if (nextLiked) {
            const { error } = await supabaseClient
                .from('comment_likes')
                .insert([{ comment_id: commentId, user_id: state.currentUser.id }]);
            if (error) throw error;
        } else {
            const { error } = await supabaseClient
                .from('comment_likes')
                .delete()
                .match({ comment_id: commentId, user_id: state.currentUser.id });
            if (error) throw error;
        }
    } catch (err) {
        console.error('Kommentar-Like Fehler:', err);
        state.commentLikesMap[cidStr] = prev;
        renderComments(state.currentCommentsList || []);
        showToast('Kommentar-Likes noch nicht in Supabase aktiviert.');
    }
}

function syncPostCommentsInState(postId, comments) {
    if (!comments) return;
    updatePostInState(postId, (p) => {
        p.commentCount = comments.length;
        p.recentComments = comments.slice(-2).map(c => ({
            username: c.username,
            content: c.content,
            created_at: c.created_at
        }));
    });
    renderFeed();
    if (currentModalPostId && String(currentModalPostId) === String(postId)) {
        renderPostModalContent(getPostById(postId));
    }
}

async function postComment() {
    const input = document.getElementById('newCommentInput');
    const content = input.value.trim();
    if (!content || !currentCommentPostId || !state.currentUser) return;

    const btn = document.getElementById('submitCommentBtn');
    btn.disabled = true;

    const targetPostId = currentCommentPostId;

    try {
        const { error } = await supabaseClient.from('comments').insert([{
            post_id: targetPostId,
            user_id: state.currentUser.id,
            username: state.currentUser.username,
            display_name: state.currentUser.displayName,
            user_color: state.currentUser.color,
            avatar_url: state.currentUser.avatarUrl,
            content
        }]);

        if (error) throw error;

        input.value = '';
        input.style.height = 'auto';
        hideMentionDropdown();

        const updatedComments = await loadCommentsForPost(targetPostId);
        syncPostCommentsInState(targetPostId, updatedComments);

        // Post-Besitzer benachrichtigen
        const { data: postOwner } = await supabaseClient
            .from('posts')
            .select('user_id')
            .eq('id', targetPostId)
            .maybeSingle();
        if (postOwner) sendNotification(postOwner.user_id, 'comment', targetPostId);

        // @Mentions in einer einzigen Batch-Query auflösen
        const uniqueMentions = [...new Set([...content.matchAll(/@([a-zA-Z0-9_]+)/g)].map(m => m[1]))];
        if (uniqueMentions.length > 0) {
            const { data: mentionedUsers } = await supabaseClient
                .from('users')
                .select('id')
                .in('username', uniqueMentions);

            (mentionedUsers || []).forEach(u => {
                if (String(u.id) !== String(state.currentUser.id)) {
                    sendNotification(u.id, 'mention', targetPostId);
                }
            });
        }
    } catch (error) {
        console.error('Fehler beim Posten:', error);
        showToast('Kommentar konnte nicht gepostet werden.');
    } finally {
        btn.disabled = false;
    }
}

async function deleteComment(commentId) {
    if (!confirm('Möchtest du diesen Kommentar wirklich löschen?')) return;

    try {
        const { error } = await supabaseClient
            .from('comments')
            .delete()
            .eq('id', commentId);

        if (error) throw error;
        showToast('Kommentar gelöscht 🗑️');

        if (currentCommentPostId) {
            const updatedComments = await loadCommentsForPost(currentCommentPostId);
            syncPostCommentsInState(currentCommentPostId, updatedComments);
        }
    } catch (error) {
        console.error('Fehler beim Löschen des Kommentars:', error);
        showToast('Kommentar konnte nicht gelöscht werden.');
    }
}

// --- Edit Profile ---
function revokeAvatarPreview() {
    if (selectedAvatarPreviewUrl) {
        URL.revokeObjectURL(selectedAvatarPreviewUrl);
        selectedAvatarPreviewUrl = null;
    }
}

function openEditProfileModal() {
    if (!state.currentUser) return;
    const modal = document.getElementById('editProfileModal');
    const preview = document.getElementById('editAvatarPreview');
    const color = sanitizeColor(state.currentUser.color);

    document.getElementById('editDisplayName').value = state.currentUser.displayName || '';
    document.getElementById('editBio').value = state.currentUser.bio || '';
    selectedAvatarFile = null;
    revokeAvatarPreview();

    preview.style.background = `${color}22`;
    preview.style.color = color;
    preview.innerHTML = renderAvatarInner(state.currentUser.avatarUrl, state.currentUser.displayName, state.currentUser.username);

    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'editProfile' }, '', '');
}

function closeEditProfileModal() {
    document.getElementById('editProfileModal').classList.remove('open');
    revokeAvatarPreview();
    selectedAvatarFile = null;
}

function handleAvatarSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        showToast('Bitte wähle eine Bilddatei aus.');
        event.target.value = '';
        return;
    }

    revokeAvatarPreview();
    selectedAvatarFile = file;
    selectedAvatarPreviewUrl = URL.createObjectURL(file);
    document.getElementById('editAvatarPreview').innerHTML =
        `<img src="${escapeHTML(selectedAvatarPreviewUrl)}" alt="Profilbild Vorschau">`;
    event.target.value = '';
}

async function saveProfile() {
    if (!state.currentUser) return;
    const btn = document.getElementById('saveProfileBtn');
    const newName = document.getElementById('editDisplayName').value.trim();
    const newBio = document.getElementById('editBio').value.trim();

    if (newName.length < 2 || newName.length > DISPLAY_NAME_MAX) {
        return showToast(`Anzeigename: 2–${DISPLAY_NAME_MAX} Zeichen.`);
    }

    btn.disabled = true;
    btn.textContent = 'Speichert...';

    const oldAvatarUrl = state.currentUser.avatarUrl;
    let uploadedAvatarPath = null;

    try {
        let avatarUrl = oldAvatarUrl;

        if (selectedAvatarFile) {
            const compressedFile = await compressImage(selectedAvatarFile, 400, 400, 0.85);
            const filePath = `avatars/avatar_${state.currentUser.id}_${Date.now()}.jpg`;

            const { error: uploadError } = await supabaseClient.storage
                .from('wicture-images')
                .upload(filePath, compressedFile, { contentType: 'image/jpeg' });
            if (uploadError) throw uploadError;

            uploadedAvatarPath = filePath;
            const { data: publicUrlData } = supabaseClient.storage
                .from('wicture-images')
                .getPublicUrl(filePath);
            avatarUrl = publicUrlData.publicUrl;
        }

        const { error: updateError } = await supabaseClient
            .from('users')
            .update({ display_name: newName, bio: newBio, avatar_url: avatarUrl })
            .eq('id', state.currentUser.id);
        if (updateError) throw updateError;

        // Denormalisierte Daten in Posts & Kommentaren parallel aktualisieren
        await Promise.all([
            supabaseClient.from('posts').update({ display_name: newName, avatar_url: avatarUrl }).eq('user_id', state.currentUser.id),
            supabaseClient.from('comments').update({ display_name: newName, avatar_url: avatarUrl }).eq('user_id', state.currentUser.id)
        ]);

        // Altes Profilbild aus dem Storage entfernen (Best-Effort)
        if (uploadedAvatarPath && oldAvatarUrl && oldAvatarUrl !== avatarUrl) {
            const parts = oldAvatarUrl.split('/wicture-images/');
            if (parts.length === 2) {
                supabaseClient.storage.from('wicture-images').remove([parts[1]]).catch(() => {});
            }
        }

        state.currentUser.displayName = newName;
        state.currentUser.bio = newBio;
        state.currentUser.avatarUrl = avatarUrl;

        showToast('Profil aktualisiert! ✨');
        closeEditProfileModal();
        await loadPostsFromSupabase();
        renderProfile();
    } catch (error) {
        console.error('Fehler beim Profil-Speichern:', error);
        if (uploadedAvatarPath) {
            supabaseClient.storage.from('wicture-images').remove([uploadedAvatarPath]).catch(() => {});
        }
        showToast('Fehler beim Speichern.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Speichern';
    }
}

// --- Edit & Delete Post ---
function openEditCaptionModal(postId) {
    const post = getPostById(postId);
    if (!post) return;
    currentEditPostId = String(postId);

    const textarea = document.getElementById('editCaptionInput');
    textarea.value = post.caption || '';
    document.getElementById('editCaptionCounter').textContent = textarea.value.length;
    textarea.oninput = () => {
        document.getElementById('editCaptionCounter').textContent = textarea.value.length;
        handleCaptionMentionInput(textarea, 'editCaptionMentionDropdown');
    };

    const tagInput = document.getElementById('editTagInput');
    if (tagInput) tagInput.value = post.tag || '';

    state.editTaggedUsers = Array.isArray(post.taggedUsers)
        ? post.taggedUsers.map(u => ({ id: String(u.id), username: u.username, display_name: u.display_name || u.username }))
        : [];
    const peopleInput = document.getElementById('editPeopleTagInput');
    if (peopleInput) peopleInput.value = '';
    const peopleDd = document.getElementById('editPeopleTagDropdown');
    if (peopleDd) { peopleDd.innerHTML = ''; peopleDd.classList.remove('open'); }
    renderTaggedPeopleChips('edit');

    const modal = document.getElementById('editCaptionModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'editCaption' }, '', '');
    setTimeout(() => textarea.focus(), 100);
}

function closeEditCaptionModal() {
    document.getElementById('editCaptionModal').classList.remove('open');
    ['editCaptionMentionDropdown', 'editPeopleTagDropdown'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.innerHTML = ''; el.classList.remove('open'); }
    });
    state.editTaggedUsers = [];
    currentEditPostId = null;
}

async function saveEditCaption() {
    if (!currentEditPostId) return;
    const newCaption = document.getElementById('editCaptionInput').value.trim();
    if (newCaption.length > CAPTION_MAX) {
        return showToast(`Max. ${CAPTION_MAX} Zeichen.`);
    }

    const post = getPostById(currentEditPostId);
    if (!post) {
        closeEditCaptionModal();
        return;
    }

    const tagEl = document.getElementById('editTagInput');
    const newTag = tagEl ? tagEl.value.trim().slice(0, 35) : (post.tag || '');
    const newTagged = [...(state.editTaggedUsers || [])];
    const prevTaggedIds = new Set((post.taggedUsers || []).map(u => String(u.id)));

    const btn = document.getElementById('saveEditCaptionBtn');
    btn.disabled = true;
    btn.textContent = 'Speichert...';

    try {
        const payload = {
            caption: newCaption || 'Mein Wochenfoto 📸',
            tag: newTag || null,
            tagged_users: newTagged
        };

        let { error } = await supabaseClient
            .from('posts')
            .update(payload)
            .eq('id', currentEditPostId);

        if (error && String(error.message || '').toLowerCase().includes('tagged_users')) {
            delete payload.tagged_users;
            const retry = await supabaseClient.from('posts').update(payload).eq('id', currentEditPostId);
            error = retry.error;
        }
        if (error && String(error.message || '').toLowerCase().includes('tag')) {
            delete payload.tag;
            const retry = await supabaseClient.from('posts').update(payload).eq('id', currentEditPostId);
            error = retry.error;
        }
        if (error) throw error;

        updatePostInState(currentEditPostId, (p) => {
            p.caption = payload.caption;
            p.tag = newTag;
            p.taggedUsers = newTagged;
        });

        notifyTaggedAndMentionedUsers(currentEditPostId, newTagged, payload.caption, prevTaggedIds);

        showToast('Beitrag aktualisiert! ✏️');
        closeEditCaptionModal();
        renderFeed();
        if (state.currentView === 'profile') renderProfile();
    } catch (error) {
        console.error('Fehler beim Bearbeiten:', error);
        showToast('Fehler beim Speichern.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Speichern';
    }
}

function editPost(postId) {
    openEditCaptionModal(postId);
}

async function deletePost(postId, shouldCloseModal = false) {
    if (!confirm('Möchtest du dieses Foto wirklich löschen? Es wird endgültig entfernt.')) return;

    const post = getPostById(postId);
    const imageUrl = post ? post.image : '';

    try {
        if (imageUrl) {
            const urlParts = imageUrl.split('/wicture-images/');
            if (urlParts.length === 2) {
                await supabaseClient.storage.from('wicture-images').remove([urlParts[1]]);
            }
        }

        const { error } = await supabaseClient
            .from('posts')
            .delete()
            .eq('id', postId);
        if (error) throw error;

        const idStr = String(postId);
        state.posts = state.posts.filter(p => String(p.id) !== idStr);
        state.profilePosts = state.profilePosts.filter(p => String(p.id) !== idStr);

        if (shouldCloseModal) closePostModal();
        showToast('Foto erfolgreich gelöscht! 🗑️');

        renderWeeklyBanner();
        renderWeeklyCheckinRail();
        renderFeed();
        if (state.currentView === 'explore') renderExplore();
        if (state.currentView === 'profile') renderProfile();
        if (state.currentView === 'upload') renderUpload();
    } catch (error) {
        console.error('Fehler beim Löschen des Posts:', error);
        showToast('Foto konnte nicht gelöscht werden.');
    }
}

// --- Authentication ---
function getStoredInviteUsername() {
    try {
        return (sessionStorage.getItem('wicture_invite_user') || '').trim();
    } catch (e) {
        return '';
    }
}

function setStoredInviteUsername(username) {
    try {
        if (username) {
            sessionStorage.setItem('wicture_invite_user', String(username).trim());
        } else {
            sessionStorage.removeItem('wicture_invite_user');
        }
    } catch (e) {}
}

function renderAuthInviteBanner() {
    const banner = document.getElementById('authInviteBanner');
    if (!banner) return;
    const inviter = getStoredInviteUsername();
    if (inviter) {
        banner.innerHTML = `✨ <span><strong>@${escapeHTML(inviter)}</strong> lädt dich ein – ihr seid direkt verbunden</span>`;
        banner.classList.add('visible');
    } else {
        banner.textContent = '';
        banner.classList.remove('visible');
    }
}

function showLoginModal() {
    renderAuthInviteBanner();
    document.getElementById('loginModal').classList.add('open');
}

function hideLoginModal() {
    document.getElementById('loginModal').classList.remove('open');
}

function showAuthForm(formId) {
    ['welcomeView', 'loginForm', 'signupForm', 'forgotPasswordForm', 'updatePasswordForm'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = (id === formId) ? 'block' : 'none';
    });
    renderAuthInviteBanner();
}

function showWelcome() { showAuthForm('welcomeView'); }
function showLogin() { showAuthForm('loginForm'); }
function showSignup() { showAuthForm('signupForm'); }
function showForgotPassword() { showAuthForm('forgotPasswordForm'); }

async function handleSendResetLink() {
    const email = document.getElementById('resetEmail').value.trim();
    if (!email) return showToast('Bitte E-Mail eingeben.');

    const btn = document.getElementById('sendResetBtn');
    btn.disabled = true;
    btn.textContent = 'Wird gesendet...';

    try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        showToast('Link gesendet! Bitte Mails prüfen. 📧');
        showLogin();
    } catch (error) {
        console.error('Fehler beim Passwort-Reset:', error);
        showToast('Fehler beim Senden des Links.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Link anfordern';
    }
}

async function handleUpdatePassword() {
    const newPassword = document.getElementById('newPasswordInput').value;
    if (newPassword.length < 6) return showToast('Mindestens 6 Zeichen!');

    const btn = document.getElementById('saveNewPasswordBtn');
    btn.disabled = true;
    btn.textContent = 'Speichert...';

    try {
        const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
        if (error) throw error;

        showToast('Passwort erfolgreich geändert! 🔐');
        await supabaseClient.auth.signOut();
        setTimeout(() => {
            window.location.href = window.location.origin + window.location.pathname;
        }, 1500);
    } catch (error) {
        console.error('Fehler beim Passwort-Aktualisieren:', error);
        showToast('Fehler beim Speichern.');
        btn.disabled = false;
        btn.textContent = 'Passwort speichern';
    }
}

function generateUserColor() {
    const colors = ['#21808D', '#D97706', '#7C3AED', '#DC2626', '#059669', '#DB2777', '#2563EB', '#EA580C', '#16A34A'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function parseDeepLinkFromHash() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#post-')) {
        const postId = decodeURIComponent(hash.slice('#post-'.length)).trim();
        if (postId) return { type: 'post', id: postId };
    }
    if (hash.startsWith('#user-')) {
        const username = decodeURIComponent(hash.slice('#user-'.length)).trim();
        if (username) return { type: 'user', username };
    }
    if (hash.startsWith('#invite-')) {
        const username = decodeURIComponent(hash.slice('#invite-'.length)).trim();
        if (username) return { type: 'invite', username };
    }
    const params = new URLSearchParams(window.location.search || '');
    const queryInvite = (params.get('invite') || '').trim();
    if (queryInvite) return { type: 'invite', username: queryInvite };

    if (hash === '#messages') return { type: 'messages' };
    if (hash === '#upload') return { type: 'upload' };
    return null;
}

async function applyPendingInviteFollow(inviterUsername) {
    const cleanUsername = (inviterUsername || '').trim();
    if (!cleanUsername || !state.currentUser) return null;
    setStoredInviteUsername('');

    try {
        const { data: inviter, error } = await supabaseClient
            .from('users')
            .select('id, username, display_name')
            .ilike('username', cleanUsername)
            .maybeSingle();

        if (error || !inviter || String(inviter.id) === String(state.currentUser.id)) {
            return null;
        }

        const { data: existing } = await supabaseClient
            .from('follows')
            .select('id')
            .eq('follower_id', state.currentUser.id)
            .eq('following_id', inviter.id)
            .maybeSingle();

        if (!existing) {
            const { error: followErr } = await supabaseClient
                .from('follows')
                .insert([{
                    follower_id: state.currentUser.id,
                    following_id: inviter.id
                }]);
            if (!followErr) {
                state.following.add(String(inviter.id));
                sendNotification(inviter.id, 'follow');
                showToast(`Direkt mit @${inviter.username} verbunden! 🎉`);
            }
        }
        return inviter;
    } catch (e) {
        console.error('Auto-Follow per Einladung fehlgeschlagen:', e);
        return null;
    }
}

function handleDeepLink(deepLink) {
    if (!deepLink) return false;
    if (deepLink.type === 'post') {
        history.replaceState({ view: 'feed' }, '', '#feed');
        openPostModal(deepLink.id);
        return true;
    }
    if (deepLink.type === 'user') {
        viewUserProfile(deepLink.username, false);
        return true;
    }
    if (deepLink.type === 'invite') {
        history.replaceState({ view: 'feed' }, '', '#feed');
        applyPendingInviteFollow(deepLink.username).then(inviter => {
            if (inviter) loadPostsFromSupabase();
        });
        return true;
    }
    if (deepLink.type === 'messages') {
        switchView('messages', false);
        return true;
    }
    if (deepLink.type === 'upload') {
        switchView('upload', false);
        return true;
    }
    return false;
}

window.addEventListener('hashchange', () => {
    const dl = parseDeepLinkFromHash();
    if (!state.isAuthenticated) {
        if (dl && dl.type === 'invite') {
            setStoredInviteUsername(dl.username);
            renderAuthInviteBanner();
        }
        return;
    }
    if (dl) handleDeepLink(dl);
});

async function activateAuthenticatedSession(userProfile, email) {
    state.currentUser = {
        id: String(userProfile.id),
        username: userProfile.username,
        displayName: userProfile.display_name || userProfile.username,
        color: sanitizeColor(userProfile.user_color),
        email: email || '',
        avatarUrl: userProfile.avatar_url || '',
        bio: userProfile.bio || ''
    };
    if (typeof userProfile.weekly_reminder_opt_in === 'boolean') {
        state.weeklyReminderOptIn = userProfile.weekly_reminder_opt_in;
    }
    state.isAuthenticated = true;
    hideLoginModal();

    const deepLink = state.pendingDeepLink || parseDeepLinkFromHash();
    state.pendingDeepLink = null;
    const inviteUsername = (deepLink && deepLink.type === 'invite' ? deepLink.username : '') || getStoredInviteUsername();
    if (inviteUsername) {
        await applyPendingInviteFollow(inviteUsername);
    }

    await Promise.all([
        loadPostsFromSupabase(),
        loadNotifications(),
        subscribeToConversationsBadge()
    ]);
    subscribeToNotificationsBadge();
    syncPushSubscriptionState();
    checkAdminStatus();
    touchLastSeen(true);

    if (!deepLink || deepLink.type === 'invite' || !handleDeepLink(deepLink)) {
        history.replaceState({ view: 'feed' }, '', '#feed');
    }
}

async function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    if (!email || !password) return showToast('Bitte alle Felder ausfüllen.');

    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.textContent = 'Anmelden...';

    try {
        const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (authError) throw authError;

        const { data: userProfile, error: userError } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url, bio, weekly_reminder_opt_in')
            .eq('user_id', authData.user.id)
            .maybeSingle();

        if (userError) throw userError;
        if (!userProfile) throw new Error('Kein Benutzerprofil gefunden.');

        await activateAuthenticatedSession(userProfile, email);
        showToast('Willkommen zurück! 👋');
    } catch (error) {
        console.error('Fehler beim Login:', error);
        showToast('E-Mail oder Passwort ungültig.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Anmelden';
    }
}

async function handleSignup() {
    const username = document.getElementById('signupUsername').value.trim();
    const displayName = document.getElementById('signupDisplayName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    if (!username || !displayName || !email || !password) return showToast('Bitte alle Felder ausfüllen.');
    if (password.length < 6) return showToast('Passwort muss mindestens 6 Zeichen haben.');
    if (!/^[a-zA-Z0-9_]{3,15}$/.test(username)) {
        return showToast('Benutzername: 3–15 Zeichen (Buchstaben, Zahlen & _).');
    }
    if (displayName.length < 2 || displayName.length > DISPLAY_NAME_MAX) {
        return showToast(`Anzeigename: 2–${DISPLAY_NAME_MAX} Zeichen.`);
    }

    const btn = document.getElementById('signupBtn');
    btn.disabled = true;
    btn.textContent = 'Wird erstellt...';

    try {
        const { data: authData, error: authError } = await supabaseClient.auth.signUp({ email, password });
        if (authError) throw authError;

        if (!authData.user) throw new Error('Registrierung fehlgeschlagen.');

        const userColor = generateUserColor();
        const { data: newUser, error: insertError } = await supabaseClient
            .from('users')
            .insert([{
                user_id: authData.user.id,
                username,
                display_name: displayName,
                email,
                user_color: userColor
            }])
            .select('id, username, display_name, user_color, avatar_url, bio')
            .single();

        if (insertError) throw insertError;

        if (!authData.session) {
            showToast('Bitte bestätige deine E-Mail-Adresse und melde dich an. 📧');
            showLogin();
            return;
        }

        await activateAuthenticatedSession(newUser, email);
        showToast('Konto erfolgreich erstellt! 🎉');
    } catch (error) {
        console.error('Fehler beim Registrieren:', error);
        const msg = (error && error.message && error.message.toLowerCase().includes('duplicate'))
            ? 'Benutzername oder E-Mail ist bereits vergeben.'
            : 'Fehler beim Registrieren.';
        showToast(msg);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Konto erstellen';
    }
}

async function handleLogout() {
    await cleanupPushOnLogout();
    try {
        await supabaseClient.auth.signOut();
    } catch (error) {
        console.error('Logout Fehler:', error);
    }

    if (state.messageSubscription) { state.messageSubscription.unsubscribe(); state.messageSubscription = null; }
    if (state.badgeSubscription) { state.badgeSubscription.unsubscribe(); state.badgeSubscription = null; }
    if (state.notificationSubscription) { state.notificationSubscription.unsubscribe(); state.notificationSubscription = null; }

    revokeSelectedPreview();
    revokeAvatarPreview();
    selectedFile = null;
    cropSourceImg = null;
    selectedIsCamera = false;
    selectedAvatarFile = null;

    state.currentUser = null;
    state.isAuthenticated = false;
    state.posts = [];
    state.profilePosts = [];
    state.following = new Set();
    state.closeFriends = new Set();
    state.followingProfiles = [];
    state.reactionsByPost = {};
    state.reactionDetailsByPost = {};
    state.feedFilter = 'all';
    state.profileTab = 'grid';
    state.mosaicYear = new Date().getFullYear();
    state.lastProfileContext = null;
    state.chatReplyPost = null;
    state.suggestedUsers = [];
    state.commentLikesMap = {};
    state.currentCommentsList = [];
    state.uploadCrop = 'original';
    state.uploadFilter = 'none';
    state.uploadZoom = 1;
    state.uploadPanX = 0;
    state.uploadPanY = 0;
    state.uploadRotate = 0;
    state.uploadTaggedUsers = [];
    state.editTaggedUsers = [];
    state.wrappedYear = null;
    state.wrappedSlide = 0;
    state.weeklyReminderOptIn = true;
    state.pushEnabled = false;
    state.pushBusy = false;
    state.isAdmin = false;
    state.adminData = null;
    state.adminFilter = 'all';
    state.adminSort = 'active';
    state.adminSearch = '';
    state.lastSeenPingAt = 0;
    state.pendingPartner = null;
    state.conversations = [];
    state.currentConversationId = null;
    state.focusedPostId = null;
    state.viewingUsername = null;
    state.weeklyPostDone = false;
    updateUploadNavIndicator();

    // Alle offenen Modals & Badges zurücksetzen
    ['notificationsModal', 'searchModal', 'usersModal', 'postModal', 'commentsModal', 'chatModal', 'editProfileModal', 'editCaptionModal', 'nudgeModal', 'lightboxModal', 'adminModal', 'legalModal', 'wrappedModal']
        .forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('open');
        });
    updateMessageBadge(0);
    document.getElementById('notificationDot').style.display = 'none';
    document.getElementById('weeklyBanner').innerHTML = '';
    document.getElementById('pushNudgeCard').innerHTML = '';
    document.getElementById('monthlyRecapCard').innerHTML = '';
    document.getElementById('weeklyRecapCard').innerHTML = '';
    document.getElementById('memoryCard').innerHTML = '';
    document.getElementById('weeklyCheckinRail').innerHTML = '';
    document.getElementById('feedFilterBar').innerHTML = '';
    document.getElementById('feedContainer').innerHTML = '';
    document.getElementById('explorePeopleSection').innerHTML = '';
    document.getElementById('exploreGrid').innerHTML = '';
    document.getElementById('profileContent').innerHTML = '';
    document.getElementById('conversationsList').innerHTML = '';
    document.getElementById('notificationsList').innerHTML = '';
    document.getElementById('adminStatsContainer').innerHTML = '';
    document.getElementById('adminFilterChips').innerHTML = '';
    document.getElementById('adminSubControls').innerHTML = '';
    document.getElementById('adminUsersList').innerHTML = '';
    const adminSearchEl = document.getElementById('adminSearchInput');
    if (adminSearchEl) adminSearchEl.value = '';

    switchView('feed', false);
    showLogin();
    showLoginModal();
    showToast('Erfolgreich abgemeldet 👋');
}

async function initApp() {
    renderHeaderWeekPill();
    if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) {
        return;
    }
    state.pendingDeepLink = parseDeepLinkFromHash();
    if (state.pendingDeepLink && state.pendingDeepLink.type === 'invite') {
        setStoredInviteUsername(state.pendingDeepLink.username);
    }
    const { data: { session } } = await supabaseClient.auth.getSession();

    if (session) {
        try {
            const { data: userProfile, error } = await supabaseClient
                .from('users')
                .select('id, username, display_name, user_color, avatar_url, bio, weekly_reminder_opt_in')
                .eq('user_id', session.user.id)
                .single();

            if (error) throw error;
            await activateAuthenticatedSession(userProfile, session.user.email);
            return;
        } catch (e) {
            console.error('Profil konnte nicht geladen werden:', e);
        }
    }
    showWelcome();
    showLoginModal();
}

// --- Search ---
document.getElementById('searchBtn').addEventListener('click', openSearch);
document.getElementById('searchInput').addEventListener('input', handleSearchInput);

function openSearch() {
    const modal = document.getElementById('searchModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'search' }, '', '');
    setTimeout(() => document.getElementById('searchInput').focus(), 100);
}

function closeSearch() {
    document.getElementById('searchModal').classList.remove('open');
    document.getElementById('searchInput').value = '';
    document.getElementById('searchResults').innerHTML = `
        <div style="text-align: center; color: var(--color-text-secondary); margin-top: 40px; font-size: 14px;">
            Tippe einen Namen ein 🔍
        </div>`;
}

function handleSearchInput(e) {
    const query = e.target.value.trim();
    if (searchTimeout) clearTimeout(searchTimeout);

    if (query.length < 2) {
        document.getElementById('searchResults').innerHTML = `
            <div style="text-align: center; color: var(--color-text-secondary); margin-top: 40px; font-size: 14px;">
                Tippe mindestens 2 Zeichen ein...
            </div>`;
        return;
    }

    searchTimeout = setTimeout(() => performSearch(query), 300);
}

async function performSearch(query) {
    const resultsContainer = document.getElementById('searchResults');
    const safeQuery = query.replace(/[,()\\*%]/g, '').trim();
    if (safeQuery.length < 2) {
        resultsContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Bitte gültige Zeichen eingeben.</div>';
        return;
    }

    resultsContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Suche läuft...</div>';

    try {
        const { data, error } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url')
            .or(`username.ilike.%${safeQuery}%,display_name.ilike.%${safeQuery}%`)
            .limit(20);

        if (error) throw error;

        if (!data || data.length === 0) {
            resultsContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Keine Nutzer gefunden. 🕵️‍♂️</div>';
            return;
        }

        resultsContainer.innerHTML = data
            .map(user => renderUserListItem(user, 'closeSearch(); viewUserProfile(this.dataset.username)'))
            .join('');
    } catch (error) {
        console.error('Fehler bei der Suche:', error);
        resultsContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-error);">Fehler bei der Suche.</div>';
    }
}

// --- Follower / Following / Likes Modal ---
function closeUsersModal() {
    document.getElementById('usersModal').classList.remove('open');
}

async function openUsersList(type, userId) {
    const modal = document.getElementById('usersModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'users' }, '', '');

    document.getElementById('usersModalTitle').textContent = type === 'followers' ? 'Follower' : 'Folgt';
    const listContainer = document.getElementById('usersModalList');
    listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Lade Liste...</div>';

    try {
        let targetUserIds = [];
        if (type === 'followers') {
            const { data, error } = await supabaseClient.from('follows').select('follower_id').eq('following_id', userId);
            if (error) throw error;
            targetUserIds = (data || []).map(d => d.follower_id);
        } else {
            const { data, error } = await supabaseClient.from('follows').select('following_id').eq('follower_id', userId);
            if (error) throw error;
            targetUserIds = (data || []).map(d => d.following_id);
        }

        if (targetUserIds.length === 0) {
            listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Noch keine Einträge. 👤</div>';
            return;
        }

        const { data: users, error } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url')
            .in('id', targetUserIds);
        if (error) throw error;

        listContainer.innerHTML = (users || [])
            .map(user => renderUserListItem(user, 'closeUsersModal(); closePostModal(); viewUserProfile(this.dataset.username)'))
            .join('');
    } catch (error) {
        console.error('Fehler beim Laden der Liste:', error);
        listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-error);">Fehler beim Laden.</div>';
    }
}

async function openLikesList(postId) {
    const modal = document.getElementById('usersModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'likes' }, '', '');

    document.getElementById('usersModalTitle').textContent = 'Gefällt ...';
    const listContainer = document.getElementById('usersModalList');
    listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Lade Liste...</div>';

    try {
        const { data: likes, error: likesError } = await supabaseClient
            .from('post_likes')
            .select('user_id')
            .eq('post_id', postId);
        if (likesError) throw likesError;

        if (!likes || likes.length === 0) {
            listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-text-secondary);">Noch keine Likes. 🤍</div>';
            return;
        }

        const userIds = likes.map(l => l.user_id);
        const { data: users, error: usersError } = await supabaseClient
            .from('users')
            .select('id, username, display_name, user_color, avatar_url')
            .in('id', userIds);
        if (usersError) throw usersError;

        listContainer.innerHTML = (users || [])
            .map(user => renderUserListItem(user, 'closeUsersModal(); closePostModal(); viewUserProfile(this.dataset.username)'))
            .join('');
    } catch (error) {
        console.error('Fehler beim Laden der Likes:', error);
        listContainer.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--color-error);">Fehler beim Laden.</div>';
    }
}

// --- Single Post Detail Modal ---
function renderPostModalContent(post) {
    if (!post) return;
    document.getElementById('postModalContent').innerHTML = renderPostCard(post, { inModal: true, isPriority: true });
}

async function openPostModal(postId) {
    currentModalPostId = String(postId);
    const modal = document.getElementById('postModal');
    const wasOpen = modal.classList.contains('open');
    let post = getPostById(postId);

    if (!post) {
        document.getElementById('postModalContent').innerHTML =
            '<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary);">Lade Beitrag...</div>';
        modal.classList.add('open');
        if (!wasOpen) history.pushState({ modal: 'post' }, '', '');

        try {
            const [postRes, likeRes] = await Promise.all([
                supabaseClient.from('posts').select('*, comments(username, content, created_at)').eq('id', postId).maybeSingle(),
                state.currentUser
                    ? supabaseClient.from('post_likes').select('post_id').eq('post_id', postId).eq('user_id', state.currentUser.id).maybeSingle()
                    : Promise.resolve({ data: null })
            ]);
            if (!postRes.data) {
                document.getElementById('postModalContent').innerHTML =
                    '<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary);">Beitrag nicht mehr verfügbar.</div>';
                return;
            }
            const likedSet = likeRes.data ? new Set([String(postId)]) : new Set();
            post = mapDbPost(postRes.data, likedSet);
            state.profilePosts.push(post);
        } catch (e) {
            console.error('Fehler beim Laden des Beitrags:', e);
            return;
        }
    } else {
        modal.classList.add('open');
        if (!wasOpen) history.pushState({ modal: 'post' }, '', '');
    }

    renderPostModalContent(post);
}

function closePostModal() {
    document.getElementById('postModal').classList.remove('open');
    currentModalPostId = null;
}

// --- Messaging ---
async function fetchMyConversationIds() {
    if (!state.currentUser) return [];
    const uid = state.currentUser.id;
    const [r1, r2] = await Promise.all([
        supabaseClient.from('conversations').select('id').eq('participant_1', uid),
        supabaseClient.from('conversations').select('id').eq('participant_2', uid)
    ]);
    return [...(r1.data || []), ...(r2.data || [])].map(c => c.id);
}

async function refreshUnreadMessageBadge() {
    if (!state.currentUser) return;
    try {
        const convIds = await fetchMyConversationIds();
        if (convIds.length === 0) {
            updateMessageBadge(0);
            return;
        }
        const { data } = await supabaseClient
            .from('messages')
            .select('id')
            .in('conversation_id', convIds)
            .or('is_read.eq.false,is_read.is.null')
            .neq('sender_id', state.currentUser.id);
        updateMessageBadge((data || []).length);
    } catch (e) {
        console.error('Fehler beim Aktualisieren des Nachrichten-Badges:', e);
    }
}

async function loadConversations() {
    const list = document.getElementById('conversationsList');
    if (!list) return;
    if (!state.currentUser) {
        list.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary); font-size: 14px;">Bitte einloggen.</div>';
        return;
    }

    list.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary); font-size: 14px;">Lade Nachrichten...</div>';

    try {
        const uid = state.currentUser.id;
        const [r1, r2] = await Promise.all([
            supabaseClient.from('conversations')
                .select('id, last_message, last_message_at, participant_1, participant_2')
                .eq('participant_1', uid)
                .order('last_message_at', { ascending: false }),
            supabaseClient.from('conversations')
                .select('id, last_message, last_message_at, participant_1, participant_2')
                .eq('participant_2', uid)
                .order('last_message_at', { ascending: false })
        ]);

        if (r1.error) throw new Error(r1.error.message);
        if (r2.error) throw new Error(r2.error.message);

        const allConvs = [...(r1.data || []), ...(r2.data || [])];
        allConvs.sort((a, b) => new Date(b.last_message_at || 0) - new Date(a.last_message_at || 0));

        if (allConvs.length === 0) {
            state.conversations = [];
            list.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary); font-size: 14px;">Noch keine Nachrichten.<br><span style="font-size: 12px;">Schreib jemandem aus dem Feed!</span></div>';
            updateMessageBadge(0);
            return;
        }

        const otherIds = [...new Set(allConvs.map(c => String(c.participant_1) === uid ? c.participant_2 : c.participant_1))];
        const convIds = allConvs.map(c => c.id);

        const [usersRes, unreadRes] = await Promise.all([
            supabaseClient.from('users').select('id, username, display_name, user_color, avatar_url').in('id', otherIds),
            supabaseClient.from('messages').select('conversation_id')
                .in('conversation_id', convIds)
                .or('is_read.eq.false,is_read.is.null')
                .neq('sender_id', uid)
        ]);

        const usersMap = {};
        (usersRes.data || []).forEach(u => { usersMap[String(u.id)] = u; });

        const unreadMap = {};
        (unreadRes.data || []).forEach(m => {
            unreadMap[m.conversation_id] = (unreadMap[m.conversation_id] || 0) + 1;
        });

        state.conversations = allConvs.map(c => ({
            ...c,
            other: usersMap[String(String(c.participant_1) === uid ? c.participant_2 : c.participant_1)] || {}
        }));

        renderConversations(unreadMap);
        updateMessageBadge(Object.values(unreadMap).reduce((a, b) => a + b, 0));
    } catch (e) {
        console.error('Fehler beim Laden der Konversationen:', e);
        list.innerHTML = `<div style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary);">Fehler: ${escapeHTML(e.message || String(e))}</div>`;
    }
}

function renderConversations(unreadMap = {}) {
    const list = document.getElementById('conversationsList');
    if (!list) return;
    if (!state.conversations || !state.conversations.length) {
        list.innerHTML = '<div style="padding: 40px; text-align: center; color: var(--color-text-secondary);">Noch keine Nachrichten</div>';
        return;
    }

    list.innerHTML = state.conversations.map(conv => {
        const other = conv.other || {};
        const name = other.display_name || other.username || '?';
        const color = sanitizeColor(other.user_color);
        const unread = unreadMap[conv.id] || 0;
        const preview = conv.last_message || 'Konversation beginnen';
        const avatarUrl = sanitizeUrl(other.avatar_url);

        let timeStr = '';
        if (conv.last_message_at) {
            const d = new Date(conv.last_message_at);
            const diffMs = Math.max(0, Date.now() - d.getTime());
            if (diffMs < MS_PER_HOUR) timeStr = Math.max(1, Math.floor(diffMs / MS_PER_MINUTE)) + ' Min.';
            else if (diffMs < MS_PER_DAY) timeStr = Math.floor(diffMs / MS_PER_HOUR) + ' Std.';
            else if (diffMs < 7 * MS_PER_DAY) timeStr = Math.floor(diffMs / MS_PER_DAY) + ' T.';
            else timeStr = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
        }

        return `
            <div class="conversation-item"
                data-chat-conv="${escapeHTML(String(conv.id))}"
                data-chat-uid="${escapeHTML(String(other.id || ''))}"
                data-chat-user="${escapeHTML(other.username || '')}"
                data-chat-name="${escapeHTML(name)}"
                data-chat-color="${color}"
                data-chat-avatar="${escapeHTML(avatarUrl)}"
                onclick="openChatFromBtn(this)">
                <div class="conversation-avatar" style="background: ${color}22; color: ${color};">
                    ${renderAvatarInner(avatarUrl, name, other.username)}
                </div>
                <div class="conversation-info">
                    <div class="conversation-name">${escapeHTML(name)}</div>
                    <div class="conversation-preview${unread ? ' unread' : ''}">${escapeHTML(preview)}</div>
                </div>
                <div class="conversation-meta">
                    <span class="conversation-time">${escapeHTML(timeStr)}</span>
                    ${unread ? `<span class="unread-badge">${unread > 9 ? '9+' : unread}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function updateMessageBadge(count) {
    const badge = document.getElementById('messageNavBadge');
    if (!badge) return;
    if (count > 0) {
        badge.style.display = 'flex';
        badge.textContent = count > 9 ? '9+' : String(count);
    } else {
        badge.style.display = 'none';
    }
}

function setChatHeader(otherUser) {
    const color = sanitizeColor(otherUser.color);
    const avatarEl = document.getElementById('chatHeaderAvatar');
    avatarEl.style.background = `${color}22`;
    avatarEl.style.color = color;
    avatarEl.innerHTML = renderAvatarInner(otherUser.avatarUrl, otherUser.displayName, otherUser.username);
    document.getElementById('chatHeaderName').textContent = otherUser.displayName || otherUser.username || '?';
}

async function startChat(otherUserId, otherUsername, otherDisplayName, otherColor, otherAvatarUrl) {
    if (!state.currentUser) return showToast('Bitte einloggen.');
    if (String(otherUserId) === String(state.currentUser.id)) return showToast('Du kannst dir nicht selbst schreiben 😄');

    try {
        const uid = state.currentUser.id;
        const otherUser = {
            id: String(otherUserId),
            username: otherUsername,
            displayName: otherDisplayName,
            color: sanitizeColor(otherColor),
            avatarUrl: otherAvatarUrl
        };

        const [r1, r2] = await Promise.all([
            supabaseClient.from('conversations').select('id').eq('participant_1', uid).eq('participant_2', otherUserId).maybeSingle(),
            supabaseClient.from('conversations').select('id').eq('participant_1', otherUserId).eq('participant_2', uid).maybeSingle()
        ]);
        const existing = r1.data || r2.data;

        if (existing) {
            openChat(existing.id, otherUser);
        } else {
            state.pendingPartner = otherUser;
            state.currentConversationId = null;
            openChatModal(otherUser);
        }
    } catch (e) {
        console.error('Fehler beim Starten des Chats:', e);
        showToast('Fehler beim Öffnen des Chats.');
    }
}

function openChatModal(otherUser) {
    setChatHeader(otherUser);
    document.getElementById('chatMessages').innerHTML =
        '<div id="chatEmptyState" style="text-align: center; padding: 40px 20px; color: var(--color-text-secondary); font-size: 13px;">Schreib die erste Nachricht! 👋</div>';
    const modal = document.getElementById('chatModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    document.getElementById('chatInput').value = '';
    document.getElementById('chatInput').style.height = 'auto';
    if (!wasOpen) history.pushState({ modal: 'chat' }, '', '');
}

async function openChat(convId, otherUser) {
    state.pendingPartner = null;
    state.currentConversationId = convId;
    setChatHeader(otherUser);

    const modal = document.getElementById('chatModal');
    const wasOpen = modal.classList.contains('open');
    modal.classList.add('open');
    if (!wasOpen) history.pushState({ modal: 'chat' }, '', '');

    const chatInput = document.getElementById('chatInput');
    chatInput.value = '';
    chatInput.style.height = 'auto';

    await loadMessages(convId);
    subscribeToMessages(convId);
}

// --- Chat Photo Reply Context ---
function renderChatReplyContext() {
    const bar = document.getElementById('chatReplyContext');
    if (!bar) return;
    const post = state.chatReplyPost;
    if (!post) {
        bar.classList.remove('active');
        bar.innerHTML = '';
        return;
    }
    const safeImg = sanitizeUrl(post.image);
    bar.innerHTML = `
        ${safeImg ? `<img class="chat-reply-thumb" src="${escapeHTML(safeImg)}" alt="Foto">` : ''}
        <div class="chat-reply-info">
            <div class="chat-reply-label">Antwort auf Foto · ${escapeHTML(getShortKWLabel(post.timestamp))}</div>
            <div class="chat-reply-preview">${escapeHTML(post.caption || 'Wochenfoto')}</div>
        </div>
        <button type="button" class="btn-icon" style="width: 30px; height: 30px; color: var(--color-text-secondary);" onclick="clearChatReplyContext()" aria-label="Antwort entfernen">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
        </button>
    `;
    bar.classList.add('active');
}

function clearChatReplyContext() {
    state.chatReplyPost = null;
    renderChatReplyContext();
}

async function replyToPostInChat(postId) {
    const post = getPostById(postId);
    if (!post) return;
    if (document.getElementById('postModal').classList.contains('open')) {
        closePostModal();
    }
    state.chatReplyPost = post;
    await startChat(
        post.user.id,
        post.user.username,
        post.user.displayName,
        post.user.color,
        post.user.avatarUrl || ''
    );
    renderChatReplyContext();
    const input = document.getElementById('chatInput');
    if (input) input.focus();
}

function formatChatBubbleHtml(rawContent) {
    const text = String(rawContent || '');
    if (text.startsWith('📷IMG:')) {
        const nlIdx = text.indexOf('\n');
        const rawUrl = (nlIdx >= 0 ? text.slice(6, nlIdx) : text.slice(6)).trim();
        const restText = nlIdx >= 0 ? text.slice(nlIdx + 1).trim() : '';
        const safeImg = sanitizeUrl(rawUrl);
        if (safeImg) {
            const safeAttr = escapeHTML(safeImg);
            const captionHtml = restText ? `<div style="margin-top: 6px;">${escapeHTML(restText)}</div>` : '';
            return `<img class="chat-msg-photo" src="${safeAttr}" alt="Chat-Foto" loading="lazy" data-img-url="${safeAttr}" onclick="openLightboxImageUrl(this.dataset.imgUrl, 'Chat-Foto', '')">${captionHtml}`;
        }
    }
    const match = text.match(/^📸\s*\[(KW \d+)\](?:\s*\n)?([\s\S]*)$/);
    if (match) {
        const kw = match[1];
        const body = (match[2] || '').trim();
        return `<div class="msg-reply-quote">📸 Zu deinem Foto (${escapeHTML(kw)})</div>${escapeHTML(body)}`;
    }
    return escapeHTML(text);
}

async function closeChatModal() {
    document.getElementById('chatModal').classList.remove('open');
    if (state.messageSubscription) {
        state.messageSubscription.unsubscribe();
        state.messageSubscription = null;
    }
    state.currentConversationId = null;
    state.pendingPartner = null;
    clearChatReplyContext();
    if (state.currentView === 'messages') loadConversations();
    await refreshUnreadMessageBadge();
}

async function loadMessages(convId) {
    const container = document.getElementById('chatMessages');
    container.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: var(--color-text-secondary); font-size: 13px;">Lade Nachrichten...</div>';

    try {
        const { data, error } = await supabaseClient
            .from('messages')
            .select('id, sender_id, content, is_read, created_at')
            .eq('conversation_id', convId)
            .order('created_at', { ascending: true });
        if (error) throw error;

        renderChatMessages(data || []);

        const { error: markError } = await supabaseClient
            .from('messages')
            .update({ is_read: true })
            .eq('conversation_id', convId)
            .or('is_read.eq.false,is_read.is.null')
            .neq('sender_id', state.currentUser.id);
        if (markError) console.error('Mark-as-read Fehler:', markError);

        await refreshUnreadMessageBadge();
    } catch (e) {
        console.error('Fehler beim Laden der Nachrichten:', e);
        container.innerHTML = '<div style="text-align: center; padding: 40px 20px; color: var(--color-error); font-size: 13px;">Nachrichten konnten nicht geladen werden.</div>';
    }
}

function renderChatMetaHtml(timeStr, isSent, isRead, msgId) {
    if (!isSent) return escapeHTML(timeStr);
    const idEsc = msgId ? escapeHTML(String(msgId)) : '';
    const tickClass = isRead ? 'msg-read-tick read' : 'msg-read-tick';
    const tickChar = isRead ? '✓✓' : '✓';
    const delBtn = idEsc
        ? `<button type="button" class="msg-del-btn" data-msg-id="${idEsc}" onclick="deleteChatMessage(this.dataset.msgId)" title="Nachricht löschen" aria-label="Nachricht löschen">×</button>`
        : '';
    return `<span class="msg-meta-row"><span>${escapeHTML(timeStr)}</span><span class="${tickClass}" data-tick-for="${idEsc}" title="${isRead ? 'Gelesen' : 'Gesendet'}">${tickChar}</span>${delBtn}</span>`;
}

function renderChatMessages(messages) {
    const container = document.getElementById('chatMessages');
    if (!messages.length) {
        container.innerHTML = '<div id="chatEmptyState" style="text-align: center; padding: 60px 20px; color: var(--color-text-secondary); font-size: 13px;">Noch keine Nachrichten.<br>Schreib die erste!</div>';
        return;
    }

    const uid = state.currentUser.id;
    let lastDate = '';
    container.innerHTML = messages.map(msg => {
        const isSent = String(msg.sender_id) === uid;
        const d = new Date(msg.created_at);
        const msgDate = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const divider = msgDate !== lastDate ? `<div class="msg-date-divider">${msgDate}</div>` : '';
        lastDate = msgDate;
        const timeStr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const idEsc = escapeHTML(String(msg.id));
        return `${divider}
            <div class="msg-bubble ${isSent ? 'sent' : 'received'}" data-msg-bubble="${idEsc}">${formatChatBubbleHtml(msg.content)}</div>
            <span class="msg-time ${isSent ? 'sent' : 'received'}" data-msg-time="${idEsc}">${renderChatMetaHtml(timeStr, isSent, Boolean(msg.is_read), msg.id)}</span>`;
    }).join('');

    container.scrollTop = container.scrollHeight;
}

async function deleteChatMessage(msgId) {
    if (!msgId || !state.currentUser) return;
    if (!confirm('Diese Nachricht wirklich löschen?')) return;

    try {
        const { error } = await supabaseClient
            .from('messages')
            .delete()
            .eq('id', msgId)
            .eq('sender_id', state.currentUser.id);
        if (error) throw error;

        document.querySelectorAll(`[data-msg-bubble="${CSS.escape(String(msgId))}"], [data-msg-time="${CSS.escape(String(msgId))}"]`)
            .forEach(el => el.remove());
        showToast('Nachricht gelöscht 🗑️');
    } catch (err) {
        console.error('Nachricht löschen Fehler:', err);
        showToast('Löschen noch nicht in Supabase aktiviert.');
    }
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const btn = document.getElementById('chatSendBtn');
    const rawInput = input.value.trim();

    if (!rawInput || !state.currentUser || btn.disabled) return;
    const replyPost = state.chatReplyPost;
    const replyPrefix = replyPost ? `📸 [${getShortKWLabel(replyPost.timestamp)}]\n` : '';
    const msgContent = replyPrefix + rawInput;

    if (msgContent.length > MSG_MAX_LENGTH) return showToast(`Max. ${MSG_MAX_LENGTH} Zeichen.`);

    btn.disabled = true;

    // Neue Konversation erst bei erster Nachricht anlegen
    if (!state.currentConversationId && state.pendingPartner) {
        try {
            const { data: newConv, error } = await supabaseClient
                .from('conversations')
                .insert([{ participant_1: state.currentUser.id, participant_2: state.pendingPartner.id }])
                .select('id')
                .single();
            if (error) throw error;
            state.currentConversationId = newConv.id;
            state.pendingPartner = null;
            subscribeToMessages(state.currentConversationId);
        } catch (e) {
            console.error('Fehler beim Erstellen des Chats:', e);
            showToast('Fehler beim Erstellen des Chats.');
            btn.disabled = false;
            return;
        }
    }

    if (!state.currentConversationId) {
        btn.disabled = false;
        return;
    }

    input.value = '';
    input.style.height = 'auto';
    clearChatReplyContext();

    const container = document.getElementById('chatMessages');
    const emptyState = document.getElementById('chatEmptyState');
    if (emptyState) emptyState.remove();

    const now = new Date();
    const todayStr = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const dividers = container.querySelectorAll('.msg-date-divider');
    const lastDivider = dividers.length ? dividers[dividers.length - 1].textContent : '';

    let optimisticDivider = null;
    if (lastDivider !== todayStr) {
        optimisticDivider = document.createElement('div');
        optimisticDivider.className = 'msg-date-divider';
        optimisticDivider.textContent = todayStr;
        container.appendChild(optimisticDivider);
    }

    const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const bubbleEl = document.createElement('div');
    bubbleEl.className = 'msg-bubble sent';
    bubbleEl.innerHTML = formatChatBubbleHtml(msgContent);
    const timeEl = document.createElement('span');
    timeEl.className = 'msg-time sent';
    timeEl.innerHTML = renderChatMetaHtml(timeStr, true, false, '');

    container.appendChild(bubbleEl);
    container.appendChild(timeEl);
    container.scrollTop = container.scrollHeight;

    try {
        const { data: insertedMsg, error } = await supabaseClient.from('messages').insert([{
            conversation_id: state.currentConversationId,
            sender_id: state.currentUser.id,
            content: msgContent,
            is_read: false
        }]).select('id').single();
        if (error) throw error;

        if (insertedMsg && insertedMsg.id) {
            bubbleEl.setAttribute('data-msg-bubble', String(insertedMsg.id));
            timeEl.setAttribute('data-msg-time', String(insertedMsg.id));
            timeEl.innerHTML = renderChatMetaHtml(timeStr, true, false, insertedMsg.id);
        }

        const cleanPreview = rawInput.replace(/\s+/g, ' ');
        const previewBase = replyPost ? `📸 ${cleanPreview}` : cleanPreview;
        const preview = previewBase.length > 40 ? previewBase.substring(0, 40) + '...' : previewBase;
        await supabaseClient
            .from('conversations')
            .update({ last_message: preview, last_message_at: now.toISOString() })
            .eq('id', state.currentConversationId);
    } catch (e) {
        console.error('Fehler beim Senden:', e);
        bubbleEl.remove();
        timeEl.remove();
        if (optimisticDivider) optimisticDivider.remove();
        input.value = rawInput;
        if (replyPost) {
            state.chatReplyPost = replyPost;
            renderChatReplyContext();
        }
        autoResizeTextarea(input, 120);
        showToast('Nachricht konnte nicht gesendet werden.');
    } finally {
        btn.disabled = false;
        input.focus();
    }
}

async function handleChatPhotoSelect(e) {
    const inputEl = e.target;
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (inputEl) inputEl.value = '';
    if (!file || !state.currentUser) return;

    if (!file.type || !file.type.startsWith('image/')) {
        showToast('Bitte wähle ein Bild aus.');
        return;
    }
    if (file.size > 15 * 1024 * 1024) {
        showToast('Foto ist zu groß (max. 15 MB).');
        return;
    }

    const photoBtn = document.getElementById('chatPhotoBtn');
    if (photoBtn && photoBtn.disabled) return;
    if (photoBtn) photoBtn.disabled = true;

    try {
        // Neue Konversation erst bei erster Nachricht anlegen
        if (!state.currentConversationId && state.pendingPartner) {
            const { data: newConv, error: convErr } = await supabaseClient
                .from('conversations')
                .insert([{ participant_1: state.currentUser.id, participant_2: state.pendingPartner.id }])
                .select('id')
                .single();
            if (convErr) throw convErr;
            state.currentConversationId = newConv.id;
            state.pendingPartner = null;
            subscribeToMessages(state.currentConversationId);
        }

        if (!state.currentConversationId) return;

        showToast('Foto wird gesendet…');
        const compressedBlob = await compressImage(file, 960, 960, 0.80);
        const filePath = `chat/${state.currentConversationId}/${Date.now()}.jpg`;

        const { error: uploadErr } = await supabaseClient.storage
            .from('wicture-images')
            .upload(filePath, compressedBlob, { contentType: 'image/jpeg', upsert: false });
        if (uploadErr) throw uploadErr;

        const { data: publicUrlData } = supabaseClient.storage
            .from('wicture-images')
            .getPublicUrl(filePath);
        const imageUrl = publicUrlData && publicUrlData.publicUrl;
        if (!imageUrl) throw new Error('Öffentliche Bild-URL konnte nicht erzeugt werden.');

        const msgContent = `📷IMG:${imageUrl}`;
        const now = new Date();

        const { data: insertedMsg, error: msgErr } = await supabaseClient
            .from('messages')
            .insert([{
                conversation_id: state.currentConversationId,
                sender_id: state.currentUser.id,
                content: msgContent,
                is_read: false
            }])
            .select('id')
            .single();
        if (msgErr) throw msgErr;

        const container = document.getElementById('chatMessages');
        const emptyState = document.getElementById('chatEmptyState');
        if (emptyState) emptyState.remove();

        const todayStr = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const dividers = container.querySelectorAll('.msg-date-divider');
        const lastDivider = dividers.length ? dividers[dividers.length - 1].textContent : '';
        if (lastDivider !== todayStr) {
            const divEl = document.createElement('div');
            divEl.className = 'msg-date-divider';
            divEl.textContent = todayStr;
            container.appendChild(divEl);
        }

        const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const msgId = insertedMsg && insertedMsg.id ? String(insertedMsg.id) : '';
        const bubbleEl = document.createElement('div');
        bubbleEl.className = 'msg-bubble sent';
        if (msgId) bubbleEl.setAttribute('data-msg-bubble', msgId);
        bubbleEl.innerHTML = formatChatBubbleHtml(msgContent);

        const timeEl = document.createElement('span');
        timeEl.className = 'msg-time sent';
        if (msgId) timeEl.setAttribute('data-msg-time', msgId);
        timeEl.innerHTML = renderChatMetaHtml(timeStr, true, false, msgId);

        container.appendChild(bubbleEl);
        container.appendChild(timeEl);
        container.scrollTop = container.scrollHeight;

        await supabaseClient
            .from('conversations')
            .update({ last_message: '📷 Foto', last_message_at: now.toISOString() })
            .eq('id', state.currentConversationId);
    } catch (err) {
        console.error('Chat-Foto Fehler:', err);
        const msg = String((err && err.message) || '');
        if (/row-level security|policy|403/i.test(msg)) {
            showToast('Chat-Fotos müssen zuerst im Supabase-SQL freigeschaltet werden.');
        } else {
            showToast('Foto konnte nicht gesendet werden.');
        }
    } finally {
        if (photoBtn) photoBtn.disabled = false;
    }
}

const chatPhotoInputEl = document.getElementById('chatPhotoInput');
if (chatPhotoInputEl) {
    chatPhotoInputEl.addEventListener('change', handleChatPhotoSelect);
}

function handleChatKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

async function subscribeToConversationsBadge() {
    if (!state.currentUser) return;
    if (state.badgeSubscription) state.badgeSubscription.unsubscribe();
    const uid = state.currentUser.id;

    await refreshUnreadMessageBadge();

    state.badgeSubscription = supabaseClient
        .channel('conv-badge-' + uid)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            if (payload.new && String(payload.new.sender_id) !== uid) {
                await refreshUnreadMessageBadge();
                if (state.currentView === 'messages' && !state.currentConversationId) {
                    loadConversations();
                }
            }
        })
        .subscribe();
}

function subscribeToNotificationsBadge() {
    if (!state.currentUser) return;
    if (state.notificationSubscription) state.notificationSubscription.unsubscribe();
    const uid = state.currentUser.id;

    state.notificationSubscription = supabaseClient
        .channel('notif-badge-' + uid)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${uid}`
        }, () => {
            document.getElementById('notificationDot').style.display = 'block';
        })
        .subscribe();
}

function subscribeToMessages(convId) {
    if (state.messageSubscription) state.messageSubscription.unsubscribe();
    state.messageSubscription = supabaseClient
        .channel(`messages:${convId}`)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${convId}`
        }, async (payload) => {
            const container = document.getElementById('chatMessages');
            if (!container || !state.currentUser) return;
            const msg = payload.new;
            if (String(msg.sender_id) === state.currentUser.id) return;

            const emptyState = document.getElementById('chatEmptyState');
            if (emptyState) emptyState.remove();

            const d = new Date(msg.created_at);
            const timeStr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            const idEsc = escapeHTML(String(msg.id));
            container.insertAdjacentHTML(
                'beforeend',
                `<div class="msg-bubble received" data-msg-bubble="${idEsc}">${formatChatBubbleHtml(msg.content)}</div>
                 <span class="msg-time received" data-msg-time="${idEsc}">${escapeHTML(timeStr)}</span>`
            );
            container.scrollTop = container.scrollHeight;
            await supabaseClient.from('messages').update({ is_read: true }).eq('id', msg.id);
            await refreshUnreadMessageBadge();
        })
        .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${convId}`
        }, (payload) => {
            const msg = payload.new;
            if (msg && msg.is_read) {
                const tick = document.querySelector(`[data-tick-for="${CSS.escape(String(msg.id))}"]`);
                if (tick) {
                    tick.textContent = '✓✓';
                    tick.classList.add('read');
                    tick.title = 'Gelesen';
                }
            }
        })
        .on('postgres_changes', {
            event: 'DELETE',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${convId}`
        }, (payload) => {
            const oldMsg = payload.old;
            if (oldMsg && oldMsg.id) {
                document.querySelectorAll(`[data-msg-bubble="${CSS.escape(String(oldMsg.id))}"], [data-msg-time="${CSS.escape(String(oldMsg.id))}"]`)
                    .forEach(el => el.remove());
            }
        })
        .subscribe();
}

function startChatFromBtn(btn) {
    clearChatReplyContext();
    startChat(
        btn.dataset.chatUid,
        btn.dataset.chatUser,
        btn.dataset.chatName,
        btn.dataset.chatColor,
        btn.dataset.chatAvatar || ''
    );
}

function openChatFromBtn(btn) {
    clearChatReplyContext();
    openChat(btn.dataset.chatConv, {
        id: btn.dataset.chatUid,
        username: btn.dataset.chatUser,
        displayName: btn.dataset.chatName,
        color: btn.dataset.chatColor,
        avatarUrl: btn.dataset.chatAvatar || ''
    });
}

// --- Pull-to-Refresh (Touch Feed) ---
(function initPullToRefresh() {
    let startY = 0;
    let pulling = false;
    let refreshing = false;
    const bar = document.getElementById('pullToRefresh');
    const textEl = document.getElementById('pullToRefreshText');
    if (!bar) return;

    window.addEventListener('touchstart', (e) => {
        if (refreshing || state.currentView !== 'feed' || !state.isAuthenticated) return;
        if (window.scrollY > 2) return;
        if (document.querySelector('.search-modal.open, .comments-modal.open, .chat-modal.open, .dialog-backdrop.open, .lightbox-modal.open, .wrapped-modal.open')) return;
        startY = e.touches[0].clientY;
        pulling = true;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!pulling || refreshing) return;
        const dy = e.touches[0].clientY - startY;
        if (dy <= 0) {
            bar.style.height = '0px';
            bar.classList.remove('visible');
            return;
        }
        const clamped = Math.min(dy * 0.45, 58);
        bar.style.height = clamped + 'px';
        bar.classList.add('visible');
        if (textEl) textEl.textContent = clamped >= 44 ? 'Loslassen zum Aktualisieren' : 'Ziehen zum Aktualisieren';
    }, { passive: true });

    window.addEventListener('touchend', async () => {
        if (!pulling || refreshing) return;
        pulling = false;
        const h = parseFloat(bar.style.height) || 0;
        if (h >= 44) {
            refreshing = true;
            bar.style.height = '44px';
            bar.classList.add('refreshing');
            if (textEl) textEl.textContent = 'Aktualisiere...';
            try {
                await loadPostsFromSupabase();
            } finally {
                bar.classList.remove('refreshing', 'visible');
                bar.style.height = '0px';
                refreshing = false;
            }
        } else {
            bar.classList.remove('visible');
            bar.style.height = '0px';
        }
    }, { passive: true });
})();

// --- Seasonal Winter / Christmas Edition (Dec 1 – Jan 6) ---
const festiveSnowState = {
    active: false,
    running: false,
    rafId: null,
    flakes: [],
    width: 0,
    height: 0,
    dpr: 1,
    initialized: false
};

function getFestiveSeasonInfo(date = new Date()) {
    const month = date.getMonth(); // 0=Jan, 11=Dec
    const day = date.getDate();
    const isFestive = (month === 11) || (month === 0 && day <= 6);
    if (!isFestive) return { active: false, icon: '', ribbonText: '' };

    if (month === 11 && day >= 24 && day <= 26) {
        return {
            active: true,
            icon: '🎄',
            ribbonText: 'Frohe Weihnachten! Ein ruhiger Moment für dich & deine Liebsten.'
        };
    }
    if (month === 0 && day <= 6) {
        return {
            active: true,
            icon: '✨',
            ribbonText: 'Frohes neues Jahr – willkommen in den 52 neuen Wochen!'
        };
    }
    return {
        active: true,
        icon: '🎄',
        ribbonText: 'Schöne Weihnachtszeit – fang deinen ruhigen Wintermoment ein.'
    };
}

function isDarkModeActive() {
    const root = document.documentElement;
    if (root.dataset.theme === 'dark') return true;
    if (root.dataset.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function createSnowFlake(width, height, randomY = false) {
    return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -8 - Math.random() * 24,
        r: 1.4 + Math.random() * 2.1,
        vy: 0.28 + Math.random() * 0.44,
        drift: 0.18 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.006 + Math.random() * 0.008,
        alpha: 0.35 + Math.random() * 0.4
    };
}

function resizeSnowCanvas() {
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    festiveSnowState.width = width;
    festiveSnowState.height = height;
    festiveSnowState.dpr = dpr;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const targetCount = width < 640 ? 20 : 30;
    if (festiveSnowState.flakes.length === 0) {
        for (let i = 0; i < targetCount; i++) {
            festiveSnowState.flakes.push(createSnowFlake(width, height, true));
        }
    } else if (festiveSnowState.flakes.length > targetCount) {
        festiveSnowState.flakes.length = targetCount;
    } else {
        while (festiveSnowState.flakes.length < targetCount) {
            festiveSnowState.flakes.push(createSnowFlake(width, height, true));
        }
    }
}

function stopFestiveSnowLoop() {
    festiveSnowState.running = false;
    if (festiveSnowState.rafId !== null) {
        cancelAnimationFrame(festiveSnowState.rafId);
        festiveSnowState.rafId = null;
    }
}

function stepFestiveSnow() {
    if (!festiveSnowState.running || !festiveSnowState.active) return;
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr, flakes } = festiveSnowState;
    const dark = isDarkModeActive();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.phaseSpeed;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.drift;

        if (f.y > height + 10) {
            flakes[i] = createSnowFlake(width, height, false);
            continue;
        }
        if (f.x < -10) f.x = width + 10;
        if (f.x > width + 10) f.x = -10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        if (dark) {
            ctx.fillStyle = `rgba(235, 245, 248, ${f.alpha.toFixed(2)})`;
            ctx.fill();
        } else {
            ctx.fillStyle = `rgba(116, 165, 178, ${(f.alpha * 0.62).toFixed(2)})`;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(f.x, f.y, Math.max(0.8, f.r * 0.55), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${(f.alpha * 0.92).toFixed(2)})`;
            ctx.fill();
        }
    }

    festiveSnowState.rafId = requestAnimationFrame(stepFestiveSnow);
}

function startFestiveSnowLoop() {
    if (!festiveSnowState.active || festiveSnowState.running || document.hidden) return;
    resizeSnowCanvas();
    festiveSnowState.running = true;
    festiveSnowState.rafId = requestAnimationFrame(stepFestiveSnow);
}

function updateSnowUiState() {
    const canvas = document.getElementById('snowCanvas');
    const btn = document.getElementById('snowToggleBtn');
    if (canvas) {
        canvas.classList.toggle('active', festiveSnowState.active);
        if (!festiveSnowState.active) {
            const ctx = canvas.getContext('2d');
            if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }
    if (btn) {
        btn.classList.toggle('snow-on', festiveSnowState.active);
        btn.setAttribute('aria-pressed', festiveSnowState.active ? 'true' : 'false');
    }
}

function toggleFestiveSnow() {
    if (!getFestiveSeasonInfo().active) return;
    festiveSnowState.active = !festiveSnowState.active;
    try {
        localStorage.setItem('wicture_snow_disabled', festiveSnowState.active ? '0' : '1');
    } catch (e) {}
    updateSnowUiState();
    if (festiveSnowState.active) {
        startFestiveSnowLoop();
        showToast('Schneefall an ❄️');
    } else {
        stopFestiveSnowLoop();
        showToast('Schneefall pausiert');
    }
}

function initFestiveTheme() {
    const info = getFestiveSeasonInfo();
    const btn = document.getElementById('snowToggleBtn');
    if (!info.active) {
        document.body.classList.remove('festive-season');
        if (btn) btn.hidden = true;
        return;
    }

    document.body.classList.add('festive-season');
    if (btn) btn.hidden = false;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let storedPref = null;
    try { storedPref = localStorage.getItem('wicture_snow_disabled'); } catch (e) {}
    festiveSnowState.active = storedPref === null ? !prefersReduced : storedPref !== '1';
    updateSnowUiState();

    if (!festiveSnowState.initialized) {
        festiveSnowState.initialized = true;
        window.addEventListener('resize', () => {
            if (festiveSnowState.active) resizeSnowCanvas();
        }, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopFestiveSnowLoop();
            } else if (festiveSnowState.active) {
                startFestiveSnowLoop();
            }
        });
    }

    if (festiveSnowState.active) {
        startFestiveSnowLoop();
    }
}

// --- App Start & Auth Listener ---
supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
        state.isAuthenticated = false;
        showAuthForm('updatePasswordForm');
        showLoginModal();
    }
});

initFestiveTheme();
initApp();

// --- PWA Service Worker ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .catch((err) => console.error('Service Worker Fehler:', err));
    });
}

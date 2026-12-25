// =========================================
// ZENTRIX — SUPABASE
// =========================================

const SUPABASE_URL = "https://vxqahxpcxhnviaxrgvtw.supabase.co";
const SUPABASE_KEY = "sb_publishable_6xJanTaILzFt2KilrV3tbg_hPd6E5OS";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;
let authMode = "login";
let authInitialized = false;

const ACCOUNTS_STORAGE = "myai_saved_accounts";
const GUEST_THEME_STORAGE = "zentrix_guest_settings";

const AVAILABLE_THEMES = [
    "default",
    "violet",
    "ocean",
    "emerald",
    "graphite",
    "crimson",
    "amethyst",
    "light",
    "ultradark",
    "auto",
    "custom"
];

let themeSettings = {
    theme: "default",
    customColor: "#8b5cf6",
    animations: true
};

let preloaderTimer = null;

// =========================================
// PRELOADER
// =========================================

function showPreloader(message = "Подключение к серверу...") {
    const preloader = document.getElementById("preloader");
    const text = document.getElementById("preloaderText");

    if (!preloader) return;

    if (preloaderTimer) {
        clearTimeout(preloaderTimer);
        preloaderTimer = null;
    }

    if (text) {
        text.textContent = message;
    }

    preloader.classList.remove("hide");
}

function hidePreloader(delay = 350) {
    const preloader = document.getElementById("preloader");

    if (!preloader) return;

    if (preloaderTimer) {
        clearTimeout(preloaderTimer);
    }

    preloaderTimer = setTimeout(() => {
        preloader.classList.add("hide");
        preloaderTimer = null;
    }, delay);
}

// =========================================
// ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
// =========================================

function openTab(tabId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.remove("active");
    });

    const page = document.getElementById(tabId);

    if (page) {
        page.classList.add("active");
    }

    if (button) {
        button.classList.add("active");
    }
}

// =========================================
// GEMINI API KEY
// =========================================

function toggleKey() {
    const key = document.getElementById("key");

    key.type = key.type === "password" ? "text" : "password";
}

// =========================================
// СОХРАНЕНИЕ ТЕМ
// =========================================

function getThemeStorageKey() {
    if (currentUser?.id) {
        return "zentrix_settings_" + currentUser.id;
    }

    return GUEST_THEME_STORAGE;
}

function saveThemeSettings() {
    try {
        localStorage.setItem(
            getThemeStorageKey(),
            JSON.stringify(themeSettings)
        );
    } catch (error) {
        console.error("Не удалось сохранить тему:", error);
    }
}

function loadThemeSettings() {
    let saved = null;

    try {
        saved = JSON.parse(
            localStorage.getItem(getThemeStorageKey())
        );
    } catch (error) {
        console.error("Ошибка загрузки темы:", error);
    }

    themeSettings = {
        theme: AVAILABLE_THEMES.includes(saved?.theme)
            ? saved.theme
            : "default",

        customColor: /^#[0-9a-f]{6}$/i.test(saved?.customColor || "")
            ? saved.customColor
            : "#8b5cf6",

        animations: typeof saved?.animations === "boolean"
            ? saved.animations
            : true
    };

    applyTheme();
    updateThemeControls();
}

// Преобразование HEX в RGB
function hexToRgb(hex) {
    const value = hex.replace("#", "");

    return {
        r: parseInt(value.substring(0, 2), 16),
        g: parseInt(value.substring(2, 4), 16),
        b: parseInt(value.substring(4, 6), 16)
    };
}

// Применение темы
function applyTheme() {
    const theme = themeSettings.theme;

    document.body.dataset.theme = theme;

    document.body.classList.toggle(
        "no-animations",
        !themeSettings.animations
    );

    // Пользовательская тема
    if (theme === "custom") {
        const color = themeSettings.customColor;
        const rgb = hexToRgb(color);

        document.body.style.setProperty("--accent", color);
        document.body.style.setProperty("--accent-2", color);
        document.body.style.setProperty(
            "--accent-soft",
            `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`
        );
    } else {
        document.body.style.removeProperty("--accent");
        document.body.style.removeProperty("--accent-2");
        document.body.style.removeProperty("--accent-soft");
    }

    const metaTheme = document.querySelector(
        'meta[name="theme-color"]'
    );

    if (metaTheme) {
        const isLight = theme === "light" ||
            (theme === "auto" &&
             window.matchMedia("(prefers-color-scheme: light)").matches);

        metaTheme.content = isLight ? "#f5f6fa" : "#101018";
    }
}

// Выбор темы
function selectTheme(theme) {
    if (!AVAILABLE_THEMES.includes(theme)) {
        return;
    }

    themeSettings.theme = theme;

    applyTheme();
    updateThemeControls();
    saveThemeSettings();
}

// Обновление цвета пользовательской темы
function updateCustomColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
        return;
    }

    themeSettings.customColor = color;
    themeSettings.theme = "custom";

    applyTheme();
    updateThemeControls();
    saveThemeSettings();
}

// Обновление элементов настроек
function updateThemeControls() {
    document.querySelectorAll(".theme-option").forEach(button => {
        const active = button.dataset.theme === themeSettings.theme;

        button.classList.toggle("active", active);
    });

    const customPanel = document.getElementById("customThemePanel");

    if (customPanel) {
        customPanel.classList.toggle(
            "hidden",
            themeSettings.theme !== "custom"
        );
    }

    const colorPicker = document.getElementById("customColor");

    if (colorPicker) {
        colorPicker.value = themeSettings.customColor;
    }

    const animationsToggle = document.getElementById("animationsToggle");

    if (animationsToggle) {
        animationsToggle.checked = themeSettings.animations;
    }
}

// Переключатель анимаций
function toggleAnimations(enabled) {
    themeSettings.animations = enabled;

    applyTheme();
    saveThemeSettings();
}

// =========================================
// АВТОМАТИЧЕСКАЯ ТЕМА
// =========================================

const systemThemeQuery = window.matchMedia(
    "(prefers-color-scheme: light)"
);

systemThemeQuery.addEventListener("change", () => {
    if (themeSettings.theme === "auto") {
        applyTheme();
    }
});

// =========================================
// СПИСОК АККАУНТОВ
// =========================================

function getSavedAccounts() {
    try {
        return JSON.parse(
            localStorage.getItem(ACCOUNTS_STORAGE)
        ) || [];
    } catch {
        return [];
    }
}

function rememberAccount(email) {
    if (!email) return;

    let accounts = getSavedAccounts();

    accounts = accounts.filter(
        account => account.toLowerCase() !== email.toLowerCase()
    );

    accounts.unshift(email);

    localStorage.setItem(
        ACCOUNTS_STORAGE,
        JSON.stringify(accounts.slice(0, 10))
    );

    renderAccountList();
}

function renderAccountList() {
    const list = document.getElementById("accountList");

    if (!list) return;

    list.innerHTML = "";

    const accounts = getSavedAccounts();

    accounts.forEach(email => {
        const button = document.createElement("button");
        button.className = "saved-account";

        const icon = document.createElement("div");
        icon.className = "avatar";
        icon.textContent = email[0].toUpperCase();

        const text = document.createElement("span");
        text.textContent = email;

        button.append(icon, text);

        button.onclick = () => {
            document.getElementById("authEmail").value = email;

            document.getElementById("accountMenu")
                .classList.remove("open");

            openAuth("login");
        };

        list.appendChild(button);
    });
}

// =========================================
// ОБНОВЛЕНИЕ ИНТЕРФЕЙСА АВТОРИЗАЦИИ
// =========================================

function updateAuthUI() {
    const authButtons = document.getElementById("authButtons");
    const profileButton = document.getElementById("profileButton");

    const sideName = document.getElementById("sideName");
    const sideEmail = document.getElementById("sideEmail");

    const sideAvatar = document.getElementById("sideAvatar");
    const topAvatar = document.getElementById("topAvatar");
    const topName = document.getElementById("topName");

    if (currentUser) {
        const email = currentUser.email || "";
        const firstLetter = email.charAt(0).toUpperCase() || "?";

        authButtons.classList.add("hidden");
        profileButton.classList.remove("hidden");

        sideName.textContent = email.split("@")[0];
        sideEmail.textContent = email;

        sideAvatar.textContent = firstLetter;
        topAvatar.textContent = firstLetter;
        topName.textContent = email.split("@")[0];
    } else {
        authButtons.classList.remove("hidden");
        profileButton.classList.add("hidden");

        sideName.textContent = "Не авторизован";
        sideEmail.textContent = "Войди в аккаунт";

        sideAvatar.textContent = "?";
        topAvatar.textContent = "?";
        topName.textContent = "Профиль";
    }

    renderAccountList();
}

// =========================================
// ОКНО АВТОРИЗАЦИИ
// =========================================

function openAuth(mode) {
    authMode = mode;

    const modal = document.getElementById("authModal");
    const title = document.getElementById("authTitle");
    const description = document.getElementById("authDescription");
    const submit = document.getElementById("authSubmit");
    const switchText = document.getElementById("authSwitch");
    const message = document.getElementById("authMessage");

    modal.classList.remove("hidden");
    message.textContent = "";

    if (mode === "register") {
        title.textContent = "Создание аккаунта";
        description.textContent = "Зарегистрируйся в ZENTRIX";
        submit.textContent = "Зарегистрироваться";

        switchText.innerHTML =
            'Уже есть аккаунт? <a onclick="openAuth(\'login\')">Войти</a>';
    } else {
        title.textContent = "Вход";
        description.textContent = "Войди в свой аккаунт";
        submit.textContent = "Войти";

        switchText.innerHTML =
            'Нет аккаунта? <a onclick="openAuth(\'register\')">Зарегистрироваться</a>';
    }
}

function closeAuth() {
    document.getElementById("authModal").classList.add("hidden");
    document.getElementById("authMessage").textContent = "";
}

// =========================================
// РЕГИСТРАЦИЯ И ВХОД
// =========================================

document.getElementById("authForm").addEventListener(
    "submit",
    async event => {
        event.preventDefault();

        const email = document.getElementById("authEmail")
            .value.trim();

        const password = document.getElementById("authPassword")
            .value;

        const message = document.getElementById("authMessage");
        const submit = document.getElementById("authSubmit");

        submit.disabled = true;
        submit.textContent = "Подожди...";
        message.textContent = "";

        try {
            let result;

            if (authMode === "register") {
                result = await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: {
                        emailRedirectTo: "https://mysite1-five.vercel.app/"
                    }
                });
            } else {
                result = await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });
            }

            if (result.error) {
                throw result.error;
            }

            if (authMode === "register" && !result.data.session) {
                message.textContent =
                    "Аккаунт создан! Проверь почту и подтверди регистрацию, затем войди.";

                message.style.color = "var(--accent)";
                return;
            }

            rememberAccount(email);
            closeAuth();

        } catch (error) {
            message.textContent = "Ошибка: " + error.message;
            message.style.color = "var(--danger)";
        } finally {
            submit.disabled = false;

            submit.textContent =
                authMode === "register"
                    ? "Зарегистрироваться"
                    : "Войти";
        }
    }
);

// =========================================
// ВЫХОД
// =========================================

async function logout() {
    document.getElementById("accountMenu")
        .classList.remove("open");

    showPreloader("Выход из аккаунта...");

    try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

    } catch (error) {
        alert("Не удалось выйти: " + error.message);
        hidePreloader(0);
    }
}

// =========================================
// МЕНЮ АККАУНТОВ
// =========================================

function toggleAccountMenu() {
    document.getElementById("accountMenu")
        .classList.toggle("open");
}

// =========================================
// ИНИЦИАЛИЗАЦИЯ АВТОРИЗАЦИИ
// =========================================

async function initializeAuth() {
    showPreloader("Проверка аккаунта...");

    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) {
            throw error;
        }

        currentUser = data.session?.user || null;

        loadThemeSettings();
        updateAuthUI();

        if (currentUser?.email) {
            rememberAccount(currentUser.email);
        }

    } catch (error) {
        console.error("Ошибка проверки сессии:", error);

        currentUser = null;
        loadThemeSettings();
        updateAuthUI();

    } finally {
        authInitialized = true;
        hidePreloader(450);
    }
}

// =========================================
// ОТСЛЕЖИВАНИЕ ВХОДА И ВЫХОДА
// =========================================

supabaseClient.auth.onAuthStateChange((event, session) => {
    const previousUserId = currentUser?.id || null;
    const nextUser = session?.user || null;
    const nextUserId = nextUser?.id || null;

    const accountChanged = previousUserId !== nextUserId;

    currentUser = nextUser;

    if (accountChanged && authInitialized) {
        if (currentUser) {
            showPreloader("Загрузка аккаунта...");
        } else {
            showPreloader("Выход из аккаунта...");
        }
    }

    if (accountChanged || !authInitialized) {
        loadThemeSettings();
    }

    updateAuthUI();

    if (currentUser?.email) {
        rememberAccount(currentUser.email);
    }

    if (accountChanged && authInitialized) {
        hidePreloader(500);
    }
});

// =========================================
// GEMINI CHAT
// =========================================

async function sendMessage() {
    if (!currentUser) {
        openAuth("login");

        document.getElementById("authMessage").textContent =
            "Сначала войди в аккаунт.";

        return;
    }

    const key = document.getElementById("key").value.trim();
    const question = document.getElementById("question").value.trim();

    if (!key || !question) {
        alert("Введи API-ключ и сообщение!");
        return;
    }

    document.querySelector(".welcome")?.remove();

    addMessage("Ты", question);

    document.getElementById("question").value = "";

    const loading = addMessage("Gemini", "Думаю...");

    try {
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": key
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: question }]
                    }]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error?.message || "Ошибка API");
        }

        const answer = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("\n") || "Пустой ответ";

        loading.textContent = "Gemini: " + answer;

    } catch (error) {
        loading.textContent = "Ошибка: " + error.message;
    }
}

// =========================================
// ДОБАВЛЕНИЕ СООБЩЕНИЯ
// =========================================

function addMessage(author, text) {
    const messages = document.getElementById("messages");

    const div = document.createElement("div");
    div.className = "message";
    div.textContent = author + ": " + text;

    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;

    return div;
}

// =========================================
// ЗАПУСК ZENTRIX
// =========================================

// Сначала применяем сохранённую тему гостя,
// чтобы не показывать неправильные цвета при загрузке.
loadThemeSettings();

// Затем проверяем авторизацию Supabase.
initializeAuth();

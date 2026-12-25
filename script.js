// Данные твоего проекта Supabase
const SUPABASE_URL = "https://vxqahxpcxhnviaxrgvtw.supabase.co";

const SUPABASE_KEY = "sb_publishable_6xJanTaILzFt2KilrV3tbg_hPd6E5OS";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;
let authMode = "login";

const ACCOUNTS_STORAGE = "myai_saved_accounts";

// Переключение вкладок
function openTab(tabId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.remove("active");
    });

    document.getElementById(tabId).classList.add("active");
    button.classList.add("active");
}

// Показать / скрыть API-ключ
function toggleKey() {
    const key = document.getElementById("key");
    key.type = key.type === "password" ? "text" : "password";
}

// Список ранее использованных email
function getSavedAccounts() {
    try {
        return JSON.parse(localStorage.getItem(ACCOUNTS_STORAGE)) || [];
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
            document.getElementById("accountMenu").classList.remove("open");
            openAuth("login");
        };

        list.appendChild(button);
    });
}

// Обновление интерфейса после входа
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
    }

    renderAccountList();
}

// Открытие окна авторизации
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
        description.textContent = "Зарегистрируйся в My AI";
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

// Регистрация и вход
document.getElementById("authForm").addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;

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
                password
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
            message.style.color = "#a78bfa";
            return;
        }

        rememberAccount(email);
        closeAuth();

    } catch (error) {
        message.textContent = "Ошибка: " + error.message;
        message.style.color = "#ff7777";
    } finally {
        submit.disabled = false;
        submit.textContent =
            authMode === "register" ? "Зарегистрироваться" : "Войти";
    }
});

// Выход
async function logout() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Не удалось выйти: " + error.message);
    }

    document.getElementById("accountMenu").classList.remove("open");
}

// Меню аккаунтов
function toggleAccountMenu() {
    document.getElementById("accountMenu").classList.toggle("open");
}

// Проверка существующей сессии
async function initializeAuth() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
    }

    currentUser = data.session?.user || null;
    updateAuthUI();

    if (currentUser?.email) {
        rememberAccount(currentUser.email);
    }
}

// Отслеживание входа и выхода
supabaseClient.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    updateAuthUI();

    if (currentUser?.email) {
        rememberAccount(currentUser.email);
    }
});

// Отправка сообщения Gemini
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

// Добавление сообщения
function addMessage(author, text) {
    const messages = document.getElementById("messages");

    const div = document.createElement("div");
    div.className = "message";
    div.textContent = author + ": " + text;

    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;

    return div;
}

// Запуск
initializeAuth();
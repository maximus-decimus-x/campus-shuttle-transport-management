/* =====================================
   CAMPUS SHUTTLE
   SHARED API CLIENT & AUTH HELPERS
===================================== */

(function (global) {
    "use strict";

    const API_BASE_URL =
        global.CAMPUS_SHUTTLE_API_URL || "http://localhost:4000/api";

    const STORAGE_KEYS = {
        accessToken: "campusShuttleAccessToken",
        refreshToken: "campusShuttleRefreshToken",
        user: "campusShuttleUser"
    };

    let refreshPromise = null;

    function getActiveStorage() {
        if (
            localStorage.getItem(STORAGE_KEYS.accessToken) ||
            localStorage.getItem(STORAGE_KEYS.refreshToken)
        ) {
            return localStorage;
        }

        if (
            sessionStorage.getItem(STORAGE_KEYS.accessToken) ||
            sessionStorage.getItem(STORAGE_KEYS.refreshToken)
        ) {
            return sessionStorage;
        }

        return localStorage;
    }

    function getAccessToken() {
        return (
            localStorage.getItem(STORAGE_KEYS.accessToken) ||
            sessionStorage.getItem(STORAGE_KEYS.accessToken) ||
            null
        );
    }

    function getRefreshToken() {
        return (
            localStorage.getItem(STORAGE_KEYS.refreshToken) ||
            sessionStorage.getItem(STORAGE_KEYS.refreshToken) ||
            null
        );
    }

    function getStoredUser() {
        const raw =
            localStorage.getItem(STORAGE_KEYS.user) ||
            sessionStorage.getItem(STORAGE_KEYS.user);

        if (!raw) return null;

        try {
            return JSON.parse(raw);
        } catch (_error) {
            return null;
        }
    }

    function setSession(sessionData, remember) {
        const useLocal =
            typeof remember === "boolean"
                ? remember
                : getActiveStorage() === localStorage;

        clearSession();

        const target = useLocal ? localStorage : sessionStorage;

        if (sessionData.accessToken) {
            target.setItem(STORAGE_KEYS.accessToken, sessionData.accessToken);
        }

        if (sessionData.refreshToken) {
            target.setItem(
                STORAGE_KEYS.refreshToken,
                sessionData.refreshToken
            );
        }

        if (sessionData.user) {
            target.setItem(
                STORAGE_KEYS.user,
                JSON.stringify(sessionData.user)
            );
        }
    }

    function updateStoredUser(user) {
        const target = getActiveStorage();

        if (user) {
            target.setItem(STORAGE_KEYS.user, JSON.stringify(user));
        }
    }

    function clearSession() {
        Object.values(STORAGE_KEYS).forEach(function (key) {
            localStorage.removeItem(key);
            sessionStorage.removeItem(key);
        });
    }

    function getFrontendRootPrefix() {
        const path = global.location.pathname.replace(/\\/g, "/");

        if (/\/pages\/(student|admin|driver)\//i.test(path)) {
            return "../../";
        }

        if (/\/pages\//i.test(path)) {
            return "../";
        }

        return "";
    }

    function getLoginUrl() {
        return getFrontendRootPrefix() + "pages/login.html";
    }

    function getDashboardUrl(role) {
        const normalized = String(role || "").trim().toLowerCase();
        const prefix = getFrontendRootPrefix();

        if (normalized === "admin" || normalized === "dispatcher") {
            return prefix + "pages/admin/dashboard.html";
        }

        if (normalized === "driver") {
            return prefix + "pages/driver/dashboard.html";
        }

        return prefix + "pages/student/dashboard.html";
    }

    function formatApiError(result, fallbackMessage) {
        if (result && result.error) {
            const base = result.error.message || fallbackMessage;
            const details = Array.isArray(result.error.details)
                ? result.error.details
                      .map(function (d) {
                          return d.field ? `${d.field}: ${d.message}` : d.message;
                      })
                      .filter(Boolean)
                      .join("; ")
                : "";

            return details ? `${base} (${details})` : base;
        }

        return fallbackMessage;
    }

    async function refreshSession() {
        if (refreshPromise) {
            return refreshPromise;
        }

        const currentRefreshToken = getRefreshToken();

        if (!currentRefreshToken) {
            throw new Error("Session expired. Please sign in again.");
        }

        const remember = Boolean(
            localStorage.getItem(STORAGE_KEYS.refreshToken)
        );

        refreshPromise = (async function () {
            let response;

            try {
                response = await fetch(`${API_BASE_URL}/auth/refresh`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ refreshToken: currentRefreshToken })
                });
            } catch (_networkError) {
                throw new Error(
                    "Unable to reach the backend server at " + API_BASE_URL
                );
            }

            const result = await response.json().catch(function () {
                return null;
            });

            if (!response.ok || !result || !result.success) {
                clearSession();
                throw new Error(
                    formatApiError(
                        result,
                        "Session expired. Please sign in again."
                    )
                );
            }

            setSession(result.data, remember);
            return result.data;
        })();

        try {
            return await refreshPromise;
        } finally {
            refreshPromise = null;
        }
    }

    async function request(path, options) {
        const opts = options || {};
        const method = opts.method || "GET";
        const useAuth = opts.auth !== false;
        const retried = Boolean(opts._retried);

        const headers = Object.assign({}, opts.headers || {});

        if (opts.body !== undefined && !headers["Content-Type"]) {
            headers["Content-Type"] = "application/json";
        }

        if (useAuth) {
            const token = getAccessToken();

            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }
        }

        let response;

        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: method,
                headers: headers,
                body:
                    opts.body !== undefined
                        ? JSON.stringify(opts.body)
                        : undefined
            });
        } catch (_networkError) {
            throw new Error(
                "Unable to connect to the backend server (" +
                    API_BASE_URL +
                    "). Please verify the server is running."
            );
        }

        const result = await response.json().catch(function () {
            return null;
        });

        if (response.status === 401 && useAuth && !retried) {
            if (getRefreshToken()) {
                try {
                    await refreshSession();
                    return request(
                        path,
                        Object.assign({}, opts, { _retried: true })
                    );
                } catch (refreshError) {
                    clearSession();
                    throw refreshError;
                }
            } else {
                clearSession();
            }
        }

        if (!response.ok || !result || result.success === false) {
            const err = new Error(
                formatApiError(
                    result,
                    `Request failed with status ${response.status}`
                )
            );
            err.status = response.status;
            err.payload = result;
            throw err;
        }

        return result.data;
    }

    function buildQueryString(params) {
        if (!params) return "";

        const searchParams = new URLSearchParams();

        Object.keys(params).forEach(function (key) {
            const val = params[key];

            if (val !== undefined && val !== null && val !== "") {
                searchParams.set(key, String(val));
            }
        });

        const qs = searchParams.toString();
        return qs ? `?${qs}` : "";
    }

    async function listResource(resource, params) {
        const qs = buildQueryString(params);
        return request(`/resources/${resource}${qs}`, { method: "GET" });
    }

    async function listAllResources(resource, params) {
        const firstPage = await listResource(
            resource,
            Object.assign({ page: 1, limit: 100 }, params || {})
        );

        const items = Array.isArray(firstPage.items)
            ? firstPage.items.slice()
            : [];
        const totalPages =
            (firstPage.pagination && firstPage.pagination.pages) || 1;

        for (let page = 2; page <= totalPages; page++) {
            const next = await listResource(
                resource,
                Object.assign({ page: page, limit: 100 }, params || {})
            );

            if (Array.isArray(next.items)) {
                items.push.apply(items, next.items);
            }
        }

        return items;
    }

    async function getResource(resource, id) {
        return request(`/resources/${resource}/${id}`, { method: "GET" });
    }

    async function createResource(resource, payload) {
        return request(`/resources/${resource}`, {
            method: "POST",
            body: payload
        });
    }

    async function updateResource(resource, id, payload) {
        return request(`/resources/${resource}/${id}`, {
            method: "PATCH",
            body: payload
        });
    }

    async function deleteResource(resource, id) {
        return request(`/resources/${resource}/${id}`, {
            method: "DELETE"
        });
    }

    async function login(email, password, remember) {
        const data = await request("/auth/login", {
            method: "POST",
            auth: false,
            body: { email: email, password: password }
        });

        setSession(data, Boolean(remember));
        return data.user;
    }

    async function register(payload) {
        const data = await request("/auth/register", {
            method: "POST",
            auth: false,
            body: payload
        });

        setSession(data, true);
        return data.user;
    }

    async function fetchMe() {
        const user = await request("/auth/me", { method: "GET" });
        updateStoredUser(user);
        return user;
    }

    function logout(redirectTo) {
        clearSession();
        global.location.href = redirectTo || getLoginUrl();
    }

    function formatRoleLabel(role) {
        const normalized = String(role || "").trim().toLowerCase();

        if (normalized === "admin") return "Administrator";
        if (normalized === "dispatcher") return "Dispatcher";
        if (normalized === "driver") return "Driver";
        if (normalized === "student") return "Student";

        return role || "User";
    }

    function renderTopbarUser(user) {
        if (!user) return;

        const fullName =
            [user.firstname, user.lastname].filter(Boolean).join(" ") ||
            user.email ||
            "Account";
        const roleLabel = formatRoleLabel(user.role);

        const containers = document.querySelectorAll(
            ".student-user-details, .driver-user-details, .admin-user-details"
        );

        containers.forEach(function (box) {
            const strong = box.querySelector("strong");
            const span = box.querySelector("span");

            if (strong) strong.textContent = fullName;
            if (span) span.textContent = roleLabel;
        });
    }

    function bindLogoutControls() {
        const buttons = document.querySelectorAll(
            "#logout-button, [data-logout]"
        );

        buttons.forEach(function (button) {
            button.addEventListener("click", function (event) {
                event.preventDefault();
                logout();
            });
        });
    }

    async function requireAuth(allowedRoles) {
        bindLogoutControls();

        if (!getAccessToken() && !getRefreshToken()) {
            global.location.href = getLoginUrl();
            return null;
        }

        let user;

        try {
            user = await fetchMe();
        } catch (_error) {
            clearSession();
            global.location.href = getLoginUrl();
            return null;
        }

        const role = String(user.role || "").trim().toLowerCase();

        if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
            const allowed = allowedRoles.map(function (r) {
                return String(r).trim().toLowerCase();
            });

            if (!allowed.includes(role)) {
                global.location.href = getDashboardUrl(role);
                return null;
            }
        }

        renderTopbarUser(user);
        return user;
    }

    function extractDateOnly(value) {
        if (!value) return "";
        const str = String(value).trim();

        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            return str;
        }

        const parsed = new Date(str);

        if (!Number.isNaN(parsed.getTime())) {
            const year = parsed.getFullYear();
            const month = String(parsed.getMonth() + 1).padStart(2, "0");
            const day = String(parsed.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
        }

        const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
        return match ? match[1] : "";
    }

    function formatDate(value) {
        if (!value) return "--";

        const dateOnly = extractDateOnly(value);

        if (dateOnly) {
            const parts = dateOnly.split("-");
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }

        const parsed = new Date(value);

        if (Number.isNaN(parsed.getTime())) {
            return String(value);
        }

        const day = String(parsed.getDate()).padStart(2, "0");
        const month = String(parsed.getMonth() + 1).padStart(2, "0");
        const year = parsed.getFullYear();
        return `${day}/${month}/${year}`;
    }

    function formatTime(value) {
        if (!value) return "--";

        const str = String(value).trim();
        const timeMatch = str.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);

        if (timeMatch) {
            let hours = Number(timeMatch[1]);
            const minutes = timeMatch[2];
            const period = hours >= 12 ? "PM" : "AM";
            hours = hours % 12 || 12;
            return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
        }

        const parsed = new Date(str);

        if (!Number.isNaN(parsed.getTime())) {
            return parsed.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });
        }

        return str;
    }

    global.CampusShuttleAPI = {
        API_BASE_URL: API_BASE_URL,
        getAccessToken: getAccessToken,
        getRefreshToken: getRefreshToken,
        getStoredUser: getStoredUser,
        setSession: setSession,
        clearSession: clearSession,
        getLoginUrl: getLoginUrl,
        getDashboardUrl: getDashboardUrl,
        request: request,
        listResource: listResource,
        listAllResources: listAllResources,
        getResource: getResource,
        createResource: createResource,
        updateResource: updateResource,
        deleteResource: deleteResource,
        login: login,
        register: register,
        fetchMe: fetchMe,
        logout: logout,
        requireAuth: requireAuth,
        extractDateOnly: extractDateOnly,
        formatDate: formatDate,
        formatTime: formatTime,
        formatRoleLabel: formatRoleLabel
    };
})(window);

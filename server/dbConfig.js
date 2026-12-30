const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

let envLoaded = false;

function loadEnv() {
    if (envLoaded) return;
    const rootEnv = path.join(__dirname, '..', '.env');
    const serverEnv = path.join(__dirname, '.env');

    if (fs.existsSync(rootEnv)) {
        dotenv.config({ path: rootEnv });
    }
    if (fs.existsSync(serverEnv)) {
        dotenv.config({ path: serverEnv, override: false });
    }
    envLoaded = true;
}

function getDbMode() {
    loadEnv();
    const explicit = (process.env.DB_MODE || '').trim().toLowerCase();
    if (explicit === 'local' || explicit === 'xampp') return 'local';
    if (explicit === 'live' || explicit === 'prod' || explicit === 'production') return 'live';

    // Auto-detect fallback if DB_MODE is not explicitly set
    if (process.env.DB_URI?.trim()) return 'live';
    const host = (process.env.DB_HOST || '').trim().toLowerCase();
    if (host && host !== 'localhost' && host !== '127.0.0.1') return 'live';
    return 'local';
}

function getDbConfig(extraOptions = {}) {
    loadEnv();
    const mode = getDbMode();

    const basePoolDefaults = {
        waitForConnections: true,
        connectionLimit: 10,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
    };

    if (mode === 'local') {
        const host = (process.env.LOCAL_DB_HOST || 'localhost').trim();
        const user = (process.env.LOCAL_DB_USER || 'root').trim();
        const password = process.env.LOCAL_DB_PASSWORD !== undefined ? process.env.LOCAL_DB_PASSWORD : '';
        const database = (process.env.LOCAL_DB_NAME || 'yt-notes').trim();
        const port = parseInt(process.env.LOCAL_DB_PORT || '3306', 10);
        const useSsl = (process.env.LOCAL_DB_SSL || 'false').trim().toLowerCase() === 'true';

        console.log(`📡 DB Mode: LOCAL (XAMPP) -> ${host}:${port}/${database} (SSL: ${useSsl ? 'on' : 'off'})`);

        const config = {
            ...basePoolDefaults,
            host,
            user,
            password,
            database,
            port,
            ...extraOptions,
        };

        if (useSsl) {
            config.ssl = {
                rejectUnauthorized: false,
                checkServerIdentity: () => undefined,
            };
        }

        return config;
    }

    // Live / Cloud mode
    const uriString = (process.env.LIVE_DB_URI || process.env.DB_URI || '').trim();
    const sslFlag = (process.env.LIVE_DB_SSL || process.env.DB_SSL || 'true').trim().toLowerCase();
    const useSsl = sslFlag !== 'false';

    if (uriString) {
        try {
            const url = new URL(uriString);
            const database = (url.pathname.substring(1) || process.env.LIVE_DB_NAME || process.env.DB_NAME || 'defaultdb').trim();
            const port = parseInt(url.port, 10) || 3306;

            console.log(`📡 DB Mode: LIVE (URI) -> ${url.hostname}:${port}/${database} (SSL: ${useSsl ? 'on' : 'off'})`);

            const config = {
                ...basePoolDefaults,
                host: url.hostname.trim(),
                user: decodeURIComponent(url.username).trim(),
                password: decodeURIComponent(url.password).trim(),
                database,
                port,
                ...extraOptions,
            };

            if (useSsl) {
                config.ssl = {
                    rejectUnauthorized: false,
                    checkServerIdentity: () => undefined,
                };
            }

            return config;
        } catch (e) {
            console.error('URI Parse Error:', e.message);
        }
    }

    const host = (process.env.LIVE_DB_HOST || process.env.DB_HOST || '').trim();
    const user = (process.env.LIVE_DB_USER || process.env.DB_USER || '').trim();
    const password = (process.env.LIVE_DB_PASSWORD || process.env.DB_PASSWORD || '').trim();
    const database = (process.env.LIVE_DB_NAME || process.env.DB_NAME || 'defaultdb').trim();
    const port = parseInt(process.env.LIVE_DB_PORT || process.env.DB_PORT || '3306', 10);

    console.log(`📡 DB Mode: LIVE -> ${host}:${port}/${database} (SSL: ${useSsl ? 'on' : 'off'})`);

    const config = {
        ...basePoolDefaults,
        host,
        user,
        password,
        database,
        port,
        ...extraOptions,
    };

    if (useSsl) {
        config.ssl = {
            rejectUnauthorized: false,
            checkServerIdentity: () => undefined,
        };
    }

    return config;
}

module.exports = {
    loadEnv,
    getDbMode,
    getDbConfig,
};

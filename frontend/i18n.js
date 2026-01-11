/**
 * Simple i18n (Internationalization) Helper
 * Handles UI translation for multiple languages
 */
class I18n {
    constructor() {
        this.currentLang = 'en';
        this.translations = {};
        this.fallbackLang = 'en';
    }

    /**
     * Load translations for a specific language
     * @param {string} lang - Language code (e.g., 'en', 'es', 'fr')
     */
    async loadLanguage(lang) {
        try {
            if (!this.translations[lang]) {
                const response = await fetch(`/i18n/${lang}.json`);
                if (!response.ok) {
                    console.warn(`Failed to load ${lang}.json, falling back to ${this.fallbackLang}`);
                    lang = this.fallbackLang;
                } else {
                    this.translations[lang] = await response.json();
                }
            }
            this.currentLang = lang;

            // Save to localStorage for persistence across pages
            localStorage.setItem('preferredLanguage', lang);

            this.updateUI();
        } catch (error) {
            console.error(`Error loading language ${lang}:`, error);
            if (lang !== this.fallbackLang) {
                await this.loadLanguage(this.fallbackLang);
            }
        }
    }

    /**
     * Get translation for a key
     * @param {string} key - Translation key in dot notation (e.g., 'chat.send')
     * @returns {string} - Translated text or key if not found
     */
    t(key) {
        const keys = key.split('.');
        let value = this.translations[this.currentLang];

        for (const k of keys) {
            value = value?.[k];
        }

        // Fallback to English if translation not found
        if (!value && this.currentLang !== this.fallbackLang) {
            let fallbackValue = this.translations[this.fallbackLang];
            for (const k of keys) {
                fallbackValue = fallbackValue?.[k];
            }
            return fallbackValue || key;
        }

        return value || key;
    }

    /**
     * Update all UI elements with data-i18n attribute
     */
    updateUI() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            const translation = this.t(key);

            // Handle different element types
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                el.placeholder = translation;
            } else if (el.hasAttribute('data-i18n-html')) {
                // Allow HTML content (for bold, links, etc.)
                el.innerHTML = translation;
            } else {
                el.textContent = translation;
            }
        });
    }

    /**
     * Get current language
     * @returns {string} - Current language code
     */
    getCurrentLanguage() {
        return this.currentLang;
    }
}

// Create global instance
const i18n = new I18n();

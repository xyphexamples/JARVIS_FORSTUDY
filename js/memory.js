/**
 * JARVIS AI Assistant - Memory Module
 * Handles conversation storage and retrieval using localStorage
 */

const Memory = (function() {
    const STORAGE_KEY = 'jarvis_conversations';
    const SETTINGS_KEY = 'jarvis_settings';
    const API_KEYS_KEY = 'jarvis_api_keys';
    const MAX_CONVERSATIONS = 50;
    const MAX_MESSAGES_PER_CONVERSATION = 100;

    /**
     * Initialize storage if not exists
     */
    function init() {
        if (!localStorage.getItem(STORAGE_KEY)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
        }
        if (!localStorage.getItem(SETTINGS_KEY)) {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({
                theme: 'dark',
                defaultModel: 'auto'
            }));
        }
        if (!localStorage.getItem(API_KEYS_KEY)) {
            localStorage.setItem(API_KEYS_KEY, JSON.stringify({}));
        }
    }

    /**
     * Generate unique ID
     */
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * Get all conversations
     */
    function getConversations() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            console.error('Error reading conversations:', e);
            return [];
        }
    }

    /**
     * Get single conversation by ID
     */
    function getConversation(id) {
        const conversations = getConversations();
        return conversations.find(c => c.id === id) || null;
    }

    /**
     * Create new conversation
     */
    function createConversation(title = 'New Chat') {
        const conversations = getConversations();
        const newConversation = {
            id: generateId(),
            title: title,
            messages: [],
            model: 'auto',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        conversations.unshift(newConversation);
        
        // Limit stored conversations
        if (conversations.length > MAX_CONVERSATIONS) {
            conversations.pop();
        }
        
        saveConversations(conversations);
        return newConversation;
    }

    /**
     * Update conversation
     */
    function updateConversation(id, updates) {
        const conversations = getConversations();
        const index = conversations.findIndex(c => c.id === id);
        
        if (index !== -1) {
            conversations[index] = {
                ...conversations[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            saveConversations(conversations);
            return conversations[index];
        }
        return null;
    }

    /**
     * Add message to conversation
     */
    function addMessage(conversationId, role, content, model = null) {
        const conversations = getConversations();
        const index = conversations.findIndex(c => c.id === conversationId);
        
        if (index === -1) return null;
        
        const message = {
            id: generateId(),
            role: role,
            content: content,
            model: model,
            timestamp: new Date().toISOString()
        };
        
        conversations[index].messages.push(message);
        
        // Limit messages per conversation
        if (conversations[index].messages.length > MAX_MESSAGES_PER_CONVERSATION) {
            conversations[index].messages.shift();
        }
        
        // Update title based on first user message
        if (role === 'user' && conversations[index].messages.filter(m => m.role === 'user').length === 1) {
            conversations[index].title = content.substring(0, 50) + (content.length > 50 ? '...' : '');
        }
        
        conversations[index].updatedAt = new Date().toISOString();
        saveConversations(conversations);
        return message;
    }

    /**
     * Delete conversation
     */
    function deleteConversation(id) {
        const conversations = getConversations();
        const filtered = conversations.filter(c => c.id !== id);
        saveConversations(filtered);
        return filtered;
    }

    /**
     * Clear all conversations
     */
    function clearAllConversations() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    }

    /**
     * Save conversations to localStorage
     */
    function saveConversations(conversations) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
        } catch (e) {
            console.error('Error saving conversations:', e);
        }
    }

    /**
     * Get settings
     */
    function getSettings() {
        try {
            return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {
                theme: 'dark',
                defaultModel: 'auto'
            };
        } catch (e) {
            return { theme: 'dark', defaultModel: 'auto' };
        }
    }

    /**
     * Update settings
     */
    function updateSettings(updates) {
        const settings = getSettings();
        const newSettings = { ...settings, ...updates };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
        return newSettings;
    }

    /**
     * Get API key for provider
     */
    function getApiKey(provider) {
        const keys = getAllApiKeys();
        return keys[provider] || null;
    }

    /**
     * Set API key for provider
     */
    function setApiKey(provider, key) {
        const keys = getAllApiKeys();
        keys[provider] = key;
        localStorage.setItem(API_KEYS_KEY, JSON.stringify(keys));
    }

    /**
     * Get all API keys
     */
    function getAllApiKeys() {
        try {
            return JSON.parse(localStorage.getItem(API_KEYS_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    /**
     * Remove API key for provider
     */
    function removeApiKey(provider) {
        const keys = getAllApiKeys();
        delete keys[provider];
        localStorage.setItem(API_KEYS_KEY, JSON.stringify(keys));
    }

    /**
     * Check if API key exists for provider
     */
    function hasApiKey(provider) {
        const key = getApiKey(provider);
        return key && key.length > 0;
    }

    /**
     * Export conversation data
     */
    function exportData() {
        return {
            conversations: getConversations(),
            settings: getSettings(),
            exportedAt: new Date().toISOString()
        };
    }

    /**
     * Import conversation data
     */
    function importData(data) {
        if (data.conversations) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.conversations));
        }
        if (data.settings) {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(data.settings));
        }
    }

    // Initialize on load
    init();

    // Public API
    return {
        generateId,
        getConversations,
        getConversation,
        createConversation,
        updateConversation,
        addMessage,
        deleteConversation,
        clearAllConversations,
        getSettings,
        updateSettings,
        getApiKey,
        setApiKey,
        getAllApiKeys,
        removeApiKey,
        hasApiKey,
        exportData,
        importData
    };
})();

// Export for ES modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Memory;
}
/**
 * JARVIS AI Assistant - Main Application
 * Coordinates all modules and handles application flow
 */

const App = (function() {
    // Application state
    let state = {
        currentConversation: null,
        currentModel: 'auto',
        isLoading: false
    };

    /**
     * Initialize the application
     */
    function init() {
        console.log('🤖 JARVIS AI Assistant initializing...');

        // Initialize UI
        UI.init();

        // Load initial state
        loadInitialState();

        // Check for configured APIs
        checkApiConfiguration();

        console.log('✅ JARVIS AI Assistant ready!');
    }

    /**
     * Load initial state from storage
     */
    function loadInitialState() {
        // Load conversations
        const conversations = Memory.getConversations();
        UI.updateHistory(conversations, state.currentConversation?.id);

        // Load settings
        const settings = Memory.getSettings();
        if (settings.defaultModel) {
            UI.selectModel(settings.defaultModel);
        }

        // Show welcome screen or load last conversation
        if (conversations.length > 0) {
            // Could load last conversation, but let's start fresh
            UI.showWelcomeScreen();
        } else {
            UI.showWelcomeScreen();
        }

        // Update status
        UI.updateStatus();
    }

    /**
     * Check API configuration
     */
    function checkApiConfiguration() {
        const hasModels = Router.hasConfiguredModels();
        if (!hasModels) {
            setTimeout(() => {
                UI.showToast('Configure your API keys to get started', 'info');
            }, 1000);
        }
    }

    /**
     * Start a new conversation
     */
    function startNewConversation() {
        state.currentConversation = Memory.createConversation();
        UI.updateHistory(Memory.getConversations(), state.currentConversation.id);
        UI.showWelcomeScreen();
        UI.updateStatus();
    }

    /**
     * Load an existing conversation
     */
    function loadConversation(conversationId) {
        const conversation = Memory.getConversation(conversationId);
        if (!conversation) return;

        state.currentConversation = conversation;
        UI.updateHistory(Memory.getConversations(), conversationId);

        // Clear chat and show messages
        const chatContainer = document.getElementById('chat-container');
        if (chatContainer) {
            chatContainer.innerHTML = '';
        }

        if (conversation.messages.length === 0) {
            UI.showWelcomeScreen();
        } else {
            UI.hideWelcomeScreen();
            conversation.messages.forEach(msg => {
                UI.addMessage(msg.role, msg.content, msg.model);
            });
        }
    }

    /**
     * Delete a conversation
     */
    function deleteConversation(conversationId) {
        Memory.deleteConversation(conversationId);
        
        if (state.currentConversation?.id === conversationId) {
            state.currentConversation = null;
            UI.showWelcomeScreen();
        }

        UI.updateHistory(Memory.getConversations(), state.currentConversation?.id);
        UI.showToast('Conversation deleted', 'info');
    }

    /**
     * Send a message
     */
    async function sendMessage(content) {
        if (!content || state.isLoading) return;

        // Check if APIs are configured
        if (!Router.hasConfiguredModels()) {
            UI.showToast('Please configure API keys first', 'warning');
            UI.openApiKeyModal();
            return;
        }

        // Create conversation if needed
        if (!state.currentConversation) {
            state.currentConversation = Memory.createConversation();
        }

        state.isLoading = true;

        // Add user message
        Memory.addMessage(state.currentConversation.id, 'user', content);
        UI.addMessage('user', content);
        UI.updateHistory(Memory.getConversations(), state.currentConversation.id);

        // Show typing indicator
        UI.showTypingIndicator();

        try {
            // Prepare messages for API
            const conversation = Memory.getConversation(state.currentConversation.id);
            const messages = conversation.messages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));

            // Select model
            const selectedModel = Router.selectModel(state.currentModel);
            
            if (!selectedModel) {
                throw new Error('No models available. Please configure API keys.');
            }

            // Hide typing indicator and create placeholder for AI response
            UI.hideTypingIndicator();
            const aiMessageDiv = UI.addMessage('assistant', '', selectedModel);

            let fullResponse = '';

            // Call API with streaming
            await Services.callModel(
                selectedModel,
                messages,
                // On chunk
                (chunk) => {
                    fullResponse += chunk;
                    UI.updateMessage(aiMessageDiv, fullResponse);
                },
                // On complete
                (completeContent) => {
                    Memory.addMessage(
                        state.currentConversation.id,
                        'assistant',
                        completeContent,
                        selectedModel
                    );
                    state.isLoading = false;
                    UI.hideTypingIndicator();
                },
                // On error
                (error) => {
                    console.error('API Error:', error);
                    UI.updateMessage(aiMessageDiv, `Error: ${error}`);
                    state.isLoading = false;
                }
            );

        } catch (error) {
            console.error('Error sending message:', error);
            UI.hideTypingIndicator();
            UI.showToast(error.message || 'Failed to send message', 'error');
            state.isLoading = false;
        }
    }

    /**
     * Set current model
     */
    function setCurrentModel(modelKey) {
        state.currentModel = modelKey;
        Memory.updateSettings({ defaultModel: modelKey });
    }

    /**
     * Get current model
     */
    function getCurrentModel() {
        return state.currentModel;
    }

    /**
     * Export conversation data
     */
    function exportConversations() {
        const data = Memory.exportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `jarvis-conversations-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        UI.showToast('Conversations exported', 'success');
    }

    /**
     * Import conversation data
     */
    function importConversations(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                Memory.importData(data);
                loadInitialState();
                UI.showToast('Conversations imported', 'success');
            } catch (error) {
                UI.showToast('Failed to import conversations', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Public API
    return {
        init,
        startNewConversation,
        loadConversation,
        deleteConversation,
        sendMessage,
        setCurrentModel,
        getCurrentModel,
        exportConversations,
        importConversations
    };
})();

// Export for ES modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = App;
}
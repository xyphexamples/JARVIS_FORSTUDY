/**
 * JARVIS AI Assistant - UI Module
 * Handles DOM manipulation, animations, and visual components
 */

const UI = (function() {
    // DOM Elements cache
    let elements = {};

    // State
    let isTyping = false;
    let currentTheme = 'dark';

    /**
     * Initialize UI
     */
    function init() {
        cacheElements();
        setupEventListeners();
        loadTheme();
        initParticles();
    }

    /**
     * Cache DOM elements for performance
     */
    function cacheElements() {
        elements = {
            // Main containers
            sidebar: document.getElementById('sidebar'),
            mainContent: document.querySelector('.main-content'),
            chatContainer: document.getElementById('messagesContainer'),
            welcomeScreen: document.getElementById('welcomeScreen'),
            
            // Sidebar elements
            newChatBtn: document.getElementById('clearChatBtn'),
            historyList: document.getElementById('historyList'),
            themeToggle: document.getElementById('themeToggle'),
            
            // Model selector
            modelList: document.getElementById('modelList'),
            activeModelTag: document.getElementById('activeModelTag'),
            
            // Input elements
            messageInput: document.getElementById('userInput'),
            sendBtn: document.getElementById('sendBtn'),
            charCount: document.getElementById('charCount'),
            
            // Modal elements
            apiKeyModal: document.getElementById('apiKeyModal'),
            closeModalBtn: document.getElementById('apiKeyClose'),
            cancelModalBtn: document.getElementById('apiKeyCancel'),
            saveKeysBtn: document.getElementById('apiKeySave'),
            configureApiBtn: document.getElementById('apiKeyBtn'),
            
            // API key inputs
            groqKeyInput: document.getElementById('groqKey'),
            geminiKeyInput: document.getElementById('geminiKey'),
            openaiKeyInput: document.getElementById('openaiKey'),
            
            // Toast container
            toastContainer: document.getElementById('toastContainer'),
            
            // Particle canvas
            particleCanvas: document.getElementById('particleCanvas'),
            
            // Status
            statusDot: document.getElementById('statusDot'),
            statusLabel: document.getElementById('statusLabel'),
            
            // Typing indicator
            typingIndicator: document.getElementById('typingIndicator'),
            typingText: document.getElementById('typingText'),
            
            // Other
            chatArea: document.getElementById('chatArea'),
            apiStatus: document.getElementById('apiStatus'),
            sidebarToggle: document.getElementById('sidebarToggle'),
            mobileMenuBtn: document.getElementById('mobileMenuBtn')
        };
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Theme toggle
        if (elements.themeToggle) {
            elements.themeToggle.addEventListener('click', toggleTheme);
        }

        // Model selection via model buttons
        if (elements.modelList) {
            elements.modelList.addEventListener('click', (e) => {
                const modelBtn = e.target.closest('.model-btn');
                if (modelBtn && modelBtn.dataset.model) {
                    selectModel(modelBtn.dataset.model);
                }
            });
        }

        // Auto-resize textarea
        if (elements.messageInput) {
            elements.messageInput.addEventListener('input', handleInputChange);
            elements.messageInput.addEventListener('keydown', handleInputKeydown);
        }

        // Send button
        if (elements.sendBtn) {
            elements.sendBtn.addEventListener('click', handleSend);
        }

        // Modal controls
        if (elements.configureApiBtn) {
            elements.configureApiBtn.addEventListener('click', openApiKeyModal);
        }
        if (elements.closeModalBtn) {
            elements.closeModalBtn.addEventListener('click', closeApiKeyModal);
        }
        if (elements.cancelModalBtn) {
            elements.cancelModalBtn.addEventListener('click', closeApiKeyModal);
        }
        if (elements.saveKeysBtn) {
            elements.saveKeysBtn.addEventListener('click', saveApiKeys);
        }

        // Close modal on backdrop click
        if (elements.apiKeyModal) {
            elements.apiKeyModal.addEventListener('click', (e) => {
                if (e.target === elements.apiKeyModal) {
                    closeApiKeyModal();
                }
            });
        }

        // Clear chat button (starts new conversation)
        if (elements.newChatBtn) {
            elements.newChatBtn.addEventListener('click', () => {
                if (confirm('Clear current chat and start fresh?')) {
                    App.startNewConversation();
                }
            });
        }

        // Mobile menu button
        if (elements.mobileMenuBtn) {
            elements.mobileMenuBtn.addEventListener('click', toggleSidebar);
        }
        
        // Sidebar toggle
        if (elements.sidebarToggle) {
            elements.sidebarToggle.addEventListener('click', toggleSidebar);
        }

        // Suggestion cards
        document.querySelectorAll('.suggestion-card').forEach(card => {
            card.addEventListener('click', () => {
                // Use data-prompt attribute if available, otherwise use suggestion-text
                const prompt = card.dataset.prompt || card.querySelector('.suggestion-text')?.textContent;
                if (prompt && elements.messageInput) {
                    elements.messageInput.value = prompt;
                    handleInputChange.call(elements.messageInput);
                    elements.messageInput.focus();
                }
            });
        });
    }
    
    /**
     * Toggle sidebar visibility
     */
    function toggleSidebar() {
        if (elements.sidebar) {
            elements.sidebar.classList.toggle('collapsed');
        }
    }
    
    /**
     * Handle input changes (character count, auto-resize)
     */
    function handleInputChange() {
        // Update character count
        if (elements.charCount) {
            const count = this.value.length;
            elements.charCount.textContent = `${count}/4000`;
        }
        // Auto-resize
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 200) + 'px';
    }

    /**
     * Load saved theme
     */
    function loadTheme() {
        const settings = Memory.getSettings();
        currentTheme = settings.theme || 'dark';
        document.documentElement.setAttribute('data-theme', currentTheme);
        updateThemeIcon();
    }

    /**
     * Toggle theme
     */
    function toggleTheme() {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', currentTheme);
        Memory.updateSettings({ theme: currentTheme });
        updateThemeIcon();
    }

    /**
     * Update theme toggle icon
     */
    function updateThemeIcon() {
        const icon = elements.themeToggle?.querySelector('i');
        if (icon) {
            icon.className = currentTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }

    /**
     * Update model list status indicators
     */
    function updateModelDropdownStatus() {
        document.querySelectorAll('.model-btn').forEach(btn => {
            const model = btn.dataset.model;
            // Could add visual indicator for configured status
            if (model !== 'auto') {
                const hasKey = Memory.hasApiKey(model);
                btn.classList.toggle('configured', hasKey);
                btn.classList.toggle('not-configured', !hasKey);
            }
        });
    }

    /**
     * Select model
     */
    function selectModel(modelKey) {
        if (modelKey !== 'auto' && !Memory.hasApiKey(modelKey)) {
            showToast(`Please configure API key for ${Services.MODELS[modelKey]?.name || modelKey}`, 'warning');
            openApiKeyModal();
            return;
        }

        const modelInfo = modelKey === 'auto' 
            ? { name: 'AUTO' }
            : Services.getModelInfo(modelKey);

        if (elements.activeModelTag && modelInfo) {
            elements.activeModelTag.textContent = modelInfo.name.toUpperCase();
        }

        // Update active state in model list
        document.querySelectorAll('.model-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.model === modelKey);
        });

        // Notify app of model change
        if (typeof App !== 'undefined') {
            App.setCurrentModel(modelKey);
        }
        
        showToast(`Model: ${modelInfo?.name || modelKey}`, 'info');
    }

    /**
     * Handle input keydown
     */
    function handleInputKeydown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }

    /**
     * Handle send button
     */
    function handleSend() {
        const message = elements.messageInput?.value.trim();
        if (message && !isTyping) {
            elements.messageInput.value = '';
            if (elements.charCount) {
                elements.charCount.textContent = '0/4000';
            }
            elements.messageInput.style.height = 'auto';
            
            if (typeof App !== 'undefined') {
                App.sendMessage(message);
            }
        }
    }

    /**
     * Show welcome screen
     */
    function showWelcomeScreen() {
        if (elements.welcomeScreen) {
            elements.welcomeScreen.classList.remove('hidden');
        }
        if (elements.chatContainer) {
            elements.chatContainer.innerHTML = '';
        }
    }

    /**
     * Hide welcome screen
     */
    function hideWelcomeScreen() {
        if (elements.welcomeScreen) {
            elements.welcomeScreen.classList.add('hidden');
        }
    }

    /**
     * Add message to chat
     */
    function addMessage(role, content, model = null) {
        hideWelcomeScreen();

        const messageDiv = document.createElement('div');
        messageDiv.className = `message message-${role} animate-fade-in-up`;
        
        const avatar = role === 'user' 
            ? '<i class="fas fa-user"></i>'
            : '<i class="fas fa-robot"></i>';

        const modelLabel = model 
            ? `<span class="message-model">${Services.MODELS[model]?.name || model}</span>`
            : '';

        messageDiv.innerHTML = `
            <div class="message-avatar">${avatar}</div>
            <div class="message-content">
                ${modelLabel}
                <div class="message-text">${formatMessage(content)}</div>
            </div>
        `;

        elements.chatContainer?.appendChild(messageDiv);
        scrollToBottom();

        return messageDiv;
    }

    /**
     * Update existing message (for streaming)
     */
    function updateMessage(messageDiv, content) {
        const textDiv = messageDiv.querySelector('.message-text');
        if (textDiv) {
            textDiv.innerHTML = formatMessage(content);
            scrollToBottom();
        }
    }

    /**
     * Format message content (markdown-like)
     */
    function formatMessage(content) {
        // Escape HTML
        let formatted = content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // Code blocks
        formatted = formatted.replace(/```(\w*)\n?([\s\S]*?)```/g, 
            '<pre><code class="language-$1">$2</code></pre>');

        // Inline code
        formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Bold
        formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

        // Italic
        formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');

        // Line breaks
        formatted = formatted.replace(/\n/g, '<br>');

        return formatted;
    }

    /**
     * Show typing indicator
     */
    function showTypingIndicator() {
        isTyping = true;
        if (elements.typingIndicator) {
            elements.typingIndicator.classList.remove('hidden');
        }
        scrollToBottom();
    }

    /**
     * Hide typing indicator
     */
    function hideTypingIndicator() {
        isTyping = false;
        if (elements.typingIndicator) {
            elements.typingIndicator.classList.add('hidden');
        }
    }

    /**
     * Scroll chat to bottom
     */
    function scrollToBottom() {
        if (elements.chatContainer) {
            elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
        }
    }

    /**
     * Open API key modal
     */
    function openApiKeyModal() {
        if (elements.apiKeyModal) {
            elements.apiKeyModal.classList.remove('hidden');
            loadSavedApiKeys();
        }
    }

    /**
     * Close API key modal
     */
    function closeApiKeyModal() {
        elements.apiKeyModal?.classList.add('hidden');
    }

    /**
     * Load saved API keys into form
     */
    function loadSavedApiKeys() {
        const keys = Memory.getAllApiKeys();
        if (elements.groqKeyInput) {
            elements.groqKeyInput.value = keys.groq || '';
        }
        if (elements.geminiKeyInput) {
            elements.geminiKeyInput.value = keys.gemini || '';
        }
        if (elements.openaiKeyInput) {
            elements.openaiKeyInput.value = keys.openai || '';
        }
    }

    /**
     * Save API keys
     */
    function saveApiKeys() {
        const groqKey = elements.groqKeyInput?.value.trim();
        const geminiKey = elements.geminiKeyInput?.value.trim();
        const openaiKey = elements.openaiKeyInput?.value.trim();

        if (groqKey) Memory.setApiKey('groq', groqKey);
        else Memory.removeApiKey('groq');

        if (geminiKey) Memory.setApiKey('gemini', geminiKey);
        else Memory.removeApiKey('gemini');

        if (openaiKey) Memory.setApiKey('openai', openaiKey);
        else Memory.removeApiKey('openai');

        showToast('API keys saved successfully', 'success');
        closeApiKeyModal();
        updateModelDropdownStatus();
        updateStatus();
    }

    /**
     * Show toast notification
     */
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type} toast-enter`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        toast.innerHTML = `
            <i class="fas ${icons[type] || icons.info}"></i>
            <span>${message}</span>
        `;

        elements.toastContainer?.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('toast-enter');
            toast.classList.add('toast-exit');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /**
     * Update connection status
     */
    function updateStatus() {
        const hasModels = Router.hasConfiguredModels();
        if (elements.statusDot) {
            elements.statusDot.className = 'status-dot ' + (hasModels ? 'active' : 'inactive');
        }
        if (elements.statusLabel) {
            elements.statusLabel.textContent = hasModels ? 'SYSTEM ONLINE' : 'API REQUIRED';
        }
        if (elements.apiStatus) {
            elements.apiStatus.textContent = hasModels ? '● Connected' : '○ Not Configured';
            elements.apiStatus.className = 'api-status ' + (hasModels ? 'connected' : 'disconnected');
        }
    }

    /**
     * Update conversation history in sidebar
     */
    function updateHistory(conversations, activeId = null) {
        if (!elements.historyList) return;

        elements.historyList.innerHTML = '';

        if (conversations.length === 0) {
            elements.historyList.innerHTML = '<div class="history-empty">No conversations yet</div>';
            return;
        }

        conversations.slice(0, 20).forEach(conv => {
            const item = document.createElement('div');
            item.className = 'history-item' + (conv.id === activeId ? ' active' : '');
            item.dataset.id = conv.id;
            item.innerHTML = `
                <i class="fas fa-message"></i>
                <span class="history-title">${escapeHtml(conv.title)}</span>
                <button class="history-delete" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            `;

            item.addEventListener('click', (e) => {
                if (!e.target.closest('.history-delete')) {
                    App.loadConversation(conv.id);
                }
            });

            item.querySelector('.history-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                App.deleteConversation(conv.id);
            });

            elements.historyList.appendChild(item);
        });
    }

    /**
     * Escape HTML
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Initialize particle background
     */
    function initParticles() {
        if (!elements.particleCanvas) return;

        const canvas = elements.particleCanvas;
        const ctx = canvas.getContext('2d');
        let particles = [];
        let animationId;

        function resize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }

        function createParticle() {
            return {
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                radius: Math.random() * 2 + 1,
                opacity: Math.random() * 0.5 + 0.2
            };
        }

        function initParticleArray() {
            particles = [];
            const count = Math.min(100, Math.floor((canvas.width * canvas.height) / 15000));
            for (let i = 0; i < count; i++) {
                particles.push(createParticle());
            }
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 212, 255, ${p.opacity})`;
                ctx.fill();
            });

            // Draw connections
            particles.forEach((p1, i) => {
                particles.slice(i + 1).forEach(p2 => {
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 100) {
                        ctx.beginPath();
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.strokeStyle = `rgba(0, 212, 255, ${0.2 * (1 - dist / 100)})`;
                        ctx.stroke();
                    }
                });
            });

            animationId = requestAnimationFrame(animate);
        }

        window.addEventListener('resize', () => {
            resize();
            initParticleArray();
        });

        resize();
        initParticleArray();
        animate();
    }

    // Public API
    return {
        init,
        showWelcomeScreen,
        hideWelcomeScreen,
        addMessage,
        updateMessage,
        showTypingIndicator,
        hideTypingIndicator,
        scrollToBottom,
        openApiKeyModal,
        closeApiKeyModal,
        showToast,
        updateStatus,
        updateHistory,
        selectModel,
        updateModelDropdownStatus,
        get currentTheme() { return currentTheme; },
        get isTyping() { return isTyping; }
    };
})();

// Export for ES modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UI;
}
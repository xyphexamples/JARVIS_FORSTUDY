/**
 * JARVIS AI Assistant - Router Module
 * Handles model selection and routing logic
 */

const Router = (function() {
    // Priority order for auto-routing
    const ROUTING_PRIORITY = ['groq', 'gemini', 'openai'];

    // Model capabilities for routing decisions
    const MODEL_CAPABILITIES = {
        groq: {
            speed: 'fast',
            cost: 'free',
            contextWindow: 131072,
            strengths: ['general', 'coding', 'reasoning', 'fast-response']
        },
        gemini: {
            speed: 'fast',
            cost: 'free',
            contextWindow: 1048576,
            strengths: ['general', 'coding', 'multimodal', 'long-context']
        },
        openai: {
            speed: 'medium',
            cost: 'paid',
            contextWindow: 128000,
            strengths: ['general', 'coding', 'reasoning', 'function-calling']
        }
    };

    /**
     * Get available models that have API keys configured
     */
    function getAvailableModels() {
        return ROUTING_PRIORITY.filter(model => Memory.hasApiKey(model));
    }

    /**
     * Check if any models are configured
     */
    function hasConfiguredModels() {
        return getAvailableModels().length > 0;
    }

    /**
     * Get the best model for a given request
     * @param {string} preferredModel - User's preferred model or 'auto'
     * @param {object} options - Additional routing options
     */
    function selectModel(preferredModel = 'auto', options = {}) {
        const availableModels = getAvailableModels();

        if (availableModels.length === 0) {
            return null;
        }

        // If specific model requested and available
        if (preferredModel !== 'auto' && availableModels.includes(preferredModel)) {
            return preferredModel;
        }

        // Auto-routing logic
        if (preferredModel === 'auto') {
            // Check for specific use cases
            if (options.requiresLongContext && availableModels.includes('gemini')) {
                return 'gemini';
            }

            if (options.requiresSpeed && availableModels.includes('groq')) {
                return 'groq';
            }

            if (options.requiresReasoning) {
                // Prefer OpenAI for complex reasoning if available
                if (availableModels.includes('openai')) {
                    return 'openai';
                }
                // Fall back to Groq's LLaMA which is good at reasoning
                if (availableModels.includes('groq')) {
                    return 'groq';
                }
            }

            // Default: use first available model in priority order
            return availableModels[0];
        }

        // If preferred model not available, use first available
        return availableModels[0];
    }

    /**
     * Get status of all providers
     */
    function getProvidersStatus() {
        return {
            groq: {
                configured: Memory.hasApiKey('groq'),
                model: Services.MODELS.groq,
                capabilities: MODEL_CAPABILITIES.groq
            },
            gemini: {
                configured: Memory.hasApiKey('gemini'),
                model: Services.MODELS.gemini,
                capabilities: MODEL_CAPABILITIES.gemini
            },
            openai: {
                configured: Memory.hasApiKey('openai'),
                model: Services.MODELS.openai,
                capabilities: MODEL_CAPABILITIES.openai
            }
        };
    }

    /**
     * Get recommended model for a query type
     */
    function getRecommendation(queryType) {
        const availableModels = getAvailableModels();
        
        const recommendations = {
            coding: ['groq', 'openai', 'gemini'],
            creative: ['openai', 'groq', 'gemini'],
            analysis: ['openai', 'groq', 'gemini'],
            quick: ['groq', 'gemini', 'openai'],
            complex: ['openai', 'groq', 'gemini'],
            default: ROUTING_PRIORITY
        };

        const order = recommendations[queryType] || recommendations.default;
        
        for (const model of order) {
            if (availableModels.includes(model)) {
                return model;
            }
        }

        return availableModels[0] || null;
    }

    /**
     * Analyze query to determine best model
     */
    function analyzeQuery(query) {
        const lowerQuery = query.toLowerCase();
        
        // Detect query type
        if (lowerQuery.includes('code') || lowerQuery.includes('function') || 
            lowerQuery.includes('bug') || lowerQuery.includes('program')) {
            return { type: 'coding', recommended: getRecommendation('coding') };
        }
        
        if (lowerQuery.includes('write') || lowerQuery.includes('story') || 
            lowerQuery.includes('creative') || lowerQuery.includes('poem')) {
            return { type: 'creative', recommended: getRecommendation('creative') };
        }
        
        if (lowerQuery.includes('analyze') || lowerQuery.includes('compare') || 
            lowerQuery.includes('evaluate') || lowerQuery.includes('pros and cons')) {
            return { type: 'analysis', recommended: getRecommendation('analysis') };
        }
        
        if (lowerQuery.length < 50) {
            return { type: 'quick', recommended: getRecommendation('quick') };
        }
        
        if (lowerQuery.length > 500 || lowerQuery.includes('detailed') || 
            lowerQuery.includes('comprehensive')) {
            return { type: 'complex', recommended: getRecommendation('complex') };
        }
        
        return { type: 'general', recommended: getRecommendation('default') };
    }

    /**
     * Get fallback chain for a model
     */
    function getFallbackChain(model) {
        const availableModels = getAvailableModels();
        const index = availableModels.indexOf(model);
        
        if (index === -1) {
            return availableModels;
        }
        
        // Return models after current one as fallbacks
        return availableModels.slice(index + 1);
    }

    // Public API
    return {
        getAvailableModels,
        hasConfiguredModels,
        selectModel,
        getProvidersStatus,
        getRecommendation,
        analyzeQuery,
        getFallbackChain,
        MODEL_CAPABILITIES
    };
})();

// Export for ES modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Router;
}
/**
 * JARVIS AI Assistant - API Services
 * Handles communication with Groq, Gemini, and OpenAI APIs
 */

const Services = (function() {
    // API Endpoints
    const ENDPOINTS = {
        groq: 'https://api.groq.com/openai/v1/chat/completions',
        gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
        openai: 'https://api.openai.com/v1/chat/completions'
    };

    // Model configurations
    const MODELS = {
        groq: {
            name: 'LLaMA 3.3 70B',
            model: 'llama-3.3-70b-versatile',
            provider: 'groq'
        },
        gemini: {
            name: 'Gemini 2.0 Flash',
            model: 'gemini-2.0-flash',
            provider: 'gemini'
        },
        openai: {
            name: 'GPT-4o',
            model: 'gpt-4o',
            provider: 'openai'
        }
    };

    /**
     * Make streaming request to Groq API
     */
    async function callGroq(messages, apiKey, onChunk, onComplete, onError) {
        try {
            const response = await fetch(ENDPOINTS.groq, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: MODELS.groq.model,
                    messages: messages,
                    stream: true,
                    temperature: 0.7,
                    max_tokens: 4096
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Groq API error');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullContent = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim() !== '');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                fullContent += content;
                                if (onChunk) onChunk(content);
                            }
                        } catch (e) {
                            // Skip unparseable lines
                        }
                    }
                }
            }

            if (onComplete) onComplete(fullContent);
            return fullContent;
        } catch (error) {
            if (onError) onError(error.message);
            throw error;
        }
    }

    /**
     * Make request to Gemini API
     */
    async function callGemini(messages, apiKey, onChunk, onComplete, onError) {
        try {
            // Convert messages to Gemini format
            const contents = messages.map(msg => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            }));

            const response = await fetch(`${ENDPOINTS.gemini}?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: contents,
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 8192
                    }
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Gemini API error');
            }

            const data = await response.json();
            const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

            // Gemini doesn't support streaming in this endpoint
            if (onChunk) onChunk(content);
            if (onComplete) onComplete(content);
            return content;
        } catch (error) {
            if (onError) onError(error.message);
            throw error;
        }
    }

    /**
     * Make streaming request to OpenAI API
     */
    async function callOpenAI(messages, apiKey, onChunk, onComplete, onError) {
        try {
            const response = await fetch(ENDPOINTS.openai, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: MODELS.openai.model,
                    messages: messages,
                    stream: true,
                    temperature: 0.7,
                    max_tokens: 4096
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'OpenAI API error');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullContent = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim() !== '');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                fullContent += content;
                                if (onChunk) onChunk(content);
                            }
                        } catch (e) {
                            // Skip unparseable lines
                        }
                    }
                }
            }

            if (onComplete) onComplete(fullContent);
            return fullContent;
        } catch (error) {
            if (onError) onError(error.message);
            throw error;
        }
    }

    /**
     * Call appropriate API based on model selection
     */
    async function callModel(modelKey, messages, onChunk, onComplete, onError) {
        const apiKey = Memory.getApiKey(modelKey);
        
        if (!apiKey) {
            const error = `API key not configured for ${MODELS[modelKey]?.name || modelKey}`;
            if (onError) onError(error);
            throw new Error(error);
        }

        switch (modelKey) {
            case 'groq':
                return await callGroq(messages, apiKey, onChunk, onComplete, onError);
            case 'gemini':
                return await callGemini(messages, apiKey, onChunk, onComplete, onError);
            case 'openai':
                return await callOpenAI(messages, apiKey, onChunk, onComplete, onError);
            default:
                throw new Error(`Unknown model: ${modelKey}`);
        }
    }

    /**
     * Validate API key by making a test request
     */
    async function validateApiKey(provider, apiKey) {
        try {
            switch (provider) {
                case 'groq': {
                    const response = await fetch(ENDPOINTS.groq, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: MODELS.groq.model,
                            messages: [{ role: 'user', content: 'Hi' }],
                            max_tokens: 5
                        })
                    });
                    return response.ok;
                }
                case 'gemini': {
                    const response = await fetch(`${ENDPOINTS.gemini}?key=${apiKey}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
                            generationConfig: { maxOutputTokens: 5 }
                        })
                    });
                    return response.ok;
                }
                case 'openai': {
                    const response = await fetch(ENDPOINTS.openai, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${apiKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: 'gpt-3.5-turbo',
                            messages: [{ role: 'user', content: 'Hi' }],
                            max_tokens: 5
                        })
                    });
                    return response.ok;
                }
                default:
                    return false;
            }
        } catch (e) {
            return false;
        }
    }

    /**
     * Get model info
     */
    function getModelInfo(modelKey) {
        return MODELS[modelKey] || null;
    }

    /**
     * Get all available models
     */
    function getAvailableModels() {
        return Object.keys(MODELS).map(key => ({
            key,
            ...MODELS[key]
        }));
    }

    // Public API
    return {
        callGroq,
        callGemini,
        callOpenAI,
        callModel,
        validateApiKey,
        getModelInfo,
        getAvailableModels,
        MODELS
    };
})();

// Export for ES modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Services;
}
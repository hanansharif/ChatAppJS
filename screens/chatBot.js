// services/openai.js
import axios from 'axios';
import {
    OPENAI_API_KEY
} from '@env';

export const chatBot = async (userMessage) => {
    try {
        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-4o-mini-2024-07-18',
                messages: [{ role: 'user', content: userMessage }],
                max_tokens: 50,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                },
                timeout: 10000 // optional, to catch delays
            }
        );

        console.log('OpenAI raw response:', response.data); // <-- ADD THIS
        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('OpenAI Error:', error.response?.data || error.message);
        return null;
    }
};

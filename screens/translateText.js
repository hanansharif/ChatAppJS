import axios from 'axios';

export const translateText = async (text, targetLang) => {
    try {
        const response = await axios.post(
            'https://google-translate113.p.rapidapi.com/api/v1/translator/json',
            {
                from: 'auto',
                to: targetLang,
                protected_paths: [],
                common_protected_paths: [],
                json: {
                    text: text,
                },
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'x-rapidapi-host': 'google-translate113.p.rapidapi.com',
                    'x-rapidapi-key': '40089aabc1msh17e3e59911bfd34p150f7ajsn4ccc7393442f',
                },
            }
        );

        // Return the translated text from the response
        return response.data.trans.text;
    } catch (error) {
        console.error('Translation Error:', error.message);
        return null;
    }
};
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function testGemini() {

    const maxRetries = 4;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {

        try {

            console.log(`Attempt ${attempt}...`);

            const response = await ai.models.generateContent({
                model: "gemini-3.8-flash",
                contents: "Reply with exactly: Gemini is working!"
            });

            console.log("\nSUCCESS!");
            console.log(response.text);

            return;

        } catch (error) {

            console.log(`Attempt ${attempt} failed.`);

            if (attempt === maxRetries) {
                console.log("\nGemini is still unavailable after several attempts.");
                console.log(error.message);
                return;
            }

            const waitTime = Math.pow(2, attempt) * 1000;

            console.log(`Waiting ${waitTime / 1000} seconds before retrying...`);

            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
    }
}

testGemini();
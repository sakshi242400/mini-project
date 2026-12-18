require("dotenv").config();

const { GoogleGenAI, Type } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});


async function generateWithRetry(contents, config) {

    const maxRetries = 4;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {

        try {

            console.log(`Gemini analysis attempt ${attempt}...`);

            const response = await ai.models.generateContent({
                model: "gemini-3.8-flash",
                contents: contents,
                config: config
            });

            return response;

        } catch (error) {

            console.log(`Attempt ${attempt} failed.`);

            // Retry only when Gemini returns 503
            if (error.status !== 503) {
                throw error;
            }

            if (attempt === maxRetries) {
                throw error;
            }

            const waitTime = Math.pow(2, attempt) * 1000;

            console.log(
                `Gemini is busy. Waiting ${waitTime / 1000} seconds...`
            );

            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
    }
}


async function testPDF() {

    // Upload our PDF
    const file = await ai.files.upload({
        file: "resume.pdf",
        config: {
            mimeType: "application/pdf"
        }
    });

    console.log("PDF uploaded to Gemini!");


    // Ask Gemini to read the PDF
    const response = await generateWithRetry(

        [
            {
                text: `You are a document validator for CareerBridge.

Analyze the uploaded PDF and determine whether it is a
college or university academic syllabus.

Look for evidence such as:

- course or program name
- semester or academic year
- subjects
- units or modules
- topics
- course codes
- credits
- academic learning objectives

Do not consider a document a syllabus just because it
contains educational words.

Return the information according to the requested JSON format.`
            },

            {
                fileData: {
                    fileUri: file.uri,
                    mimeType: file.mimeType
                }
            }
        ],

        {
            responseMimeType: "application/json",

            responseSchema: {
                type: Type.OBJECT,

                properties: {

                    isSyllabus: {
                        type: Type.BOOLEAN
                    },

                    confidence: {
                        type: Type.NUMBER
                    },

                    course: {
                        type: Type.STRING
                    },

                    semester: {
                        type: Type.STRING
                    },

                    subjects: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.STRING
                        }
                    },

                    reason: {
                        type: Type.STRING
                    }
                },

                required: [
                    "isSyllabus",
                    "confidence",
                    "course",
                    "semester",
                    "subjects",
                    "reason"
                ]
            }
        }
    );


    console.log("\nGemini's answer:\n");
    console.log(response.text);
}


testPDF();
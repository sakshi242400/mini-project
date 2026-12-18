require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");
const { GoogleGenAI, Type } = require("@google/genai");



const app = express();

app.use(cors());
app.use(express.json());


const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function generateGeminiResponse(request) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await ai.models.generateContent(request);
        } catch (error) {
            const status = Number(
                error.status || error.code || error.response?.status
            );

            if (status !== 503 || attempt === maxAttempts) {
                throw error;
            }

            const delay = 2000 * Math.pow(2, attempt - 1);

            console.log(
                `Gemini is busy. Retrying in ${delay / 1000} seconds...`
            );

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

let analysisInProgress = false;



const upload = multer({
    storage: multer.memoryStorage()
});


app.get("/", (req, res) => {

    res.send("CareerBridge Backend is running!");

});

app.post(
    "/upload-syllabus",
    upload.single("syllabus"),

    async (req, res) => {

     

        if (analysisInProgress) {

            return res.status(429).json({

                message:
                    "An analysis is already running. Please wait for it to finish."

            });

        }

        try {

            if (!req.file) {

                return res.status(400).json({

                    message:
                        "No syllabus file uploaded."

                });

            }


            const career = req.body.career;

            if (!career) {

                return res.status(400).json({

                    message:
                        "Please select a career."

                });

            }

            console.log("----------------------------------");

            console.log(
                "PDF received:",
                req.file.originalname
            );

            console.log(
                "Selected career:",
                career
            );

            console.log(
                "Reading PDF..."
            );

            const parser = new PDFParse({
                data: req.file.buffer
            });

            const pdfData =
                await parser.getText();

            const syllabusText =
                pdfData.text;

            await parser.destroy();

            console.log(
                "Syllabus text extracted!"
            );

            console.log(
                "Text length:",
                syllabusText.length
            );

            if (
                !syllabusText ||
                syllabusText.trim().length < 100
            ) {

                return res.status(400).json({

                    message:
                        "Could not read enough text from this PDF."

                });

            }

            const limitedText =
                syllabusText.substring(
                    0,
                    30000
                );

            analysisInProgress = true;

            console.log("----------------------------------");

            console.log(
                "Sending ONE request to Gemini..."
            );

            console.log(
                "Please wait..."
            );

            const response =
                await generateGeminiResponse({

                    model: "gemini-3.8-flash",

                    contents: [

                        {

                            text: `

You are the AI analysis engine for CareerBridge.

The student's selected career is:

${career}


Your task is to analyze the uploaded document.


STEP 1: CHECK WHETHER THIS IS A REAL SYLLABUS

First determine whether the uploaded document is a genuine college or university academic syllabus.

A genuine syllabus may contain:

- Course or program name
- Semester
- Academic year
- Subjects
- Units
- Modules
- Topics
- Course codes
- Credits
- Learning objectives
- Curriculum information
- Examination information


IMPORTANT:

A resume is NOT a syllabus.

A bank statement is NOT a syllabus.

A job description is NOT a syllabus.

A random educational article is NOT a syllabus.

Do not classify a document as a syllabus only because it contains educational words.


STEP 2: CAREER COMPARISON

If the document IS a valid syllabus:

Compare it with industry requirements for:

${career}


Identify:

1. Skills already covered.

2. Skills that are partially covered.

3. Skills that need improvement.

4. Important industry skills that are missing.

5. Important industry skills expected for the selected career.

6. Career readiness score from 0 to 100.

7. Learning roadmap for missing and weak skills.

8. Course name.

9. Semester.


STEP 3: READINESS SCORE

Give a realistic score from 0 to 100.

Do not artificially give a high score.

If the syllabus has many relevant skills,
the score should be higher.

If the syllabus has many missing skills,
the score should be lower.

If the document is unrelated to the career,
the score should be low.


DOCUMENT:

${limitedText}

                            `

                        }

                    ],

                    config: {

                        responseMimeType:
                            "application/json",

                        responseSchema: {

                            type: Type.OBJECT,

                            properties: {

                                isSyllabus: {

                                    type:
                                        Type.BOOLEAN

                                },

                                confidence: {

                                    type:
                                        Type.NUMBER

                                },

                                course: {

                                    type:
                                        Type.STRING

                                },

                                semester: {

                                    type:
                                        Type.STRING

                                },

                                readinessScore: {

                                    type:
                                        Type.NUMBER

                                },

                                coveredSkills: {

                                    type:
                                        Type.ARRAY,

                                    items: {

                                        type:
                                            Type.STRING

                                    }

                                },

                                improvementSkills: {

                                    type:
                                        Type.ARRAY,

                                    items: {

                                        type:
                                            Type.STRING

                                    }

                                },

                                missingSkills: {

                                    type:
                                        Type.ARRAY,

                                    items: {

                                        type:
                                            Type.STRING

                                    }

                                },

                                industrySkills: {

                                    type:
                                        Type.ARRAY,

                                    items: {

                                        type:
                                            Type.STRING

                                    }

                                },

                                recommendations: {

                                    type:
                                        Type.ARRAY,

                                    items: {

                                        type:
                                            Type.STRING

                                    }

                                },

                                reason: {

                                    type:
                                        Type.STRING

                                }

                            },

                            required: [

                                "isSyllabus",

                                "confidence",

                                "course",

                                "semester",

                                "readinessScore",

                                "coveredSkills",

                                "improvementSkills",

                                "missingSkills",

                                "industrySkills",

                                "recommendations",

                                "reason"

                            ]

                        }

                    }

                });

            // ======================================
            // CONVERT RESPONSE TO JSON
            // ======================================

            console.log(
                "Gemini response received!"
            );

            const result =
                JSON.parse(response.text);

            console.log(
                "Gemini analysis completed!"
            );

            console.log(result);

            // ======================================
            // INVALID DOCUMENT
            // ======================================

            if (result.isSyllabus === false) {

                return res.status(400).json({

                    message:
                        "This does not appear to be a valid college syllabus.",

                    validation:
                        result

                });

            }
            
            return res.json({

                message:
                    "Syllabus analyzed successfully!",

                analysis:
                    result,

                text:
                    syllabusText

            });

        }

        catch (error) {

            console.error(
                "GEMINI / PDF ERROR:"
            );

            console.error(error);

            const status =
                error.status ||
                error.code ||
                500;

            if (status === 429) {

                return res.status(429).json({

                    message:
                        "Gemini API rate limit reached. Please wait before trying again.",

                    error:
                        error.message

                });

            }


            if (status === 503) {

                return res.status(503).json({

                    message:
                        "Gemini is temporarily unavailable. Please wait and try again.",

                    error:
                        error.message

                });

            }


            return res.status(500).json({

                message:
                    "Something went wrong while analyzing the PDF.",

                error:
                    error.message

            });

        }

        finally {

       

            analysisInProgress = false;

            console.log(
                "Analysis slot is free again."
            );

            console.log("----------------------------------");

        }

    }
);



app.listen(
    5000,
    () => {

        console.log(
            "CareerBridge Backend running on http://localhost:5000"
        );

    }
);
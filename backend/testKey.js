require("dotenv").config();

if (process.env.GEMINI_API_KEY) {
    console.log("Gemini API key is connected successfully!");
} else {
    console.log("Gemini API key was not found.");
}
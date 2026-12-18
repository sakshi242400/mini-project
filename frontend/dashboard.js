
"use strict";

// Get elements from dashboard.html
const fileInput = document.getElementById("syllabusFile");
const careerButton = document.getElementById("career");
const careerDropdown = document.getElementById("careerDropdown");
const analysisButton = document.getElementById("analysisBtn");
const analysisMessage = document.getElementById("analysisMessage");
const uploadButton = document.querySelector(
    'button[onclick="uploadSyllabus()"]'
);

// Restore previously selected career
let selectedCareer = localStorage.getItem("career") || "";

if (selectedCareer) {
    careerDropdown.value = selectedCareer;
    careerButton.textContent = selectedCareer;
}

// Show messages on the dashboard
function showMessage(message, type = "info") {
    if (!analysisMessage) return;

    analysisMessage.textContent = message;

    if (type === "error") {
        analysisMessage.style.color = "#dc2626";
    } else if (type === "success") {
        analysisMessage.style.color = "#16a34a";
    } else {
        analysisMessage.style.color = "#4f46e5";
    }
}

// Open and close the career dropdown
careerButton.addEventListener("click", function () {
    const isHidden =
        window.getComputedStyle(careerDropdown).display === "none";

    careerDropdown.style.display = isHidden ? "block" : "none";
});

// Save the selected career
careerDropdown.addEventListener("change", function () {
    selectedCareer = careerDropdown.value;

    careerButton.textContent = selectedCareer || "Select Career";

    if (selectedCareer) {
        localStorage.setItem("career", selectedCareer);
        localStorage.removeItem("analysisResult");

        showMessage(
            "Career selected: " + selectedCareer +
            ". Upload your syllabus to analyze it."
        );
    } else {
        localStorage.removeItem("career");
        localStorage.removeItem("analysisResult");
        showMessage("Please select a career.", "error");
    }
});

// Upload PDF and get AI analysis from the backend
async function uploadSyllabus() {
    const file = fileInput.files[0];
    selectedCareer = careerDropdown.value;

    if (!file) {
        showMessage("Please select your syllabus PDF first.", "error");
        return;
    }

    if (!selectedCareer) {
        showMessage("Please select your target career first.", "error");
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        showMessage("Please upload a PDF file.", "error");
        return;
    }

    if (uploadButton && uploadButton.disabled) return;

    const formData = new FormData();
    formData.append("syllabus", file);
    formData.append("career", selectedCareer);

    if (uploadButton) {
        uploadButton.disabled = true;
        uploadButton.textContent = "Analyzing...";
    }

    localStorage.removeItem("analysisResult");
    showMessage("Uploading and analyzing your syllabus. Please wait...");

    try {
        const response = await fetch(
            "http://localhost:5000/upload-syllabus",
            {
                method: "POST",
                body: formData
            }
        );

        const responseText = await response.text();
        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                "The backend returned an invalid response. Check the backend terminal."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.message ||
                data.error ||
                "Analysis failed. HTTP status: " + response.status
            );
        }

        if (!data.analysis || typeof data.analysis !== "object") {
            throw new Error(
                "The backend did not return an analysis object."
            );
        }

        const result = data.analysis;

        // Reject a document that the AI says is not a syllabus
        if (result.isSyllabus === false) {
            throw new Error(
                result.reason || "This PDF does not appear to be a valid syllabus."
            );
        }

        // Validate readiness score
        const score = Number(result.readinessScore);

        if (
            result.readinessScore === undefined ||
            result.readinessScore === null ||
            result.readinessScore === "" ||
            !Number.isFinite(score) ||
            score < 0 ||
            score > 100
        ) {
            throw new Error(
                "A valid readiness score was not returned. Please check your backend response."
            );
        }

        // Save the AI analysis for analysis.html
        localStorage.setItem(
            "analysisResult",
            JSON.stringify(result)
        );

        localStorage.setItem("career", selectedCareer);
        localStorage.setItem("syllabusFileName", file.name);

        console.log("AI analysis saved:", result);

        showMessage(
            "Analysis completed successfully! Now click View Analysis.",
            "success"
        );

    } catch (error) {
        console.error("Syllabus upload error:", error);

        showMessage(
            error.message ||
            "Could not connect to the backend. Make sure node server.js is running.",
            "error"
        );
    } finally {
        if (uploadButton) {
            uploadButton.disabled = false;
            uploadButton.textContent = "Upload Syllabus";
        }
    }
}

// Make the function available to the HTML onclick attribute
window.uploadSyllabus = uploadSyllabus;

// View Analysis button
analysisButton.addEventListener("click", function () {
    const career = careerDropdown.value;

    if (!career) {
        showMessage("Please select a career first.", "error");
        return;
    }

    const savedAnalysis = localStorage.getItem("analysisResult");
    const savedCareer = localStorage.getItem("career");

    if (!savedAnalysis) {
        showMessage(
            "Please upload and analyze your syllabus before viewing the analysis.",
            "error"
        );
        return;
    }

    if (savedCareer !== career) {
        showMessage(
            "Your saved analysis is for a different career. Upload your syllabus again.",
            "error"
        );
        return;
    }

    try {
        const result = JSON.parse(savedAnalysis);
        const score = Number(result.readinessScore);

        if (
            !result ||
            !Number.isFinite(score) ||
            score < 0 ||
            score > 100
        ) {
            showMessage(
                "The saved analysis has no valid readiness score. Please upload your syllabus again.",
                "error"
            );
            return;
        }

        // Open the analysis page in the same tab
        window.location.assign("./analysis.html");

    } catch (error) {
        console.error("Could not open analysis:", error);

        showMessage(
            "Your saved analysis is invalid. Please upload your syllabus again.",
            "error"
        );
    }
});

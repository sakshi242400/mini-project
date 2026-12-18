function togglePassword() {
    
    let password = document.getElementById("password");

    if (password.type === "password") {
        password.type = "text";
    } else {
        password.type = "password";
    }
}

function demoLogin() {
    document.getElementById("email").value = "demo@careerbridge.com";
    document.getElementById("password").value = "123456";
}

document.getElementById("loginForm").addEventListener("submit", function(event) {
    event.preventDefault();

    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;
    let message = document.getElementById("message");

    if (email === "" || password === "") {
        message.innerHTML = "Please fill all fields";
        message.className = "message error";
        return;
    }

    message.innerHTML = "Login Successful!";
    message.className = "message success";

setTimeout(function() {
    window.location.href = "dashboard.html";
}, 1000);
});

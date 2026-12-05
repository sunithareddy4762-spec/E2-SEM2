
import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    message.textContent = "Logging in...";
    loginBtn.disabled = true;

    try {
        await signInWithEmailAndPassword(auth, email, password);

        message.style.color = "green";
        message.textContent = "Login successful!";

        // Temporary destination until dashboard is created
        window.location.href = "dashboard.html";

    } catch (error) {
        message.style.color = "red";
        message.textContent = "Login failed. Check your email and password.";
        loginBtn.disabled = false;
    }
});

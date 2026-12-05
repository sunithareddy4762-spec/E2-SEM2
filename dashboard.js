
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    query,
    orderBy,
    serverTimestamp,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const uploadForm = document.getElementById("uploadForm");
const uploadMessage = document.getElementById("uploadMessage");
const materialsList = document.getElementById("materialsList");
const logoutBtn = document.getElementById("logoutBtn");

let currentUser = null;

// ADMIN LOGIN CHECK
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        loadMaterials();
    } else {
        window.location.href = "admin.html";
    }
});

// UPLOAD MATERIAL
uploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentUser) {
        uploadMessage.textContent = "Please login first.";
        return;
    }

    const subject = document.getElementById("subject").value;
    const unit = Number(document.getElementById("unit").value);
    const category = document.getElementById("category").value;
    const title = document.getElementById("title").value.trim();
    const content = document.getElementById("content").value.trim();

    if (category === "pdf" && !isValidUrl(content)) {
        uploadMessage.textContent = "Please enter a valid PDF link.";
        return;
    }

    uploadMessage.style.color = "#16a36a";
    uploadMessage.textContent = "Saving material...";

    try {
        await addDoc(collection(db, "materials"), {
            subject,
            unit,
            category,
            title,
            content,
            createdAt: serverTimestamp()
        });

        uploadMessage.textContent = "Material uploaded successfully!";
        uploadForm.reset();

        loadMaterials();

    } catch (error) {
        console.error(error);
        uploadMessage.style.color = "red";
        uploadMessage.textContent = "Upload failed. Check Firestore rules.";
    }
});

// CHECK URL
function isValidUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

// LOAD MATERIALS
async function loadMaterials() {
    materialsList.textContent = "Loading materials...";

    try {
        const q = query(
            collection(db, "materials"),
            orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(q);

        materialsList.replaceChildren();

        if (snapshot.empty) {
            materialsList.textContent = "No materials uploaded yet.";
            return;
        }

        snapshot.forEach((item) => {
            const data = item.data();

            const card = document.createElement("div");
            card.style.cssText = `
                padding:18px;
                margin-bottom:15px;
                border:1px solid #eee8f7;
                border-radius:15px;
                background:#fcfbff;
            `;

            const heading = document.createElement("h3");
            heading.textContent = data.title || "Untitled";
            heading.style.color = "#7955e8";

            const details = document.createElement("p");
            details.textContent =
                `${data.subject} | Unit ${data.unit} | ${data.category}`;
            details.style.cssText =
                "font-size:13px;color:#89829f;margin:8px 0;";

            const content = document.createElement("p");
            content.textContent =
                data.category === "pdf" ? "PDF link saved" : data.content;
            content.style.cssText =
                "font-size:13px;color:#51496d;";

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.style.cssText = `
                margin-top:12px;
                padding:9px 18px;
                border:0;
                border-radius:9px;
                background:#ffe5ed;
                color:#d94870;
                cursor:pointer;
            `;

            deleteBtn.addEventListener("click", async () => {
                if (!confirm("Delete this material?")) return;

                try {
                    await deleteDoc(doc(db, "materials", item.id));
                    loadMaterials();
                } catch (error) {
                    console.error(error);
                    alert("Could not delete material.");
                }
            });

            card.append(heading, details, content, deleteBtn);
            materialsList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        materialsList.textContent =
            "Unable to load materials. Check Firestore rules.";
    }
}

// LOGOUT
logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "admin.html";
});

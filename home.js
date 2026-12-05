
import { db } from "./firebase.js";

import {
    collection,
    getDocs,
    query,
    orderBy,
    limit
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const latestUploads = document.getElementById("latestUploads");

async function loadLatestUploads() {

    latestUploads.textContent = "Loading materials...";

    try {

        const materialsQuery = query(
            collection(db, "materials"),
            orderBy("createdAt", "desc"),
            limit(6)
        );

        const snapshot = await getDocs(materialsQuery);

        latestUploads.replaceChildren();

        if (snapshot.empty) {
            latestUploads.textContent = "No materials uploaded yet.";
            return;
        }

        snapshot.forEach((item) => {

            const material = item.data();

            const card = document.createElement("div");
            card.className = "upload-card";

            const icon = document.createElement("div");
            icon.className = "upload-icon";

            const iconElement = document.createElement("i");

            if (material.category === "pdf") {
                iconElement.className = "fa-solid fa-file-pdf";
            } else if (material.category === "notes") {
                iconElement.className = "fa-solid fa-book";
            } else {
                iconElement.className = "fa-solid fa-file-lines";
            }

            icon.appendChild(iconElement);

            const title = document.createElement("h3");
            title.textContent = material.title || "Untitled";

            const details = document.createElement("p");
            details.textContent =
                `${material.subject} | Unit ${material.unit} | ${material.category}`;

            const content = document.createElement("p");

            if (material.category === "pdf") {

                content.textContent = "PDF Study Material";

                const link = document.createElement("a");
                link.textContent = "Open PDF";

                try {
                    const url = new URL(material.content);

                    if (!["https:", "http:"].includes(url.protocol)) {
                        throw new Error("Invalid link");
                    }

                    link.href = url.href;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    card.append(icon, title, details, content, link);

                } catch {
                    content.textContent = "Invalid PDF link";
                    card.append(icon, title, details, content);
                }

            } else {

                content.textContent = material.content || "";

                card.append(icon, title, details, content);
            }

            latestUploads.appendChild(card);

        });

    } catch (error) {

        console.error("Firebase error:", error);

        latestUploads.textContent =
            "Unable to load materials. Please check Firebase settings.";
    }
}

loadLatestUploads();


// E2 - SEM2 SUBJECT PAGE

import { db } from "./firebase.js";

import {
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const subject = (params.get("name") || "CD").toUpperCase();


// SUBJECT DESCRIPTIONS
const descriptions = {
    "CD": "Compiler Design",
    "WT": "Web Technologies",
    "DSP": "Data Science With Python",
    "IOR": "Introduction to Operations Research",
    "COA": "Computer Organization and Architecture",

    "WT LAB": "Web Technologies Laboratory",
    "DSP LAB": "Data Science With Python Laboratory",
    "COA LAB": "Computer Organization and Architecture Laboratory"
};


// LAB CONFIGURATION
const labSettings = {
    "COA LAB": {
        count: 11,
        label: "Lab"
    },

    "DSP LAB": {
        count: 4,
        label: "Experiment"
    },

    "WT LAB": {
        count: 9,
        label: "Lab"
    }
};


// HTML ELEMENTS
const subjectTitle = document.getElementById("subjectTitle");
const subjectDescription = document.getElementById("subjectDescription");

const unitsGrid = document.getElementById("unitsGrid");
const unitContent = document.getElementById("unitContent");
const unitTitle = document.getElementById("unitTitle");
const materialsList = document.getElementById("materialsList");


// CHECK SUBJECT
const fullName = descriptions[subject];
const isLab = Object.prototype.hasOwnProperty.call(
    labSettings,
    subject
);


if (!fullName) {

    subjectTitle.textContent = "Subject Not Found";
    subjectDescription.textContent =
        "Please return to the homepage.";

} else {

    subjectTitle.textContent = subject + " - " + fullName;

    subjectDescription.textContent = isLab
        ? "Explore practical experiments and lab materials for " + subject + "."
        : "Explore 6 units, notes and study materials for " + subject + ".";

    document.title = subject + " | E2 - SEM2";
}


// NUMBER OF CARDS
const totalCards = isLab
    ? labSettings[subject].count
    : 6;


// CARD LABEL
const cardLabel = isLab
    ? labSettings[subject].label
    : "Unit";


// CREATE CARDS
if (fullName) {

    for (let i = 1; i <= totalCards; i++) {

        const card = document.createElement("div");

        card.className = "unit-card";

        card.innerHTML = `
            <i class="fa-solid ${isLab ? "fa-flask" : "fa-book-open"}"></i>

            <h3>${cardLabel} ${i}</h3>

            <p>Explore ${cardLabel} ${i} Materials</p>
        `;


        // CARD CLICK
        card.addEventListener("click", async function () {

            document.querySelectorAll(".unit-card").forEach(item => {
                item.classList.remove("selected");
            });

            card.classList.add("selected");

            unitContent.hidden = false;

            unitTitle.textContent = subject + " - " + cardLabel + " " + i;

            materialsList.textContent = "Loading materials...";

            unitContent.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });


            try {

                const materialsQuery = query(
                    collection(db, "materials"),
                    where("subject", "==", subject),
                    where("unit", "==", i)
                );

                const snapshot = await getDocs(materialsQuery);

                materialsList.replaceChildren();


                if (snapshot.empty) {

                    materialsList.textContent =
                        "No materials uploaded for this " +
                        cardLabel.toLowerCase() + " yet.";

                    return;
                }


                // DISPLAY MATERIALS
                snapshot.forEach(documentSnapshot => {

                    const data = documentSnapshot.data();

                    const item = document.createElement("div");

                    item.className = "material-item";


                    const details = document.createElement("div");

                    const heading = document.createElement("h3");

                    heading.textContent = data.title || "Untitled";


                    const category = document.createElement("p");

                    category.textContent =
                        data.category === "pdf" ? "PDF Material" :
                        data.category === "notes" ? "Notes" :
                        data.category === "topics" ? "Topic" :
                        "Study Material";


                    details.append(heading, category);

                    item.appendChild(details);


                    // PDF MATERIAL
                    if (data.category === "pdf") {

                        const link = document.createElement("a");

                        try {

                            const url = new URL(data.content);

                            if (
                                url.protocol === "https:" ||
                                url.protocol === "http:"
                            ) {

                                link.href = url.href;
                                link.target = "_blank";
                                link.rel = "noopener noreferrer";
                                link.textContent = "Open PDF";

                                item.appendChild(link);

                            } else {

                                item.append("Invalid PDF link");

                            }

                        } catch {

                            item.append("Invalid PDF link");

                        }

                    } else {

                        // NOTES / TOPICS / CONTENT

                        const content = document.createElement("p");

                        content.textContent = data.content || "";

                        item.appendChild(content);

                    }


                    materialsList.appendChild(item);

                });


            } catch (error) {

                console.error("Materials loading error:", error);

                materialsList.textContent =
                    "Unable to load materials. Please check Firebase connection.";

            }

        });


        unitsGrid.appendChild(card);

    }

}

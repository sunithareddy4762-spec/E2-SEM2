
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


// CLOUDINARY CONFIGURATION

const CLOUD_NAME = "xgexx5xh";
const UPLOAD_PRESET = "e2sem2_upload";


// HTML ELEMENTS

const uploadForm = document.getElementById("uploadForm");
const uploadMessage = document.getElementById("uploadMessage");
const materialsList = document.getElementById("materialsList");
const logoutBtn = document.getElementById("logoutBtn");

const subjectSelect = document.getElementById("subject");
const unitSelect = document.getElementById("unit");

const categorySelect = document.getElementById("category");

const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");

const materialFile = document.getElementById("materialFile");
const fileMessage = document.getElementById("fileMessage");

const pdfLink = document.getElementById("pdfLink");

const textSection = document.getElementById("textSection");
const fileSection = document.getElementById("fileSection");
const pdfLinkSection = document.getElementById("pdfLinkSection");

const saveBtn = document.getElementById("saveBtn");


let currentUser = null;


// SUBJECT CONFIGURATION

const subjectConfig = {

    "CD": { type: "unit", count: 6 },
    "WT": { type: "unit", count: 6 },
    "DSP": { type: "unit", count: 6 },
    "IOR": { type: "unit", count: 6 },
    "COA": { type: "unit", count: 6 },

    "WT LAB": { type: "lab", count: 9 },
    "DSP LAB": { type: "experiment", count: 4 },
    "COA LAB": { type: "lab", count: 11 }

};


// INITIAL FORM DISPLAY

fileSection.hidden = true;
pdfLinkSection.hidden = true;


// DYNAMIC UNIT / LAB DROPDOWN

function updateUnitDropdown() {

    const subject = subjectSelect.value;

    const config = subjectConfig[subject];

    unitSelect.replaceChildren();

    const firstOption = document.createElement("option");

    firstOption.value = "";
    firstOption.textContent = config
        ? config.type === "unit"
            ? "Select Unit"
            : config.type === "experiment"
                ? "Select Experiment"
                : "Select Lab"
        : "Select Unit / Lab / Experiment";

    unitSelect.appendChild(firstOption);

    if (!config) return;

    for (let i = 1; i <= config.count; i++) {

        const option = document.createElement("option");

        option.value = i;

        if (config.type === "unit") {
            option.textContent = `Unit ${i}`;
        } else if (config.type === "experiment") {
            option.textContent = `Experiment ${i}`;
        } else {
            option.textContent = `Lab ${i}`;
        }

        unitSelect.appendChild(option);
    }
}

subjectSelect.addEventListener("change", updateUnitDropdown);


// CATEGORY DISPLAY

function updateCategoryFields() {

    const category = categorySelect.value;

    textSection.hidden = false;
    fileSection.hidden = false;
    pdfLinkSection.hidden = false;

    materialFile.value = "";
    pdfLink.value = "";

    fileMessage.textContent =
        "Select Images or PDF files from your computer.";

    contentInput.required = false;
    materialFile.required = false;

    if (category === "topics" || category === "notes") {

        textSection.hidden = false;
        fileSection.hidden = true;
        pdfLinkSection.hidden = true;

        contentInput.required = true;

    }

    else if (category === "image") {

        textSection.hidden = true;
        fileSection.hidden = false;
        pdfLinkSection.hidden = true;

        materialFile.accept = "image/*";
        materialFile.required = true;

    }

    else if (category === "pdf") {

        textSection.hidden = true;
        fileSection.hidden = false;
        pdfLinkSection.hidden = false;

        materialFile.accept = ".pdf,application/pdf";
    }
}

categorySelect.addEventListener("change", updateCategoryFields);


// FILE NAME DISPLAY

materialFile.addEventListener("change", () => {

    const file = materialFile.files[0];

    if (file) {
        fileMessage.textContent = "Selected: " + file.name;
    } else {
        fileMessage.textContent = "No file selected.";
    }
});


// ADMIN LOGIN CHECK

onAuthStateChanged(auth, async (user) => {

    if (user) {

        currentUser = user;

        loadMaterials();

    } else {

        window.location.href = "admin.html";
    }
});


// VALIDATE URL

function isValidUrl(value) {

    try {

        const url = new URL(value);

        return (
            url.protocol === "https:" ||
            url.protocol === "http:"
        );

    } catch {

        return false;
    }
}


// CLOUDINARY FILE UPLOAD

async function uploadToCloudinary(file) {

    const formData = new FormData();

    formData.append("file", file);

    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
        {
            method: "POST",
            body: formData
        }
    );

    const result = await response.json();

    if (!response.ok) {

        console.error("Cloudinary error:", result);

        throw new Error(
            result.error?.message || "File upload failed."
        );
    }

    return result;
}


// UPLOAD MATERIAL

uploadForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    if (!currentUser) {

        uploadMessage.textContent = "Please login first.";

        return;
    }

    const subject = subjectSelect.value;

    const unit = Number(unitSelect.value);

    const category = categorySelect.value;

    const title = titleInput.value.trim();

    const content = contentInput.value.trim();

    const file = materialFile.files[0];

    const existingPdfLink = pdfLink.value.trim();

    const config = subjectConfig[subject];


    // VALIDATION

    if (!config || !unit || unit > config.count) {

        uploadMessage.style.color = "red";

        uploadMessage.textContent =
            "Please select a valid Unit / Lab / Experiment.";

        return;
    }

    if (!title) {

        uploadMessage.style.color = "red";

        uploadMessage.textContent =
            "Please enter material title.";

        return;
    }

    if (!category) {

        uploadMessage.style.color = "red";

        uploadMessage.textContent =
            "Please select material type.";

        return;
    }

    if (
        (category === "topics" || category === "notes") &&
        !content
    ) {

        uploadMessage.style.color = "red";

        uploadMessage.textContent =
            "Please enter content.";

        return;
    }

    if (category === "image") {

        if (!file || !file.type.startsWith("image/")) {

            uploadMessage.style.color = "red";

            uploadMessage.textContent =
                "Please select a valid image.";

            return;
        }
    }

    if (category === "pdf") {

        if (!file && !existingPdfLink) {

            uploadMessage.style.color = "red";

            uploadMessage.textContent =
                "Please select a PDF or enter a PDF link.";

            return;
        }

        if (file && file.type !== "application/pdf") {

            uploadMessage.style.color = "red";

            uploadMessage.textContent =
                "Please select a valid PDF file.";

            return;
        }

        if (!file && !isValidUrl(existingPdfLink)) {

            uploadMessage.style.color = "red";

            uploadMessage.textContent =
                "Please enter a valid PDF URL.";

            return;
        }
    }


    saveBtn.disabled = true;

    saveBtn.textContent = "Please wait...";

    try {

        let fileUrl = "";
        let publicId = "";
        let resourceType = "";
        let fileFormat = "";
        let fileName = "";


        // UPLOAD IMAGE / PDF

        if (file) {

            uploadMessage.style.color = "#7955e8";

            uploadMessage.textContent =
                "Uploading file to Cloudinary...";

            const result = await uploadToCloudinary(file);

            fileUrl = result.secure_url;

            publicId = result.public_id;

            resourceType = result.resource_type;

            fileFormat = result.format;

            fileName = file.name;
        }


        // PDF LINK

        if (category === "pdf" && !file) {

            fileUrl = existingPdfLink;
        }


        // SAVE TO FIRESTORE

        uploadMessage.textContent =
            "Saving material to database...";

        await addDoc(collection(db, "materials"), {

            subject: subject,

            unit: unit,

            category: category,

            title: title,

            content: category === "topics" ||
                     category === "notes"
                ? content
                : fileUrl,

            fileUrl: fileUrl,

            publicId: publicId,

            resourceType: resourceType,

            fileFormat: fileFormat,

            fileName: fileName,

            createdAt: serverTimestamp()

        });


        uploadMessage.style.color = "#16a36a";

        uploadMessage.textContent =
            "Material uploaded successfully!";


        uploadForm.reset();

        updateUnitDropdown();

        updateCategoryFields();

        loadMaterials();


    } catch (error) {

        console.error(error);

        uploadMessage.style.color = "red";

        uploadMessage.textContent =
            error.message || "Upload failed. Please try again.";

    } finally {

        saveBtn.disabled = false;

        saveBtn.textContent = "Save Material";
    }

});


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

            materialsList.textContent =
                "No materials uploaded yet.";

            return;
        }


        snapshot.forEach((item) => {

            const data = item.data();

            const config = subjectConfig[data.subject];

            let sectionLabel = "";

            if (config?.type === "unit") {

                sectionLabel = `Unit ${data.unit}`;

            } else if (config?.type === "experiment") {

                sectionLabel = `Experiment ${data.unit}`;

            } else {

                sectionLabel = `Lab ${data.unit}`;
            }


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
                `${data.subject} | ${sectionLabel} | ${data.category}`;

            details.style.cssText =
                "font-size:13px;color:#89829f;margin:8px 0;";


            card.append(heading, details);


            // IMAGE PREVIEW

            if (
                data.category === "image" &&
                data.fileUrl
            ) {

                const image = document.createElement("img");

                image.src = data.fileUrl;

                image.alt = data.title;

                image.className = "material-preview";

                image.loading = "lazy";

                card.appendChild(image);
            }


            // PDF LINK

            if (
                data.category === "pdf" &&
                data.fileUrl
            ) {

                const link = document.createElement("a");

                link.href = data.fileUrl;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                link.textContent = "Open PDF";

                link.className = "material-link";

                card.appendChild(link);
            }


            // TEXT CONTENT

            if (
                data.category === "topics" ||
                data.category === "notes"
            ) {

                const content = document.createElement("p");

                content.textContent = data.content || "";

                content.style.cssText =
                    "font-size:13px;color:#51496d;white-space:pre-wrap;";

                card.appendChild(content);
            }


            // DELETE BUTTON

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

                    await deleteDoc(
                        doc(db, "materials", item.id)
                    );

                    loadMaterials();

                } catch (error) {

                    console.error(error);

                    alert("Could not delete material.");
                }
            });


            card.appendChild(deleteBtn);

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

    try {

        await signOut(auth);

        window.location.href = "admin.html";

    } catch (error) {

        console.error(error);

        alert("Logout failed.");
    }
});

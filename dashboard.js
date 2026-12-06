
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


// FILE SIZE LIMIT: 10 MB

const MAX_FILE_SIZE = 10 * 1024 * 1024;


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

const filePreview = document.getElementById("filePreview");
const imagePreview = document.getElementById("imagePreview");
const pdfPreview = document.getElementById("pdfPreview");
const previewFileName = document.getElementById("previewFileName");

let currentUser = null;
let previewUrl = null;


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


// HELPER: SHOW MESSAGE

function showMessage(message, color = "#7955e8") {

    uploadMessage.textContent = message;
    uploadMessage.style.color = color;

}


// CLEAR FILE PREVIEW

function clearFilePreview() {

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }

    if (filePreview) {
        filePreview.style.display = "none";
    }

    if (imagePreview) {
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");
    }

    if (pdfPreview) {
        pdfPreview.style.display = "none";
    }

    if (fileMessage) {
        fileMessage.textContent = "No file selected.";
    }

}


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
    fileSection.hidden = true;
    pdfLinkSection.hidden = true;

    contentInput.required = false;
    materialFile.required = false;

    clearFilePreview();

    materialFile.value = "";
    pdfLink.value = "";

    materialFile.accept = "";

    if (category === "topics" || category === "notes") {

        textSection.hidden = false;

        contentInput.required = true;

    }

    else if (category === "image") {

        textSection.hidden = true;
        fileSection.hidden = false;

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


// FILE SELECTION AND PREVIEW

materialFile.addEventListener("change", () => {

    clearFilePreview();

    const file = materialFile.files[0];

    if (!file) return;

    const category = categorySelect.value;

    if (file.size > MAX_FILE_SIZE) {

        showMessage(
            "File size must be less than 10 MB.",
            "red"
        );

        materialFile.value = "";

        return;
    }

    if (category === "image" && !file.type.startsWith("image/")) {

        showMessage(
            "Please select a valid image.",
            "red"
        );

        materialFile.value = "";

        return;
    }

    if (
        category === "pdf" &&
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {

        showMessage(
            "Please select a valid PDF.",
            "red"
        );

        materialFile.value = "";

        return;
    }

    if (category !== "image" && category !== "pdf") {
        return;
    }

    previewUrl = URL.createObjectURL(file);

    filePreview.style.display = "block";

    previewFileName.textContent = "Selected: " + file.name;

    fileMessage.textContent = "File selected successfully.";

    if (category === "image") {

        imagePreview.src = previewUrl;
        imagePreview.style.display = "block";

    }

    else if (category === "pdf") {

        pdfPreview.style.display = "block";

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

        showMessage("Please login first.", "red");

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

        showMessage(
            "Please select a valid Unit / Lab / Experiment.",
            "red"
        );

        return;

    }

    if (!title) {

        showMessage("Please enter material title.", "red");

        return;

    }

    if (!category) {

        showMessage("Please select material type.", "red");

        return;

    }

    if (
        (category === "topics" || category === "notes") &&
        !content
    ) {

        showMessage("Please enter content.", "red");

        return;

    }

    if (category === "image") {

        if (!file || !file.type.startsWith("image/")) {

            showMessage("Please select a valid image.", "red");

            return;

        }

    }

    if (category === "pdf") {

        if (!file && !existingPdfLink) {

            showMessage(
                "Please select a PDF or enter a PDF link.",
                "red"
            );

            return;

        }

        if (file && file.type !== "application/pdf" &&
            !file.name.toLowerCase().endsWith(".pdf")) {

            showMessage("Please select a valid PDF.", "red");

            return;

        }

        if (!file && !isValidUrl(existingPdfLink)) {

            showMessage("Please enter a valid PDF URL.", "red");

            return;

        }

    }


    if (file && file.size > MAX_FILE_SIZE) {

        showMessage("File size must be less than 10 MB.", "red");

        return;

    }


    saveBtn.disabled = true;
    saveBtn.textContent = "Please wait...";

    try {

        let fileUrl = "";
        let publicId = "";
        let resourceType = "";
        let fileFormat = "";
        let fileName = "";


        // UPLOAD IMAGE / PDF TO CLOUDINARY

        if (file) {

            showMessage(
                "Uploading file to Cloudinary..."
            );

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

        showMessage("Saving material to database...");

        await addDoc(collection(db, "materials"), {

            subject,
            unit,
            category,
            title,

            content:
                category === "topics" || category === "notes"
                    ? content
                    : fileUrl,

            fileUrl,
            publicId,
            resourceType,
            fileFormat,
            fileName,

            createdAt: serverTimestamp()

        });


        showMessage(
            "Material uploaded successfully!",
            "#16a36a"
        );


        uploadForm.reset();

        clearFilePreview();

        updateUnitDropdown();

        updateCategoryFields();

        loadMaterials();


    } catch (error) {

        console.error(error);

        showMessage(
            error.message || "Upload failed. Please try again.",
            "red"
        );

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

                image.alt = data.title || "Uploaded image";

                image.loading = "lazy";

                image.style.cssText = `
                    display:block;
                    width:100%;
                    max-width:300px;
                    max-height:220px;
                    object-fit:contain;
                    border-radius:10px;
                    margin:12px 0;
                `;

                card.appendChild(image);

                const imageLink = document.createElement("a");

                imageLink.href = data.fileUrl;
                imageLink.target = "_blank";
                imageLink.rel = "noopener noreferrer";
                imageLink.textContent = "Open Image";

                card.appendChild(imageLink);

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

                link.style.cssText = `
                    display:inline-block;
                    margin:10px 0;
                    color:#7955e8;
                    font-weight:600;
                `;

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
                display:block;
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

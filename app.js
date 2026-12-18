
// ========================================
// DropLive - app.js
// ========================================

const API_URL = "/api/items";

// DOM Elements
const form = document.getElementById("upload-form");
const fileInput = document.getElementById("file-input");
const imagePreview = document.getElementById("image-preview");
const uploadBox = document.querySelector(".upload-box");
const chooseFileBtn = document.getElementById("choose-file-btn");
const fileName = document.getElementById("file-name");
const uploadBtn = document.getElementById("upload-btn");
const filesContainer = document.getElementById("files-container");
const onlineCount = document.getElementById("online-count");
const sortFiles = document.getElementById("sort-files");
const activityList = document.getElementById("activity-list");

// State
let uploadedItems = [];

// ========================================
// Helpers
// ========================================

function getImageUrl(item) {
    return item.fileUrl || item.imageUrl || item.url || "";
}

function showActivity(message) {
    if (!activityList) return;

    if (
        activityList.children.length === 1 &&
        activityList.textContent.includes("No recent activity")
    ) {
        activityList.innerHTML = "";
    }

    const activity = document.createElement("p");
    activity.textContent = message;

    activityList.prepend(activity);

    while (activityList.children.length > 5) {
        activityList.lastElementChild.remove();
    }
}

function clearPreview() {
    imagePreview.onload = null;
    imagePreview.onerror = null;

    imagePreview.removeAttribute("src");
    imagePreview.classList.remove("visible", "show", "active");
    imagePreview.style.display = "none";

    uploadBox.classList.remove("has-image");

    fileName.textContent = "No file selected";
}

// ========================================
// Image Preview
// ========================================

function showPreview(file) {
    clearPreview();

    if (!file) return false;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("Please select a JPG, PNG, or WEBP image.");
        fileInput.value = "";
        return false;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Image size must not exceed 5MB.");
        fileInput.value = "";
        return false;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        imagePreview.onload = function () {
            imagePreview.classList.add("visible");
            imagePreview.style.display = "block";
            uploadBox.classList.add("has-image");
        };

        imagePreview.onerror = function () {
            clearPreview();
            alert("Could not display this image.");
        };

        imagePreview.src = event.target.result;
    };

    reader.onerror = function () {
        clearPreview();
        alert("Could not read the selected image.");
    };

    reader.readAsDataURL(file);

    fileName.textContent = file.name;

    return true;
}

// ========================================
// Choose File
// ========================================

chooseFileBtn.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];

    if (file) {
        showPreview(file);
    } else {
        clearPreview();
    }
});

// ========================================
// Drag and Drop
// ========================================

uploadBox.addEventListener("dragover", (event) => {
    event.preventDefault();
    uploadBox.classList.add("drag-over");
});

uploadBox.addEventListener("dragleave", () => {
    uploadBox.classList.remove("drag-over");
});

uploadBox.addEventListener("drop", (event) => {
    event.preventDefault();
    uploadBox.classList.remove("drag-over");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);

    fileInput.files = dataTransfer.files;

    showPreview(file);
});

// ========================================
// Upload File
// ========================================

async function uploadFile(event) {
    event.preventDefault();

    const file = fileInput.files[0];

    const title = document.getElementById("title").value.trim();
    const description = document.getElementById("description").value.trim();
    const extraData = document.getElementById("extraData").value.trim();

    if (!file) {
        alert("Please choose an image first.");
        return;
    }

    if (!title || !description || !extraData) {
        alert("Please fill in all file information.");
        return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("extraData", extraData);

    try {
        uploadBtn.disabled = true;
        uploadBtn.textContent = "Uploading...";

        const response = await fetch(`${API_URL}/upload`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        console.log("UPLOAD RESPONSE:", data);

        if (!response.ok) {
            throw new Error(data.message || "Upload failed.");
        }

        if (!data.item || !data.item.fileUrl) {
            console.warn("Upload succeeded but fileUrl is missing:", data);
        }

        alert("Your file was uploaded successfully!");

        form.reset();
        fileInput.value = "";
        clearPreview();

        showActivity(`Uploaded: ${title}`);

        await loadItems();

    } catch (error) {
        console.error("UPLOAD ERROR:", error);
        alert(error.message || "Something went wrong while uploading.");

    } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = "Upload File";
    }
}

form.addEventListener("submit", uploadFile);

// ========================================
// Load Files
// ========================================

async function loadItems() {
    try {
        const response = await fetch(API_URL);

        console.log("API STATUS:", response.status);

        const responseText = await response.text();

        console.log("API RESPONSE:", responseText);

        if (!response.ok) {
            throw new Error(
                `Server Error ${response.status}: ${responseText}`
            );
        }

        const data = JSON.parse(responseText);

        uploadedItems = Array.isArray(data)
            ? data
            : (data.items || []);

        console.log("UPLOADED ITEMS:", uploadedItems);

        renderItems();

    } catch (error) {
        console.error("LOAD ITEMS ERROR:", error);

        filesContainer.innerHTML = "";

        const errorMessage = document.createElement("p");
        errorMessage.className = "error-message";
        errorMessage.textContent = error.message;

        filesContainer.appendChild(errorMessage);
    }
}

// ========================================
// Render Files
// ========================================

function renderItems() {
    filesContainer.innerHTML = "";

    let items = [...uploadedItems];

    if (sortFiles.value === "newest") {
        items.sort((a, b) =>
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
    } else {
        items.sort((a, b) =>
            new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
        );
    }

    if (items.length === 0) {
        filesContainer.innerHTML = `
            <p class="empty-message">
                No files uploaded yet.
            </p>
        `;
        return;
    }

    items.forEach(item => {
        const card = document.createElement("div");
        card.className = "file-card";

        // Image
        const image = document.createElement("img");
        image.className = "file-image";

        const imageUrl = getImageUrl(item);

        console.log("FILE:", item.title);
        console.log("IMAGE URL:", imageUrl);

        if (imageUrl) {
            image.src = imageUrl;
        } else {
            image.alt = "Image URL is missing";
            image.classList.add("image-error");
            console.error("IMAGE URL IS MISSING:", item);
        }

        image.alt = item.title || "Uploaded file";
        image.loading = "lazy";

        image.onerror = function () {
            console.error("IMAGE FAILED TO LOAD:", this.src);

            this.removeAttribute("src");
            this.alt = "Image could not be loaded";
            this.classList.add("image-error");
        };

        // File Information
        const info = document.createElement("div");
        info.className = "file-info";

        const title = document.createElement("h3");
        title.textContent = item.title || "Untitled";

        const description = document.createElement("p");
        description.textContent = item.description || "";

        const extra = document.createElement("p");
        extra.textContent = item.extraData || "";

        // Delete Button
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteItem(item._id);
        });

        info.appendChild(title);
        info.appendChild(description);
        info.appendChild(extra);
        info.appendChild(deleteButton);

        card.appendChild(image);
        card.appendChild(info);

        filesContainer.appendChild(card);
    });
}

// ========================================
// Sort Files
// ========================================

sortFiles.addEventListener("change", renderItems);

// ========================================
// Delete File
// ========================================

async function deleteItem(id) {
    if (!id) return;

    if (!confirm("Are you sure you want to delete this file?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Delete failed.");
        }

        showActivity("A file was deleted.");

        await loadItems();

    } catch (error) {
        console.error("DELETE ERROR:", error);
        alert(error.message || "Could not delete the file.");
    }
}

// ========================================
// Socket.IO
// ========================================

const socket = io();

socket.on("connect", () => {
    console.log("Connected to DropLive:", socket.id);
});

socket.on("disconnect", () => {
    console.log("Disconnected from DropLive.");
});

socket.on("onlineUsers", (count) => {
    onlineCount.textContent = `${count} online`;
});

// Support both event names
socket.on("newUpload", loadItems);
socket.on("item_created", loadItems);

socket.on("itemDeleted", loadItems);
socket.on("item_deleted", loadItems);

socket.on("item_updated", loadItems);

// ========================================
// Initialize
// ========================================

document.addEventListener("DOMContentLoaded", () => {
    clearPreview();
    loadItems();
});

"use strict";

const CONTENT_KEY = "pp_template_demo_content_v1";
const PHOTOS_KEY = "pp_template_demo_photos_v1";
const AUTH_SESSION_KEY = "pp_template_demo_editor_unlocked";
const ADMIN_USER_ID = "prashannajeet";
const ADMIN_PASSWORD_HASH = "e0b8d3b9";
const MAX_IMAGE_SIDE = 1600;
const TARGET_IMAGE_BYTES = 900 * 1024;

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxCaption = document.getElementById("lightbox-caption");
const closeButton = document.getElementById("close-lightbox");

const siteTitle = document.getElementById("site-title");
const siteIntro = document.getElementById("site-intro");
const contactHeading = document.getElementById("contact-heading");
const contactEmail = document.getElementById("contact-email");

const contentForm = document.getElementById("content-form");
const editorTitle = document.getElementById("editor-title");
const editorIntro = document.getElementById("editor-intro");
const editorContactHeading = document.getElementById("editor-contact-heading");
const editorEmail = document.getElementById("editor-email");

const uploadForm = document.getElementById("upload-form");
const photoTitle = document.getElementById("photo-title");
const photoCategory = document.getElementById("photo-category");
const photoFile = document.getElementById("photo-file");
const uploadStatus = document.getElementById("upload-status");
const uploadedList = document.getElementById("uploaded-list");
const resetEditor = document.getElementById("reset-editor");
const loginForm = document.getElementById("login-form");
const adminUser = document.getElementById("admin-user");
const adminPassword = document.getElementById("admin-password");
const loginStatus = document.getElementById("login-status");
const editorTools = document.getElementById("editor-tools");
const logoutEditor = document.getElementById("logout-editor");
const siteEditor = document.getElementById("site-editor");

const categoryLabels = {
  landscape: "Landscape",
  portrait: "Portrait",
  wildlife: "Wildlife",
  architecture: "Architecture",
};

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key}`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not save ${key}`, error);
    return false;
  }
}

function getDefaultContent() {
  return {
    title: siteTitle ? siteTitle.textContent.trim() : "Prashannajeet's Portfolio",
    intro: siteIntro ? siteIntro.textContent.trim() : "",
    contactHeading: contactHeading ? contactHeading.textContent.trim() : "",
    email: contactEmail ? contactEmail.textContent.trim() : "",
  };
}

function getSavedContent() {
  return { ...getDefaultContent(), ...readJson(CONTENT_KEY, {}) };
}

function getSavedPhotos() {
  return readJson(PHOTOS_KEY, []);
}

function renderSiteTitle(value) {
  if (!siteTitle) {
    return;
  }

  const title = value.trim() || "Prashannajeet's Portfolio";
  const portfolioIndex = title.toLowerCase().lastIndexOf("portfolio");

  siteTitle.replaceChildren();

  if (portfolioIndex > 0) {
    const firstLine = title.slice(0, portfolioIndex).trim();
    const secondLine = title.slice(portfolioIndex).trim();
    siteTitle.append(
      document.createTextNode(firstLine),
      document.createElement("br"),
      document.createTextNode(secondLine),
    );
    return;
  }

  siteTitle.textContent = title;
}

function hashPassword(value) {
  let hash = 5381;
  for (const character of value) {
    hash = (hash * 33) ^ character.charCodeAt(0);
  }
  return (hash >>> 0).toString(16);
}

function isEditorUnlocked() {
  try {
    return sessionStorage.getItem(AUTH_SESSION_KEY) === "true";
  } catch (error) {
    return false;
  }
}

function setEditorUnlocked(unlocked) {
  if (editorTools) {
    editorTools.hidden = !unlocked;
  }

  if (loginForm) {
    loginForm.hidden = unlocked;
  }

  try {
    if (unlocked) {
      sessionStorage.setItem(AUTH_SESSION_KEY, "true");
    } else {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch (error) {
    console.warn("Could not update editor session", error);
  }
}

function isAdminRoute() {
  const searchParams = new URLSearchParams(window.location.search);
  return window.location.hash === "#site-editor" || searchParams.get("admin") === "1";
}

function syncEditorVisibility() {
  const showEditor = isAdminRoute();

  if (siteEditor) {
    siteEditor.hidden = !showEditor;
  }

  if (showEditor) {
    setEditorUnlocked(isEditorUnlocked());
  } else {
    setEditorUnlocked(false);
  }
}

function applyContent(content) {
  renderSiteTitle(content.title);

  if (siteIntro) {
    siteIntro.textContent = content.intro;
  }

  if (contactHeading) {
    contactHeading.textContent = content.contactHeading;
  }

  if (contactEmail) {
    contactEmail.textContent = content.email;
    contactEmail.href = `mailto:${content.email}`;
  }

  if (editorTitle) {
    editorTitle.value = content.title;
  }

  if (editorIntro) {
    editorIntro.value = content.intro;
  }

  if (editorContactHeading) {
    editorContactHeading.value = content.contactHeading;
  }

  if (editorEmail) {
    editorEmail.value = content.email;
  }
}

function makeGalleryItem(photo) {
  const figure = document.createElement("figure");
  figure.className = "gallery-item uploaded-item";
  figure.dataset.uploadId = photo.id;

  const image = document.createElement("img");
  image.src = photo.dataUrl;
  image.alt = `${categoryLabels[photo.category] || "Portfolio"} image ${photo.title}`;

  const caption = document.createElement("figcaption");
  caption.textContent = photo.title;

  figure.append(image, caption);
  prepareGalleryItem(figure);
  return figure;
}

function prepareGalleryItem(item) {
  if (item.classList.contains("hero-image")) {
    return;
  }

  item.tabIndex = 0;
  item.setAttribute("role", "button");
  item.setAttribute("aria-label", "Open full image preview");
}

function renderUploadedPhotos() {
  document.querySelectorAll(".uploaded-item").forEach((item) => item.remove());

  const photos = getSavedPhotos();
  photos.forEach((photo) => {
    const collection = document.getElementById(photo.category);
    const grid = collection ? collection.querySelector(".gallery-grid") : null;
    if (grid) {
      grid.appendChild(makeGalleryItem(photo));
    }
  });

  if (!uploadedList) {
    return;
  }

  uploadedList.replaceChildren();

  if (!photos.length) {
    const empty = document.createElement("p");
    empty.className = "uploaded-empty";
    empty.textContent = "No local uploads yet. Add a photo above and it will appear in the selected portfolio section.";
    uploadedList.appendChild(empty);
    return;
  }

  photos.forEach((photo) => {
    const row = document.createElement("div");
    row.className = "uploaded-row";

    const image = document.createElement("img");
    image.src = photo.dataUrl;
    image.alt = photo.title;

    const details = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = photo.title;
    const category = document.createElement("span");
    category.textContent = categoryLabels[photo.category] || photo.category;
    details.append(title, category);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-photo";
    deleteButton.dataset.deleteId = photo.id;
    deleteButton.textContent = "Delete";

    row.append(image, details, deleteButton);
    uploadedList.appendChild(row);
  });
}

function estimateDataUrlBytes(dataUrl) {
  const base64 = dataUrl.split(",")[1] || "";
  return Math.ceil((base64.length * 3) / 4);
}

function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The selected file could not be loaded as an image."));
      image.src = reader.result;
    };
    reader.onerror = () => reject(new Error("The selected file could not be read."));
    reader.readAsDataURL(file);
  });
}

function canvasToDataUrl(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("The image could not be compressed."));
          return;
        }

        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("The compressed image could not be read."));
        reader.readAsDataURL(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

async function compressImage(file) {
  const image = await fileToImage(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, width, height);

  let quality = 0.84;
  let dataUrl = await canvasToDataUrl(canvas, quality);

  while (estimateDataUrlBytes(dataUrl) > TARGET_IMAGE_BYTES && quality > 0.46) {
    quality -= 0.08;
    dataUrl = await canvasToDataUrl(canvas, quality);
  }

  return dataUrl;
}

function openLightbox(item) {
  if (item.classList.contains("hero-image")) {
    return;
  }

  const image = item.querySelector("img");
  const caption = item.querySelector("figcaption");

  if (!image || !lightbox || !lightboxImage || !lightboxCaption || !closeButton) {
    return;
  }

  lightboxImage.src = image.src;
  lightboxImage.alt = image.alt || "";
  lightboxCaption.textContent = caption ? caption.textContent : "";
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
  closeButton.focus();
}

function closeLightbox() {
  if (!lightbox || !lightboxImage) {
    return;
  }

  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
  lightboxImage.src = "";
}

document.querySelectorAll(".gallery-item").forEach(prepareGalleryItem);

applyContent(getSavedContent());
renderUploadedPhotos();
syncEditorVisibility();
window.addEventListener("hashchange", syncEditorVisibility);

if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const userId = adminUser.value.trim();
    const password = adminPassword.value;

    if (userId === ADMIN_USER_ID && hashPassword(password) === ADMIN_PASSWORD_HASH) {
      setEditorUnlocked(true);
      loginForm.reset();
      if (loginStatus) {
        loginStatus.textContent = "";
      }
      return;
    }

    if (loginStatus) {
      loginStatus.textContent = "Incorrect User ID or password.";
    }
  });
}

if (logoutEditor) {
  logoutEditor.addEventListener("click", () => {
    setEditorUnlocked(false);
    if (loginStatus) {
      loginStatus.textContent = "Editor locked.";
    }
  });
}

if (contentForm) {
  contentForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!isEditorUnlocked()) {
      setEditorUnlocked(false);
      return;
    }

    const content = {
      title: editorTitle.value.trim() || "Prashannajeet's Portfolio",
      intro: editorIntro.value.trim(),
      contactHeading: editorContactHeading.value.trim() || "Discuss a photography project",
      email: editorEmail.value.trim() || "hello@prashannajeetportfolio.com",
    };

    writeJson(CONTENT_KEY, content);
    applyContent(content);
  });
}

if (uploadForm) {
  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isEditorUnlocked()) {
      setEditorUnlocked(false);
      return;
    }

    const file = photoFile.files[0];
    if (!file) {
      uploadStatus.textContent = "Please choose an image file.";
      return;
    }

    uploadStatus.textContent = "Compressing and adding photo...";

    try {
      const compressedDataUrl = await compressImage(file);
      const photo = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title: photoTitle.value.trim() || file.name.replace(/\.[^.]+$/, ""),
        category: photoCategory.value,
        dataUrl: compressedDataUrl,
        createdAt: new Date().toISOString(),
      };
      const photos = [...getSavedPhotos(), photo];
      const saved = writeJson(PHOTOS_KEY, photos);

      if (!saved) {
        uploadStatus.textContent = "Browser storage is full. Delete old demo uploads and try again.";
        return;
      }

      uploadForm.reset();
      renderUploadedPhotos();
      uploadStatus.textContent = "Photo added to the portfolio section.";
    } catch (error) {
      console.error(error);
      uploadStatus.textContent = "This image could not be uploaded. Please try another file.";
    }
  });
}

if (uploadedList) {
  uploadedList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-id]");
    if (!button) {
      return;
    }

    if (!isEditorUnlocked()) {
      setEditorUnlocked(false);
      return;
    }

    const photos = getSavedPhotos().filter((photo) => photo.id !== button.dataset.deleteId);
    writeJson(PHOTOS_KEY, photos);
    renderUploadedPhotos();
  });
}

if (resetEditor) {
  resetEditor.addEventListener("click", () => {
    if (!isEditorUnlocked()) {
      setEditorUnlocked(false);
      return;
    }

    localStorage.removeItem(CONTENT_KEY);
    localStorage.removeItem(PHOTOS_KEY);
    applyContent(getDefaultContent());
    renderUploadedPhotos();
    if (uploadStatus) {
      uploadStatus.textContent = "Demo editor reset.";
    }
  });
}

document.addEventListener("click", (event) => {
  const item = event.target.closest(".gallery-item");
  if (item) {
    openLightbox(item);
  }
});

document.addEventListener("keydown", (event) => {
  const item = event.target.closest(".gallery-item");
  if (item && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openLightbox(item);
    return;
  }

  if (event.key === "Escape") {
    closeLightbox();
  }
});

if (closeButton) {
  closeButton.addEventListener("click", closeLightbox);
}

if (lightbox) {
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });
}

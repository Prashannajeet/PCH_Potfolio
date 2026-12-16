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
const photoHasLogo = document.getElementById("photo-has-logo");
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

const categoryDefinitions = JSON.parse(document.getElementById("category-definitions")?.textContent || "{}");
const brandDefinitions = JSON.parse(document.getElementById("brand-definitions")?.textContent || "{}");
const categoryLabels = {
  landscape: "Landscapes",
  portrait: "Portraits",
  wildlife: "Wildlife",
  birds: "Birds",
  architecture: "Architecture",
  tigers: "Tigers",
  animals: "Other Animals",
  art: "Art & Sculpture",
  ...Object.fromEntries(Object.entries(categoryDefinitions.categories || {}).map(([key, info]) => [key, info.label])),
};

function categoryPath(primary) {
  const path = [];
  while (primary && !path.includes(primary)) {
    path.push(primary);
    primary = categoryDefinitions.categories?.[primary]?.parent || null;
  }
  return path;
}

function updateCategoryHelp() {
  const help = document.getElementById("photo-category-help");
  if (help) help.textContent = categoryDefinitions.categories?.[photoCategory?.value]?.description || "Choose the main subject. Portraits are people only; animal close-ups belong under Wildlife.";
}

photoCategory?.addEventListener("change", updateCategoryHelp);
updateCategoryHelp();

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
  const saved = readJson(CONTENT_KEY, {});
  const defaults = getDefaultContent();
  if (brandDefinitions.wordmark && saved.title === "Prashannajeet's Portfolio") saved.title = brandDefinitions.wordmark;
  if (brandDefinitions.email && saved.email === "hello@prashannajeetportfolio.com") saved.email = brandDefinitions.email;
  if (["A cinematic portfolio for wildlife, landscapes, architecture, and expressive portrait studies.", "An eye for the extraordinary. A little patience. Stories found in the places where nature leads."].includes(saved.intro)) saved.intro = defaults.intro;
  return { ...defaults, ...saved };
}

function getSavedPhotos() {
  const photos = readJson(PHOTOS_KEY, []);
  return Array.isArray(photos) ? photos.filter((photo) => photo && categoryLabels[photo.category] && typeof photo.dataUrl === "string" && photo.dataUrl.startsWith("data:image/")) : [];
}

function renderSiteTitle(value) {
  if (!siteTitle) {
    return;
  }

  const title = value.trim() || brandDefinitions.wordmark || "Prashannajeet";
  siteTitle.textContent = title === "Prashannajeet's Portfolio" ? "Prashannajeet" : title;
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
  figure.dataset.categories = categoryPath(photo.category).join(" ");
  figure.dataset.mainCategory = categoryPath(photo.category).at(-1);
  figure.dataset.collection = "uploads";
  figure.dataset.embeddedWatermark = String(Boolean(photo.hasEmbeddedWatermark));

  const image = document.createElement("img");
  image.draggable = false;
  image.src = photo.dataUrl;
  image.alt = `${categoryLabels[photo.category] || "Portfolio"} image ${photo.title}`;

  const caption = document.createElement("figcaption");
  const captionTitle = document.createElement("span");
  captionTitle.className = "photo-title";
  captionTitle.textContent = photo.title;
  const captionCategory = document.createElement("span");
  captionCategory.className = "photo-meta";
  const main = figure.dataset.mainCategory;
  captionCategory.textContent = categoryLabels[main] + (main !== photo.category ? ` / ${categoryLabels[photo.category]}` : "");
  const details = document.createElement("div");
  details.append(captionTitle, captionCategory);
  caption.append(details);

  const frame = document.createElement("span");
  frame.className = "photo-frame";
  if (photo.hasEmbeddedWatermark) frame.className += " photo-frame--embedded";
  frame.append(image);
  figure.append(frame, caption);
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
    const grid = document.querySelector(".album-intro") ? null : document.getElementById("portfolio-grid");
    if (grid) {
      grid.appendChild(makeGalleryItem(photo));
    }
  });

  document.dispatchEvent(new Event("portfolio:updated"));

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

    const categorySelect = document.createElement("select");
    categorySelect.className = "photo-category-edit";
    categorySelect.dataset.categoryId = photo.id;
    categorySelect.setAttribute("aria-label", `Category for ${photo.title}`);
    if (!categoryDefinitions.categories?.[photo.category]?.selectable) {
      const legacy = document.createElement("option");
      legacy.value = photo.category;
      legacy.textContent = `${categoryLabels[photo.category] || photo.category}: choose a subject`;
      categorySelect.appendChild(legacy);
    }
    Object.entries(categoryDefinitions.categories || {}).filter(([, info]) => info.selectable).forEach(([key, info]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = info.label;
      categorySelect.appendChild(option);
    });
    categorySelect.value = photo.category;
    details.appendChild(categorySelect);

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

  lightboxImage.src = image.dataset.full || image.src;
  lightboxImage.closest('.photo-frame')?.classList.toggle('photo-frame--embedded', item.dataset.embeddedWatermark === 'true');
  lightboxImage.alt = image.alt || "";
  lightboxCaption.textContent = caption ? (caption.querySelector(".photo-title")?.textContent || caption.textContent) : "";
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-active");
  lightbox.dataset.currentId = item.dataset.photoId || item.dataset.uploadId || "";
  lightbox.dispatchEvent(new CustomEvent("photograph:opened", { detail: { item } }));
  closeButton.focus();
}

function closeLightbox() {
  if (!lightbox || !lightboxImage) {
    return;
  }

  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
  lightboxImage.removeAttribute("src");
  document.body.classList.remove("lightbox-active");
  lightbox.dispatchEvent(new Event("photograph:closed"));
}

document.querySelectorAll(".gallery-item").forEach(prepareGalleryItem);

const initialContent = getDefaultContent();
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

    if (!writeJson(CONTENT_KEY, content)) {
      uploadStatus.textContent = "Text could not be saved. Check browser storage and try again.";
      return;
    }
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

    if (!categoryDefinitions.categories?.[photoCategory.value]?.selectable) {
      uploadStatus.textContent = "Choose a main subject category. If the list is out of date, refresh this page.";
      return;
    }

    try {
      const compressedDataUrl = await compressImage(file);
      if (!isEditorUnlocked()) {
        setEditorUnlocked(false);
        return;
      }
      const photo = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title: photoTitle.value.trim() || file.name.replace(/\.[^.]+$/, ""),
        category: photoCategory.value,
        hasEmbeddedWatermark: Boolean(photoHasLogo?.checked),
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
      updateCategoryHelp();
      renderUploadedPhotos();
      uploadStatus.textContent = "Photo added to the portfolio section.";
    } catch (error) {
      console.error(error);
      uploadStatus.textContent = "This image could not be uploaded. Please try another file.";
    }
  });
}

if (uploadedList) {
  uploadedList.addEventListener("change", (event) => {
    const select = event.target.closest("[data-category-id]");
    if (!select || !categoryDefinitions.categories?.[select.value]?.selectable) return;
    if (!isEditorUnlocked()) {
      setEditorUnlocked(false);
      return;
    }
    const photos = getSavedPhotos().map((photo) => photo.id === select.dataset.categoryId ? { ...photo, category: select.value } : photo);
    if (!writeJson(PHOTOS_KEY, photos)) {
      uploadStatus.textContent = "The category could not be saved. Check browser storage and try again.";
      renderUploadedPhotos();
      return;
    }
    renderUploadedPhotos();
    uploadStatus.textContent = "Photo category updated for this browser.";
  });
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
    applyContent(initialContent);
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

// These discourage casual saving; displayed images are not access-controlled.
function protectPhotographs() {
  const notice = document.getElementById("photo-rights-notice");
  let noticeTimer;

  function isPhotograph(target) {
    return Boolean(target?.closest?.(".photo-frame") || target?.matches?.(".gallery-item"));
  }

  function showNotice() {
    if (!notice) return;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
  }

  document.addEventListener("contextmenu", (event) => {
    if (!isPhotograph(event.target)) return;
    event.preventDefault();
    showNotice();
  });

  document.addEventListener("dragstart", (event) => {
    if (isPhotograph(event.target)) event.preventDefault();
  });

  document.addEventListener("copy", (event) => {
    if (!isPhotograph(event.target)) return;
    // Do not interfere with copying captions, contact details or other text.
    if (window.getSelection()?.toString()) return;
    event.preventDefault();
    showNotice();
  });
}

protectPhotographs();

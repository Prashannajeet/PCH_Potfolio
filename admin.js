"use strict";

(function () {
  const STORAGE_KEY = "pp_portfolio_photos_v1";
  const AUTH_KEY = "pp_admin_authenticated";
  const USERNAME = "admin";
  const PASSWORD = "admin123";
  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const MIN_IMAGE_SIZE = 120 * 1024;
  const DEFAULT_IMAGE_TARGET = 900 * 1024;
  const JSON_STORAGE_SOFT_LIMIT = 4.5 * 1024 * 1024;
  const JSON_STORAGE_HEADROOM = 180 * 1024;

  const loginBlock = document.getElementById("admin-login");
  const dashboard = document.getElementById("admin-dashboard");
  const loginForm = document.getElementById("login-form");
  const uploadForm = document.getElementById("upload-form");
  const logoutBtn = document.getElementById("logout-btn");
  const loginError = document.getElementById("login-error");
  const uploadStatus = document.getElementById("upload-status");
  const photoList = document.getElementById("photo-list");

  function getPhotos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function savePhotos(photos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
  }

  function isQuotaExceeded(error) {
    return Boolean(
      error &&
      (error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        error.code === 22 ||
        error.code === 1014)
    );
  }

  function trySavePhotos(photos) {
    try {
      savePhotos(photos);
      return true;
    } catch (error) {
      if (isQuotaExceeded(error)) {
        return false;
      }
      throw error;
    }
  }

  function utf16Bytes(value) {
    return value.length * 2;
  }

  function setAuthenticated(isAuthenticated) {
    if (isAuthenticated) {
      sessionStorage.setItem(AUTH_KEY, "1");
      loginBlock.classList.add("hidden");
      dashboard.classList.remove("hidden");
      renderPhotoList();
    } else {
      sessionStorage.removeItem(AUTH_KEY);
      dashboard.classList.add("hidden");
      loginBlock.classList.remove("hidden");
    }
  }

  function renderPhotoList() {
    const photos = getPhotos().sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    if (photos.length === 0) {
      photoList.innerHTML = "<p class='admin-note'>No uploaded photos yet.</p>";
      return;
    }

    photoList.innerHTML = photos
      .map(
        (photo) => `
          <article class="photo-item">
            <img src="${photo.dataUrl}" alt="${photo.category} ${photo.title}" />
            <div class="photo-meta">
              <h4>${photo.title}</h4>
              <p>${photo.category}</p>
            </div>
            <button class="btn btn-secondary delete-btn" data-id="${photo.id}" type="button">Delete</button>
          </article>
        `
      )
      .join("");
  }

  function toDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.readAsDataURL(file);
    });
  }

  function dataUrlSizeBytes(dataUrl) {
    const base64 = dataUrl.split(",")[1] || "";
    const padding = (base64.match(/=*$/) || [""])[0].length;
    return Math.floor((base64.length * 3) / 4) - padding;
  }

  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Unable to decode image."));
      };
      image.src = objectUrl;
    });
  }

  function drawCompressedDataUrl(image, scale, quality) {
    const canvas = document.createElement("canvas");
    const width = Math.max(1, Math.floor(image.naturalWidth * scale));
    const height = Math.max(1, Math.floor(image.naturalHeight * scale));
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", quality);
  }

  function estimateTargetBytes(existingPhotos) {
    const serialized = JSON.stringify(existingPhotos);
    const usedBytes = utf16Bytes(serialized);
    const remaining = Math.max(0, JSON_STORAGE_SOFT_LIMIT - usedBytes - JSON_STORAGE_HEADROOM);
    if (remaining === 0) {
      return MIN_IMAGE_SIZE;
    }

    return Math.min(
      MAX_FILE_SIZE,
      Math.max(MIN_IMAGE_SIZE, Math.min(DEFAULT_IMAGE_TARGET, Math.floor(remaining * 0.8)))
    );
  }

  async function normalizeFileTo5Mb(file, targetBytes) {
    const clampedTarget = Math.min(MAX_FILE_SIZE, Math.max(MIN_IMAGE_SIZE, targetBytes));
    const originalData = await toDataUrl(file);
    if (dataUrlSizeBytes(originalData) <= clampedTarget) {
      return { dataUrl: originalData, optimized: false };
    }

    const image = await loadImageElement(file);
    const scaleCandidates = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.3, 0.24];
    const qualityCandidates = [0.9, 0.84, 0.78, 0.72, 0.66, 0.6, 0.54, 0.48, 0.42, 0.36, 0.3];
    let bestDataUrl = null;

    for (const scale of scaleCandidates) {
      for (const quality of qualityCandidates) {
        const candidate = drawCompressedDataUrl(image, scale, quality);
        if (dataUrlSizeBytes(candidate) <= clampedTarget) {
          return { dataUrl: candidate, optimized: true };
        }
        if (!bestDataUrl || dataUrlSizeBytes(candidate) < dataUrlSizeBytes(bestDataUrl)) {
          bestDataUrl = candidate;
        }
      }
    }

    if (!bestDataUrl || dataUrlSizeBytes(bestDataUrl) > clampedTarget) {
      throw new Error("Cannot compress this image further for browser storage. Use a smaller source image.");
    }

    return { dataUrl: bestDataUrl, optimized: true };
  }

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const user = document.getElementById("username").value.trim();
    const pass = document.getElementById("password").value.trim();

    if (user === USERNAME && pass === PASSWORD) {
      loginError.textContent = "";
      loginForm.reset();
      setAuthenticated(true);
      return;
    }

    loginError.textContent = "Invalid username or password.";
  });

  logoutBtn.addEventListener("click", () => {
    setAuthenticated(false);
    uploadStatus.textContent = "";
  });

  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = document.getElementById("photo-title").value.trim();
    const category = document.getElementById("photo-category").value;
    const fileInput = document.getElementById("photo-file");
    const file = fileInput.files[0];

    if (!title || !category || !file) {
      uploadStatus.textContent = "Please fill all upload fields.";
      return;
    }

    if (!file.type.startsWith("image/")) {
      uploadStatus.textContent = "Please upload a valid image file.";
      return;
    }

    try {
      const photos = getPhotos();
      const baseEntry = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        category,
        createdAt: Date.now()
      };

      const firstTarget = estimateTargetBytes(photos);
      const targetSequence = [firstTarget, 700 * 1024, 500 * 1024, 350 * 1024, 250 * 1024, 180 * 1024, MIN_IMAGE_SIZE];
      let uploaded = false;
      let usedCompression = false;

      for (const targetBytes of targetSequence) {
        const normalized = await normalizeFileTo5Mb(file, targetBytes);
        const candidatePhotos = [...photos, { ...baseEntry, dataUrl: normalized.dataUrl }];
        if (trySavePhotos(candidatePhotos)) {
          uploaded = true;
          usedCompression = normalized.optimized || targetBytes < MAX_FILE_SIZE;
          break;
        }
      }

      if (!uploaded) {
        throw new Error("Storage is full. Delete some uploaded photos and try again.");
      }

      uploadStatus.textContent = usedCompression
        ? "Photo uploaded and optimized for browser storage."
        : "Photo uploaded successfully.";
      uploadForm.reset();
      renderPhotoList();
    } catch (error) {
      uploadStatus.textContent = error.message || "Upload failed. Please try again.";
    }
  });

  photoList.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.classList.contains("delete-btn")) {
      return;
    }
    const id = target.dataset.id;
    if (!id) {
      return;
    }
    const photos = getPhotos().filter((photo) => photo.id !== id);
    savePhotos(photos);
    renderPhotoList();
  });

  setAuthenticated(sessionStorage.getItem(AUTH_KEY) === "1");
})();

"use strict";

(function () {
  const STORAGE_KEY = "pp_portfolio_photos_v1";

  function getPhotos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed;
    } catch (error) {
      return [];
    }
  }

  function groupByCategory(photos) {
    const base = {
      landscape: [],
      portrait: [],
      wildlife: [],
      architecture: []
    };
    photos
      .filter((photo) => photo && photo.category && photo.dataUrl)
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
      .forEach((photo) => {
        if (base[photo.category]) {
          base[photo.category].push(photo);
        }
      });
    return base;
  }

  function setPhoto(imgId, captionId, photo, fallbackTitle) {
    const img = document.getElementById(imgId);
    const caption = document.getElementById(captionId);
    if (!img || !caption || !photo) {
      return;
    }

    img.src = photo.dataUrl;
    img.alt = `${photo.category} photograph titled ${photo.title}`;
    img.style.display = "block";
    caption.textContent = photo.title || fallbackTitle;
  }

  function applyHomePhotos(byCategory) {
    setPhoto("home-landscape-img", "home-landscape-caption", byCategory.landscape[0], "Twilight Ridge");
    setPhoto("home-portrait-img", "home-portrait-caption", byCategory.portrait[0], "Quiet Glance");
    setPhoto("home-wildlife-img", "home-wildlife-caption", byCategory.wildlife[0], "Wingbeat Pause");
    setPhoto("home-architecture-img", "home-architecture-caption", byCategory.architecture[0], "City Lines");
  }

  function applyCategoryPhotos(category, fallbackTitles) {
    for (let i = 0; i < 3; i += 1) {
      setPhoto(
        `${category}-${i}-img`,
        `${category}-${i}-caption`,
        fallbackTitles.items[i],
        fallbackTitles.names[i]
      );
    }
  }

  function applyPortfolioPhotos(byCategory) {
    applyCategoryPhotos("landscape", {
      items: byCategory.landscape,
      names: ["Alpine Dusk", "Mist Valley", "River Bend"]
    });
    applyCategoryPhotos("portrait", {
      items: byCategory.portrait,
      names: ["Studio Focus", "Quiet Confidence", "Natural Light Profile"]
    });
    applyCategoryPhotos("wildlife", {
      items: byCategory.wildlife,
      names: ["Forest Alert", "Still Wings", "Waterline Watch"]
    });
    applyCategoryPhotos("architecture", {
      items: byCategory.architecture,
      names: ["Glass Atrium", "Linear Elevation", "Urban Balance"]
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const byCategory = groupByCategory(getPhotos());
    applyHomePhotos(byCategory);
    applyPortfolioPhotos(byCategory);
  });
})();

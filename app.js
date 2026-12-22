
import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  doc,
  setDoc,
  increment
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const movieGrid = document.getElementById("movieGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const noResults = document.getElementById("noResults");

let allMovies = [];

const FIXED_CATEGORIES = [
  "Indian",
  "Bangladeshi",
  "Pakistani",
  "Nepali",
  "Sri Lankan",
  "TikToker",
  "Influencer",
  "Actress",
  "Model",
  "Pornstar",
  "Celebrity",
  "International",
  "Newcomers"
];

// Count one website visit per browser session
async function recordSiteVisit() {
  const key = "midnightx_site_visit_counted";

  try {
    if (sessionStorage.getItem(key) === "1") return;

    sessionStorage.setItem(key, "1");

    await setDoc(
      doc(db, "siteStats", "traffic"),
      { views: increment(1) },
      { merge: true }
    );

  } catch (error) {
    sessionStorage.removeItem(key);
    console.warn("Website counter error:", error);
  }
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function isDemoMovie(movie) {
  return cleanText(movie.id).toLowerCase().startsWith("demo-");
}

function showMessage(message) {
  if (noResults) {
    noResults.hidden = false;
    noResults.textContent = message;
  }
}

function makePosterFallback(title) {
  const fallback = document.createElement("div");
  fallback.className = "poster-fallback";
  fallback.textContent = title || "MIDNIGHTX";
  return fallback;
}

function createMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie-card";

  const title = cleanText(movie.title) || "Untitled Movie";
  const poster = cleanText(movie.poster);

  if (poster) {
    const img = document.createElement("img");

    img.src = poster;
    img.alt = title + " poster";
    img.loading = "lazy";

    img.onerror = () => {
      img.replaceWith(makePosterFallback(title));
    };

    card.appendChild(img);
  } else {
    card.appendChild(makePosterFallback(title));
  }

  const info = document.createElement("div");
  info.className = "movie-info";

  const heading = document.createElement("h3");
  heading.textContent = title;

  const details = document.createElement("p");

  details.textContent = [
    cleanText(movie.year),
    cleanText(movie.category)
  ].filter(Boolean).join(" • ");

  const badges = document.createElement("div");
  badges.className = "badges";

  if (cleanText(movie.language)) {
    const language = document.createElement("span");
    language.textContent = cleanText(movie.language);
    badges.appendChild(language);
  }

  if (cleanText(movie.quality)) {
    const quality = document.createElement("span");
    quality.textContent = cleanText(movie.quality);
    badges.appendChild(quality);
  }

  const stats = document.createElement("p");
  stats.className = "movie-display-stats";

  stats.textContent =
    "Views: " + (movie.displayViews || "0") +
    " | Recommendation: " +
    (movie.displayRecommendation || "0%");

  const button = document.createElement("button");

  button.className = "details-btn";
  button.type = "button";
  button.textContent = "View Details";

  button.addEventListener("click", () => {
    const id = cleanText(movie.id);

    if (!id) return;

    window.location.href =
      "movie.html?id=" +
      encodeURIComponent(id) +
      "&openAd=1";
  });

  info.appendChild(heading);
  info.appendChild(details);
  info.appendChild(badges);
  info.appendChild(stats);
  info.appendChild(button);

  card.appendChild(info);

  return card;
}

function showMovies(movies) {
  movieGrid.innerHTML = "";

  if (!movies.length) {
    showMessage("No movies available. Please check again later.");
    return;
  }

  if (noResults) {
    noResults.hidden = true;
  }

  const fragment = document.createDocumentFragment();

  movies.forEach(movie => {
    fragment.appendChild(createMovieCard(movie));
  });

  movieGrid.appendChild(fragment);
}

function updateCategories() {
  if (!categoryFilter) return;

  const selected = categoryFilter.value;

  categoryFilter.innerHTML = "";

  const defaultOption = document.createElement("option");

  defaultOption.value = "";
  defaultOption.textContent = "All Categories";

  categoryFilter.appendChild(defaultOption);

  FIXED_CATEGORIES.forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    categoryFilter.appendChild(option);
  });

  categoryFilter.value =
    FIXED_CATEGORIES.includes(selected) ? selected : "";
}

function filterMovies() {
  const searchTerm = searchInput
    ? searchInput.value.toLowerCase().trim()
    : "";

  const selectedCategory = categoryFilter
    ? categoryFilter.value
    : "";

  const filtered = allMovies.filter(movie => {
    const title = cleanText(movie.title).toLowerCase();
    const category = cleanText(movie.category);

    const matchesSearch = title.includes(searchTerm);

    const matchesCategory =
      !selectedCategory || category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  showMovies(filtered);
}

async function loadMovies() {
  if (!movieGrid) {
    console.error("Movie grid element not found.");
    return;
  }

  movieGrid.innerHTML = "Loading movies...";

  if (noResults) {
    noResults.hidden = true;
  }

  const movieMap = new Map();

  try {
    const saved = JSON.parse(
      localStorage.getItem("moviebdMovies") || "[]"
    );

    if (Array.isArray(saved)) {
      saved.forEach(movie => {
        const id = cleanText(movie.id);

        if (id && !isDemoMovie(movie)) {
          movieMap.set(id, { ...movie, id });
        }
      });
    }
  } catch (error) {
    console.error("Local storage error:", error);
  }

  try {
    const snapshot = await getDocs(collection(db, "movies"));

    snapshot.forEach(item => {
      const movie = {
        ...item.data(),
        id: item.id
      };

      if (!isDemoMovie(movie)) {
        movieMap.set(item.id, movie);
      }
    });

  } catch (error) {
    console.error("Firebase loading error:", error);

    allMovies = Array.from(movieMap.values());

    updateCategories();
    showMovies(allMovies);

    if (!allMovies.length) {
      showMessage(
        "Firebase Error: " + (error.code || error.message)
      );
    }

    return;
  }

  allMovies = Array.from(movieMap.values());

  updateCategories();
  filterMovies();
}

if (searchInput) {
  searchInput.addEventListener("input", filterMovies);
}

if (categoryFilter) {
  categoryFilter.addEventListener("change", filterMovies);
}

updateCategories();

recordSiteVisit();
loadMovies();

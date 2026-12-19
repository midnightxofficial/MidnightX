
import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const movieGrid = document.getElementById("movieGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const noResults = document.getElementById("noResults");

let allMovies = [];

function cleanText(value) {
  return String(value ?? "").trim();
}

// Load old locally saved movies safely
function getLocalMovies() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("moviebdMovies") || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Local storage error:", error);
    return [];
  }
}

// Exclude only the old demo entries
function isDemoMovie(movie) {
  const id = cleanText(movie.id).toLowerCase();

  return id.startsWith("demo-");
}

// Poster fallback
function makePosterFallback(title) {
  const fallback = document.createElement("div");

  fallback.className = "poster-fallback";
  fallback.textContent = title || "MOVIEHUB";

  return fallback;
}

// Create movie card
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

  const year = cleanText(movie.year);
  const category = cleanText(movie.category);

  details.textContent = [year, category]
    .filter(Boolean)
    .join(" • ");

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

  const button = document.createElement("button");

  button.className = "details-btn";
  button.type = "button";
  button.textContent = "View Details";

  button.addEventListener("click", () => {
    const id = cleanText(movie.id);

    if (!id) {
      alert("Movie ID is missing.");
      return;
    }

    window.location.href =
      "movie.html?id=" + encodeURIComponent(id) + "&openAd=1";
  });

  info.appendChild(heading);
  info.appendChild(details);
  info.appendChild(badges);
  info.appendChild(button);

  card.appendChild(info);

  return card;
}

// Display movies
function showMovies(movies) {
  if (!movieGrid) return;

  movieGrid.innerHTML = "";

  if (!movies.length) {
    if (noResults) {
      noResults.hidden = false;
      noResults.textContent =
        "No movies available. Please check again later.";
    }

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

// Create category options
function updateCategories(movies) {
  if (!categoryFilter) return;

  const selected = categoryFilter.value;

  const categories = [
    ...new Set(
      movies
        .map(movie => cleanText(movie.category))
        .filter(Boolean)
    )
  ].sort();

  categoryFilter.innerHTML = "";

  const defaultOption = document.createElement("option");

  defaultOption.value = "";
  defaultOption.textContent = "All Categories";

  categoryFilter.appendChild(defaultOption);

  categories.forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    categoryFilter.appendChild(option);
  });

  categoryFilter.value =
    categories.includes(selected) ? selected : "";
}

// Search and category filter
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

// Load movies from Local Storage and Firebase
async function loadMovies() {
  if (!movieGrid) {
    console.error("Movie grid element not found.");
    return;
  }

  movieGrid.innerHTML = "";

  if (noResults) {
    noResults.hidden = true;
  }

  movieGrid.textContent = "Loading movies...";

  const movieMap = new Map();

  // Load local movies first
  const localMovies = getLocalMovies();

  localMovies.forEach(movie => {
    const id = cleanText(movie.id);

    if (id && !isDemoMovie(movie)) {
      movieMap.set(id, {
        ...movie,
        id
      });
    }
  });

  // Load Firebase movies
  try {
    const snapshot = await getDocs(
      collection(db, "movies")
    );

    snapshot.forEach(document => {
      const movie = {
        ...document.data(),
        id: document.id
      };

      if (!isDemoMovie(movie)) {
        movieMap.set(document.id, movie);
      }
    });

  } catch (error) {
    console.error("Firebase loading error:", error);
  }

  // Final movie list
  allMovies = Array.from(movieMap.values());

  updateCategories(allMovies);
  filterMovies();
}

// Search event
if (searchInput) {
  searchInput.addEventListener("input", filterMovies);
}

// Category event
if (categoryFilter) {
  categoryFilter.addEventListener("change", filterMovies);
}

// Start
loadMovies();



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

const demoMovies = [
  {
    id: "demo-avengers",
    title: "Avengers Endgame",
    year: "2019",
    category: "Action",
    language: "English",
    quality: "HD",
    poster: "https://placehold.co/400x600/26344d/ffffff?text=AVENGERS",
    description: "The Avengers assemble for their final battle."
  },
  {
    id: "demo-jawan",
    title: "Jawan",
    year: "2023",
    category: "Action",
    language: "Hindi",
    quality: "HD",
    poster: "https://placehold.co/400x600/422a30/ffffff?text=JAWAN",
    description: "An action thriller film."
  },
  {
    id: "demo-3idiots",
    title: "3 Idiots",
    year: "2009",
    category: "Comedy",
    language: "Hindi",
    quality: "HD",
    poster: "https://placehold.co/400x600/315044/ffffff?text=3+IDIOTS",
    description: "A comedy-drama about friendship and education."
  },
  {
    id: "demo-interstellar",
    title: "Interstellar",
    year: "2014",
    category: "Sci-Fi",
    language: "English",
    quality: "HD",
    poster: "https://placehold.co/400x600/252d45/ffffff?text=INTERSTELLAR",
    description: "A journey beyond the stars."
  }
];

function cleanText(value) {
  return String(value ?? "").trim();
}

function makePosterFallback(title) {
  const fallback = document.createElement("div");
  fallback.className = "poster-fallback";
  fallback.textContent = cleanText(title) || "MOVIEHUB";
  return fallback;
}

function createMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie-card";

  const poster = cleanText(movie.poster);
  const title = cleanText(movie.title) || "Untitled Movie";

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
  details.textContent =
    cleanText(movie.year) + " • " + cleanText(movie.category);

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

    if (!id) return;

    window.location.href =
      "movie.html?id=" + encodeURIComponent(id);
  });

  info.appendChild(heading);
  info.appendChild(details);
  info.appendChild(badges);
  info.appendChild(button);

  card.appendChild(info);

  return card;
}

function showMovies(movies) {
  movieGrid.innerHTML = "";

  if (!movies.length) {
    if (noResults) {
      noResults.style.display = "block";
      noResults.textContent = "No movies found. Try another search.";
    }
    return;
  }

  if (noResults) {
    noResults.style.display = "none";
  }

  const fragment = document.createDocumentFragment();

  movies.forEach(movie => {
    fragment.appendChild(createMovieCard(movie));
  });

  movieGrid.appendChild(fragment);
}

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

  categoryFilter.value = categories.includes(selected)
    ? selected
    : "";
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
  movieGrid.innerHTML = "";

  const localMovies = JSON.parse(
    localStorage.getItem("moviebdMovies") || "[]"
  );

  const movieMap = new Map();

  [...demoMovies, ...localMovies].forEach(movie => {
    const id = cleanText(movie.id);

    if (id) movieMap.set(id, movie);
  });

  try {
    const snapshot = await getDocs(collection(db, "movies"));

    snapshot.forEach(doc => {
      movieMap.set(doc.id, {
        id: doc.id,
        ...doc.data()
      });
    });
  } catch (error) {
    console.error("Firebase movie loading error:", error);
  }

  allMovies = Array.from(movieMap.values());

  updateCategories(allMovies);
  filterMovies();
}

if (searchInput) {
  searchInput.addEventListener("input", filterMovies);
}

if (categoryFilter) {
  categoryFilter.addEventListener("change", filterMovies);
}

loadMovies();


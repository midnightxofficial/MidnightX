
import { db } from "./firebase.js";

import {
  collection, getDocs, doc, setDoc, increment
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const movieGrid = document.getElementById("movieGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const noResults = document.getElementById("noResults");
const pagination = document.getElementById("pagination");

const PER_PAGE = 12;
let allMovies = [];
let currentPage = 1;

const FIXED_CATEGORIES = [
  "Indian","Bangladeshi","Pakistani","Nepali","Sri Lankan",
  "TikToker","Influencer","Actress","Model","Pornstar",
  "Celebrity","International","Newcomers"
];

const AD_UNITS = [
  {
    script: "https://carwheelcn.com/21/8053ea290b05c926aaf81c77f98ea87f",
    container: "container-8053ea290b05c926aaf81c77f98ea87f"
  },
  {
    script: "https://brijmohan.org/21/024945f71780f47375e75408d5ae1e88",
    container: "container-024945f71780f47375e75408d5ae1e88"
  }
];

function cleanText(value) {
  return String(value ?? "").trim();
}

function isDemoMovie(movie) {
  return cleanText(movie.id).toLowerCase().startsWith("demo-");
}

async function recordSiteVisit() {
  const key = "midnightx_site_visit_counted";

  try {
    if (sessionStorage.getItem(key) === "1") return;
    sessionStorage.setItem(key, "1");

    await setDoc(doc(db,"siteStats","traffic"),
      {views:increment(1)},{merge:true});
  } catch(error) {
    sessionStorage.removeItem(key);
    console.warn("Website counter error:",error);
  }
}

function makePosterFallback(title) {
  const fallback = document.createElement("div");
  fallback.className = "poster-fallback";
  fallback.textContent = title || "MIDNIGHTX";
  return fallback;
}

function openMovie(movie) {
  const id = cleanText(movie.id);
  if (!id) return;

  window.location.href =
    "movie.html?id=" + encodeURIComponent(id) + "&openAd=1";
}

function createMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie-card";

  const title = cleanText(movie.title) || "Untitled Movie";
  const poster = cleanText(movie.poster || movie.posterUrl);

  const imageLink = document.createElement("a");
  imageLink.href = "movie.html?id=" + encodeURIComponent(movie.id) + "&openAd=1";
  imageLink.className = "movie-image-link";

  if (poster) {
    const img = document.createElement("img");
    img.src = poster;
    img.alt = title;
    img.loading = "lazy";
    img.onerror = () => img.replaceWith(makePosterFallback(title));
    imageLink.appendChild(img);
  } else {
    imageLink.appendChild(makePosterFallback(title));
  }

  imageLink.addEventListener("click",event => {
    event.preventDefault();
    openMovie(movie);
  });

  const info = document.createElement("div");
  info.className = "movie-info";

  const heading = document.createElement("h3");
  const titleLink = document.createElement("a");
  titleLink.href = imageLink.href;
  titleLink.textContent = title;

  titleLink.addEventListener("click",event => {
    event.preventDefault();
    openMovie(movie);
  });

  heading.appendChild(titleLink);

  const stats = document.createElement("p");
  stats.className = "movie-display-stats";
  stats.textContent =
    "Views: " + (movie.displayViews || "0") +
    " | Recommendation: " + (movie.displayRecommendation || "0%");

  info.append(heading,stats);
  card.append(imageLink,info);

  return card;
}

// Create a Native Banner slot
function createNativeAd(unit, slotNumber) {
  const wrapper = document.createElement("section");
  wrapper.className = "home-native-ad";

  const heading = document.createElement("h3");
  heading.textContent = "Sponsored Recommendations";

  const container = document.createElement("div");
  container.id = unit.container;
  container.className = "native-ad-box";

  wrapper.append(heading,container);

  // Load the provider script after adding its target container
  const script = document.createElement("script");
  script.async = true;
  script.setAttribute("fetchpriority","high");
  script.setAttribute("data-cfasync","false");
  script.src = unit.script;

  wrapper.appendChild(script);

  return wrapper;
}

function renderPagination(totalPages) {
  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  const previous = document.createElement("button");
  previous.textContent = "← Previous";
  previous.disabled = currentPage === 1;

  previous.onclick = () => {
    currentPage--;
    filterMovies(false);
    window.scrollTo({top:0,behavior:"smooth"});
  };

  const label = document.createElement("span");
  label.textContent = `Page ${currentPage} of ${totalPages}`;

  const next = document.createElement("button");
  next.textContent = "Next →";
  next.disabled = currentPage === totalPages;

  next.onclick = () => {
    currentPage++;
    filterMovies(false);
    window.scrollTo({top:0,behavior:"smooth"});
  };

  pagination.append(previous,label,next);
}

function showMovies(movies) {
  movieGrid.innerHTML = "";
  pagination.innerHTML = "";

  if (!movies.length) {
    noResults.hidden = false;
    noResults.textContent = "No videos available. Please check again later.";
    return;
  }

  noResults.hidden = true;

  const totalPages = Math.ceil(movies.length / PER_PAGE);
  currentPage = Math.min(currentPage,totalPages);

  const start = (currentPage - 1) * PER_PAGE;
  const pageMovies = movies.slice(start,start + PER_PAGE);

  pageMovies.forEach((movie,index) => {
    movieGrid.appendChild(createMovieCard(movie));

    // First Native Banner after video 4
    if (index === 3) {
      movieGrid.appendChild(createNativeAd(AD_UNITS[0],1));
    }

    // Second Native Banner after video 8
    if (index === 7) {
      movieGrid.appendChild(createNativeAd(AD_UNITS[1],2));
    }
  });

  renderPagination(totalPages);
}

function updateCategories() {
  if (!categoryFilter) return;

  const selected = categoryFilter.value;
  categoryFilter.innerHTML = "";

  const option = document.createElement("option");
  option.value = "";
  option.textContent = "All Categories";
  categoryFilter.appendChild(option);

  FIXED_CATEGORIES.forEach(category => {
    const item = document.createElement("option");
    item.value = category;
    item.textContent = category;
    categoryFilter.appendChild(item);
  });

  categoryFilter.value =
    FIXED_CATEGORIES.includes(selected) ? selected : "";
}

function filterMovies(resetPage = true) {
  if (resetPage) currentPage = 1;

  const searchTerm = searchInput
    ? searchInput.value.toLowerCase().trim() : "";

  const selectedCategory = categoryFilter
    ? categoryFilter.value : "";

  const filtered = allMovies.filter(movie => {
    const title = cleanText(movie.title).toLowerCase();
    const category = cleanText(movie.category);

    return title.includes(searchTerm) &&
      (!selectedCategory || category === selectedCategory);
  });

  showMovies(filtered);
}

async function loadMovies() {
  if (!movieGrid) return;

  movieGrid.innerHTML = "Loading videos...";

  const movieMap = new Map();

  try {
    const saved = JSON.parse(localStorage.getItem("moviebdMovies") || "[]");

    if (Array.isArray(saved)) {
      saved.forEach(movie => {
        const id = cleanText(movie.id);
        if (id && !isDemoMovie(movie)) {
          movieMap.set(id,{...movie,id});
        }
      });
    }
  } catch(error) {
    console.error("Local storage error:",error);
  }

  try {
    const snapshot = await getDocs(collection(db,"movies"));

    snapshot.forEach(item => {
      const movie = {...item.data(),id:item.id};
      if (!isDemoMovie(movie)) {
        movieMap.set(item.id,movie);
      }
    });
  } catch(error) {
    console.error("Firebase loading error:",error);
  }

  allMovies = Array.from(movieMap.values());

  allMovies.sort((a,b) => {
    const dateA = Number(a.createdAt || a.createdAtMs || 0);
    const dateB = Number(b.createdAt || b.createdAtMs || 0);
    return dateB - dateA;
  });

  updateCategories();
  filterMovies();
}

if (searchInput) {
  searchInput.addEventListener("input",() => filterMovies());
}

if (categoryFilter) {
  categoryFilter.addEventListener("change",() => filterMovies());
}

updateCategories();
recordSiteVisit();
loadMovies();

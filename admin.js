
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const ADMIN_UID = "ebIpMWeIEgXdaCSKI82PEilXavF2";

const loginSection = document.getElementById("loginSection");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const logoutBtn = document.getElementById("logoutBtn");

const movieForm = document.getElementById("movieForm");
const adminMovieList = document.getElementById("adminMovieList");

const posterUrlInput = document.getElementById("moviePoster");
const posterPreview = document.getElementById("posterPreview");
const posterPreviewBox = document.getElementById("posterPreviewBox");

const siteTrafficValue = document.getElementById("siteTrafficValue");
const totalMovieViews = document.getElementById("totalMovieViews");
const statsMessage = document.getElementById("statsMessage");
const refreshStatsBtn = document.getElementById("refreshStatsBtn");

let editingId = null;
let movies = [];
let realMovieStats = new Map();

const CATEGORIES = [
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

function showPosterPreview(url) {
  if (url) {
    posterPreview.src = url;
    posterPreviewBox.hidden = false;
  } else {
    posterPreview.removeAttribute("src");
    posterPreviewBox.hidden = true;
  }
}

posterUrlInput.addEventListener("input", () => {
  showPosterPreview(posterUrlInput.value.trim());
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  loginMessage.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    loginMessage.textContent = "Login failed: " + error.message;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.hidden = true;
    dashboard.hidden = false;
    loginMessage.textContent = "";

    await loadMovies();
    await loadRealStats();

  } else {
    loginSection.hidden = false;
    dashboard.hidden = true;

    if (user) {
      await signOut(auth);
      loginMessage.textContent = "You are not authorized as admin.";
    }
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);

  movieForm.reset();
  editingId = null;

  movieForm.querySelector('button[type="submit"]').textContent =
    "ADD MOVIE";

  showPosterPreview("");
});

refreshStatsBtn.addEventListener("click", loadRealStats);

async function loadMovies() {
  adminMovieList.innerHTML = "<p>Loading movies...</p>";

  try {
    const snapshot = await getDocs(collection(db, "movies"));

    movies = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    showAdminMovies();

  } catch (error) {
    adminMovieList.textContent =
      "Error loading movies: " + error.message;
  }
}

// Real statistics: Admin only
async function loadRealStats() {
  siteTrafficValue.textContent = "Loading...";
  totalMovieViews.textContent = "Loading...";
  statsMessage.textContent = "";

  try {
    const siteSnapshot = await getDoc(
      doc(db, "siteStats", "traffic")
    );

    const traffic = siteSnapshot.exists()
      ? Number(siteSnapshot.data().views || 0)
      : 0;

    const movieSnapshot = await getDocs(
      collection(db, "movieStats")
    );

    realMovieStats.clear();

    let total = 0;

    movieSnapshot.forEach(item => {
      const views = Number(item.data().views || 0);

      realMovieStats.set(item.id, views);
      total += views;
    });

    siteTrafficValue.textContent = traffic.toLocaleString();
    totalMovieViews.textContent = total.toLocaleString();

    showAdminMovies();

  } catch (error) {
    siteTrafficValue.textContent = "Unavailable";
    totalMovieViews.textContent = "Unavailable";

    statsMessage.textContent =
      "Statistics error: " + error.message;
  }
}

function showAdminMovies() {
  adminMovieList.innerHTML = "";

  if (!movies.length) {
    adminMovieList.innerHTML = "<p>No movies added yet.</p>";
    return;
  }

  movies.forEach(movie => {
    const item = document.createElement("div");
    item.className = "admin-movie-item";

    const title = document.createElement("h3");
    title.textContent = movie.title || "Untitled";

    const year = document.createElement("p");
    year.textContent = "Year: " + (movie.year || "");

    const demo = document.createElement("p");
    demo.textContent =
      "Display Views: " + (movie.displayViews || "0") +
      " | Recommendation: " +
      (movie.displayRecommendation || "0%");

    const real = document.createElement("p");
    real.textContent =
      "REAL MOVIE VIEWS: " +
      (realMovieStats.get(movie.id) || 0).toLocaleString();

    const editBtn = document.createElement("button");
    editBtn.textContent = "EDIT";
    editBtn.onclick = () => editMovie(movie.id);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "DELETE";
    deleteBtn.onclick = () => removeMovie(movie.id);

    item.append(title, year, demo, real, editBtn, deleteBtn);
    adminMovieList.appendChild(item);
  });
}

// Add or Update Movie
movieForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const movieData = {
    title: document.getElementById("movieTitle").value.trim(),
    year: Number(document.getElementById("movieYear").value),
    language: document.getElementById("movieLanguage").value.trim(),
    quality: document.getElementById("movieQuality").value.trim(),
    category: document.getElementById("movieCategory").value,
    poster: posterUrlInput.value.trim(),
    description: document.getElementById("movieDescription").value.trim(),

    displayViews:
      document.getElementById("displayViews").value.trim(),

    displayRecommendation:
      document.getElementById("displayRecommendation").value.trim(),

    watchLink: document.getElementById("movieWatch").value.trim(),
    downloadLink: document.getElementById("movieDownload").value.trim()
  };

  if (!CATEGORIES.includes(movieData.category)) {
    alert("Please select one of the 13 categories.");
    return;
  }

  const submitBtn = movieForm.querySelector('button[type="submit"]');

  submitBtn.disabled = true;
  submitBtn.textContent = "SAVING...";

  try {
    if (editingId) {
      await updateDoc(doc(db, "movies", editingId), movieData);
      alert("Movie updated successfully!");
    } else {
      await addDoc(collection(db, "movies"), movieData);
      alert("Movie added successfully!");
    }

    movieForm.reset();
    editingId = null;

    submitBtn.textContent = "ADD MOVIE";
    showPosterPreview("");

    await loadMovies();

  } catch (error) {
    alert("Error saving movie: " + error.message);
    submitBtn.textContent = editingId ? "UPDATE MOVIE" : "ADD MOVIE";
  }

  submitBtn.disabled = false;
});

// Edit Movie
function editMovie(id) {
  const movie = movies.find(item => item.id === id);

  if (!movie) return;

  editingId = id;

  document.getElementById("movieTitle").value = movie.title || "";
  document.getElementById("movieYear").value = movie.year || "";
  document.getElementById("movieLanguage").value = movie.language || "";
  document.getElementById("movieQuality").value = movie.quality || "";

  const category = CATEGORIES.includes(movie.category)
    ? movie.category
    : "";

  document.getElementById("movieCategory").value = category;

  posterUrlInput.value = movie.poster || "";
  document.getElementById("movieDescription").value =
    movie.description || "";

  document.getElementById("displayViews").value =
    movie.displayViews || "0";

  document.getElementById("displayRecommendation").value =
    movie.displayRecommendation || "0%";

  document.getElementById("movieWatch").value =
    movie.watchLink || "";

  document.getElementById("movieDownload").value =
    movie.downloadLink || "";

  showPosterPreview(movie.poster || "");

  movieForm.querySelector('button[type="submit"]').textContent =
    "UPDATE MOVIE";

  window.scrollTo(0, 0);
}

// Delete Movie
async function removeMovie(id) {
  if (!confirm("Are you sure you want to delete this movie?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "movies", id));

    alert("Movie deleted successfully!");

    await loadMovies();

  } catch (error) {
    alert("Error deleting movie: " + error.message);
  }
}

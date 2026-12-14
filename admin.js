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

let editingId = null;
let movies = [];

// Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("adminEmail").value;
  const password = document.getElementById("adminPassword").value;

  loginMessage.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    loginMessage.textContent = "Login failed: " + error.message;
  }
});

// Check logged-in user
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.hidden = true;
    dashboard.hidden = false;
    loginMessage.textContent = "";

    await loadMovies();

  } else {
    loginSection.hidden = false;
    dashboard.hidden = true;

    if (user) {
      await signOut(auth);
      loginMessage.textContent = "You are not authorized as admin.";
    }
  }
});

// Logout
logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  movieForm.reset();
  editingId = null;
});

// Load movies from Firestore
async function loadMovies() {
  adminMovieList.innerHTML = "<p>Loading movies...</p>";

  try {
    const snapshot = await getDocs(collection(db, "movies"));

    movies = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    showAdminMovies();

  } catch (error) {
    adminMovieList.textContent = "Error loading movies: " + error.message;
  }
}

// Show movie list
function showAdminMovies() {
  adminMovieList.innerHTML = "";

  if (movies.length === 0) {
    adminMovieList.innerHTML = "<p>No movies added yet.</p>";
    return;
  }

  movies.forEach((movie) => {
    const item = document.createElement("div");
    item.className = "admin-movie-item";

    const title = document.createElement("h3");
    title.textContent = movie.title || "Untitled";

    const year = document.createElement("p");
    year.textContent = movie.year || "";

    const editBtn = document.createElement("button");
    editBtn.textContent = "EDIT";
    editBtn.onclick = () => editMovie(movie.id);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "DELETE";
    deleteBtn.onclick = () => removeMovie(movie.id);

    item.append(title, year, editBtn, deleteBtn);
    adminMovieList.appendChild(item);
  });
}

// Add or update movie
movieForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const movieData = {
    title: document.getElementById("movieTitle").value.trim(),
    year: Number(document.getElementById("movieYear").value),
    language: document.getElementById("movieLanguage").value.trim(),
    quality: document.getElementById("movieQuality").value.trim(),
    category: document.getElementById("movieCategory").value.trim(),
    poster: document.getElementById("moviePoster").value.trim(),
    description: document.getElementById("movieDescription").value.trim(),
    watchLink: document.getElementById("movieWatch").value.trim(),
    downloadLink: document.getElementById("movieDownload").value.trim()
  };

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

    await loadMovies();

  } catch (error) {
    alert("Error saving movie: " + error.message);
  }

  submitBtn.disabled = false;

  if (!editingId) {
    submitBtn.textContent = "ADD MOVIE";
  }
});

// Edit movie
function editMovie(id) {
  const movie = movies.find((item) => item.id === id);

  if (!movie) return;

  editingId = id;

  document.getElementById("movieTitle").value = movie.title || "";
  document.getElementById("movieYear").value = movie.year || "";
  document.getElementById("movieLanguage").value = movie.language || "";
  document.getElementById("movieQuality").value = movie.quality || "";
  document.getElementById("movieCategory").value = movie.category || "";
  document.getElementById("moviePoster").value = movie.poster || "";
  document.getElementById("movieDescription").value = movie.description || "";
  document.getElementById("movieWatch").value = movie.watchLink || "";
  document.getElementById("movieDownload").value = movie.downloadLink || "";

  const submitBtn = movieForm.querySelector('button[type="submit"]');
  submitBtn.textContent = "UPDATE MOVIE";

  window.scrollTo(0, 0);
}

// Delete movie
async function removeMovie(id) {
  const confirmDelete = confirm("Are you sure you want to delete this movie?");

  if (!confirmDelete) return;

  try {
    await deleteDoc(doc(db, "movies", id));

    alert("Movie deleted successfully!");

    await loadMovies();

  } catch (error) {
    alert("Error deleting movie: " + error.message);
  }
}

// ===== POSTER LIVE PREVIEW =====

const posterFileInput = document.getElementById("moviePosterFile");
const posterUrlInput = document.getElementById("moviePoster");
const posterPreview = document.getElementById("posterPreview");
const posterPreviewBox = document.getElementById("posterPreviewBox");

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
  posterFileInput.value = "";
  showPosterPreview(posterUrlInput.value.trim());
});

posterFileInput.addEventListener("change", () => {
  const file = posterFileInput.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image file.");
    posterFileInput.value = "";
    return;
  }

  showPosterPreview(URL.createObjectURL(file));
});

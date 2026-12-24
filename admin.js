
import { auth,db } from "./firebase.js";

import {
  signInWithEmailAndPassword,onAuthStateChanged,signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  collection,addDoc,getDocs,doc,getDoc,updateDoc,deleteDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const ADMIN_UID = "ebIpMWeIEgXdaCSKI82PEilXavF2";
const IMGBB_API_KEY = "a695aa235556ca8d939ab9aee931b5a6";

const loginSection = document.getElementById("loginSection");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const logoutBtn = document.getElementById("logoutBtn");
const movieForm = document.getElementById("movieForm");
const adminMovieList = document.getElementById("adminMovieList");

const posterUrlInput = document.getElementById("moviePoster");
const posterFileInput = document.getElementById("moviePosterFile");
const posterPreview = document.getElementById("posterPreview");
const posterPreviewBox = document.getElementById("posterPreviewBox");
const posterUploadMessage = document.getElementById("posterUploadMessage");

const siteTrafficValue = document.getElementById("siteTrafficValue");
const totalMovieViews = document.getElementById("totalMovieViews");
const statsMessage = document.getElementById("statsMessage");
const refreshStatsBtn = document.getElementById("refreshStatsBtn");

let editingId = null;
let movies = [];
let realMovieStats = new Map();

const CATEGORIES = [
  "Indian","Bangladeshi","Pakistani","Nepali","Sri Lankan",
  "TikToker","Influencer","Actress","Model","Pornstar",
  "Celebrity","International","Newcomers"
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

posterUrlInput.addEventListener("input",() => {
  if (posterUrlInput.value.trim()) posterFileInput.value = "";
  showPosterPreview(posterUrlInput.value.trim());
});

posterFileInput.addEventListener("change",() => {
  const file = posterFileInput.files[0];
  posterUploadMessage.textContent = "";

  if (!file) {
    showPosterPreview(posterUrlInput.value.trim());
    return;
  }

  if (!file.type.startsWith("image/")) {
    alert("Please select an image file.");
    posterFileInput.value = "";
    return;
  }

  if (file.size > 32 * 1024 * 1024) {
    alert("Image size must be under 32 MB.");
    posterFileInput.value = "";
    return;
  }

  posterUrlInput.value = "";
  showPosterPreview(URL.createObjectURL(file));
});

async function uploadPosterToImgBB(file) {
  const formData = new FormData();
  formData.append("image",file);

  const response = await fetch(
    "https://api.imgbb.com/1/upload?key=" + encodeURIComponent(IMGBB_API_KEY),
    {method:"POST",body:formData}
  );

  const data = await response.json();

  if (!response.ok || !data.success || !data.data?.url) {
    throw new Error(data.error?.message || "Poster upload failed.");
  }

  return data.data.url;
}

loginForm.addEventListener("submit",async event => {
  event.preventDefault();

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  loginMessage.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth,email,password);
  } catch(error) {
    loginMessage.textContent = "Login failed: " + error.message;
  }
});

onAuthStateChanged(auth,async user => {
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

logoutBtn.addEventListener("click",async () => {
  await signOut(auth);
  movieForm.reset();
  editingId = null;
  movieForm.querySelector('button[type="submit"]').textContent = "ADD MOVIE";
  posterUploadMessage.textContent = "";
  showPosterPreview("");
});

refreshStatsBtn.addEventListener("click",loadRealStats);

async function loadMovies() {
  adminMovieList.innerHTML = "<p>Loading movies...</p>";

  try {
    const snapshot = await getDocs(collection(db,"movies"));
    movies = snapshot.docs.map(item => ({id:item.id,...item.data()}));
    showAdminMovies();
  } catch(error) {
    adminMovieList.textContent = "Error loading movies: " + error.message;
  }
}

async function loadRealStats() {
  siteTrafficValue.textContent = "Loading...";
  totalMovieViews.textContent = "Loading...";
  statsMessage.textContent = "";

  try {
    const siteSnapshot = await getDoc(doc(db,"siteStats","traffic"));
    const traffic = siteSnapshot.exists()
      ? Number(siteSnapshot.data().views || 0) : 0;

    const movieSnapshot = await getDocs(collection(db,"movieStats"));
    realMovieStats.clear();

    let total = 0;

    movieSnapshot.forEach(item => {
      const views = Number(item.data().views || 0);
      realMovieStats.set(item.id,views);
      total += views;
    });

    siteTrafficValue.textContent = traffic.toLocaleString();
    totalMovieViews.textContent = total.toLocaleString();
    showAdminMovies();
  } catch(error) {
    siteTrafficValue.textContent = "Unavailable";
    totalMovieViews.textContent = "Unavailable";
    statsMessage.textContent = "Statistics error: " + error.message;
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

    const category = document.createElement("p");
    category.textContent = "Category: " + (movie.category || "");

    const display = document.createElement("p");
    display.textContent =
      "Display Views: " + (movie.displayViews || "0") +
      " | Recommendation: " + (movie.displayRecommendation || "0%");

    const real = document.createElement("p");
    real.textContent =
      "REAL MOVIE VIEWS: " + (realMovieStats.get(movie.id) || 0).toLocaleString();

    const editBtn = document.createElement("button");
    editBtn.textContent = "EDIT";
    editBtn.onclick = () => editMovie(movie.id);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "DELETE";
    deleteBtn.onclick = () => removeMovie(movie.id);

    item.append(title,category,display,real,editBtn,deleteBtn);
    adminMovieList.appendChild(item);
  });
}

movieForm.addEventListener("submit",async event => {
  event.preventDefault();

  const submitBtn = movieForm.querySelector('button[type="submit"]');

  const movieData = {
    title:document.getElementById("movieTitle").value.trim(),
    category:document.getElementById("movieCategory").value,
    poster:posterUrlInput.value.trim(),
    description:document.getElementById("movieDescription").value.trim(),
    displayViews:document.getElementById("displayViews").value.trim(),
    displayRecommendation:document.getElementById("displayRecommendation").value.trim(),
    watchLink:document.getElementById("movieWatch").value.trim(),
    downloadLink:document.getElementById("movieDownload").value.trim()
  };

  if (!CATEGORIES.includes(movieData.category)) {
    alert("Please select one of the 13 categories.");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "SAVING...";

  try {
    const selectedFile = posterFileInput.files[0];

    if (selectedFile) {
      posterUploadMessage.textContent = "Uploading poster...";
      movieData.poster = await uploadPosterToImgBB(selectedFile);
      posterUploadMessage.textContent = "Poster uploaded successfully!";
    }

    if (editingId) {
      await updateDoc(doc(db,"movies",editingId),movieData);
      alert("Movie updated successfully!");
    } else {
      movieData.createdAt = Date.now();
      await addDoc(collection(db,"movies"),movieData);
      alert("Movie added successfully!");
    }

    movieForm.reset();
    editingId = null;
    submitBtn.textContent = "ADD MOVIE";
    posterUploadMessage.textContent = "";
    showPosterPreview("");
    await loadMovies();

  } catch(error) {
    alert("Error saving movie: " + error.message);
    submitBtn.textContent = editingId ? "UPDATE MOVIE" : "ADD MOVIE";
  }

  submitBtn.disabled = false;
});

function editMovie(id) {
  const movie = movies.find(item => item.id === id);
  if (!movie) return;

  editingId = id;

  document.getElementById("movieTitle").value = movie.title || "";
  document.getElementById("movieCategory").value =
    CATEGORIES.includes(movie.category) ? movie.category : "";

  posterUrlInput.value = movie.poster || "";
  posterFileInput.value = "";

  document.getElementById("movieDescription").value = movie.description || "";
  document.getElementById("displayViews").value = movie.displayViews || "0";
  document.getElementById("displayRecommendation").value =
    movie.displayRecommendation || "0%";
  document.getElementById("movieWatch").value = movie.watchLink || "";
  document.getElementById("movieDownload").value = movie.downloadLink || "";

  posterUploadMessage.textContent = "";
  showPosterPreview(movie.poster || "");

  movieForm.querySelector('button[type="submit"]').textContent = "UPDATE MOVIE";
  window.scrollTo(0,0);
}

async function removeMovie(id) {
  if (!confirm("Are you sure you want to delete this movie?")) return;

  try {
    await deleteDoc(doc(db,"movies",id));
    alert("Movie deleted successfully!");
    await loadMovies();
  } catch(error) {
    alert("Error deleting movie: " + error.message);
  }
}

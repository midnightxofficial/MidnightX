
import { db } from "./firebase.js";

import {
  doc,
  getDoc,
  setDoc,
  increment
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");
const openAd = params.get("openAd") === "1";

const poster = document.getElementById("detailPoster");
const title = document.getElementById("detailTitle");
const year = document.getElementById("detailYear");
const badges = document.getElementById("detailBadges");
const description = document.getElementById("detailDescription");
const detailStats = document.getElementById("detailStats");

const watchButton = document.getElementById("watchButton");
const downloadButton = document.getElementById("downloadButton");

// আগের Details SmartLink — অপরিবর্তিত
const SMART_LINK =
  "https://asiafilm.org/4/0cc745e7843fcc2f88f81c9bbf993a3d";

const adKey = "movieAdOpened_" + movieId;

// Website Traffic Counter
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

// Real Movie Views Counter
async function recordMovieView(id) {
  if (!id) return;

  const key = "midnightx_movie_view_" + id;

  try {
    if (sessionStorage.getItem(key) === "1") return;

    sessionStorage.setItem(key, "1");

    await setDoc(
      doc(db, "movieStats", id),
      { views: increment(1) },
      { merge: true }
    );

  } catch (error) {
    sessionStorage.removeItem(key);
    console.warn("Movie counter error:", error);
  }
}

function openSmartLinkOnce() {
  if (!openAd || !movieId) return;

  if (sessionStorage.getItem(adKey) === "1") {
    sessionStorage.removeItem(adKey);

    const cleanUrl =
      "movie.html?id=" + encodeURIComponent(movieId);

    window.history.replaceState(null, "", cleanUrl);
    return;
  }

  sessionStorage.setItem(adKey, "1");
  window.location.assign(SMART_LINK);
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted && movieId) {
    sessionStorage.removeItem(adKey);
  }
});

function openOptionsPage(movie, type) {
  sessionStorage.setItem(
    "midnightx_watch_" + movieId,
    movie.watchLink || ""
  );

  sessionStorage.setItem(
    "midnightx_download_" + movieId,
    movie.downloadLink || ""
  );

  window.location.href =
    "options.html?id=" +
    encodeURIComponent(movieId) +
    "&type=" + type;
}

function showMovie(movie) {
  poster.src = movie.poster || movie.posterUrl || "";
  poster.alt = movie.title || "Movie Poster";

  title.textContent = movie.title || "Untitled Movie";

  year.textContent =
    "Release Year: " +
    (movie.year || movie.releaseDate || "Not available");

  description.textContent =
    movie.description || "Movie details coming soon.";

  detailStats.textContent =
    "Views: " + (movie.displayViews || "0") +
    " | Recommendation: " +
    (movie.displayRecommendation || "0%");

  badges.innerHTML = "";

  const language = document.createElement("span");
  language.textContent =
    movie.language || "Language unavailable";

  const quality = document.createElement("span");
  quality.textContent =
    movie.quality || "Quality unavailable";

  badges.append(language, quality);

  watchButton.href =
    "options.html?id=" +
    encodeURIComponent(movieId) +
    "&type=watch";

  downloadButton.href =
    "options.html?id=" +
    encodeURIComponent(movieId) +
    "&type=download";

  watchButton.textContent = "WATCH ONLINE";
  downloadButton.textContent = "DOWNLOAD";

  watchButton.onclick = (event) => {
    event.preventDefault();
    openOptionsPage(movie, "watch");
  };

  downloadButton.onclick = (event) => {
    event.preventDefault();
    openOptionsPage(movie, "download");
  };
}

function showNotFound() {
  title.textContent = "Movie Not Found";
  year.textContent = "";
  description.textContent = "Please return to Homepage.";

  poster.src =
    "https://placehold.co/400x600?text=Movie+Not+Found";

  watchButton.removeAttribute("href");
  downloadButton.removeAttribute("href");
}

async function loadMovie() {
  if (!movieId) {
    showNotFound();
    return;
  }

  try {
    const movieRef = doc(db, "movies", movieId);
    const movieSnap = await getDoc(movieRef);

    if (movieSnap.exists()) {
      const movie = movieSnap.data();

      showMovie(movie);

      await Promise.all([
        recordSiteVisit(),
        recordMovieView(movieId)
      ]);

      openSmartLinkOnce();
      return;
    }

    const localMovies = JSON.parse(
      localStorage.getItem("moviebdMovies") || "[]"
    );

    const movie = localMovies.find(
      item => String(item.id) === String(movieId)
    );

    if (movie) {
      showMovie(movie);

      await Promise.all([
        recordSiteVisit(),
        recordMovieView(movieId)
      ]);

      openSmartLinkOnce();

    } else {
      showNotFound();
    }

  } catch (error) {
    console.error("Movie loading error:", error);

    const localMovies = JSON.parse(
      localStorage.getItem("moviebdMovies") || "[]"
    );

    const movie = localMovies.find(
      item => String(item.id) === String(movieId)
    );

    if (movie) {
      showMovie(movie);

      await Promise.all([
        recordSiteVisit(),
        recordMovieView(movieId)
      ]);

      openSmartLinkOnce();

    } else {
      showNotFound();
    }
  }
}

loadMovie();

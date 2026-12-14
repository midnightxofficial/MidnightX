
import { db } from "./firebase.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

const watchButton = document.getElementById("watchButton");
const downloadButton = document.getElementById("downloadButton");

const demoMovies = [
  {
    id: "1",
    title: "Avengers Endgame",
    year: 2019,
    language: "Hindi-English",
    quality: "4K",
    description: "Avengers Endgame is an action and superhero movie.",
    poster: "https://placehold.co/400x600/26344d/ffffff?text=AVENGERS"
  },
  {
    id: "2",
    title: "Jawan",
    year: 2023,
    language: "Hindi",
    quality: "1080p",
    description: "Jawan is an action thriller movie.",
    poster: "https://placehold.co/400x600/422a30/ffffff?text=JAWAN"
  },
  {
    id: "3",
    title: "3 Idiots",
    year: 2009,
    language: "Hindi",
    quality: "720p",
    description: "3 Idiots is a comedy drama movie.",
    poster: "https://placehold.co/400x600/315044/ffffff?text=3+IDIOTS"
  },
  {
    id: "4",
    title: "Interstellar",
    year: 2014,
    language: "English",
    quality: "4K",
    description: "Interstellar is a science fiction movie.",
    poster: "https://placehold.co/400x600/252d45/ffffff?text=INTERSTELLAR"
  }
];

function showMovie(movie) {
  document.getElementById("detailPoster").src =
    movie.poster || "https://placehold.co/400x600?text=No+Poster";

  document.getElementById("detailPoster").alt = movie.title || "Movie Poster";

  document.getElementById("detailTitle").textContent =
    movie.title || "Untitled Movie";

  document.getElementById("detailYear").textContent =
    "Release Year: " + (movie.year || "Not available");

  document.getElementById("detailDescription").textContent =
    movie.description || "Movie details coming soon.";

  document.getElementById("detailBadges").innerHTML = "";

  const language = document.createElement("span");
  language.textContent = movie.language || "Language unavailable";

  const quality = document.createElement("span");
  quality.textContent = movie.quality || "Quality unavailable";

  document.getElementById("detailBadges").append(language, quality);

  if (movie.watchLink) {
    watchButton.href = movie.watchLink;
    watchButton.target = "_blank";
    watchButton.rel = "noopener noreferrer";
    watchButton.textContent = "WATCH ONLINE";
  } else {
    watchButton.removeAttribute("href");
    watchButton.textContent = "LINK NOT AVAILABLE";
  }

  if (movie.downloadLink) {
    downloadButton.href = movie.downloadLink;
    downloadButton.target = "_blank";
    downloadButton.rel = "noopener noreferrer";
    downloadButton.textContent = "DOWNLOAD";
  } else {
    downloadButton.removeAttribute("href");
    downloadButton.textContent = "LINK NOT AVAILABLE";
  }
}

function showNotFound() {
  document.getElementById("detailTitle").textContent = "Movie Not Found";
  document.getElementById("detailYear").textContent = "";
  document.getElementById("detailDescription").textContent =
    "Please return to Homepage.";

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
      showMovie(movieSnap.data());
      return;
    }

    const localMovies = JSON.parse(
      localStorage.getItem("moviebdMovies") || "[]"
    );

    const movie = [
      ...localMovies,
      ...demoMovies
    ].find(item => String(item.id) === movieId);

    if (movie) {
      showMovie(movie);
    } else {
      showNotFound();
    }

  } catch (error) {
    console.error("Movie loading error:", error);
    showNotFound();
  }
}

loadMovie();


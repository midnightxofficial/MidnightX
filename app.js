
const demoMovies = [
  {
    id: 1,
    title: "Avengers Endgame",
    year: 2019,
    language: "Hindi-English",
    quality: "4K",
    category: "Action",
    poster: "https://placehold.co/400x600/26344d/ffffff?text=AVENGERS"
  },
  {
    id: 2,
    title: "Jawan",
    year: 2023,
    language: "Hindi",
    quality: "1080p",
    category: "Action",
    poster: "https://placehold.co/400x600/422a30/ffffff?text=JAWAN"
  },
  {
    id: 3,
    title: "3 Idiots",
    year: 2009,
    language: "Hindi",
    quality: "720p",
    category: "Comedy",
    poster: "https://placehold.co/400x600/315044/ffffff?text=3+IDIOTS"
  },
  {
    id: 4,
    title: "Interstellar",
    year: 2014,
    language: "English",
    quality: "4K",
    category: "Drama",
    poster: "https://placehold.co/400x600/252d45/ffffff?text=INTERSTELLAR"
  }
];

const movieGrid = document.getElementById("movieGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const noResults = document.getElementById("noResults");

let movies = [];

function showMovies(list) {
  movieGrid.innerHTML = "";
  noResults.hidden = list.length > 0;

  list.forEach(movie => {
    const card = document.createElement("div");
    card.className = "movie-card";

    const img = document.createElement("img");
    img.src = movie.poster || "";
    img.alt = movie.title || "Movie Poster";

    const info = document.createElement("div");
    info.className = "movie-info";

    const title = document.createElement("h3");
    title.textContent = movie.title || "Untitled";

    const details = document.createElement("p");
    details.textContent =
      (movie.year || "") + " | " + (movie.category || "");

    const badges = document.createElement("div");
    badges.className = "badges";

    const language = document.createElement("span");
    language.textContent = movie.language || "";

    const quality = document.createElement("span");
    quality.textContent = movie.quality || "";

    const button = document.createElement("button");
    button.className = "details-btn";
    button.textContent = "View Details";

    button.onclick = () => {
      window.location.href =
        "movie.html?id=" + encodeURIComponent(movie.id);
    };

    badges.append(language, quality);
    info.append(title, details, badges, button);
    card.append(img, info);
    movieGrid.appendChild(card);
  });
}

// ===== CATEGORY OPTIONS =====
function updateCategories() {
  const selectedCategory = categoryFilter.value;

  const categories = [
    ...new Set(
      movies
        .map(movie => movie.category)
        .filter(category => category)
    )
  ];

  categoryFilter.innerHTML =
    '<option value="all">All Categories</option>';

  categories.sort().forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });

  if (categories.includes(selectedCategory)) {
    categoryFilter.value = selectedCategory;
  }
}

// ===== SEARCH + CATEGORY FILTER =====
function filterMovies() {
  const searchValue = searchInput.value.toLowerCase().trim();
  const selectedCategory = categoryFilter.value;

  const filtered = movies.filter(movie => {
    const title = (movie.title || "").toLowerCase();
    const matchesSearch = title.includes(searchValue);

    const matchesCategory =
      selectedCategory === "all" ||
      movie.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  showMovies(filtered);
}

// ===== LOAD MOVIES =====
async function loadMovies() {
  const adminMovies = JSON.parse(
    localStorage.getItem("moviebdMovies") || "[]"
  );

  movies = [...adminMovies, ...demoMovies];
  updateCategories();
  filterMovies();

  try {
    const { db } = await import("./firebase.js");

    const { collection, getDocs } = await import(
      "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js"
    );

    const snapshot = await getDocs(collection(db, "movies"));

    const onlineMovies = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));

    movies = [...onlineMovies, ...adminMovies, ...demoMovies];

    updateCategories();
    filterMovies();

  } catch (error) {
    console.log("Firebase error:", error.message);
  }
}

// Search listener
searchInput.addEventListener("input", filterMovies);

// Category listener
categoryFilter.addEventListener("change", filterMovies);

// Start website
loadMovies();

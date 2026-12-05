
// =====================================
// E2 - SEM2 LEARNING HUB
// JavaScript Functionality
// =====================================


// 1. SUBJECT SEARCH FUNCTION

const searchInput = document.getElementById("subjectSearch");

const subjectCards = document.querySelectorAll(".subject-card");

const noResults = document.getElementById("noResults");


searchInput.addEventListener("input", function () {

    const searchValue = searchInput.value.toLowerCase().trim();

    let visibleCount = 0;

    subjectCards.forEach(function (card) {

        const subjectName = card.dataset.subject.toLowerCase();

        const subjectText = card.innerText.toLowerCase();

        if (
            subjectName.includes(searchValue) ||
            subjectText.includes(searchValue)
        ) {

            card.style.display = "block";

            visibleCount++;

        } else {

            card.style.display = "none";

        }

    });

    // No results message

    noResults.hidden = visibleCount !== 0;

});


// 2. SUBJECT CARD ANIMATION

const observer = new IntersectionObserver(function (entries) {

    entries.forEach(function (entry) {

        if (entry.isIntersecting) {

            entry.target.classList.add("show-card");

            observer.unobserve(entry.target);

        }

    });

}, {
    threshold: 0.15
});


subjectCards.forEach(function (card) {

    card.classList.add("hidden-card");

    observer.observe(card);

});


// 3. NAVBAR ACTIVE LINK

const navLinks = document.querySelectorAll(".navbar nav a");

navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.forEach(function (item) {

            item.classList.remove("active");

        });

        link.classList.add("active");

    });

});


// 4. CONSOLE MESSAGE

console.log("E2 - SEM2 Website Loaded Successfully!");

console.log("Welcome to E2 - SEM2 Learning Hub!");

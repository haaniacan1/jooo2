// State
let countries = [];
let quizQuestions = [];
let currentQuestionIndex = 0;
let score = 0;

// DOM Elements
const views = document.querySelectorAll('.view');
const navBtns = document.querySelectorAll('.nav-btn');
const grid = document.getElementById('countries-grid');
const searchInput = document.getElementById('search-input');
const totalCountriesEl = document.getElementById('total-countries');
const totalPopulationEl = document.getElementById('total-population');
const dirLoading = document.getElementById('dir-loading');

// Initialize
async function init() {
    setupNavigation();
    await fetchCountries();
    renderDirectory(countries);
    setupSearch();
    updateStats();
    setupQuiz();
}

// Navigation Logic
function setupNavigation() {
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;

            // Update active states
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            views.forEach(view => {
                view.classList.remove('active');
                if (view.id === target) {
                    view.classList.add('active');
                    // Add quick little fade-in reset
                    view.style.animation = 'none';
                    view.offsetHeight; /* trigger reflow */
                    view.style.animation = null;
                }
            });
        });
    });
}

// Fetch Data
async function fetchCountries() {
    try {
        const response = await fetch('https://restcountries.com/v3.1/region/asia');
        if (!response.ok) throw new Error('Failed to fetch data');
        const data = await response.json();

        // Sort alphabetically
        countries = data.sort((a, b) => a.name.common.localeCompare(b.name.common));

        dirLoading.classList.add('hidden');
    } catch (error) {
        console.error('Error fetching countries:', error);
        dirLoading.innerHTML = `<p style="color: var(--wrong-color);">Failed to load countries. Please check your connection and try again later.</p>`;
    }
}

// Directory Rendering
function renderDirectory(data) {
    grid.innerHTML = '';

    if (data.length === 0) {
        grid.innerHTML = `<div class="text-center" style="grid-column: 1 / -1; padding: 3rem;"><p class="text-muted">No countries found matching your search.</p></div>`;
        return;
    }

    data.forEach((country, index) => {
        const capital = country.capital ? country.capital[0] : 'N/A';
        const population = country.population.toLocaleString();

        const languages = country.languages ? Object.values(country.languages).join(', ') : 'N/A';
        const currencies = country.currencies ? Object.values(country.currencies).map(c => `${c.name} (${c.symbol})`).join(', ') : 'N/A';
        const flagUrl = country.flags.svg;

        const card = document.createElement('div');
        card.className = 'country-card fade-in';
        card.style.animationDelay = `${(index % 10) * 0.05}s`;

        card.innerHTML = `
            <img src="${flagUrl}" alt="Flag of ${country.name.common}" class="card-flag" loading="lazy">
            <div class="card-content">
                <h3 class="card-title">${country.name.common} <span>${country.flag || ''}</span></h3>
                <div class="card-detail">
                    <i class="fa-solid fa-city"></i>
                    <div><small>Capital</small><br><span>${capital}</span></div>
                </div>
                <div class="card-detail">
                    <i class="fa-solid fa-users"></i>
                    <div><small>Population</small><br><span>${population}</span></div>
                </div>
                <div class="card-detail">
                    <i class="fa-solid fa-language"></i>
                    <div><small>Languages</small><br><span>${languages}</span></div>
                </div>
                <div class="card-detail">
                    <i class="fa-solid fa-money-bill"></i>
                    <div><small>Currencies</small><br><span>${currencies}</span></div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Search Logic
function setupSearch() {
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();

        const filtered = countries.filter(country => {
            const name = country.name.common.toLowerCase();
            const capital = country.capital ? country.capital[0].toLowerCase() : '';
            const languages = country.languages ? Object.values(country.languages).join(', ').toLowerCase() : '';

            return name.includes(term) || capital.includes(term) || languages.includes(term);
        });

        renderDirectory(filtered);
    });
}

// Update Stats
function updateStats() {
    if (countries.length === 0) return;

    // Animate stats
    const totalPop = countries.reduce((sum, country) => sum + country.population, 0);

    animateNumber(totalCountriesEl, countries.length, 1500);

    // Format large numbers
    const popFormatted = totalPop > 1000000000
        ? (totalPop / 1000000000).toFixed(2) + ' Billion'
        : (totalPop / 1000000).toFixed(1) + ' Million';

    // For population, we just set the text since animating to billions looks messy
    totalPopulationEl.textContent = '0';
    setTimeout(() => {
        totalPopulationEl.textContent = popFormatted;
        totalPopulationEl.classList.add('fade-in');
    }, 500);
}

function animateNumber(element, final, duration) {
    let start = 0;
    const step = final / (duration / 16);

    const timer = setInterval(() => {
        start += step;
        if (start >= final) {
            clearInterval(timer);
            element.textContent = final;
        } else {
            element.textContent = Math.floor(start);
        }
    }, 16);
}


/* ===========================
   QUIZ LOGIC
=========================== */
const quizSetup = document.getElementById('quiz-setup');
const quizActive = document.getElementById('quiz-active');
const quizResults = document.getElementById('quiz-results');
const startBtn = document.getElementById('start-quiz-btn');
const restartBtn = document.getElementById('restart-quiz-btn');

function setupQuiz() {
    startBtn.addEventListener('click', startQuiz);
    restartBtn.addEventListener('click', startQuiz);
}

function startQuiz() {
    if (countries.length < 4) return; // need enough data

    score = 0;
    currentQuestionIndex = 0;
    generateQuestions();

    quizSetup.classList.add('hidden');
    quizResults.classList.add('hidden');
    quizActive.classList.remove('hidden');

    showQuestion();
}

function generateQuestions() {
    quizQuestions = [];
    const numQuestions = 10;

    const questionTypes = ['capital', 'currency', 'language', 'flag'];

    for (let i = 0; i < numQuestions; i++) {
        // Pick random type
        const type = questionTypes[Math.floor(Math.random() * questionTypes.length)];

        // Pick a random correct country that has the required data
        let correctCountry;
        let valid = false;
        while (!valid) {
            correctCountry = getRandomItem(countries);
            if (type === 'capital' && correctCountry.capital && correctCountry.capital.length > 0) valid = true;
            if (type === 'currency' && correctCountry.currencies) valid = true;
            if (type === 'language' && correctCountry.languages) valid = true;
            if (type === 'flag' && correctCountry.flags && correctCountry.flags.svg) valid = true;
        }

        // Generate options (1 correct, 3 wrong)
        const options = [];
        const correctVal = getCountryDetail(correctCountry, type);
        options.push({ text: correctVal, isCorrect: true });

        // Add 3 random wrong options
        while (options.length < 4) {
            const wrongCountry = getRandomItem(countries);
            if (wrongCountry.name.common === correctCountry.name.common) continue;

            const wrongVal = getCountryDetail(wrongCountry, type);
            // Ensure no duplicates and it exists
            if (wrongVal && wrongVal !== 'N/A' && !options.some(o => o.text === wrongVal)) {
                options.push({ text: wrongVal, isCorrect: false });
            }
        }

        // Shuffle options
        options.sort(() => Math.random() - 0.5);

        // Formulate question text
        let qText = '';
        let mediaUrl = null;
        let flagEmoji = correctCountry.flag || '';

        switch (type) {
            case 'capital':
                qText = `What is the capital city of ${correctCountry.name.common}? ${flagEmoji}`;
                break;
            case 'currency':
                qText = `Which currency is used in ${correctCountry.name.common}? ${flagEmoji}`;
                break;
            case 'language':
                qText = `Which of these languages is natively spoken in ${correctCountry.name.common}? ${flagEmoji}`;
                break;
            case 'flag':
                qText = `Which country does this flag belong to?`;
                mediaUrl = correctCountry.flags.svg;
                break;
        }

        quizQuestions.push({
            question: qText,
            media: mediaUrl,
            options: options
        });
    }
}

function getCountryDetail(country, type) {
    if (type === 'capital') return country.capital ? country.capital[0] : null;
    if (type === 'currency') return country.currencies ? Object.values(country.currencies)[0].name : null;
    if (type === 'language') return country.languages ? Object.values(country.languages)[0] : null;
    if (type === 'flag') return country.name.common;
    return null;
}

function getRandomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function showQuestion() {
    const qData = quizQuestions[currentQuestionIndex];

    document.getElementById('quiz-score').textContent = score;
    document.getElementById('quiz-current-q').textContent = currentQuestionIndex + 1;

    // Add quick fade animation
    const questionBox = document.querySelector('.question-box');
    questionBox.classList.remove('fade-in');
    void questionBox.offsetWidth; // trigger reflow
    questionBox.classList.add('fade-in');

    document.getElementById('quiz-question').textContent = qData.question;

    const mediaContainer = document.getElementById('quiz-media');
    const flagImg = document.getElementById('quiz-flag-img');

    if (qData.media) {
        mediaContainer.classList.remove('hidden');
        flagImg.src = qData.media;
    } else {
        mediaContainer.classList.add('hidden');
    }

    const optionsContainer = document.getElementById('quiz-options');
    optionsContainer.innerHTML = '';

    qData.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn fade-in';
        btn.style.animationDelay = `${idx * 0.1}s`;
        btn.textContent = opt.text;
        btn.onclick = () => handleAnswer(btn, opt.isCorrect);
        optionsContainer.appendChild(btn);
    });
}

function handleAnswer(btn, isCorrect) {
    // Disable all options
    const allBtns = document.querySelectorAll('.option-btn');
    allBtns.forEach(b => {
        b.disabled = true;
        b.style.pointerEvents = 'none';

        // Show correct answer anyway
        const isThisCorrect = quizQuestions[currentQuestionIndex].options.find(o => o.text === b.textContent).isCorrect;
        if (isThisCorrect) {
            b.classList.add('correct');
            if (b !== btn) {
                b.innerHTML += ' <i class="fa-solid fa-check float-right"></i>';
            }
        }
    });

    if (isCorrect) {
        score++;
        btn.classList.add('correct');
        btn.innerHTML += ' <i class="fa-solid fa-check float-right"></i>';
    } else {
        btn.classList.add('wrong');
        btn.innerHTML += ' <i class="fa-solid fa-xmark float-right"></i>';
    }

    document.getElementById('quiz-score').textContent = score;

    setTimeout(() => {
        currentQuestionIndex++;
        if (currentQuestionIndex < quizQuestions.length) {
            showQuestion();
        } else {
            showResults();
        }
    }, 1500);
}

function showResults() {
    quizActive.classList.add('hidden');
    quizResults.classList.remove('hidden');

    // Animate score
    const scoreVal = document.getElementById('final-score-val');
    animateNumber(scoreVal, score, 1000);

    const feedback = document.getElementById('quiz-feedback');
    feedback.classList.remove('fade-in');
    void feedback.offsetWidth;
    feedback.classList.add('fade-in');
    feedback.style.animationDelay = '1s';

    if (score === 10) feedback.textContent = "Perfect! You're a true Asia expert!";
    else if (score >= 7) feedback.textContent = "Great job! You know your geography well.";
    else if (score >= 4) feedback.textContent = "Good try! There's always room to learn more.";
    else feedback.textContent = "Time to brush up on your Asian geography!";
}

// Start app
document.addEventListener('DOMContentLoaded', init);

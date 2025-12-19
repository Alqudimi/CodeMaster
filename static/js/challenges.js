// Challenges Page JavaScript
let challenges = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
    loadChallenges();
    loadProgress();
    setupEventListeners();
});

function setupEventListeners() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderChallenges();
        });
    });

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            renderChallenges(e.target.value);
        });
    }
}

async function loadChallenges() {
    try {
        const response = await fetch('/api/challenges');
        challenges = await response.json();
        updateCounts();
        renderChallenges();
    } catch (error) {
        console.error('Error loading challenges:', error);
        document.getElementById('challenges-container').innerHTML = `
            <div class="loading-spinner">
                <p style="color: white;">حدث خطأ في تحميل التحديات</p>
            </div>
        `;
    }
}

function updateCounts() {
    const all = challenges.length;
    const beginner = challenges.filter(c => c.difficulty === 'مبتدئ').length;
    const intermediate = challenges.filter(c => c.difficulty === 'متوسط').length;
    const advanced = challenges.filter(c => c.difficulty === 'متقدم').length;

    document.getElementById('count-all').textContent = all;
    document.getElementById('count-beginner').textContent = beginner;
    document.getElementById('count-intermediate').textContent = intermediate;
    document.getElementById('count-advanced').textContent = advanced;
}

function renderChallenges(searchTerm = '') {
    let filtered = challenges;

    if (currentFilter !== 'all') {
        filtered = filtered.filter(c => c.difficulty === currentFilter);
    }

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(c => 
            c.title.toLowerCase().includes(term) || 
            c.description.toLowerCase().includes(term)
        );
    }

    const container = document.getElementById('challenges-container');

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="loading-spinner">
                <p style="color: white;">لا توجد تحديات تطابق البحث</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(challenge => `
        <div class="challenge-card ${getDifficultyClass(challenge.difficulty)} ${challenge.completed ? 'completed' : ''}"
             onclick="window.location.href='/challenge?id=${challenge.id}'">
            <div class="challenge-card-header">
                <div>
                    <h3 class="challenge-card-title">${challenge.title}</h3>
                </div>
                <span class="challenge-card-difficulty">${challenge.difficulty}</span>
            </div>
            <p class="challenge-card-description">${challenge.description}</p>
            <div class="challenge-card-footer">
                <span class="challenge-card-points">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                        <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24l-7.19-.61z"/>
                    </svg>
                    ${challenge.points} نقطة
                </span>
                ${challenge.completed ? '<span class="challenge-card-status">✓ مكتمل</span>' : ''}
            </div>
        </div>
    `).join('');
}

function getDifficultyClass(difficulty) {
    if (difficulty === 'مبتدئ') return 'beginner';
    if (difficulty === 'متوسط') return 'intermediate';
    if (difficulty === 'متقدم') return 'advanced';
    return '';
}

async function loadProgress() {
    try {
        const response = await fetch('/api/progress');
        const progress = await response.json();
        
        document.getElementById('progress-text').textContent = `${progress.completed_count}/${progress.total_challenges}`;
        document.getElementById('points-text').textContent = progress.total_points;
    } catch (error) {
        console.error('Error loading progress:', error);
    }
}

// Home Page JavaScript
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/challenges');
        const challenges = await response.json();
        
        document.getElementById('total-challenges-home').textContent = challenges.length;
        
        await loadProgress();
    } catch (error) {
        console.error('Error loading data:', error);
    }
});

async function loadProgress() {
    try {
        const response = await fetch('/api/progress');
        const progress = await response.json();
        
        const progressText = document.getElementById('progress-text');
        const pointsText = document.getElementById('points-text');
        
        if (progressText) {
            progressText.textContent = `${progress.completed_count}/${progress.total_challenges}`;
        }
        if (pointsText) {
            pointsText.textContent = progress.total_points;
        }
    } catch (error) {
        console.error('Error loading progress:', error);
    }
}

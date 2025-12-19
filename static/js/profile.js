// Profile Page JavaScript
document.addEventListener('DOMContentLoaded', () => {
    loadProgress();
    loadChallenges();
    setupEventListeners();
});

function setupEventListeners() {
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', resetProgress);
    }
}

async function loadProgress() {
    try {
        const response = await fetch('/api/progress');
        const progress = await response.json();
        
        // Update header stats
        document.getElementById('progress-text').textContent = `${progress.completed_count}/${progress.total_challenges}`;
        document.getElementById('points-text').textContent = progress.total_points;
        
        // Update profile stats
        document.getElementById('completed-count').textContent = progress.completed_count;
        document.getElementById('total-points').textContent = progress.total_points;
        document.getElementById('completion-percentage').textContent = `${progress.completion_percentage}%`;
        
        // Update circular progress
        document.getElementById('progress-number').textContent = progress.completed_count;
        updateCircularProgress(progress.completion_percentage);
        
        // Update progress message
        const messageEl = document.getElementById('progress-message');
        if (progress.completed_count === 0) {
            messageEl.textContent = 'ابدأ رحلتك الآن!';
        } else if (progress.completed_count < 10) {
            messageEl.textContent = 'بداية رائعة! استمر!';
        } else if (progress.completed_count < 20) {
            messageEl.textContent = 'أداء ممتاز! أنت في الطريق الصحيح!';
        } else if (progress.completed_count < 25) {
            messageEl.textContent = 'مذهل! أنت قريب من الإنجاز الكامل!';
        } else {
            messageEl.textContent = '🎉 تهانينا! أنجزت جميع التحديات!';
        }
        
        // Update achievements
        updateAchievements(progress.completed_count);
        
    } catch (error) {
        console.error('Error loading progress:', error);
    }
}

function updateCircularProgress(percentage) {
    const circle = document.getElementById('progress-ring');
    const circumference = 2 * Math.PI * 85;
    const offset = circumference - (percentage / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

function updateAchievements(completed) {
    const achievements = document.querySelectorAll('.achievement');
    
    if (completed >= 1 && achievements[0]) achievements[0].classList.remove('locked');
    if (completed >= 5 && achievements[1]) achievements[1].classList.remove('locked');
    if (completed >= 10 && achievements[2]) achievements[2].classList.remove('locked');
    if (completed >= 20 && achievements[3]) achievements[3].classList.remove('locked');
    if (completed >= 25 && achievements[4]) achievements[4].classList.remove('locked');
}

async function loadChallenges() {
    try {
        const response = await fetch('/api/challenges');
        const challenges = await response.json();
        
        // Count by difficulty
        const beginnerTotal = challenges.filter(c => c.difficulty === 'مبتدئ').length;
        const intermediateTotal = challenges.filter(c => c.difficulty === 'متوسط').length;
        const advancedTotal = challenges.filter(c => c.difficulty === 'متقدم').length;
        
        const beginnerCompleted = challenges.filter(c => c.difficulty === 'مبتدئ' && c.completed).length;
        const intermediateCompleted = challenges.filter(c => c.difficulty === 'متوسط' && c.completed).length;
        const advancedCompleted = challenges.filter(c => c.difficulty === 'متقدم' && c.completed).length;
        
        // Update counts
        document.getElementById('beginner-count').textContent = `${beginnerCompleted}/${beginnerTotal}`;
        document.getElementById('intermediate-count').textContent = `${intermediateCompleted}/${intermediateTotal}`;
        document.getElementById('advanced-count').textContent = `${advancedCompleted}/${advancedTotal}`;
        
        // Update progress bars
        const beginnerPercent = beginnerTotal > 0 ? (beginnerCompleted / beginnerTotal) * 100 : 0;
        const intermediatePercent = intermediateTotal > 0 ? (intermediateCompleted / intermediateTotal) * 100 : 0;
        const advancedPercent = advancedTotal > 0 ? (advancedCompleted / advancedTotal) * 100 : 0;
        
        document.getElementById('beginner-progress').style.width = `${beginnerPercent}%`;
        document.getElementById('intermediate-progress').style.width = `${intermediatePercent}%`;
        document.getElementById('advanced-progress').style.width = `${advancedPercent}%`;
        
        // Update recent activity
        updateRecentActivity(challenges.filter(c => c.completed));
        
    } catch (error) {
        console.error('Error loading challenges:', error);
    }
}

function updateRecentActivity(completedChallenges) {
    const activityList = document.getElementById('activity-list');
    
    if (completedChallenges.length === 0) {
        activityList.innerHTML = `
            <div class="no-activity">
                <p>لا يوجد نشاط حتى الآن. ابدأ بحل تحدي!</p>
            </div>
        `;
        return;
    }
    
    // Show last 5 completed challenges
    const recent = completedChallenges.slice(-5).reverse();
    activityList.innerHTML = recent.map(challenge => `
        <div class="activity-item">
            <div class="activity-title">✓ ${challenge.title}</div>
            <div class="activity-time">حصلت على ${challenge.points} نقطة</div>
        </div>
    `).join('');
}

async function resetProgress() {
    if (!confirm('هل أنت متأكد؟ سيتم حذف جميع تقدمك ونقاطك!')) {
        return;
    }
    
    try {
        const response = await fetch('/api/progress/reset', {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('تم إعادة تعيين التقدم بنجاح!');
            location.reload();
        } else {
            alert('حدث خطأ في إعادة التعيين');
        }
    } catch (error) {
        console.error('Error resetting progress:', error);
        alert('حدث خطأ في إعادة التعيين');
    }
}

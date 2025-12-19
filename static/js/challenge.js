// Challenge Page JavaScript
let currentChallenge = null;
let codeEditor = null;
const challengeId = new URLSearchParams(window.location.search).get('id');

document.addEventListener('DOMContentLoaded', () => {
    if (!challengeId) {
        window.location.href = '/challenges';
        return;
    }
    
    initializeCodeEditor();
    loadChallenge();
    loadProgress();
    setupEventListeners();
});

function initializeCodeEditor() {
    const textarea = document.getElementById('code-editor');
    codeEditor = CodeMirror.fromTextArea(textarea, {
        mode: 'python',
        theme: 'material-ocean',
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        lineWrapping: true,
        matchBrackets: true,
        autoCloseBrackets: true,
        styleActiveLine: true
    });
}

function setupEventListeners() {
    document.getElementById('run-code-btn').addEventListener('click', runCode);
    document.getElementById('reset-code-btn').addEventListener('click', resetCode);
}

async function loadChallenge() {
    try {
        const response = await fetch(`/api/challenges/${challengeId}`);
        currentChallenge = await response.json();
        
        document.getElementById('challenge-title').textContent = currentChallenge.title;
        document.getElementById('challenge-description').textContent = currentChallenge.description;
        document.getElementById('challenge-difficulty').textContent = currentChallenge.difficulty;
        document.getElementById('challenge-difficulty').className = `challenge-difficulty-badge ${currentChallenge.difficulty}`;
        document.getElementById('challenge-points').textContent = currentChallenge.points;
        
        document.getElementById('challenge-instructions').innerHTML = marked(currentChallenge.instructions);
        
        codeEditor.setValue(currentChallenge.starter_code);
        
    } catch (error) {
        console.error('Error loading challenge:', error);
        alert('حدث خطأ في تحميل التحدي');
        window.location.href = '/challenges';
    }
}

function marked(text) {
    return text
        .replace(/## (.*)/g, '<h2>$1</h2>')
        .replace(/```python\n([\s\S]*?)\n```/g, '<pre><code>$1</code></pre>')
        .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/- (.*)/g, '<li>$1</li>')
        .replace(/\n\n/g, '<br><br>');
}

async function runCode() {
    if (!currentChallenge) return;
    
    const button = document.getElementById('run-code-btn');
    button.disabled = true;
    const originalText = button.innerHTML;
    button.innerHTML = `
        <svg class="btn-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
        </svg>
        <span>جاري التنفيذ...</span>
    `;
    
    const code = codeEditor.getValue();
    
    try {
        const response = await fetch('/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                challenge_id: currentChallenge.id,
                code: code
            })
        });
        
        const data = await response.json();
        displayResults(data);
        
        if (data.challenge_completed) {
            await loadProgress();
            showSuccessConfetti();
        }
        
    } catch (error) {
        console.error('Error running code:', error);
        alert('حدث خطأ في تنفيذ الكود');
    } finally {
        button.disabled = false;
        button.innerHTML = originalText;
    }
}

function displayResults(data) {
    const resultsSection = document.getElementById('results-section');
    const resultsContent = document.getElementById('results-content');
    
    resultsSection.style.display = 'block';
    
    const result = data.result;
    const isSuccess = result.success;
    
    let html = '';
    
    if (result.error) {
        html = `
            <div class="result-error-card">
                <h4 class="result-title">❌ خطأ في الكود</h4>
                <pre class="result-message">${result.error}</pre>
            </div>
        `;
    } else {
        html = `
            <div class="${isSuccess ? 'result-success-card' : 'result-error-card'}">
                <h4 class="result-title">
                    ${isSuccess ? '🎉 ممتاز! جميع الاختبارات نجحت!' : '❌ بعض الاختبارات فشلت'}
                </h4>
                <p class="result-message">
                    ${isSuccess ? `لقد حصلت على ${data.points_earned} نقطة! 🏆<br>إجمالي نقاطك: ${data.total_points}` : 
                                  `نجحت في ${result.passed} من أصل ${result.total} اختبار`}
                </p>
            </div>
            
            <div class="test-results">
                ${result.test_results.map(test => `
                    <div class="test-case-card ${test.passed ? 'passed' : 'failed'}">
                        <div class="test-case-header">
                            <span>اختبار ${test.test_number}</span>
                            <span class="test-status ${test.passed ? 'passed' : 'failed'}">
                                ${test.passed ? '✓ نجح' : '✗ فشل'}
                            </span>
                        </div>
                        <div class="test-details">
                            <div><strong>المدخلات:</strong> ${JSON.stringify(test.input, null, 2)}</div>
                            <div><strong>النتيجة المتوقعة:</strong> ${JSON.stringify(test.expected)}</div>
                            <div><strong>النتيجة الفعلية:</strong> ${JSON.stringify(test.actual)}</div>
                            ${test.error ? `<div style="color: #EF4444;"><strong>خطأ:</strong> ${test.error}</div>` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    resultsContent.innerHTML = html;
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function resetCode() {
    if (currentChallenge && confirm('هل تريد إعادة تعيين الكود إلى الحالة الأولية؟')) {
        codeEditor.setValue(currentChallenge.starter_code);
        document.getElementById('results-section').style.display = 'none';
    }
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

function showSuccessConfetti() {
    // Simple success animation
    const body = document.body;
    body.style.animation = 'none';
    setTimeout(() => {
        body.style.animation = 'success-pulse 0.5s ease-out';
    }, 10);
}

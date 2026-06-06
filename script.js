const storageKeys = {
    matches: 'practiceApp_matches',
    tasks: 'practiceApp_tasks',
    memos: 'practiceApp_memos',
    practice: 'practiceApp_practice',
};

const sections = document.querySelectorAll('.page-section');
const tabButtons = document.querySelectorAll('.tab-button');
const totalSets = document.getElementById('totalSets');

function updatePointInputs() {
    const sets = parseInt(totalSets.value) || 0;
    pointInputs.innerHTML = '';

    if (sets === 0) return;

    for (let i = 1; i <= sets; i++) {
        const label = document.createElement('label');
        label.textContent = `セット${i}の点数`;
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = '例: 11-8';
        input.className = 'point-input';
        input.pattern = '\\d+-\\d+';

        label.appendChild(input);
        pointInputs.appendChild(label);
    }
}

totalSets.addEventListener('input', updatePointInputs);

let matches = [];
let tasks = [];
let memos = [];
let practicePlans = [];

const ctx = document.getElementById('winrateChart').getContext('2d');
const winrateChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [
            {
                label: '勝率 (%)',
                data: [],
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37,99,235,0.2)',
                fill: true,
                tension: 0.35,
                pointRadius: 4,
            },
        ],
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: {
                min: 0,
                max: 100,
                ticks: {
                    callback: value => `${value}%`,
                },
            },
        },
    },
});

function showSection(sectionId) {
    sections.forEach(section => {
        section.classList.toggle('active', section.id === sectionId);
    });
    tabButtons.forEach(button => {
        button.classList.toggle('active', button.dataset.section === sectionId);
    });
}

function loadStorage(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

function saveStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function updateMatchList() {
    matchList.innerHTML = '';
    matches.slice().reverse().forEach(match => {
        const li = document.createElement('li');
        li.innerHTML = `
            <strong>${match.date} - ${match.result === 'win' ? '勝ち' : match.result === 'lose' ? '負け' : '引き分け'}</strong>
            <div>対戦校: ${match.opponentSchool || '―'}</div>
            <div>対戦相手: ${match.opponentName || '―'}</div>
            <div>ラバー種類: ${match.rubberType || '―'}</div>
            <div>セット数: ${match.totalSets || '―'}</div>
            <div>各セット点数: ${match.pointScore || '―'}</div>
            <div>反省: ${match.note || 'なし'}</div>
        `;
        matchList.appendChild(li);
    });
}

function updateTaskList() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
        taskList.innerHTML = '<li>まだ課題や反省点はありません。</li>';
        return;
    }
    tasks.slice().reverse().forEach(task => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${task.date}</strong><div>${task.text}</div>`;
        taskList.appendChild(li);
    });
}

function updateMemoList() {
    memoList.innerHTML = '';
    if (memos.length === 0) {
        memoList.innerHTML = '<li>メモがありません。</li>';
        return;
    }
    memos.slice().reverse().forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${item.date}</strong><div>${item.text}</div>`;
        memoList.appendChild(li);
    });
}

function updatePracticeList() {
    practiceList.innerHTML = '';
    if (practicePlans.length === 0) {
        practiceList.innerHTML = '<li>練習予定がありません。</li>';
        return;
    }
    practicePlans.slice().reverse().forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${item.date}</strong><div>${item.text}</div>`;
        practiceList.appendChild(li);
    });
}

function updateWinrate() {
    const total = matches.length;
    const winCount = matches.filter(match => match.result === 'win').length;
    const rate = total > 0 ? Math.round((winCount / total) * 100) : 0;
    latestWinRate.textContent = `${rate}%`;
    totalMatches.textContent = total;

    const labels = [];
    const dataset = [];
    let wins = 0;
    matches.forEach((match, index) => {
        if (match.result === 'win') wins += 1;
        const pointRate = Math.round((wins / (index + 1)) * 100);
        labels.push(match.date || `試合 ${index + 1}`);
        dataset.push(pointRate);
    });

    winrateChart.data.labels = labels;
    winrateChart.data.datasets[0].data = dataset;
    winrateChart.update();
}

function refreshAll() {
    updateMatchList();
    updateTaskList();
    updateMemoList();
    updatePracticeList();
    updateWinrate();
}

function addTask(text) {
    if (!text.trim()) return;
    tasks.push({
        date: new Date().toLocaleDateString(),
        text: text.trim(),
    });
    saveStorage(storageKeys.tasks, tasks);
}

function init() {
    matches = loadStorage(storageKeys.matches);
    tasks = loadStorage(storageKeys.tasks);
    memos = loadStorage(storageKeys.memos);
    practicePlans = loadStorage(storageKeys.practice);
    refreshAll();
}

tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        showSection(button.dataset.section);
    });
});

matchForm.addEventListener('submit', event => {
    event.preventDefault();
    const date = document.getElementById('matchDate').value;
    const opponentSchool = document.getElementById('opponentSchool').value.trim();
    const opponentName = document.getElementById('opponentName').value.trim();
    const rubberType = document.getElementById('rubberType').value;
    const result = document.getElementById('matchResult').value;
    const totalSetsVal = document.getElementById('totalSets').value;

    const pointInputsList = pointInputs.querySelectorAll('.point-input');
    const pointScore = [];
    for (let input of pointInputsList) {
        const score = input.value.trim();
        if (score) pointScore.push(score);
    }
    const pointScoreStr = pointScore.join(', ');

    const note = document.getElementById('matchNote').value.trim();

    matches.push({ date, opponentSchool, opponentName, rubberType, result, totalSets: totalSetsVal, pointScore: pointScoreStr, note });
    saveStorage(storageKeys.matches, matches);
    if (note) {
        addTask(note);
    }
    matchForm.reset();
    pointInputs.innerHTML = '';
    refreshAll();
    showSection('matches');
});

memoForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = document.getElementById('memoText').value.trim();
    if (!text) return;
    memos.push({ date: new Date().toLocaleDateString(), text });
    saveStorage(storageKeys.memos, memos);
    memoForm.reset();
    refreshAll();
    showSection('memo');
});

practiceForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = document.getElementById('practiceText').value.trim();
    if (!text) return;
    practicePlans.push({ date: new Date().toLocaleDateString(), text });
    saveStorage(storageKeys.practice, practicePlans);
    practiceForm.reset();
    refreshAll();
    showSection('practice');
});

init();
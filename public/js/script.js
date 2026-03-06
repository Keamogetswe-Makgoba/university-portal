document.addEventListener('DOMContentLoaded', () => {
    const topicArea = document.getElementById('topicDescription');
    const wordCountText = document.getElementById('wordCount');
    const submitBtn = document.getElementById('submitBtn');

    if (topicArea) {
        topicArea.addEventListener('input', () => {
            const words = topicArea.value.trim().split(/\s+/).filter(w => w.length > 0);
            const count = words.length;
            
            wordCountText.innerText = count;

            if (count > 500) {
                wordCountText.style.color = "red";
                submitBtn.disabled = true;
            } else {
                wordCountText.style.color = "black";
                submitBtn.disabled = (count === 0);
            }
        });
    }
});

// Fetch and display lecturers
async function loadLecturers() {
    const response = await fetch('/api/lecturers');
    const lecturers = await response.json();
    const grid = document.getElementById('lecturerGrid');

    grid.innerHTML = lecturers.map(l => `
        <div class="card">
            <h3>${l.name}</h3>
            <p class="field-tag">${l.field_of_study}</p>
            <div class="stats-container">
                <div class="stat-box">
                    <span class="stat-number">${l.confirmed_count}</span>
                    <span class="stat-label">Confirmed</span>
                </div>
                <div class="stat-box clickable" onclick="openModal(${l.id}, '${l.name}')">
                    <span class="stat-number highlight">${l.interested_count}</span>
                    <span class="stat-label">Interested (Apply)</span>
                </div>
            </div>
        </div>
    `).join('');
}

// 500-Word Counter Logic
const textarea = document.getElementById('topicDescription');
const wordCountDisplay = document.getElementById('wordCount');
const submitBtn = document.getElementById('submitBtn');

textarea.addEventListener('input', () => {
    const words = textarea.value.trim().split(/\s+/).filter(w => w.length > 0);
    const count = words.length;
    wordCountDisplay.innerText = count;

    if (count > 0 && count <= 500) {
        wordCountDisplay.style.color = "green";
        submitBtn.disabled = false;
    } else {
        wordCountDisplay.style.color = "red";
        submitBtn.disabled = true;
    }
});

function openModal(id, name) {
    document.getElementById('interestModal').style.display = "block";
    document.getElementById('modalLecturerId').value = id;
    document.getElementById('modalLecturerName').innerText = "Apply to " + name;
}

function closeModal() {
    document.getElementById('interestModal').style.display = "none";
}

window.onload = loadLecturers;
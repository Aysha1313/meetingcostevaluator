let people = [
    { id: 1, name: "Project Manager", cost: 75 },
    { id: 2, name: "Senior Developer", cost: 100 }
];
let currentId = 3;

const meetingLengthInput = document.getElementById('meeting-length');
const peopleListContainer = document.getElementById('people-list');
const newPersonNameInput = document.getElementById('new-person-name');
const newPersonCostInput = document.getElementById('new-person-cost');
const addPersonBtn = document.getElementById('add-person-btn');
const totalCostDisplay = document.getElementById('total-cost');

const agendaInput = document.getElementById('agenda');
const evaluateBtn = document.getElementById('evaluate-btn');
const saveBtn = document.getElementById('save-btn');
const evaluationResult = document.getElementById('evaluation-result');
const recommendationText = document.getElementById('recommendation-text');
const pastMeetingsList = document.getElementById('past-meetings-list');

function updateCost() {
    const minutes = parseFloat(meetingLengthInput.value) || 0;
    const hours = minutes / 60;
    const totalHourlyCost = people.reduce((sum, person) => sum + person.cost, 0);
    const totalCost = hours * totalHourlyCost;
    
    totalCostDisplay.textContent = `$${totalCost.toFixed(2)}`;
    return totalCost;
}

function renderPeople() {
    peopleListContainer.innerHTML = '';
    
    if (people.length === 0) {
        peopleListContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem 0;">No attendees added.</p>';
    }

    people.forEach(person => {
        const div = document.createElement('div');
        div.className = 'person-item';
        div.innerHTML = `
            <div class="person-info">
                <strong>${person.name}</strong>
                <span>$${person.cost}/hr</span>
            </div>
            <button class="remove-btn" onclick="removePerson(${person.id})">Remove</button>
        `;
        peopleListContainer.appendChild(div);
    });
    updateCost();
}

function addPerson() {
    const name = newPersonNameInput.value.trim();
    const cost = parseFloat(newPersonCostInput.value);
    
    if (name && !isNaN(cost) && cost >= 0) {
        people.push({ id: currentId++, name, cost });
        newPersonNameInput.value = '';
        newPersonCostInput.value = '';
        renderPeople();
    } else {
        alert("Please enter a valid name and hourly cost.");
    }
}

// Ensure removePerson is accessible globally for inline onclick
window.removePerson = function(id) {
    people = people.filter(p => p.id !== id);
    renderPeople();
}

addPersonBtn.addEventListener('click', addPerson);

// Allow adding person with Enter key
newPersonCostInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addPerson();
});

meetingLengthInput.addEventListener('input', updateCost);

evaluateBtn.addEventListener('click', async () => {
    const agenda = agendaInput.value.trim();
    if (!agenda) {
        alert("Please enter a one-line agenda.");
        return;
    }

    const cost = updateCost();
    evaluateBtn.textContent = "Evaluating...";
    evaluateBtn.disabled = true;

    try {
        const response = await fetch('/api/evaluate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ cost, agenda })
        });
        
        const data = await response.json();
        
        recommendationText.textContent = data.recommendation;
        evaluationResult.classList.remove('hidden');
    } catch (error) {
        alert("Error evaluating meeting. Ensure backend is running.");
        console.error(error);
    } finally {
        evaluateBtn.textContent = "Is this meeting worth it?";
        evaluateBtn.disabled = false;
    }
});

async function saveMeeting() {
    const agenda = agendaInput.value.trim();
    if (!agenda) {
        alert("Please enter a one-line agenda before saving.");
        return;
    }

    const cost = updateCost();
    const minutes = parseInt(meetingLengthInput.value) || 0;
    
    saveBtn.textContent = "Saving...";
    saveBtn.disabled = true;

    try {
        await fetch('/api/meetings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                agenda: agenda, 
                cost: cost,
                length_minutes: minutes,
                attendees_count: people.length
            })
        });
        
        agendaInput.value = '';
        evaluationResult.classList.add('hidden');
        await fetchPastMeetings();
    } catch (error) {
        alert("Error saving meeting. Ensure backend is running.");
        console.error(error);
    } finally {
        saveBtn.textContent = "Save Meeting";
        saveBtn.disabled = false;
    }
}

async function fetchPastMeetings() {
    try {
        const response = await fetch('/api/meetings');
        const meetings = await response.json();
        
        pastMeetingsList.innerHTML = '';
        
        if (meetings.length === 0) {
            pastMeetingsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem 0;">No past meetings saved yet.</p>';
            return;
        }

        meetings.forEach(m => {
            const div = document.createElement('div');
            div.className = 'past-meeting-item';
            div.innerHTML = `
                <div class="past-meeting-header">
                    <span class="past-meeting-agenda">${m.agenda}</span>
                    <span class="past-meeting-cost">$${m.cost.toFixed(2)}</span>
                </div>
                <div class="past-meeting-details">
                    ${m.length_minutes} minutes • ${m.attendees_count} attendee(s)
                </div>
            `;
            pastMeetingsList.appendChild(div);
        });
    } catch (error) {
        console.error("Error fetching meetings:", error);
        pastMeetingsList.innerHTML = '<p style="color: var(--danger); text-align: center;">Error loading past meetings.</p>';
    }
}

saveBtn.addEventListener('click', saveMeeting);

// Initial render
renderPeople();
fetchPastMeetings();

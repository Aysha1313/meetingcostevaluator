import { useState, useEffect, useMemo } from 'react'
import './index.css'

function App() {
  const [people, setPeople] = useState([
    { id: 1, name: "Project Manager", cost: 75 },
    { id: 2, name: "Senior Developer", cost: 100 }
  ]);
  const [nextId, setNextId] = useState(3);
  
  const [meetingLength, setMeetingLength] = useState(60);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonCost, setNewPersonCost] = useState('');
  
  const [agenda, setAgenda] = useState('');
  const [evaluation, setEvaluation] = useState(null); // { verdict, reason }
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [pastMeetings, setPastMeetings] = useState([]);

  const totalCost = useMemo(() => {
    const hours = (meetingLength || 0) / 60;
    const totalHourlyCost = people.reduce((sum, person) => sum + person.cost, 0);
    return hours * totalHourlyCost;
  }, [meetingLength, people]);

  const fetchPastMeetings = async () => {
    try {
      const response = await fetch('/api/meetings');
      const data = await response.json();
      setPastMeetings(data);
    } catch (error) {
      console.error("Error fetching meetings:", error);
    }
  };

  useEffect(() => {
    fetchPastMeetings();
  }, []);

  const addPerson = () => {
    const name = newPersonName.trim();
    const cost = parseFloat(newPersonCost);
    
    if (name && !isNaN(cost) && cost >= 0) {
      setPeople([...people, { id: nextId, name, cost }]);
      setNextId(nextId + 1);
      setNewPersonName('');
      setNewPersonCost('');
    } else {
      alert("Please enter a valid name and hourly cost.");
    }
  };

  const removePerson = (id) => {
    setPeople(people.filter(p => p.id !== id));
  };

  const handleEvaluate = async () => {
    if (!agenda.trim()) {
      alert("Please enter a one-line agenda.");
      return;
    }
    
    setIsEvaluating(true);
    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cost: totalCost,
          agenda: agenda.trim(),
          length_minutes: parseInt(meetingLength) || 0,
          attendees_count: people.length
        })
      });
      const data = await response.json();
      setEvaluation({ verdict: data.verdict, reason: data.reason });
    } catch (error) {
      alert("Error evaluating meeting.");
      console.error(error);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSave = async () => {
    if (!agenda.trim()) {
      alert("Please enter a one-line agenda before saving.");
      return;
    }

    setIsSaving(true);
    try {
      await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          agenda: agenda.trim(), 
          cost: totalCost,
          length_minutes: parseInt(meetingLength) || 0,
          attendees_count: people.length
        })
      });
      
      setAgenda('');
      setEvaluation(null);
      await fetchPastMeetings();
    } catch (error) {
      alert("Error saving meeting.");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Meeting Cost Evaluator</h1>
        <p>Calculate the cost of your meeting and see if it's worth the time.</p>
      </header>
      
      <main>
        <section className="card">
          <h2>1. Meeting Details</h2>
          <div className="input-group">
            <label htmlFor="meeting-length">Meeting Length (minutes)</label>
            <input 
              type="number" 
              id="meeting-length" 
              min="1" 
              value={meetingLength} 
              onChange={(e) => setMeetingLength(e.target.value)} 
              placeholder="e.g. 60" 
            />
          </div>
          
          <div className="people-section">
            <h3>Attendees</h3>
            <div>
              {people.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem 0' }}>
                  No attendees added.
                </p>
              ) : (
                people.map(person => (
                  <div key={person.id} className="person-item">
                    <div className="person-info">
                      <strong>{person.name}</strong>
                      <span>${person.cost}/hr</span>
                    </div>
                    <button className="remove-btn" onClick={() => removePerson(person.id)}>Remove</button>
                  </div>
                ))
              )}
            </div>
            
            <div className="add-person-form">
              <input 
                type="text" 
                placeholder="Name (e.g. Alice)" 
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
              />
              <input 
                type="number" 
                placeholder="Hourly Cost ($)" 
                min="0"
                value={newPersonCost}
                onChange={(e) => setNewPersonCost(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPerson()}
              />
              <button onClick={addPerson}>Add Person</button>
            </div>
          </div>

          <div className="total-cost-container">
            <h3>Total Meeting Cost</h3>
            <div className="cost-display">${totalCost.toFixed(2)}</div>
          </div>
        </section>

        <section className="card">
          <h2>2. Evaluate Worth</h2>
          <div className="input-group">
            <label htmlFor="agenda">One-line Agenda</label>
            <input 
              type="text" 
              id="agenda" 
              placeholder="e.g. Discuss Q3 roadmap and feature planning"
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
            />
          </div>
          
          <div className="actions-group">
            <button id="evaluate-btn" onClick={handleEvaluate} disabled={isEvaluating}>
              {isEvaluating ? 'Evaluating...' : 'Is this meeting worth it?'}
            </button>
            <button id="save-btn" className="secondary-btn" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Meeting'}
            </button>
          </div>
          
          {evaluation && (
            <div className="evaluation-result">
              <h3>Recommendation</h3>
              <span className={`verdict-badge verdict-${evaluation.verdict}`}>
                {evaluation.verdict === 'worth_it'     && '✅ Worth It'}
                {evaluation.verdict === 'not_worth_it' && '❌ Not Worth It'}
                {evaluation.verdict === 'borderline'   && '⚠️ Borderline'}
              </span>
              <p className="recommendation-text">{evaluation.reason}</p>
            </div>
          )}
        </section>
        
        <section className="card">
          <h2>3. Past Meetings</h2>
          <div>
            {pastMeetings.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem 0' }}>
                No past meetings saved yet.
              </p>
            ) : (
              pastMeetings.map((m, idx) => (
                <div key={idx} className="past-meeting-item">
                  <div className="past-meeting-header">
                    <span className="past-meeting-agenda">{m.agenda}</span>
                    <span className="past-meeting-cost">${m.cost.toFixed(2)}</span>
                  </div>
                  <div className="past-meeting-details">
                    {m.length_minutes} minutes • {m.attendees_count} attendee(s)
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App

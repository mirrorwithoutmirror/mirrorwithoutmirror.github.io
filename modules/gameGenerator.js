// src/modules/gameGenerator.js

let data = { genres: [], stories: [], aesthetics: [], technologies: [] };

async function fetchSheetData() {
  const url = 'https://docs.google.com/spreadsheets/d/1FIg8F_HMz38YmBpU1-AIU42q8U3DoTOYNMecgPGaJV4/gviz/tq?tqx=out:json&gid=624260727';
  
  try {
    const response = await fetch(url);
    const text = await response.text();
    
    // Strip JSONP wrapper: extract JSON from google.visualization.Query.setResponse(...)
    const json = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1));
    
    // Extract columns (rows start at index 1, skip header)
    json.table.rows.forEach((row, index) => {
      // Skip header row (index 0)
      if (index === 0) return;
      
      if (row.c[0]?.v) data.genres.push(row.c[0].v);
      if (row.c[1]?.v) data.stories.push(row.c[1].v);
      if (row.c[2]?.v) data.aesthetics.push(row.c[2].v);
      if (row.c[3]?.v) data.technologies.push(row.c[3].v);
    });
  } catch (error) {
    console.error('Failed to fetch sheet data:', error);
    throw error;
  }
}

function getRandomItem(arr) {
  if (!arr || arr.length === 0) return '______';
  return arr[Math.floor(Math.random() * arr.length)];
}

function generate() {
  const result = {
    genre: getRandomItem(data.genres),
    story: getRandomItem(data.stories),
    aesthetic: getRandomItem(data.aesthetics),
    technology: getRandomItem(data.technologies)
  };
  
  // Update DOM with fade effect
  updateResults(result);
}

function updateResults(result) {
  const elements = {
    genre: document.getElementById('genre-value'),
    story: document.getElementById('story-value'),
    aesthetic: document.getElementById('aesthetic-value'),
    technology: document.getElementById('technology-value')
  };
  
  // Fade out
  Object.values(elements).forEach(el => {
    if (el) el.classList.add('fade-out');
  });
  
  setTimeout(() => {
    if (elements.genre) elements.genre.textContent = result.genre;
    if (elements.story) elements.story.textContent = result.story;
    if (elements.aesthetic) elements.aesthetic.textContent = result.aesthetic;
    if (elements.technology) elements.technology.textContent = result.technology;
    
    // Fade in
    Object.values(elements).forEach(el => {
      if (el) {
        el.classList.remove('fade-out');
        el.classList.add('fade-in');
      }
    });
  }, 200);
}

export async function init() {
  try {
    await fetchSheetData();
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
      generateBtn.addEventListener('click', generate);
    }
  } catch (error) {
    const resultsDiv = document.getElementById('results');
    if (resultsDiv) {
      resultsDiv.innerHTML = '<p style="color: #ff00ff;">Failed to load data. Please refresh.</p>';
    }
    console.error('Initialization error:', error);
  }
}


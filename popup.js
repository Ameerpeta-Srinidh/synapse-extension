document.addEventListener('DOMContentLoaded', () => {
  const generateButton = document.getElementById('generateButton');
  const buttonText = generateButton.querySelector('.button-text');
  const buttonSpinner = generateButton.querySelector('.spinner');
  const userInput = document.getElementById('userInput');
  const resultsDiv = document.getElementById('results');
  const aiStatusDiv = document.getElementById('aiStatus');
  const statusDot = aiStatusDiv.querySelector('.status-dot');
  const statusText = aiStatusDiv.querySelector('.status-text');
  const toneChips = document.querySelectorAll('.tone-chip');
  const charCount = document.getElementById('charCount');
  const clearButton = document.getElementById('clearButton');
  const recentInputsDiv = document.getElementById('recentInputs');
  const recentChipsDiv = document.getElementById('recentChips');
  const emptyState = document.getElementById('emptyState');

  let selectedTone = 'polite';
  let aiSession = null;
  let isAIAvailable = false;
  const MAX_CHARS = 200;
  const MAX_RECENT = 5;

  const tonePrompts = {
    casual: `You are a friendly communication assistant. The user has difficulty forming complete sentences and will give you keywords or fragments. Your task is to convert these fragments into THREE casual, friendly sentences that sound natural and conversational.

Rules:
- Generate exactly 3 different sentence options
- Use casual, everyday language
- Keep sentences simple and natural
- Each sentence on a new line, numbered 1-3
- No greetings, explanations, or extra text`,

    polite: `You are a courteous communication assistant. The user has difficulty forming complete sentences and will give you keywords or fragments. Your task is to convert these fragments into THREE polite, respectful sentences that include courteous phrases like "please" and "thank you".

Rules:
- Generate exactly 3 different sentence options
- Use polite, respectful language
- Include courteous phrases where appropriate
- Each sentence on a new line, numbered 1-3
- No greetings, explanations, or extra text`,

    formal: `You are a professional communication assistant. The user has difficulty forming complete sentences and will give you keywords or fragments. Your task is to convert these fragments into THREE formal, professional sentences suitable for business or official contexts.

Rules:
- Generate exactly 3 different sentence options
- Use formal, professional language
- Maintain a professional tone throughout
- Each sentence on a new line, numbered 1-3
- No greetings, explanations, or extra text`
  };

  async function checkAIAvailability() {
    try {
      const aiNamespace = window.ai || (typeof chrome !== 'undefined' && chrome.ai);

      if (!aiNamespace) {
        updateStatus('error', 'AI not available. Use Chrome Canary with AI flags enabled.');
        return false;
      }

      if (aiNamespace.languageModel) {
        const capabilities = await aiNamespace.languageModel.capabilities();

        if (capabilities.available === 'readily') {
          updateStatus('ready', 'AI ready · On-device processing');
          isAIAvailable = true;
          return true;
        } else if (capabilities.available === 'after-download') {
          updateStatus('loading', 'AI model downloading… Please wait.');
          try {
            aiSession = await aiNamespace.languageModel.create({
              systemPrompt: tonePrompts[selectedTone]
            });
            updateStatus('ready', 'AI ready · On-device processing');
            isAIAvailable = true;
            return true;
          } catch (_) {
            updateStatus('error', 'Model download failed. Check chrome://components');
            return false;
          }
        } else {
          updateStatus('error', 'AI model not available on this device.');
          return false;
        }
      }

      if (aiNamespace.createTextSession || aiNamespace.assistant) {
        updateStatus('ready', 'AI ready · On-device processing');
        isAIAvailable = true;
        return true;
      }

      updateStatus('error', 'AI API not fully available.');
      return false;
    } catch (error) {
      updateStatus('error', 'AI check failed: ' + error.message);
      return false;
    }
  }

  function updateStatus(state, message) {
    statusDot.className = 'status-dot ' + state;
    statusText.textContent = message;
  }

  async function getAISession() {
    const aiNamespace = window.ai || chrome.ai;

    if (aiNamespace.languageModel) {
      if (aiSession) {
        try { aiSession.destroy?.(); } catch (_) { }
      }
      aiSession = await aiNamespace.languageModel.create({
        systemPrompt: tonePrompts[selectedTone]
      });
      return aiSession;
    }

    if (aiNamespace.createTextSession) {
      return await aiNamespace.createTextSession({
        systemPrompt: tonePrompts[selectedTone]
      });
    }

    if (aiNamespace.assistant) {
      return await aiNamespace.assistant.create({
        systemPrompt: tonePrompts[selectedTone]
      });
    }

    throw new Error('No compatible AI API found');
  }

  async function generateSentences(inputText, retryCount = 0) {
    try {
      const session = await getAISession();
      const response = await session.prompt(inputText);
      return response;
    } catch (error) {
      if (retryCount < 1) {
        aiSession = null;
        return generateSentences(inputText, retryCount + 1);
      }
      throw error;
    }
  }

  function displayResults(responseText) {
    resultsDiv.innerHTML = '';
    emptyState.classList.add('hidden');

    const sentences = responseText
      .split('\n')
      .filter(s => s.trim() !== '')
      .map(s => s.replace(/^\d+[.)]\s*/, '').trim())
      .filter(s => s.length > 0);

    if (sentences.length === 0) {
      resultsDiv.innerHTML = '<div class="error-message">No suggestions generated. Try different keywords.</div>';
      return;
    }

    sentences.forEach((sentence, index) => {
      const item = document.createElement('div');
      item.className = 'result-item';
      item.style.animationDelay = (index * 0.08) + 's';
      item.innerHTML = `
        ${sentence}
        <span class="copy-hint">Click to copy</span>
      `;

      item.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(sentence);
          item.classList.add('copied');
          item.querySelector('.copy-hint').textContent = 'Copied!';
          setTimeout(() => {
            item.classList.remove('copied');
            item.querySelector('.copy-hint').textContent = 'Click to copy';
          }, 1500);
        } catch (_) { }
      });

      resultsDiv.appendChild(item);
    });
  }

  function setLoading(isLoading) {
    generateButton.disabled = isLoading;
    if (isLoading) {
      buttonText.textContent = 'Generating…';
      buttonSpinner.classList.remove('hidden');
    } else {
      buttonText.textContent = 'Generate Sentences';
      buttonSpinner.classList.add('hidden');
    }
  }

  function sanitizeInput(text) {
    return text.trim().substring(0, MAX_CHARS);
  }

  function updateCharCount() {
    const len = userInput.value.length;
    charCount.textContent = len + ' / ' + MAX_CHARS;
    charCount.classList.toggle('near-limit', len > MAX_CHARS * 0.85);
    charCount.classList.toggle('at-limit', len >= MAX_CHARS);
  }

  async function loadRecentInputs() {
    try {
      const data = await chrome.storage.local.get('recentInputs');
      return data.recentInputs || [];
    } catch (_) {
      return [];
    }
  }

  async function saveRecentInput(text) {
    try {
      let recent = await loadRecentInputs();
      recent = recent.filter(r => r !== text);
      recent.unshift(text);
      if (recent.length > MAX_RECENT) recent = recent.slice(0, MAX_RECENT);
      await chrome.storage.local.set({ recentInputs: recent });
      renderRecentInputs(recent);
    } catch (_) { }
  }

  function renderRecentInputs(inputs) {
    if (!inputs || inputs.length === 0) {
      recentInputsDiv.classList.add('hidden');
      return;
    }

    recentInputsDiv.classList.remove('hidden');
    recentChipsDiv.innerHTML = '';

    inputs.forEach(text => {
      const chip = document.createElement('button');
      chip.className = 'recent-chip';
      chip.textContent = text.length > 25 ? text.substring(0, 25) + '…' : text;
      chip.title = text;
      chip.addEventListener('click', () => {
        userInput.value = text;
        updateCharCount();
        userInput.focus();
      });
      recentChipsDiv.appendChild(chip);
    });
  }

  function clearAll() {
    userInput.value = '';
    resultsDiv.innerHTML = '';
    updateCharCount();
    emptyState.classList.remove('hidden');
    userInput.focus();
  }

  generateButton.addEventListener('click', async () => {
    const inputText = sanitizeInput(userInput.value);

    if (!inputText) {
      resultsDiv.innerHTML = '<div class="error-message">Please enter some keywords or fragments to generate sentences.</div>';
      emptyState.classList.add('hidden');
      return;
    }

    if (!isAIAvailable) {
      resultsDiv.innerHTML = '<div class="error-message">AI is not available. Please enable Chrome AI flags and ensure the model is downloaded.</div>';
      return;
    }

    resultsDiv.innerHTML = '';
    emptyState.classList.add('hidden');
    setLoading(true);

    try {
      const response = await generateSentences(inputText);
      displayResults(response);
      await saveRecentInput(inputText);
    } catch (error) {
      resultsDiv.innerHTML = '<div class="error-message">Generation failed. Please try again.</div>';
    } finally {
      setLoading(false);
    }
  });

  toneChips.forEach(chip => {
    chip.addEventListener('click', () => {
      toneChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedTone = chip.dataset.tone;
      if (aiSession) {
        try { aiSession.destroy?.(); } catch (_) { }
        aiSession = null;
      }
    });
  });

  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      generateButton.click();
    }
  });

  userInput.addEventListener('input', updateCharCount);

  clearButton.addEventListener('click', clearAll);

  async function init() {
    updateCharCount();
    await checkAIAvailability();
    const recent = await loadRecentInputs();
    renderRecentInputs(recent);
  }

  init();
});
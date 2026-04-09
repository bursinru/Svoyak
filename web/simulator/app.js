const STORAGE_KEY = 'svoyak_pack_studio_v1';

const packTemplate = document.getElementById('packTemplate');
const roundTemplate = document.getElementById('roundTemplate');
const themeTemplate = document.getElementById('themeTemplate');
const questionTemplate = document.getElementById('questionTemplate');
const packsRoot = document.getElementById('packsRoot');

const state = {
  packs: loadPacks(),
};

document.getElementById('createPackButton').addEventListener('click', () => {
  state.packs.push(createDefaultPack());
  saveAndRender();
});

document.getElementById('importInput').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.rounds)) {
      throw new Error('Некорректный формат пака');
    }

    state.packs.push(normalizePack(parsed));
    saveAndRender();
    event.target.value = '';
  } catch (error) {
    alert(`Ошибка импорта: ${error.message}`);
  }
});

render();

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.packs));
  render();
}

function loadPacks() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) {
      return [createDefaultPack()];
    }

    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createDefaultPack()];
    }

    return parsed.map(normalizePack);
  } catch {
    return [createDefaultPack()];
  }
}

function createDefaultPack() {
  return {
    name: 'Новый пак',
    description: '',
    rounds: [
      {
        name: 'Раунд 1',
        themes: [
          {
            name: 'Тема 1',
            questions: [
              {
                price: 100,
                question: '',
                answer: '',
              },
            ],
          },
        ],
      },
    ],
  };
}

function normalizePack(pack) {
  return {
    name: typeof pack.name === 'string' ? pack.name : 'Без названия',
    description: typeof pack.description === 'string' ? pack.description : '',
    rounds: Array.isArray(pack.rounds)
      ? pack.rounds.map((round, roundIndex) => ({
          name: typeof round.name === 'string' ? round.name : `Раунд ${roundIndex + 1}`,
          themes: Array.isArray(round.themes)
            ? round.themes.map((theme, themeIndex) => ({
                name: typeof theme.name === 'string' ? theme.name : `Тема ${themeIndex + 1}`,
                questions: Array.isArray(theme.questions)
                  ? theme.questions.map((question) => ({
                      price: Number(question.price) || 100,
                      question: typeof question.question === 'string' ? question.question : '',
                      answer: typeof question.answer === 'string' ? question.answer : '',
                    }))
                  : [],
              }))
            : [],
        }))
      : [],
  };
}

function render() {
  packsRoot.innerHTML = '';

  state.packs.forEach((pack, packIndex) => {
    const node = packTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector('[data-field="name"]').value = pack.name;
    node.querySelector('[data-field="description"]').value = pack.description;

    bindInput(node, '[data-field="name"]', (value) => {
      state.packs[packIndex].name = value;
      saveAndRender();
    });

    bindInput(node, '[data-field="description"]', (value) => {
      state.packs[packIndex].description = value;
      saveAndRender();
    });

    node.querySelector('[data-action="delete"]').addEventListener('click', () => {
      state.packs.splice(packIndex, 1);
      if (state.packs.length === 0) {
        state.packs.push(createDefaultPack());
      }
      saveAndRender();
    });

    node.querySelector('[data-action="export"]').addEventListener('click', () => {
      exportPack(state.packs[packIndex]);
    });

    node.querySelector('[data-action="add-round"]').addEventListener('click', () => {
      state.packs[packIndex].rounds.push({
        name: `Раунд ${state.packs[packIndex].rounds.length + 1}`,
        themes: [],
      });
      saveAndRender();
    });

    const roundsSlot = node.querySelector('[data-slot="rounds"]');
    pack.rounds.forEach((round, roundIndex) => {
      roundsSlot.appendChild(renderRound(packIndex, roundIndex, round));
    });

    packsRoot.appendChild(node);
  });
}

function renderRound(packIndex, roundIndex, round) {
  const node = roundTemplate.content.firstElementChild.cloneNode(true);
  node.querySelector('[data-field="name"]').value = round.name;

  bindInput(node, '[data-field="name"]', (value) => {
    state.packs[packIndex].rounds[roundIndex].name = value;
    saveAndRender();
  });

  node.querySelector('[data-action="delete"]').addEventListener('click', () => {
    state.packs[packIndex].rounds.splice(roundIndex, 1);
    saveAndRender();
  });

  node.querySelector('[data-action="add-theme"]').addEventListener('click', () => {
    state.packs[packIndex].rounds[roundIndex].themes.push({
      name: `Тема ${state.packs[packIndex].rounds[roundIndex].themes.length + 1}`,
      questions: [],
    });
    saveAndRender();
  });

  const themesSlot = node.querySelector('[data-slot="themes"]');
  round.themes.forEach((theme, themeIndex) => {
    themesSlot.appendChild(renderTheme(packIndex, roundIndex, themeIndex, theme));
  });

  return node;
}

function renderTheme(packIndex, roundIndex, themeIndex, theme) {
  const node = themeTemplate.content.firstElementChild.cloneNode(true);
  node.querySelector('[data-field="name"]').value = theme.name;

  bindInput(node, '[data-field="name"]', (value) => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].name = value;
    saveAndRender();
  });

  node.querySelector('[data-action="delete"]').addEventListener('click', () => {
    state.packs[packIndex].rounds[roundIndex].themes.splice(themeIndex, 1);
    saveAndRender();
  });

  node.querySelector('[data-action="add-question"]').addEventListener('click', () => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].questions.push({
      price: 100,
      question: '',
      answer: '',
    });
    saveAndRender();
  });

  const questionsSlot = node.querySelector('[data-slot="questions"]');
  theme.questions.forEach((question, questionIndex) => {
    questionsSlot.appendChild(renderQuestion(packIndex, roundIndex, themeIndex, questionIndex, question));
  });

  return node;
}

function renderQuestion(packIndex, roundIndex, themeIndex, questionIndex, question) {
  const node = questionTemplate.content.firstElementChild.cloneNode(true);
  node.querySelector('[data-field="price"]').value = question.price;
  node.querySelector('[data-field="question"]').value = question.question;
  node.querySelector('[data-field="answer"]').value = question.answer;

  bindInput(node, '[data-field="price"]', (value) => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].questions[questionIndex].price = Number(value) || 100;
    saveAndRender();
  });

  bindInput(node, '[data-field="question"]', (value) => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].questions[questionIndex].question = value;
    saveAndRender();
  });

  bindInput(node, '[data-field="answer"]', (value) => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].questions[questionIndex].answer = value;
    saveAndRender();
  });

  node.querySelector('[data-action="delete"]').addEventListener('click', () => {
    state.packs[packIndex].rounds[roundIndex].themes[themeIndex].questions.splice(questionIndex, 1);
    saveAndRender();
  });

  return node;
}

function bindInput(root, selector, onChange) {
  root.querySelector(selector).addEventListener('change', (event) => {
    onChange(event.target.value);
  });
}

function exportPack(pack) {
  const content = JSON.stringify(pack, null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `${slugify(pack.name)}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

function slugify(value) {
  return (value || 'pack')
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'pack';
}

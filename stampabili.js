(() => {
    const typeInput = document.getElementById("material-type");
    const bingoCountInput = document.getElementById("bingo-count");
    const bingoCountWrap = document.getElementById("bingo-count-wrap");
    const output = document.getElementById("print-output");
    const status = document.getElementById("print-status");

    const entries = paroleStampabili;

    function shuffle(items) {
        const result = items.slice();
        for (let index = result.length - 1; index > 0; index--) {
            const swap = Math.floor(Math.random() * (index + 1));
            [result[index], result[swap]] = [result[swap], result[index]];
        }
        return result;
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function createSheet(title) {
        const sheet = createElement("article", "print-sheet");
        sheet.appendChild(createElement("h1", "", title));
        return sheet;
    }

    function crosswordWord(entry) {
        return entry.parola.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toUpperCase().replace(/[^A-Z]/g, "");
    }

    function crosswordPlacementIsValid(grid, word, row, column, direction) {
        const dr = direction === "down" ? 1 : 0;
        const dc = direction === "across" ? 1 : 0;
        const before = grid.get(`${row - dr},${column - dc}`);
        const afterRow = row + dr * word.length;
        const afterColumn = column + dc * word.length;
        if (before || grid.has(`${afterRow},${afterColumn}`)) return false;

        let intersections = 0;
        for (let index = 0; index < word.length; index++) {
            const currentRow = row + dr * index;
            const currentColumn = column + dc * index;
            const key = `${currentRow},${currentColumn}`;
            const cell = grid.get(key);
            if (cell) {
                if (cell.letter !== word[index] || cell[direction]) return false;
                intersections++;
            } else {
                const sideCells = direction === "across"
                    ? [[currentRow - 1, currentColumn], [currentRow + 1, currentColumn]]
                    : [[currentRow, currentColumn - 1], [currentRow, currentColumn + 1]];
                if (sideCells.some(([r, c]) => grid.has(`${r},${c}`))) return false;
            }
        }
        return intersections > 0;
    }

    function crosswordCandidates(grid, word) {
        const candidates = new Map();
        for (const [key, cell] of grid) {
            const [occupiedRow, occupiedColumn] = key.split(",").map(Number);
            for (let index = 0; index < word.length; index++) {
                if (word[index] !== cell.letter) continue;
                for (const direction of ["across", "down"]) {
                    if (cell[direction]) continue;
                    const row = occupiedRow - (direction === "down" ? index : 0);
                    const column = occupiedColumn - (direction === "across" ? index : 0);
                    if (!crosswordPlacementIsValid(grid, word, row, column, direction)) continue;
                    const signature = `${row},${column},${direction}`;
                    candidates.set(signature, { row, column, direction });
                }
            }
        }
        return Array.from(candidates.values());
    }

    function placeCrosswordWord(grid, word, row, column, direction) {
        const dr = direction === "down" ? 1 : 0;
        const dc = direction === "across" ? 1 : 0;
        for (let index = 0; index < word.length; index++) {
            const key = `${row + dr * index},${column + dc * index}`;
            const cell = grid.get(key) || { letter: word[index], across: false, down: false };
            cell[direction] = true;
            grid.set(key, cell);
        }
    }

    function buildCrossword() {
        const words = entries.map((entry) => ({ entry, word: crosswordWord(entry) }));
        let best = null;
        const attempts = 250;

        for (let attempt = 0; attempt < attempts; attempt++) {
            const ordered = shuffle(words).sort((a, b) => b.word.length - a.word.length);
            const first = ordered.shift();
            const grid = new Map();
            placeCrosswordWord(grid, first.word, 0, 0, "across");
            const placed = [{ ...first, row: 0, column: 0, direction: "across" }];
            let pending = ordered;

            while (pending.length) {
                let selected = null;
                let selectedCandidates = [];
                for (const item of shuffle(pending)) {
                    const candidates = crosswordCandidates(grid, item.word);
                    if (candidates.length) {
                        selected = item;
                        selectedCandidates = candidates;
                        break;
                    }
                }
                if (!selected) break;

                const placement = selectedCandidates[Math.floor(Math.random() * selectedCandidates.length)];
                placeCrosswordWord(grid, selected.word, placement.row, placement.column, placement.direction);
                placed.push({ ...selected, ...placement });
                pending = pending.filter((item) => item !== selected);
            }

            if (!best || placed.length > best.placed.length) best = { grid, placed };
            if (placed.length === words.length) return best;
        }
        return best;
    }

    function numberedCrossword(placed) {
        const starts = new Map();
        placed.forEach((word) => {
            const key = `${word.row},${word.column}`;
            const start = starts.get(key) || { across: null, down: null };
            start[word.direction] = word;
            starts.set(key, start);
        });

        const numbers = new Map();
        let number = 1;
        const keys = Array.from(starts.keys()).sort((a, b) => {
            const [ar, ac] = a.split(",").map(Number);
            const [br, bc] = b.split(",").map(Number);
            return ar - br || ac - bc;
        });
        keys.forEach((key) => {
            const start = starts.get(key);
            const clueNumber = number++;
            numbers.set(key, clueNumber);
            if (start.across) start.across.number = clueNumber;
            if (start.down) start.down.number = clueNumber;
        });
        return { starts, numbers };
    }

    function renderCrossword() {
        const crossword = buildCrossword();
        const gridEntries = Array.from(crossword.grid.entries()).map(([key, cell]) => {
            const [row, column] = key.split(",").map(Number);
            return { row, column, cell };
        });
        const minRow = Math.min(...gridEntries.map((item) => item.row));
        const maxRow = Math.max(...gridEntries.map((item) => item.row));
        const minColumn = Math.min(...gridEntries.map((item) => item.column));
        const maxColumn = Math.max(...gridEntries.map((item) => item.column));
        const rows = maxRow - minRow + 1;
        const columns = maxColumn - minColumn + 1;
        const numbered = numberedCrossword(crossword.placed);
        const sheet = createSheet("Cruciverba Art Nouveau");
        const layout = createElement("div", "crossword-layout");
        const puzzleSide = createElement("div");
        const puzzleGrid = createElement("div", "crossword-grid");
        puzzleGrid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
        puzzleGrid.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
        puzzleGrid.style.aspectRatio = `${columns} / ${rows}`;
        for (let row = minRow; row <= maxRow; row++) {
            for (let column = minColumn; column <= maxColumn; column++) {
                const cell = crossword.grid.get(`${row},${column}`);
                if (!cell) {
                    puzzleGrid.appendChild(createElement("div", "crossword-cell block"));
                    continue;
                }
                const square = createElement("div", "crossword-cell");
                const clueNumber = numbered.numbers.get(`${row},${column}`);
                if (clueNumber) square.appendChild(createElement("span", "crossword-number", clueNumber));
                puzzleGrid.appendChild(square);
            }
        }
        puzzleSide.appendChild(puzzleGrid);
        const clues = createElement("div", "crossword-clues");
        for (const direction of ["across", "down"]) {
            const title = direction === "across" ? "Orizzontali" : "Verticali";
            clues.appendChild(createElement("h2", "", title));
            const list = createElement("ol");
            crossword.placed
                .filter((word) => word.direction === direction)
                .sort((a, b) => a.number - b.number)
                .forEach((word) => {
                    const item = createElement("li", "", word.entry.indizio);
                    item.value = word.number;
                    list.appendChild(item);
                });
            clues.appendChild(list);
        }
        layout.append(puzzleSide, clues);
        sheet.appendChild(layout);

        const solution = createSheet("Soluzioni del cruciverba");
        const answerGrid = createElement("div", "crossword-grid");
        answerGrid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
        answerGrid.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
        answerGrid.style.aspectRatio = `${columns} / ${rows}`;
        for (let row = minRow; row <= maxRow; row++) {
            for (let column = minColumn; column <= maxColumn; column++) {
                const cell = crossword.grid.get(`${row},${column}`);
                if (!cell) {
                    answerGrid.appendChild(createElement("div", "crossword-cell block"));
                    continue;
                }
                const square = createElement("div", "crossword-cell", cell.letter);
                const clueNumber = numbered.numbers.get(`${row},${column}`);
                if (clueNumber) square.appendChild(createElement("span", "crossword-number", clueNumber));
                answerGrid.appendChild(square);
            }
        }
        solution.appendChild(answerGrid);
        output.append(sheet, solution);
        status.textContent = `Cruciverba pronto: ${crossword.placed.length} parole incrociate correttamente.`;
    }

    function combinations(items, size) {
        const result = [];
        function visit(start, chosen) {
            if (chosen.length === size) {
                result.push(chosen.slice());
                return;
            }
            for (let index = start; index <= items.length - (size - chosen.length); index++) {
                chosen.push(items[index]);
                visit(index + 1, chosen);
                chosen.pop();
            }
        }
        visit(0, []);
        return result;
    }

    function renderBingo() {
        const count = Number(bingoCountInput.value);
        if (!Number.isInteger(count) || count < 1 || count > 200) {
            bingoCountInput.setCustomValidity("Scegli un numero di cartelle tra 1 e 200.");
            bingoCountInput.reportValidity();
            bingoCountInput.setCustomValidity("");
            return;
        }
        bingoCountInput.value = String(count);
        const cards = shuffle(combinations(entries, 9)).slice(0, count)
            .map((words) => shuffle(words));
        for (let pageIndex = 0; pageIndex < cards.length; pageIndex += 4) {
            const sheet = createSheet("Tombola Art Nouveau");
            const cardGrid = createElement("div", "bingo-grid");
            cards.slice(pageIndex, pageIndex + 4).forEach((card, cardIndex) => {
                const board = createElement("section", "bingo-card");
                board.appendChild(createElement("h2", "", `Cartella ${pageIndex + cardIndex + 1}`));
                card.forEach((entry) => board.appendChild(createElement("div", "bingo-cell", entry.parola)));
                cardGrid.appendChild(board);
            });
            while (cardGrid.children.length < 4) cardGrid.appendChild(createElement("div", "empty-cell"));
            sheet.appendChild(cardGrid);
            output.appendChild(sheet);
        }

        const teacher = createSheet("Parole da estrarre");
        teacher.appendChild(createElement("p", "", "Ritaglia o piega i biglietti e pesca una parola alla volta."));
        const list = createElement("ul", "teacher-words");
        shuffle(entries).forEach((entry) => list.appendChild(createElement("li", "", entry.parola)));
        teacher.appendChild(list);
        output.appendChild(teacher);
        status.textContent = `${count} cartelle diverse pronte, con il foglio per l'insegnante.`;
    }

    function renderMemory() {
        const cards = shuffle(entries.flatMap((entry) => [
            { emoji: entry.emoji, text: "" },
            { emoji: "", text: entry.parola }
        ]));
        for (let pageIndex = 0; pageIndex < cards.length; pageIndex += 12) {
            const sheet = createSheet("Memory Art Nouveau");
            const cardGrid = createElement("div", "memory-grid");
            cards.slice(pageIndex, pageIndex + 12).forEach((card) => {
                const item = createElement("article", "memory-card");
                if (card.emoji) item.appendChild(createElement("div", "memory-emoji", card.emoji));
                if (card.text) item.appendChild(createElement("div", "memory-word", card.text));
                cardGrid.appendChild(item);
            });
            while (cardGrid.children.length < 12) cardGrid.appendChild(createElement("div", "memory-card empty-cell"));
            sheet.appendChild(cardGrid);
            output.appendChild(sheet);
        }
        status.textContent = "Memory pronto: 15 coppie (emoji e parola), 12 carte per foglio.";
    }

    function buildWordSearch() {
        const size = 24;
        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1],
            [0, -1], [-1, 0], [-1, -1], [-1, 1]
        ];
        const words = shuffle(entries.map((entry) => ({
            entry,
            word: crosswordWord(entry)
        }))).sort((a, b) => b.word.length - a.word.length);

        for (let restart = 0; restart < 30; restart++) {
            const grid = Array.from({ length: size }, () => Array(size).fill(""));
            const placements = [];
            let failed = false;

            for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
                const item = words[wordIndex];
                let placement = null;
                const requiredDirection = [[0, 1], [1, 0], [1, 1]][wordIndex];
                for (let attempt = 0; attempt < 1500 && !placement; attempt++) {
                    const [dr, dc] = requiredDirection || directions[Math.floor(Math.random() * directions.length)];
                    const row = Math.floor(Math.random() * size);
                    const column = Math.floor(Math.random() * size);
                    const endRow = row + dr * (item.word.length - 1);
                    const endColumn = column + dc * (item.word.length - 1);
                    if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) continue;

                    const fits = [...item.word].every((letter, index) => {
                        const currentRow = row + dr * index;
                        const currentColumn = column + dc * index;
                        const existing = grid[currentRow][currentColumn];
                        return !existing || existing === letter;
                    });
                    if (fits) placement = { row, column, dr, dc, ...item };
                }

                if (!placement) {
                    failed = true;
                    break;
                }

                for (let index = 0; index < placement.word.length; index++) {
                    const row = placement.row + placement.dr * index;
                    const column = placement.column + placement.dc * index;
                    grid[row][column] = placement.word[index];
                }
                placements.push(placement);
            }

            if (failed) continue;

            const highlighted = new Set();
            placements.forEach((placement) => {
                for (let index = 0; index < placement.word.length; index++) {
                    highlighted.add(`${placement.row + placement.dr * index},${placement.column + placement.dc * index}`);
                }
            });
            for (let row = 0; row < size; row++) {
                for (let column = 0; column < size; column++) {
                    if (!grid[row][column]) grid[row][column] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
                }
            }
            return { grid, highlighted, placements };
        }

        throw new Error("Impossibile creare il crucipuzzle con le parole disponibili.");
    }

    function renderWordSearch() {
        const puzzle = buildWordSearch();

        function createWordGrid(showSolutions) {
            const grid = createElement("div", "wordsearch-grid");
            grid.style.gridTemplateColumns = `repeat(${puzzle.grid.length}, minmax(0, 1fr))`;
            grid.style.gridTemplateRows = `repeat(${puzzle.grid.length}, minmax(0, 1fr))`;
            puzzle.grid.forEach((row, rowIndex) => {
                row.forEach((letter, columnIndex) => {
                    const classes = showSolutions && puzzle.highlighted.has(`${rowIndex},${columnIndex}`)
                        ? "wordsearch-cell solution-highlight"
                        : "wordsearch-cell";
                    grid.appendChild(createElement("div", classes, letter));
                });
            });
            return grid;
        }

        function createWordList() {
            const list = createElement("ul", "wordsearch-words");
            shuffle(entries).forEach((entry) => list.appendChild(createElement("li", "", entry.parola)));
            return list;
        }

        const sheet = createSheet("Crucipuzzle Art Nouveau");
        sheet.appendChild(createWordGrid(false));
        sheet.appendChild(createElement("h2", "", "Trova le parole"));
        sheet.appendChild(createWordList());

        const solution = createSheet("Soluzioni del crucipuzzle");
        solution.appendChild(createWordGrid(true));
        solution.appendChild(createElement("h2", "", "Parole nascoste"));
        solution.appendChild(createWordList());
        output.append(sheet, solution);
        status.textContent = `Crucipuzzle pronto: ${puzzle.placements.length} parole in orizzontale, verticale e diagonale.`;
    }

    function renderDomino() {
        const order = shuffle(entries);
        const tiles = order.map((entry, index) => ({
            parola: entry.parola,
            definizione: order[(index + 1) % order.length].indizio
        }));
        const sheet = createSheet("Domino Art Nouveau");
        const grid = createElement("div", "domino-grid");
        shuffle(tiles).forEach((tile) => {
            const card = createElement("article", "domino-tile");
            card.append(
                createElement("div", "domino-half", tile.parola),
                createElement("div", "domino-half", tile.definizione)
            );
            grid.appendChild(card);
        });
        while (grid.children.length < 16) grid.appendChild(createElement("div", "empty-cell"));
        sheet.appendChild(grid);
        output.appendChild(sheet);
        status.textContent = "Domino pronto: 15 tessere parola-definizione in una catena chiusa.";
    }

    function renderGuessCards() {
        const cards = shuffle(entries);
        for (let pageIndex = 0; pageIndex < cards.length; pageIndex += 8) {
            const sheet = createSheet("Chi sono? / Che cosa sono?");
            const grid = createElement("div", "guess-grid");
            cards.slice(pageIndex, pageIndex + 8).forEach((entry) => {
                const card = createElement("article", "guess-card");
                card.appendChild(createElement("h2", "", entry.domanda));
                const clues = createElement("ol");
                entry.indizi.forEach((clue) => clues.appendChild(createElement("li", "", clue)));
                card.appendChild(clues);
                grid.appendChild(card);
            });
            while (grid.children.length < 8) grid.appendChild(createElement("div", "empty-cell"));
            sheet.appendChild(grid);
            output.appendChild(sheet);
        }

        const answerSheet = createSheet("Soluzioni delle carte");
        const answers = createElement("ol", "guess-answers");
        shuffle(cards).forEach((entry) => {
            answers.appendChild(createElement("li", "", `${entry.domanda} ${entry.parola}`));
        });
        answerSheet.appendChild(answers);
        output.appendChild(answerSheet);
        status.textContent = "Carte pronte: 3 indizi per soggetto, 8 carte per foglio e soluzioni separate.";
    }

    function generate() {
        output.replaceChildren();
        if (typeInput.value === "crossword") renderCrossword();
        if (typeInput.value === "bingo") renderBingo();
        if (typeInput.value === "memory") renderMemory();
        if (typeInput.value === "wordsearch") renderWordSearch();
        if (typeInput.value === "domino") renderDomino();
        if (typeInput.value === "guesscards") renderGuessCards();
    }

    typeInput.addEventListener("change", () => {
        bingoCountWrap.hidden = typeInput.value !== "bingo";
        generate();
    });
    document.getElementById("new-version").addEventListener("click", generate);
    document.getElementById("print-material").addEventListener("click", () => window.print());
    generate();
})();

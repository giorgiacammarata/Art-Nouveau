(() => {
    const locks = [
        {
            title: "Lucchetto 1 - Il nome italiano",
            riddle: "In Italia l'Art Nouveau è conosciuta anche come Stile ___. Quale parola completa il nome?",
            code: "LIBERTY",
            hint: "Pensa al nome italiano dell'Art Nouveau.",
            printHint: "In Italia questo stile viene chiamato con il nome di un grande magazzino: completa «Stile ...»."
        },
        {
            title: "Lucchetto 2 - La metropolitana di Parigi",
            riddle: "Chi progettò gli ingressi della metropolitana di Parigi, con strutture in ferro che ricordano steli e germogli?",
            code: "GUIMARD",
            hint: "Il suo nome completo è Hector Guimard.",
            printHint: "Un architetto francese progettò gli ingressi della metropolitana di Parigi. Il suo nome è nella lezione."
        },
        {
            title: "Lucchetto 3 - La città di Gaudí",
            riddle: "Casa Batlló e Parc Güell si trovano nella stessa città. Qual è?",
            code: "BARCELLONA",
            hint: "La città è in Catalogna.",
            printHint: "Due opere di Gaudí sono Casa Batlló e Parc Güell. Cerca la città catalana che le ospita."
        },
        {
            title: "Lucchetto 4 - Il dipinto dorato",
            riddle: "Gustav Klimt è l'autore di un quadro famoso chiamato «Il ___». Qual è il codice?",
            code: "BACIO",
            hint: "È una parola che indica un gesto d'affetto.",
            printHint: "Il pittore austriaco del Periodo d'Oro dipinse un'opera famosa chiamata «Il ...»."
        }
    ];

    const storageKey = "art-nouveau-escape-progress-v1";
    const startButton = document.getElementById("start-game");
    const restartButton = document.getElementById("restart-game");
    const gameArea = document.getElementById("game-area");
    const victoryPanel = document.getElementById("victory");
    const lockList = document.getElementById("lock-list");
    const progress = document.getElementById("lock-progress");
    const progressLabel = document.getElementById("progress-label");
    const timer = document.getElementById("timer");
    const title = document.getElementById("lock-title");
    const riddle = document.getElementById("riddle");
    const codeInput = document.getElementById("lock-code");
    const hint = document.getElementById("hint");
    const gameMessage = document.getElementById("game-message");
    const persistenceMessage = document.getElementById("persistence-message");
    const printMessage = document.getElementById("print-message");
    const cluePrintOutput = document.getElementById("clue-print-output");

    function initialState() {
        return {
            startedAt: null,
            completedAt: null,
            unlocked: 0,
            attempts: [0, 0, 0, 0]
        };
    }

    function isValidState(value) {
        return value &&
            (value.startedAt === null || Number.isFinite(value.startedAt)) &&
            (value.completedAt === null || Number.isFinite(value.completedAt)) &&
            Number.isInteger(value.unlocked) && value.unlocked >= 0 && value.unlocked <= locks.length &&
            Array.isArray(value.attempts) && value.attempts.length === locks.length &&
            value.attempts.every((count) => Number.isInteger(count) && count >= 0) &&
            ((value.unlocked === locks.length) === (value.completedAt !== null));
    }

    let state = initialState();
    let storedState;
    try {
        storedState = window.localStorage.getItem(storageKey);
    } catch (error) {
        persistenceMessage.textContent = "Il browser non consente di leggere i progressi salvati. Puoi giocare, ma l'avanzamento potrebbe non restare memorizzato.";
    }

    if (storedState) {
        try {
            const parsedState = JSON.parse(storedState);
            if (!isValidState(parsedState)) throw new TypeError("Formato dei progressi non valido.");
            state = parsedState;
        } catch (error) {
            state = initialState();
            persistenceMessage.textContent = "I progressi salvati non sono leggibili: la missione ripartirà da zero.";
        }
    }

    function saveState() {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(state));
            persistenceMessage.textContent = "";
        } catch (error) {
            persistenceMessage.textContent = "Impossibile salvare i progressi. La partita resta attiva solo in questa scheda.";
        }
    }

    function formatTime(totalSeconds) {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        if (hours > 0) {
            return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
        }
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function elapsedSeconds() {
        if (state.startedAt === null) return 0;
        const endTime = state.completedAt === null ? Date.now() : state.completedAt;
        return Math.max(0, Math.floor((endTime - state.startedAt) / 1000));
    }

    function updateTimer() {
        timer.textContent = formatTime(elapsedSeconds());
    }

    function renderLocks() {
        lockList.replaceChildren();
        locks.forEach((lock, index) => {
            const item = document.createElement("li");
            item.className = "escape-lock-step";
            if (index < state.unlocked) {
                item.classList.add("open");
                item.textContent = `Lucchetto ${index + 1}: aperto`;
            } else if (index === state.unlocked && state.startedAt !== null) {
                item.classList.add("current");
                item.textContent = `Lucchetto ${index + 1}: da aprire`;
            } else {
                item.textContent = `Lucchetto ${index + 1}: bloccato`;
            }
            lockList.appendChild(item);
        });
        progress.value = state.unlocked;
        progressLabel.textContent = `Lucchetti aperti: ${state.unlocked} su ${locks.length}`;
    }

    function render() {
        const started = state.startedAt !== null;
        const complete = state.unlocked === locks.length;
        startButton.classList.toggle("escape-hidden", started);
        restartButton.classList.toggle("escape-hidden", !started);
        gameArea.classList.toggle("escape-hidden", !started || complete);
        victoryPanel.classList.toggle("escape-hidden", !complete);
        renderLocks();
        updateTimer();

        if (started && !complete) {
            const currentLock = locks[state.unlocked];
            title.textContent = currentLock.title;
            riddle.textContent = currentLock.riddle;
            hint.textContent = `Aiutino: ${currentLock.hint}`;
            hint.classList.toggle("escape-hidden", state.attempts[state.unlocked] < 2);
            codeInput.value = "";
        }

        if (complete) {
            document.getElementById("final-time").textContent = formatTime(elapsedSeconds());
        }
    }

    document.getElementById("code-form").addEventListener("submit", (event) => {
        event.preventDefault();
        if (state.startedAt === null || state.unlocked >= locks.length) return;

        const lockIndex = state.unlocked;
        const answer = codeInput.value.trim().toLocaleUpperCase("it");
        if (answer === locks[lockIndex].code) {
            state.unlocked += 1;
            gameMessage.textContent = `Corretto: il lucchetto ${lockIndex + 1} è aperto.`;
            if (state.unlocked === locks.length) {
                state.completedAt = Date.now();
                window.clearInterval(timerInterval);
            }
        } else {
            state.attempts[lockIndex] += 1;
            gameMessage.textContent = state.attempts[lockIndex] >= 2
                ? "Codice errato. È comparso un aiutino."
                : "Codice errato. Riprova.";
        }
        saveState();
        render();
    });

    startButton.addEventListener("click", () => {
        if (state.startedAt !== null) return;
        state.startedAt = Date.now();
        gameMessage.textContent = "La missione è iniziata. Buona fortuna!";
        saveState();
        render();
        timerInterval = window.setInterval(updateTimer, 1000);
    });

    restartButton.addEventListener("click", () => {
        if (!window.confirm("Vuoi ricominciare la missione da capo? I progressi attuali saranno cancellati.")) return;
        state = initialState();
        gameMessage.textContent = "";
        saveState();
        render();
    });

    function appendText(parent, tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        element.textContent = text;
        parent.appendChild(element);
        return element;
    }

    function renderClueSheets() {
        if (typeof QRCode === "undefined") {
            printMessage.textContent = "La libreria QR non è disponibile. Controlla la connessione e ricarica la pagina per stampare gli indizi.";
            return false;
        }

        cluePrintOutput.replaceChildren();
        const pageUrl = window.location.href.split("#")[0];
        locks.forEach((lock, index) => {
            const sheet = document.createElement("article");
            sheet.className = "clue-print-sheet";
            const card = document.createElement("div");
            card.className = "clue-print-card";
            appendText(card, "h1", "", `Indizio ${index + 1} di ${locks.length}`);
            appendText(card, "p", "", lock.printHint);
            const qr = document.createElement("div");
            qr.className = "clue-qr";
            qr.setAttribute("aria-label", "QR code per aprire la Fuga dal Museo Liberty");
            card.appendChild(qr);
            appendText(card, "div", "clue-url", pageUrl);
            sheet.appendChild(card);
            cluePrintOutput.appendChild(sheet);
            new QRCode(qr, {
                text: pageUrl,
                width: 200,
                height: 200,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
        });
        return true;
    }

    document.getElementById("print-clues").addEventListener("click", () => {
        printMessage.textContent = "";
        if (!renderClueSheets()) return;
        document.body.classList.add("printing-clues");
        window.setTimeout(() => window.print(), 100);
    });

    window.addEventListener("afterprint", () => {
        document.body.classList.remove("printing-clues");
    });

    let timerInterval = null;
    render();
    if (state.startedAt !== null && state.completedAt === null) {
        timerInterval = window.setInterval(updateTimer, 1000);
    }
})();

import { firebaseConfig } from "./firebase-config.js";

const lobby = document.getElementById("lobby");
const gamePanel = document.getElementById("partita");
const statusMessage = document.getElementById("stato-duello");
const nameInput = document.getElementById("nome-giocatore");
const codeInput = document.getElementById("codice-stanza");
const createButton = document.getElementById("crea-stanza");
const joinForm = document.getElementById("modulo-unisciti");

const FIREBASE_VERSION = "10.12.2";
const TAB_ID_KEY = "duello-id-scheda";
const ROOM_STORAGE_PREFIX = "duello-stanza-";

let backendPromise;
let backend;
let roomCode = "";
let playerId = "";
let playerIndex = -1;
let roomState = null;
let stopListening = null;
let feedback = "";

function isFirebaseConfigured() {
    return ["apiKey", "authDomain", "projectId", "appId"].every((key) => {
        const value = firebaseConfig[key];
        return typeof value === "string" && value.trim() !== "" && !value.startsWith("INSERISCI_");
    });
}

function getTrialPlayerId() {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
        id = `prova-${crypto.randomUUID()}`;
        sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
}

async function connectFirebase() {
    if (!backendPromise) {
        backendPromise = (async () => {
            const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
            const [appSdk, authSdk, firestoreSdk] = await Promise.all([
                import(`${base}/firebase-app.js`),
                import(`${base}/firebase-auth.js`),
                import(`${base}/firebase-firestore.js`)
            ]);
            const app = appSdk.initializeApp(firebaseConfig);
            const auth = authSdk.initializeAuth(app, {
                persistence: authSdk.browserSessionPersistence
            });
            const credential = await authSdk.signInAnonymously(auth);
            return {
                uid: credential.user.uid,
                authSdk,
                firestoreSdk,
                db: firestoreSdk.getFirestore(app)
            };
        })();
    }
    backend = await backendPromise;
    return backend;
}

function makeQuestions() {
    const words = [...paroleStampabili].sort(() => Math.random() - 0.5).slice(0, 10);
    return words.map((word) => {
        const answers = [...paroleStampabili]
            .filter((candidate) => candidate.parola !== word.parola)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map((candidate) => candidate.parola);
        answers.push(word.parola);
        answers.sort(() => Math.random() - 0.5);

        const useEmoji = Math.random() < 0.5;
        return {
            prompt: useEmoji
                ? "Quale parola è rappresentata da questa emoji?"
                : word.indizio,
            emoji: useEmoji ? word.emoji : "",
            answers,
            correctAnswer: word.parola
        };
    });
}

function roomStorageKey(code) {
    return `${ROOM_STORAGE_PREFIX}${code}`;
}

function withTrialRoomLock(code, update) {
    if (navigator.locks && typeof navigator.locks.request === "function") {
        return navigator.locks.request(roomStorageKey(code), update);
    }
    return update();
}

function showError(message) {
    if (lobby.hidden) {
        gamePanel.insertAdjacentHTML(
            "afterbegin",
            `<p class="duello-stato duello-errore" role="alert">${escapeHtml(message)}</p>`
        );
    } else {
        statusMessage.textContent = message;
        statusMessage.classList.add("duello-errore");
    }
}

function showStatus(message) {
    statusMessage.textContent = message;
    statusMessage.classList.remove("duello-errore");
}

function getPlayerName() {
    const name = nameInput.value.trim();
    if (!name) {
        nameInput.focus();
        throw new Error("Scrivi il tuo nome prima di continuare.");
    }
    return name.slice(0, 20);
}

function newRoom(code, name, id) {
    return {
        playerUids: [id],
        players: [name],
        questions: makeQuestions(),
        scores: [0, 0],
        currentQuestion: 0,
        winner: null,
        status: "waiting",
        createdAt: Date.now(),
        code
    };
}

async function createRoom() {
    const name = getPlayerName();
    showStatus("Sto creando la stanza...");
    if (isFirebaseConfigured()) {
        const service = await connectFirebase();
        for (let attempt = 0; attempt < 10; attempt += 1) {
            const code = randomCode();
            const ref = service.firestoreSdk.doc(service.db, "rooms", code);
            const created = await service.firestoreSdk.runTransaction(service.db, async (transaction) => {
                const existing = await transaction.get(ref);
                if (existing.exists()) return false;
                transaction.set(ref, newRoom(code, name, service.uid));
                return true;
            });
            if (created) {
                enterRoom(code, service.uid, 0);
                return;
            }
        }
        throw new Error("Non riesco a trovare un codice libero. Riprova tra poco.");
    }

    const id = getTrialPlayerId();
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const code = randomCode();
        const created = await withTrialRoomLock(code, () => {
            if (localStorage.getItem(roomStorageKey(code))) return false;
            localStorage.setItem(roomStorageKey(code), JSON.stringify(newRoom(code, name, id)));
            return true;
        });
        if (created) {
            enterRoom(code, id, 0);
            return;
        }
    }
    throw new Error("Non riesco a trovare un codice libero. Riprova tra poco.");
}

function randomCode() {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const values = new Uint32Array(4);
    crypto.getRandomValues(values);
    return Array.from(values, (value) => letters[value % letters.length]).join("");
}

async function joinRoom() {
    const name = getPlayerName();
    const code = codeInput.value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
        codeInput.focus();
        throw new Error("Il codice deve contenere esattamente 4 lettere.");
    }
    showStatus("Sto cercando la stanza...");

    if (isFirebaseConfigured()) {
        const service = await connectFirebase();
        const ref = service.firestoreSdk.doc(service.db, "rooms", code);
        await service.firestoreSdk.runTransaction(service.db, async (transaction) => {
            const snapshot = await transaction.get(ref);
            if (!snapshot.exists()) throw new Error("Non trovo una stanza con questo codice.");
            const room = snapshot.data();
            const existingIndex = room.playerUids.indexOf(service.uid);
            if (existingIndex !== -1) {
                playerIndex = existingIndex;
                return;
            }
            if (room.status !== "waiting" || room.playerUids.length !== 1) {
                throw new Error("La stanza è già piena o la partita è già iniziata.");
            }
            transaction.update(ref, {
                playerUids: [...room.playerUids, service.uid],
                players: [...room.players, name],
                status: "playing"
            });
            playerIndex = 1;
        });
        enterRoom(code, service.uid, playerIndex);
        return;
    }

    const id = getTrialPlayerId();
    const index = await withTrialRoomLock(code, () => {
        const room = loadTrialRoom(code);
        if (!room) throw new Error("Non trovo una stanza con questo codice.");
        const existingIndex = room.playerUids.indexOf(id);
        if (existingIndex !== -1) return existingIndex;
        if (room.status !== "waiting" || room.playerUids.length !== 1) {
            throw new Error("La stanza è già piena o la partita è già iniziata.");
        }
        room.playerUids.push(id);
        room.players.push(name);
        room.status = "playing";
        saveTrialRoom(code, room);
        return 1;
    });
    enterRoom(code, id, index);
}

function loadTrialRoom(code) {
    const stored = localStorage.getItem(roomStorageKey(code));
    if (!stored) return null;
    try {
        return JSON.parse(stored);
    } catch (error) {
        throw new Error("I dati di questa stanza non sono leggibili. Creane una nuova.");
    }
}

function saveTrialRoom(code, room) {
    localStorage.setItem(roomStorageKey(code), JSON.stringify(room));
    if (roomCode === code) {
        roomState = room;
        renderRoom();
    }
}

function enterRoom(code, id, index) {
    roomCode = code;
    playerId = id;
    playerIndex = index;
    feedback = "";
    lobby.hidden = true;
    gamePanel.hidden = false;
    if (stopListening) stopListening();

    if (backend) {
        const ref = backend.firestoreSdk.doc(backend.db, "rooms", code);
        stopListening = backend.firestoreSdk.onSnapshot(ref, (snapshot) => {
            if (!snapshot.exists()) {
                showError("Questa stanza non esiste più.");
                return;
            }
            roomState = snapshot.data();
            playerIndex = roomState.playerUids.indexOf(playerId);
            renderRoom();
        }, (error) => showError(`Errore di collegamento alla stanza: ${error.message}`));
        return;
    }

    const onStorage = (event) => {
        if (event.key !== roomStorageKey(code) || !event.newValue) return;
        try {
            roomState = JSON.parse(event.newValue);
            playerIndex = roomState.playerUids.indexOf(playerId);
            renderRoom();
        } catch (error) {
            showError("I dati condivisi della stanza non sono leggibili.");
        }
    };
    window.addEventListener("storage", onStorage);
    stopListening = () => window.removeEventListener("storage", onStorage);
    roomState = loadTrialRoom(code);
    renderRoom();
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function renderRoom() {
    if (!roomState) return;
    const names = roomState.players.map(escapeHtml);
    const scores = roomState.scores;
    let content = `<div class="duello-intestazione-partita">
        <p>Codice stanza: <strong class="duello-codice">${escapeHtml(roomCode)}</strong></p>
        <p>${names[0] || "Giocatore 1"}: <strong>${scores[0] || 0}</strong>
        &nbsp;·&nbsp; ${names[1] || "Giocatore 2"}: <strong>${scores[1] || 0}</strong></p>
    </div>`;

    if (roomState.status === "waiting") {
        content += `<h2>In attesa del secondo giocatore</h2>
            <p>Condividi il codice <strong>${escapeHtml(roomCode)}</strong> con chi vuoi sfidare.</p>`;
    } else if (roomState.status === "finished") {
        const [first, second] = scores;
        const result = first === second
            ? "È un pareggio!"
            : `Ha vinto ${names[first > second ? 0 : 1]}!`;
        content += `<h2>Partita conclusa</h2>
            <p class="duello-vincitore">${result}</p>
            <p>Punteggio finale: ${first} - ${second}</p>
            <button class="pulsante" id="rigioca" type="button">Rigioca</button>`;
    } else {
        const question = roomState.questions[roomState.currentQuestion];
        if (!question) {
            showError("La domanda non è disponibile. Crea una nuova stanza.");
            return;
        }
        content += `<p class="duello-progresso">Domanda ${roomState.currentQuestion + 1} di ${roomState.questions.length}</p>`;
        if (roomState.winner !== null) {
            content += `<h2>Risposta esatta!</h2>
                <p>${names[roomState.winner]} ha guadagnato un punto.</p>
                <button class="pulsante" id="prossima-domanda" type="button">
                    ${roomState.currentQuestion === roomState.questions.length - 1 ? "Mostra il risultato" : "Prossima domanda"}
                </button>`;
        } else {
            content += `<h2>${escapeHtml(question.prompt)}</h2>`;
            if (question.emoji) content += `<p class="duello-emoji" aria-label="Emoji da indovinare">${escapeHtml(question.emoji)}</p>`;
            content += `<div class="duello-risposte" id="risposte"></div>
                <p class="duello-feedback" id="feedback" role="status" aria-live="polite">${escapeHtml(feedback)}</p>`;
        }
    }

    gamePanel.innerHTML = content;
    const answerBox = document.getElementById("risposte");
    if (answerBox) {
        const question = roomState.questions[roomState.currentQuestion];
        question.answers.forEach((answer) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "duello-risposta";
            button.textContent = answer;
            button.addEventListener("click", () => submitAnswer(answer));
            answerBox.append(button);
        });
    }
    const nextButton = document.getElementById("prossima-domanda");
    if (nextButton) nextButton.addEventListener("click", advanceQuestion);
    const replayButton = document.getElementById("rigioca");
    if (replayButton) replayButton.addEventListener("click", replay);
}

async function submitAnswer(answer) {
    const currentQuestion = roomState.currentQuestion;
    if (answer !== roomState.questions[currentQuestion].correctAnswer) {
        feedback = "Non è questa: prova ancora!";
        const feedbackBox = document.getElementById("feedback");
        if (feedbackBox) feedbackBox.textContent = feedback;
        return;
    }

    try {
        if (backend) {
            const ref = backend.firestoreSdk.doc(backend.db, "rooms", roomCode);
            await backend.firestoreSdk.runTransaction(backend.db, async (transaction) => {
                const snapshot = await transaction.get(ref);
                if (!snapshot.exists()) throw new Error("La stanza non esiste più.");
                const latest = snapshot.data();
                if (latest.currentQuestion !== currentQuestion || latest.winner !== null) return;
                const updatedScores = [...latest.scores];
                updatedScores[playerIndex] += 1;
                transaction.update(ref, { scores: updatedScores, winner: playerIndex });
            });
        } else {
            await withTrialRoomLock(roomCode, () => {
                const latest = loadTrialRoom(roomCode);
                if (latest.currentQuestion !== currentQuestion || latest.winner !== null) return;
                latest.scores[playerIndex] += 1;
                latest.winner = playerIndex;
                saveTrialRoom(roomCode, latest);
            });
        }
        feedback = "";
    } catch (error) {
        showError(`Non riesco a registrare la risposta: ${error.message}`);
    }
}

async function advanceQuestion() {
    try {
        if (backend) {
            const ref = backend.firestoreSdk.doc(backend.db, "rooms", roomCode);
            await backend.firestoreSdk.runTransaction(backend.db, async (transaction) => {
                const snapshot = await transaction.get(ref);
                if (!snapshot.exists()) throw new Error("La stanza non esiste più.");
                const latest = snapshot.data();
                if (latest.winner === null) return;
                const next = latest.currentQuestion + 1;
                transaction.update(ref, {
                    currentQuestion: next,
                    winner: null,
                    status: next >= latest.questions.length ? "finished" : "playing"
                });
            });
        } else {
            await withTrialRoomLock(roomCode, () => {
                const latest = loadTrialRoom(roomCode);
                if (latest.winner === null) return;
                latest.currentQuestion += 1;
                latest.winner = null;
                latest.status = latest.currentQuestion >= latest.questions.length ? "finished" : "playing";
                saveTrialRoom(roomCode, latest);
            });
        }
        feedback = "";
    } catch (error) {
        showError(`Non riesco a passare alla prossima domanda: ${error.message}`);
    }
}

async function replay() {
    try {
        if (backend) {
            const ref = backend.firestoreSdk.doc(backend.db, "rooms", roomCode);
            await backend.firestoreSdk.runTransaction(backend.db, async (transaction) => {
                const snapshot = await transaction.get(ref);
                if (!snapshot.exists()) throw new Error("La stanza non esiste più.");
                transaction.update(ref, {
                    questions: makeQuestions(),
                    scores: [0, 0],
                    currentQuestion: 0,
                    winner: null,
                    status: "playing"
                });
            });
        } else {
            await withTrialRoomLock(roomCode, () => {
                const latest = loadTrialRoom(roomCode);
                latest.questions = makeQuestions();
                latest.scores = [0, 0];
                latest.currentQuestion = 0;
                latest.winner = null;
                latest.status = "playing";
                saveTrialRoom(roomCode, latest);
            });
        }
        feedback = "";
    } catch (error) {
        showError(`Non riesco a iniziare una nuova partita: ${error.message}`);
    }
}

createButton.addEventListener("click", async () => {
    try {
        await createRoom();
    } catch (error) {
        showError(error.message);
    }
});

joinForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
        await joinRoom();
    } catch (error) {
        showError(error.message);
    }
});

if (!isFirebaseConfigured()) {
    showStatus("Modalità prova: apri questa pagina in due schede dello stesso browser per giocare.");
}

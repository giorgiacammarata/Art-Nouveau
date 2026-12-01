(() => {
    const setup = document.getElementById("setup");
    const game = document.getElementById("game");
    const finalScreen = document.getElementById("final-screen");
    const modeInput = document.getElementById("game-mode");
    const secondsInput = document.getElementById("round-seconds");
    const timerDisplay = document.getElementById("timer");
    const promptDisplay = document.getElementById("prompt");
    const forbiddenWrap = document.getElementById("forbidden-wrap");
    const forbiddenDisplay = document.getElementById("forbidden");
    const scoreboard = document.getElementById("scoreboard");
    const roundInfo = document.getElementById("round-info");
    const gameLabel = document.getElementById("game-label");
    const playActions = document.getElementById("play-actions");
    const turnEnded = document.getElementById("turn-ended");

    let teams = [];
    let activeTeam = 0;
    let secondsLeft = 60;
    let roundLength = 60;
    let timerId = null;
    let deck = [];
    let previousCard = null;
    let audioContext = null;

    const gameNames = {
        taboo: "Taboo",
        mimo: "Mimo",
        hotSeat: "Hot seat"
    };

    function shuffle(items) {
        const shuffled = items.slice();
        for (let index = shuffled.length - 1; index > 0; index--) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
        return shuffled;
    }

    function cardsForMode() {
        const mode = modeInput.value;
        if (mode === "taboo") return paroleGiochi.taboo;
        if (mode === "mimo") return paroleGiochi.mimo;
        return paroleGiochi.hotSeat;
    }

    function drawCard() {
        if (deck.length === 0) {
            deck = shuffle(cardsForMode());
            if (deck.length > 1 && deck[deck.length - 1] === previousCard) {
                [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
            }
        }

        const card = deck.pop();
        previousCard = card;
        showCard(card);
    }

    function showCard(card) {
        const mode = modeInput.value;
        forbiddenWrap.classList.add("party-hidden");
        promptDisplay.classList.toggle("hot-seat", mode === "hotSeat");

        if (mode === "taboo") {
            promptDisplay.textContent = card.parola;
            forbiddenDisplay.replaceChildren();
            card.vietate.forEach((word) => {
                const item = document.createElement("span");
                item.textContent = word;
                forbiddenDisplay.appendChild(item);
            });
            forbiddenWrap.classList.remove("party-hidden");
        } else {
            promptDisplay.textContent = card;
        }
    }

    function updateScoreboard() {
        scoreboard.replaceChildren();
        teams.forEach((team, index) => {
            const card = document.createElement("div");
            card.className = `party-score-card${index === activeTeam ? " active" : ""}`;

            const name = document.createElement("div");
            name.className = "party-score-name";
            name.textContent = team.name;

            const points = document.createElement("div");
            points.className = "party-score-points";
            points.textContent = team.score;

            card.append(name, points);
            scoreboard.appendChild(card);
        });
        roundInfo.textContent = `Turno di ${teams[activeTeam].name}`;
    }

    function beep() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            window.alert("Il timer è terminato. Il browser non supporta la riproduzione del suono.");
            return;
        }

        audioContext = audioContext || new AudioContextClass();
        if (audioContext.state === "suspended") audioContext.resume();

        [0, 0.25, 0.5].forEach((delay) => {
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            oscillator.frequency.value = 880;
            gain.gain.setValueAtTime(0.0001, audioContext.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.25, audioContext.currentTime + delay + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + delay + 0.18);
            oscillator.connect(gain);
            gain.connect(audioContext.destination);
            oscillator.start(audioContext.currentTime + delay);
            oscillator.stop(audioContext.currentTime + delay + 0.2);
        });
    }

    function endTurn(playSound) {
        window.clearInterval(timerId);
        timerId = null;
        secondsLeft = 0;
        timerDisplay.textContent = "0";
        timerDisplay.classList.add("urgent");
        playActions.classList.add("party-hidden");
        turnEnded.classList.remove("party-hidden");
        if (playSound) beep();
    }

    function startTurn() {
        window.clearInterval(timerId);
        secondsLeft = roundLength;
        timerDisplay.textContent = secondsLeft;
        timerDisplay.classList.remove("urgent");
        turnEnded.classList.add("party-hidden");
        playActions.classList.remove("party-hidden");
        updateScoreboard();
        drawCard();

        timerId = window.setInterval(() => {
            secondsLeft -= 1;
            timerDisplay.textContent = secondsLeft;
            if (secondsLeft <= 10) timerDisplay.classList.add("urgent");
            if (secondsLeft <= 0) endTurn(true);
        }, 1000);
    }

    function finishGame() {
        window.clearInterval(timerId);
        timerId = null;
        game.classList.add("party-hidden");
        finalScreen.classList.remove("party-hidden");

        const [first, second] = teams;
        const winner = document.getElementById("winner");
        if (first.score === second.score) {
            winner.textContent = `Pareggio! ${first.name} e ${second.name} hanno ${first.score} punti.`;
        } else {
            const winningTeam = first.score > second.score ? first : second;
            const pointLabel = winningTeam.score === 1 ? "punto" : "punti";
            winner.textContent = `Vince ${winningTeam.name} con ${winningTeam.score} ${pointLabel}!`;
        }

        const finalScore = document.getElementById("final-score");
        finalScore.replaceChildren();
        teams.forEach((team) => {
            const result = document.createElement("p");
            result.className = "party-message";
            result.textContent = `${team.name}: ${team.score} punti`;
            finalScore.appendChild(result);
        });
    }

    document.getElementById("start-game").addEventListener("click", () => {
        const duration = Number(secondsInput.value);
        if (!Number.isInteger(duration) || duration < 10 || duration > 600) {
            secondsInput.setCustomValidity("Inserisci una durata tra 10 e 600 secondi.");
            secondsInput.reportValidity();
            secondsInput.setCustomValidity("");
            return;
        }

        roundLength = duration;
        secondsInput.value = duration;
        const firstName = document.getElementById("team-one").value.trim() || "Squadra 1";
        const secondName = document.getElementById("team-two").value.trim() || "Squadra 2";
        teams = [
            { name: firstName, score: 0 },
            { name: secondName, score: 0 }
        ];
        activeTeam = 0;
        deck = [];
        previousCard = null;
        gameLabel.textContent = gameNames[modeInput.value];
        setup.classList.add("party-hidden");
        finalScreen.classList.add("party-hidden");
        game.classList.remove("party-hidden");
        startTurn();
    });

    document.getElementById("guessed").addEventListener("click", () => {
        if (timerId === null) return;
        teams[activeTeam].score += 1;
        updateScoreboard();
        drawCard();
    });

    document.getElementById("pass").addEventListener("click", () => {
        if (timerId !== null) drawCard();
    });

    document.getElementById("next-team").addEventListener("click", () => {
        activeTeam = (activeTeam + 1) % teams.length;
        startTurn();
    });

    document.getElementById("finish-game").addEventListener("click", finishGame);
    document.getElementById("new-game").addEventListener("click", () => {
        window.clearInterval(timerId);
        timerId = null;
        finalScreen.classList.add("party-hidden");
        setup.classList.remove("party-hidden");
    });
})();

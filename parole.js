const paroleGiochi = {
    taboo: [
        { parola: "Art Nouveau", vietate: ["stile", "arte", "nuovo"] },
        { parola: "Stile Liberty", vietate: ["Italia", "floreale", "Art Nouveau"] },
        { parola: "Belle Époque", vietate: ["periodo", "pace", "Ottocento"] },
        { parola: "linea a colpo di frusta", vietate: ["curva", "sinuosa", "decorazione"] },
        { parola: "Hector Guimard", vietate: ["architetto", "metropolitana", "Parigi"] },
        { parola: "Antoni Gaudí", vietate: ["Barcellona", "Casa Batlló", "architetto"] },
        { parola: "Casa Batlló", vietate: ["Gaudí", "Barcellona", "casa"] },
        { parola: "Parc Güell", vietate: ["Gaudí", "Barcellona", "mosaico"] },
        { parola: "Alphonse Mucha", vietate: ["manifesto", "capelli", "fiori"] },
        { parola: "Gustav Klimt", vietate: ["oro", "Il Bacio", "pittore"] },
        { parola: "ferro battuto", vietate: ["metallo", "curve", "materiale"] },
        { parola: "vetrata", vietate: ["vetro", "colori", "finestra"] },
        { parola: "libellula", vietate: ["insetto", "ali", "natura"] },
        { parola: "pavone", vietate: ["uccello", "coda", "piume"] },
        { parola: "Jugendstil", vietate: ["Germania", "stile", "Art Nouveau"] }
    ],
    mimo: [
        "Disegnare una linea sinuosa nell'aria",
        "Aprire un cancello in ferro battuto",
        "Dipingersi un grande manifesto",
        "Ammirare una vetrata colorata",
        "Posare come una figura di un manifesto di Mucha",
        "Costruire una casa con forme ondulate",
        "Camminare sotto gli ingressi della metro di Parigi",
        "Osservare un pavone che apre la coda",
        "Seguire una pianta rampicante che cresce",
        "Raccogliere un giglio in un giardino",
        "Creare un mosaico colorato",
        "Guardare il proprio riflesso in uno specchio dorato",
        "Scolpire una libellula nel metallo",
        "Dipingere un quadro usando la foglia d'oro",
        "Passeggiare per la città durante la Belle Époque"
    ],
    hotSeat: [
        "Art Nouveau",
        "Stile Liberty",
        "Belle Époque",
        "linea a colpo di frusta",
        "Hector Guimard",
        "Antoni Gaudí",
        "Casa Batlló",
        "Parc Güell",
        "Alphonse Mucha",
        "Gustav Klimt",
        "ferro battuto",
        "vetrata",
        "libellula",
        "pavone",
        "Jugendstil"
    ]
};

const dettagliStampabili = {
    "Art Nouveau": {
        indizio: "Nome francese dello stile artistico nato alla fine dell'Ottocento.",
        emoji: "🌿",
        domanda: "Che cosa sono?",
        indizi: ["Il mio nome significa «arte nuova».", "Sono nato tra la fine dell'Ottocento e l'inizio del Novecento.", "In Italia sono chiamato anche Stile Liberty."]
    },
    "Stile Liberty": {
        indizio: "Nome usato in Italia per l'Art Nouveau.",
        emoji: "🏛️",
        domanda: "Che cosa sono?",
        indizi: ["Sono il nome italiano dell'Art Nouveau.", "Il mio nome si diffuse grazie ai magazzini londinesi Liberty.", "Sono noto anche come stile floreale."]
    },
    "Belle Époque": {
        indizio: "Periodo di pace e progresso europeo tra Ottocento e Novecento.",
        emoji: "🎩",
        domanda: "Che cosa sono?",
        indizi: ["Il mio nome francese significa «bella epoca».", "Sono un periodo tra la fine dell'Ottocento e il 1914.", "Sono associata a innovazioni, vita urbana e fiducia nel progresso."]
    },
    "linea a colpo di frusta": {
        indizio: "Linea sinuosa e dinamica, tipica delle decorazioni floreali.",
        emoji: "〰️",
        domanda: "Che cosa sono?",
        indizi: ["Sono una linea curva e sinuosa.", "Il mio nome richiama il movimento di una frusta.", "Decoro manifesti, edifici e oggetti Art Nouveau."]
    },
    "Hector Guimard": {
        indizio: "Architetto che progettò gli ingressi della metropolitana di Parigi.",
        emoji: "🚇",
        domanda: "Chi sono?",
        indizi: ["Sono un architetto francese.", "Ho progettato gli ingressi della metropolitana di Parigi.", "Le mie strutture in ferro ricordano steli e germogli."]
    },
    "Antoni Gaudí": {
        indizio: "Architetto del Modernismo catalano, autore di Casa Batlló.",
        emoji: "🏠",
        domanda: "Chi sono?",
        indizi: ["Sono un architetto catalano.", "Ho progettato Casa Batlló e Parc Güell.", "Molte delle mie opere si trovano a Barcellona."]
    },
    "Casa Batlló": {
        indizio: "Edificio di Barcellona progettato da Gaudí, con forme ondulate.",
        emoji: "🏠",
        domanda: "Che cosa sono?",
        indizi: ["Sono un edificio di Barcellona.", "Mi ha progettato Antoni Gaudí.", "La mia facciata colorata ha forme ispirate alla natura."]
    },
    "Parc Güell": {
        indizio: "Parco di Barcellona famoso per i mosaici di Gaudí.",
        emoji: "🦎",
        domanda: "Che cosa sono?",
        indizi: ["Sono un parco di Barcellona.", "Sono decorato con mosaici colorati.", "Il mio progetto è legato ad Antoni Gaudí."]
    },
    "Alphonse Mucha": {
        indizio: "Artista celebre per i manifesti con figure e motivi floreali.",
        emoji: "🖼️",
        domanda: "Chi sono?",
        indizi: ["Sono un artista nato in Moravia.", "Ho creato manifesti con figure femminili e motivi floreali.", "Il mio stile è famoso per le linee decorative."]
    },
    "Gustav Klimt": {
        indizio: "Pittore austriaco famoso per il Periodo d'Oro e Il Bacio.",
        emoji: "💋",
        domanda: "Chi sono?",
        indizi: ["Sono un pittore austriaco.", "Una fase celebre della mia arte è il Periodo d'Oro.", "Tra le mie opere più note c'è Il Bacio."]
    },
    "ferro battuto": {
        indizio: "Materiale moderno che può essere modellato in curve decorative.",
        emoji: "🔨",
        domanda: "Che cosa sono?",
        indizi: ["Sono un materiale lavorato dal fabbro.", "Posso essere modellato in forme e linee curve.", "Nello stile Liberty decoro cancelli e strutture."]
    },
    "vetrata": {
        indizio: "Finestra composta da vetri colorati, usata anche come decorazione.",
        emoji: "🪟",
        domanda: "Che cosa sono?",
        indizi: ["Sono composta da pezzi di vetro.", "Posso decorare una finestra con colori e disegni.", "La luce mi attraversa."]
    },
    "libellula": {
        indizio: "Insetto dalle ali leggere, spesso rappresentato dagli artisti Art Nouveau.",
        emoji: "🪰",
        domanda: "Che cosa sono?",
        indizi: ["Sono un insetto dalle ali trasparenti.", "Ho un corpo sottile e allungato.", "Sono un motivo naturale usato dagli artisti Art Nouveau."]
    },
    "pavone": {
        indizio: "Uccello dalle piume spettacolari, soggetto decorativo ricorrente.",
        emoji: "🦚",
        domanda: "Che cosa sono?",
        indizi: ["Sono un uccello.", "Il maschio ha una grande coda dalle piume colorate.", "Le mie piume sono un motivo decorativo ricorrente."]
    },
    "Jugendstil": {
        indizio: "Nome tedesco dello stile Art Nouveau.",
        emoji: "🌸",
        domanda: "Che cosa sono?",
        indizi: ["Sono il nome tedesco dell'Art Nouveau.", "La parola significa «stile della gioventù».", "Sono uno stile artistico diffuso nei paesi di lingua tedesca."]
    }
};

const paroleStampabili = paroleGiochi.hotSeat.map((parola) => ({
    parola,
    ...dettagliStampabili[parola]
}));

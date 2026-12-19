/*
 * ===========================================================
 *  FRÅGORNA – redigera den här filen för att ändra quizet.
 * ===========================================================
 *
 * Frågetyper:
 *   quiz       – flerval, 2–4 alternativ. answer = index (0 = första).
 *                Bildfråga: skriv images: ['assets/a.jpg', …] (2–4 bilder) istället för options.
 *                Lagen sätter en nål på en bild i mobilen.
 *   truefalse  – Sant/Falskt. answer = true eller false.
 *   slider     – gissa ett tal. Ju närmare desto fler poäng.
 *                halfPointsAt = hur långt fel man kan vara och ändå få halva poängen.
 *                Poängen halveras igen för varje sådant steg (avtagande ju längre ifrån).
 *                unit: 'time' visar värdet som HH:MM (värdet räknas i minuter).
 *   order      – sätt i rätt ordning. Skriv items i RÄTT ordning, de blandas automatiskt.
 *   map        – sätt en nål på en karta. answer = [lat, lng], radiusKm = hur nära man måste vara.
 *                markers visas på kartan (tryck på en markör för att välja den).
 *
 * Bild: lägg en bild i mappen assets/ och skriv t.ex.  image: 'assets/jacob-bebis.jpg'
 *       Utan bild visas den stora emojin istället.
 * time: sekunder att svara (standard = defaultTime).
 * explanation: text som visas när rätt svar avslöjas (valfritt). \n ger ny rad.
 * practice: true = testfråga. Poängen visas men räknas inte, och den räknas inte som en fråga.
 */
window.QUIZ = {
  title: "Hur väl känner ni Jacob?",
  subtitle: "Grattis på födelsedagen, Jacob! 🎉",
  defaultTime: 30,

  questions: [
    {
      practice: true, // Testfråga: visar hur intervallfrågor funkar, poängen räknas inte.
      type: "slider",
      text: "Testfråga: Hur många dagar har ett år?",
      emoji: "🧪",
      unit: "dagar",
      min: 0,
      max: 1000,
      step: 1,
      bigStep: 10,
      answer: 365,
      halfPointsAt: 50, // 50 dagar fel = halva poängen, 100 = en fjärdedel …
      time: 30,
    },
    {
      type: "slider",
      text: "Vilken tid (00:00 – 24:00) på dygnet föddes Jacob?",
      emoji: "🕰️",
      unit: "time",
      min: 0,
      max: 1439,
      step: 1,
      bigStep: 30,
      answer: 15 * 60 + 57, // 15:57
      halfPointsAt: 60, // 1 timme fel = halva poängen, 2 h = en fjärdedel …
      time: 30,
    },
    {
      type: "map",
      text: "Vilket sjukhus föddes Jacob på?",
      emoji: "🏥",
      answer: [59.2219, 17.9387],
      answerLabel: "Karolinska Universitetssjukhuset Huddinge",
      radiusKm: 2,
      markers: [
        { label: "Jakobsbergs sjukhus", pos: [59.4227, 17.8357] },
        { label: "Sollentuna sjukhus", pos: [59.4288, 17.9505] },
        { label: "Danderyds sjukhus", pos: [59.3925, 18.0424] },
        { label: "Bromma sjukhus", pos: [59.343, 17.939] },
        { label: "Karolinska Solna", pos: [59.3502, 18.0311] },
        { label: "Capio S:t Görans sjukhus", pos: [59.3335, 18.0228] },
        { label: "Södersjukhuset", pos: [59.31, 18.0522] },
        { label: "Nacka sjukhus", pos: [59.3128, 18.1645] },
        { label: "Dalens sjukhus", pos: [59.2882, 18.0995] },
        { label: "Karolinska Huddinge", pos: [59.2219, 17.9387] },
        { label: "Handens sjukhus", pos: [59.17, 18.1373] },
      ],
      time: 30,
    },
    {
      type: "slider",
      text: "Hur mycket vägde Jacob vid födseln?",
      emoji: "⚖️",
      unit: "gram",
      min: 0,
      max: 7000,
      step: 10,
      bigStep: 100,
      answer: 3130,
      halfPointsAt: 500, // 500 g fel = halva poängen, 1000 g = en fjärdedel …
      time: 30,
    },
    {
      type: "quiz",
      text: "Vem är bebisen? Sätt en nål på Jacob!",
      emoji: "👶",
      images: [
        "assets/baby1.jpg",
        "assets/baby2.jpg",
        "assets/baby3.jpg",
        "assets/baby4.jpg",
      ],
      answer: 2, // baby3
      time: 30,
    },
    {
      type: "order",
      text: "Vilken ordning har Jacobs namn i passet?",
      emoji: "🛂",
      items: ["Jacob", "Adam", "Natanael", "Werlinder"], // RÄTT ordning
      time: 30,
    },
    {
      type: "truefalse",
      text: "Jacob såg till att ingen svor på skolan som 10-åring?",
      emoji: "🤬",
      answer: true,
      explanation: "Han boxade Kristophers kompisar om de använde svordomar! 🥊",
      time: 30,
    },
    {
      type: "quiz",
      text: "Vad är namnet på den låt som Jacob har producerat?",
      emoji: "🎧",
      options: [
        "Det luktar så gott",
        "Jag är en vinnare",
        "Bullar på bussen",
        "Heja Stockholm, heja Sverige",
      ],
      answer: 0,
      explanation:
        "Han kom på låten på väg hem med två varma familjepizzor i knät.\n" +
        "Han hade övertygat pappa att köpa pizza till lunch/middag. 🍕",
      time: 30,
    },
    {
      type: "quiz",
      text: "Vad tyckte Jacob var riktigt kul som liten?",
      emoji: "🧸",
      options: ["Rita", "Lego", "Städa", "Pussel"],
      answer: 3,
      time: 30,
    },
    {
      type: "quiz",
      text: "Vilken var Jacobs favorit gossedjur som barn?",
      emoji: "🧸",
      options: ["Pingu", "Björne", "Nalle Puh", "Kalle Anka"],
      answer: 0,
      time: 30,
    },
    {
      type: "quiz",
      text: "Vad har Jacob för unikt på sin taco?",
      emoji: "🌮",
      options: ["Ananas", "Banan", "Bacon", "Pommes"],
      answer: 1,
      explanation: "Han har också producerat ett tal/en dikt om att ha banan på tacos. 🍌",
      time: 30,
    },
    {
      type: "slider",
      text: "Hur många mjölkpaket drack Jacob upp 2018?",
      emoji: "🥛",
      unit: "paket",
      min: 100, max: 265, step: 1, bigStep: 10,
      answer: 264,
      halfPointsAt: 20, // 20 paket fel = halva poängen, 40 = en fjärdedel …
      explanation:
        "Jacobs andra aktiviteter 2018:\n" +
        "Tränat: 130\nDuschat: 177\nAntal filmer sedda: 43\nLagade mat åt familjen: 39\nBananer uppätna: 125\nJacob gjorde bort sig: 9 gånger detta år\n" +
        "Han räknade också antal toabesök.",
      time: 30,
    },
    {
      type: "quiz",
      text: "Vilket av följande är Jacobs citat?",
      emoji: "💬",
      options: [
        "Tror du vi ska slava för dig?",
        "Jag tror han är på A.",
        "Jag vill bestämma över mig själv.",
        "Gå dit, inte dit.",
      ],
      answer: 3,
      time: 30,
    },
    {
      type: "map",
      text: "Vilket land har Jacob semestrat i mest?",
      emoji: "🏖️",
      answer: [39.8, -98.6],
      answerLabel: "USA",
      radiusKm: 2000, // stort land: en nål var som helst i USA räknas
      markers: [
        { label: "USA", pos: [39.8, -98.6] },
        { label: "Spanien", pos: [40.0, -3.7] },
        { label: "Italien", pos: [42.8, 12.6] },
        { label: "Grekland", pos: [39.07, 21.82] },
        { label: "Cypern", pos: [35.13, 33.43] },
        { label: "Thailand", pos: [15.87, 100.99] },
      ],
      time: 30,
    },
    {
      type: "quiz",
      text: "Vilket citat kommer INTE från Jacob?",
      emoji: "🐱",
      options: [
        "Säg alla dina hemligheter.",
        "Du behöver inte vara orolig för mig.",
        "Pippi mega-suger!",
        "Du är för tjock för att komma upp i kojan.",
      ],
      answer: 0,
      explanation: "Jacob var typ 5 år när han sa ”Du är för tjock för att komma upp i kojan”. 🏚️",
      time: 30,
    },
    {
      type: "quiz",
      text: "Vilken film har Jacob sett flest gånger?",
      emoji: "🎬",
      options: ["Bortspolad", "Sagan om ringen", "Harry Potter", "Spider-Man"],
      answer: 0,
      explanation: "Vi såg den varje gång vi hade gäster på besök, för alla ville se den. 🏝️",
      time: 30,
    },
    {
      type: "map",
      text: "Vilket av följande länder har Jacob INTE varit i?",
      emoji: "🌍",
      answer: [35.94, 14.38],
      answerLabel: "Malta",
      radiusKm: 240, // 3× större än förut, så att man inte måste träffa exakt
      markers: [
        { label: "Kosovo", pos: [42.6, 20.9] },
        { label: "Grekland", pos: [39.07, 21.82] },
        { label: "Cypern", pos: [35.13, 33.43] },
        { label: "Malta", pos: [35.94, 14.38] },
      ],
      time: 30,
    },
    {
      type: "quiz",
      text: "Vem av de skumma typerna är Jacob?",
      emoji: "🤪",
      images: ["assets/weird1.jpg", "assets/weird2.jpg", "assets/weird3.jpg"],
      answer: 1, // weird2
      time: 30,
    },
    {
      type: "quiz",
      text: "Vem är världens bästa Jacob?",
      emoji: "🏆",
      images: ["assets/bastaJacob.jpg"], // bara en bild: alla som sätter en nål på den får rätt
      answer: 0,
      time: 15,
    },
  ],
};

/*
 * ===========================================================
 *  FRÅGORNA – redigera den här filen för att ändra quizet.
 * ===========================================================
 *
 * Frågetyper:
 *   quiz       – flerval, 2–4 alternativ. answer = index (0 = första).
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
 */
window.QUIZ = {
  title: 'Hur väl känner ni Jacob?',
  subtitle: 'Grattis på födelsedagen, Jacob! 🎉',
  defaultTime: 30,

  questions: [
    {
      type: 'slider',
      text: 'Vilken tid (00:00 – 24:00) på dygnet föddes Jacob?',
      emoji: '🕰️',
      unit: 'time',
      min: 0, max: 1439, step: 1, bigStep: 30,
      answer: 15 * 60 + 57,   // 15:57
      halfPointsAt: 60,       // 1 timme fel = halva poängen, 2 h = en fjärdedel …
      time: 30,
    },
    {
      type: 'map',
      text: 'Vilket sjukhus föddes Jacob på?',
      emoji: '🏥',
      answer: [59.2219, 17.9387],
      answerLabel: 'Karolinska Universitetssjukhuset Huddinge',
      radiusKm: 2,
      markers: [
        { label: 'Jakobsbergs sjukhus', pos: [59.4227, 17.8357] },
        { label: 'Sollentuna sjukhus', pos: [59.4288, 17.9505] },
        { label: 'Danderyds sjukhus', pos: [59.3925, 18.0424] },
        { label: 'Bromma sjukhus', pos: [59.3430, 17.9390] },
        { label: 'Karolinska Solna', pos: [59.3502, 18.0311] },
        { label: 'Capio S:t Görans sjukhus', pos: [59.3335, 18.0228] },
        { label: 'Södersjukhuset', pos: [59.3100, 18.0522] },
        { label: 'Nacka sjukhus', pos: [59.3128, 18.1645] },
        { label: 'Dalens sjukhus', pos: [59.2882, 18.0995] },
        { label: 'Karolinska Huddinge', pos: [59.2219, 17.9387] },
        { label: 'Handens sjukhus', pos: [59.1700, 18.1373] },
      ],
      time: 40,
    },
    {
      type: 'slider',
      text: 'Hur mycket vägde Jacob vid födseln?',
      emoji: '⚖️',
      unit: 'gram',
      min: 0, max: 7000, step: 10, bigStep: 100,
      answer: 3130,
      halfPointsAt: 500,      // 500 g fel = halva poängen, 1000 g = en fjärdedel …
      time: 30,
    },
    {
      type: 'order',
      text: 'Vilken ordning har Jacobs namn i passet?',
      emoji: '🛂',
      items: ['Jacob', 'Adam', 'Natanael', 'Werlinder'], // RÄTT ordning
      time: 40,
    },
    {
      type: 'truefalse',
      text: 'Jacobs första hem var på adress: Sedelvägen 6?',
      emoji: '🏠',
      answer: true,
      time: 20,
    },
    {
      type: 'quiz',
      text: 'Vad är namnet på den låt som Jacob har producerat?',
      emoji: '🎧',
      options: ['Det luktar så gott', 'Jag är en vinnare', 'Bullar på bussen', 'Heja Stockholm, heja Sverige'],
      answer: 0,
      time: 30,
    },
    {
      type: 'quiz',
      text: 'Vad tyckte Jacob var riktigt kul som liten?',
      emoji: '🧸',
      options: ['Rita', 'Lego', 'Städa', 'Pussel'],
      answer: 3,
      time: 20,
    },
    {
      type: 'quiz',
      text: 'Vilket av följande är Jacobs citat?',
      emoji: '💬',
      options: ['Tror du vi ska slava för dig?', 'Jag tror han är på A.', 'Jag vill bestämma över mig själv.', 'Gå dit, inte dit.'],
      answer: 3,
      time: 30,
    },
    {
      type: 'quiz',
      text: 'Vilket citat kommer INTE från Jacob?',
      emoji: '🐱',
      options: ['Säg alla dina hemligheter.', 'Du behöver inte vara orolig för mig.', 'Pippi mega-suger!', 'Du är för tjock för att komma upp.'],
      answer: 0,
      time: 30,
    },
    {
      type: 'map',
      text: 'Vilket av följande länder har Jacob INTE varit i?',
      emoji: '🌍',
      answer: [35.94, 14.38],
      answerLabel: 'Malta',
      radiusKm: 80,
      markers: [
        { label: 'Kosovo', pos: [42.60, 20.90] },
        { label: 'Grekland', pos: [39.07, 21.82] },
        { label: 'Cypern', pos: [35.13, 33.43] },
        { label: 'Malta', pos: [35.94, 14.38] },
      ],
      time: 30,
    },
  ],
};

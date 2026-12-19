# 🎂 Jacob-quiz

A Kahoot-style party quiz. A big screen (TV/laptop) runs the game, and each team answers on a phone by scanning a QR code.
It's plain HTML/JS with no build step and no server of its own, so it runs on **GitHub Pages**.

Question types: multiple choice (with text or pictures), true/false, slider (time/weight), put-in-order, and pin-on-a-map. On a picture question, teams drop a pin on the photo they pick.

## How it works

- `host.html` is the big screen. It shows a QR code and a 4-letter room code. Press **Starta quizet**.
- `play.html` is the team phones. Scan the QR code, enter a team name and play.
- Phones connect straight to the host browser over WebRTC using [PeerJS](https://peerjs.com). The free public PeerJS server only introduces them to each other.
- If a phone refreshes, it rejoins and keeps its points. If the host page refreshes, choose **Fortsätt där vi var** and the phones reconnect on their own.
- Host keys: `Enter`, `Space` or `→` = next.

## Edit the questions

Everything lives in [`js/questions.js`](js/questions.js). The comments at the top explain each type.
The first question is a practice slider question (`practice: true`) so everyone learns how slider questions work. Its points are shown but don't count, and it's left out of the question numbering. Remove it or add more the same way.
To use your own photos (photos of Jacob are more fun than emoji!), put them in `assets/` and add for example `image: 'assets/baby.jpg'` to a question.

## Deploy to GitHub Pages

### Option A: in the browser only (no git needed)

1. Go to <https://github.com/new>, name the repo e.g. `jacob-quiz`, choose **Public**, and click **Create repository**.
2. On the empty repo page, click **uploading an existing file**.
3. Drag in **everything inside** the `jacob-quiz` folder (`index.html`, `host.html`, `play.html`, and the `css`, `js` and `assets` folders), then click **Commit changes**.
4. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then click **Save**.
5. Wait 1–2 minutes and refresh. The address appears at the top: `https://<your-username>.github.io/jacob-quiz/`

### Option B: with git from the terminal

```powershell
cd jacob-quiz
git remote add origin https://github.com/<your-username>/jacob-quiz.git
git push -u origin main
```

Then do step 4 above (Settings → Pages).

> Pages on a **private** repo needs a paid GitHub plan. Use a public repo. The answers are in `js/questions.js`, so a curious guest could look them up there, but they'd have to go looking.

## At the party

1. Open `https://<your-username>.github.io/jacob-quiz/host.html` on the laptop connected to the TV. Go full screen with `F11`.
2. Teams scan the QR code. Their phones should be on the **same Wi-Fi** as the laptop. That's the most reliable setup.
3. Press **Starta quizet** once all teams show up in the list.

**Test run beforehand:** open `host.html` on your computer and `play.html` on your phone, and play a few questions.

## Run locally

```powershell
cd jacob-quiz
python -m http.server 8000
```

Open <http://localhost:8000/host.html>. To join from a phone, the site has to be online, so use the GitHub Pages address.

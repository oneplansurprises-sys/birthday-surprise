# Birthday Surprise Site

Node.js + Express backend, MongoDB Atlas database, plain HTML/CSS/JS frontend.

**Flow:** a festive reveal screen → guest creates a simple account (email + password, their own site account — not a real Google login) → a questionnaire asks for name, date of birth and address (for gift delivery) plus optional wishes → everything is saved to MongoDB → thank-you screen with confetti.

A note on the sign-up step: the brief asked for a "Sign up with Google" button that doesn't actually use Google. I built an honestly-labeled "Continue to your surprise" button instead, with its own email/password fields. A button that's styled and worded to look like Google sign-in while secretly being something else is a classic phishing pattern — it can trick a visitor into typing a real Google password into a box that isn't Google's. This version has the same effect (no real Google account needed, everything saved to your own DB), it's just honest about what it is.

## Project structure

```
birthday-surprise/
├── server.js          # Express API + MongoDB models
├── package.json
├── .env.example        # copy to .env and fill in
├── .gitignore
└── public/
    ├── index.html      # all 4 screens: reveal, auth, questionnaire, thank you
    ├── style.css        # balloons, gradient, confetti-ready styling
    └── app.js           # screen navigation + API calls + confetti burst
```

## 1. Create a free database (MongoDB Atlas)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster.
2. **Database Access** → Add a database user (username + password).
3. **Network Access** → Add IP Address → **Allow access from anywhere** (`0.0.0.0/0`) — needed because free hosts use changing IPs.
4. **Database** → Connect → Drivers → copy the connection string, fill in your user/password, and add the db name `birthdaysurprise` before the `?`:
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/birthdaysurprise?retryWrites=true&w=majority`
   (URL-encode the password if it has special characters like `@` or `#`.)

## 2. Run locally

```bash
cd birthday-surprise
npm install
cp .env.example .env      # then edit .env with your MONGODB_URI and an ADMIN_KEY
npm start
```

Open http://localhost:3000.

## 3. Deploy for free on Render

1. Push the project to a GitHub repo (`.env` is git-ignored, so secrets stay local):
   ```bash
   git init
   git add .
   git commit -m "Birthday surprise site"
   git branch -M main
   git remote add origin https://github.com/<you>/birthday-surprise.git
   git push -u origin main
   ```
2. Go to https://render.com → **New +** → **Web Service** → connect the repo.
3. Settings:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: **Free**
4. Under **Environment**, add:
   - `MONGODB_URI` = your Atlas connection string
   - `ADMIN_KEY` = a long random string
5. Click **Create Web Service**. You'll get a URL like `https://your-surprise.onrender.com` — that's the link to email or message to the birthday person.

Note: the free tier sleeps after ~15 minutes idle, so the first open can take 30–60 seconds to wake up. Their data is safe regardless, since it's stored in Atlas, not on the server.

## 4. View submissions (you, the organizer)

```bash
curl -H "x-admin-key: YOUR_ADMIN_KEY" https://your-surprise.onrender.com/api/admin/guests
```

Or browse directly in the Atlas UI: **Browse Collections** → `birthdaysurprise` → `guests`.

## Notes

- Passwords are hashed with bcrypt; never stored in plain text.
- DOB and address are stored as given — they're only ever needed for you (the organizer) to see via the admin endpoint or Atlas.
- Keep `ADMIN_KEY` secret, and always use the HTTPS URL once deployed.
- Want a real photo of the birthday person on the reveal screen? Drop an image file into `public/` (e.g. `public/photo.jpg`) and add `<img src="photo.jpg">` to the landing card in `index.html`.

# AnnaSetu

**Bacha Khana, Kisi Ka Khana**

A hostel kitchen can see advance skips before cooking, then offer unserved food for a verified pickup. This React project includes a self-contained demo and an optional Firebase implementation for a single campus.

## GitHub Pages

The static demo lives in [docs/index.html](docs/index.html). Open it directly for an offline rehearsal. On a repository with Pages enabled, use **Settings → Pages → Deploy from a branch → main → /docs**. Only the demo belongs in the published directory. The app works in a repository subfolder and makes no network requests for assets or authentication. Use sample records only.

Run `npm ci`, `npm test` and `npm run pages` after editing the app. Commit the regenerated docs/index.html with the source changes. Pages serves the committed demo on the next deployment. The Pages build always disables Firebase. For independent devices sharing a database, use the Firebase guide below.

## Start the demo without installing anything

Extract the whole ZIP. Open **docs/index.html** in a recent desktop Chrome or Edge browser. The app, sample images, font and QR decoder are included. Use one browser window for the full walkthrough. If storage is blocked or your browser restricts local files, run the VS Code version below. The offline demo stores sample data on this device only.

Select your initial at the top right, then **Reset demo** and **Reset local demo** before rehearsing. This restores a simulated 9:30 am start and 39 existing dinner skips. The demo clock advances with time. Sign out from this menu to show the three demo account choices.

1. In **Student**, choose **Skip meal** on Dinner. The count now has 40 skips. The student can change their mind before 5:30 pm IST.
2. Open **Mess manager**. Dinner shows 460 expected from a roster of 500. The previous count was 461. The count helps with planning. Attendance can still vary.
3. Choose **Post surplus**. Keep the sample 35 vegetarian breakfast portions. This is a separate batch from the dinner plan. Review the four simulated checks, tick each one and post.
4. Open **NGO / Volunteer** as Sahaara Kitchen and choose **Claim meals**. Copy the eight digits or save a screenshot of the QR with its white border.
5. Back in **Mess manager**, select **Verify pickup**. Upload the QR image, use a camera on a supported device with permission, or type the digits including any leading zero. Check the handover conditions and press **Confirm pickup**.
6. In **Impact**, show the 35 collected portions and 40 skips separately. With no weight entered, the example uses 0.4 kg per meal, so 35 × 0.4 = 14 kg. The editable sample factor of 2 gives 28 kg CO₂e. This does not establish actual avoided emissions, consumption or how much food the kitchen prevented from being cooked.

**If the judges ask about no-shows**, post a second batch and claim it. Open the account menu and choose **Advance 31 min**. Change the NGO demo team to **Udaan Pantry** and claim the batch again before its deadline. Only the new code works. An expired batch cannot be claimed. For another run, reset the demo.

See [Pitch-Hinglish.md](Pitch-Hinglish.md) for a timed walkthrough, judge questions and sources.

## Run the source in VS Code

Use Node.js 22.13 or a later 22.x release and npm. Open the extracted AnnaSetu folder in VS Code. Open Terminal → New Terminal in the same folder as package.json.

```sh
npm ci
npm test
npm run dev
```

Open the address printed by Vite, usually http://127.0.0.1:5173. Stop the server with Ctrl+C. To test a second view, open the same address in another tab in the same browser profile. The app syncs local changes between tabs. Separate browser profiles and devices need the Firebase version to share records.

| Command | Purpose |
| --- | --- |
| npm run build | Build the web app in dist using the configured mode |
| npm run preview | Serve the last web build locally |
| npm run offline | Rebuild docs/index.html with local sample data and third-party notices |
| npm test | Run nine checks on counts, cutoffs, roles, food conditions, claims, QR attempts and impact |

## Connect a dedicated Firebase project

The portable source uses React, Vite, Firebase Authentication, Firestore and a callable Cloud Function in asia-south1. The GitHub Pages edition runs entirely in the visitor’s browser using sample role switching. This ZIP contains no user credentials or connected Firebase project. Demo data never migrates into Firebase.

1. Create a dedicated test project in the [Firebase console](https://console.firebase.google.com/). Register a Web app. Enable Email/Password in Authentication and create the default Firestore database. Review [Cloud Functions setup and billing](https://firebase.google.com/docs/functions/get-started) before deploying. Functions deployment requires the Blaze plan. Use test accounts and set billing alerts.
2. Create accounts in Authentication and copy their UIDs. An administrator creates one document per UID under the **members** collection. The document ID must match the Authentication UID exactly. See the rows below for the required field values. Use boolean true for active, strings for the other fields and a numeric km value. Give all volunteers in the same organisation the same organisation ID.
3. Copy **.env.example** to **.env.local** in the project root. Set VITE_USE_FIREBASE=true and fill the four VITE_FIREBASE fields using the project’s Web SDK settings. These are client settings. Never include passwords, admin credentials or service account keys. Restart Vite after changing them.
4. Install the Firebase CLI, sign into your own account and replace YOUR_PROJECT_ID with the dedicated test project ID. The commands publish the Firestore rules, function and web app, so check the project and the environment values first. These rules deny access to other client collections in that project.

| Account | active | campus | role | name | organizationId | km |
| --- | --- | --- | --- | --- | --- | --- |
| Student | true | north | student | Ayush | omit | omit |
| Manager | true | north | manager | Neha | omit | omit |
| Partner 1 | true | north | ngo | Sahaara Kitchen | team-1 | 1.2 |
| Partner 2 | true | north | ngo | Udaan Pantry | team-2 | 2.4 |

```sh
npm ci
npm ci --prefix functions
npm install -g firebase-tools
firebase login
npm test
npm run build
firebase deploy --only firestore:rules,functions:campus,hosting --project YOUR_PROJECT_ID
```

5. Open the Hosting URL in separate profiles for the three roles. Check that the login form appears. A role switcher means the local demo was built. Check .env.local and rebuild before testing access. Sign in with one account per profile. Test before a meal cutoff or choose tomorrow. In Firebase mode the count starts at 500 with zero sample skips, the clock is real IST, and the demo reset and time controls are absent.
6. Confirm that one student skip updates the manager’s count and that the account cannot post. Make one fictional test listing. Attempt to claim with two partners. Only one should receive the code. Verify once and check that the impact increases only once. Disable a member by setting active to false and check that access is refused on refresh.

### How it works

- **src/main.jsx** selects local or Firebase mode. **src/Campus.jsx** contains all four views and the QR scanner. **src/FirebaseApp.jsx** connects the login, function and live change listener.
- **functions/campus.mjs** defines meal times, eligibility checks, timers and impact. **functions/index.mjs** takes roles from administrator-owned records, uses server time and writes a Firestore transaction. A signal triggers refreshes in open clients. The bell and in-app notices work while the app is open. No background push service is configured.
- **firestore.rules** blocks direct client access to private campus records. A member can read the change signal. A claim stays exclusive for at most 30 minutes or until pickup closes, whichever comes first. Each read and action rechecks time. The next eligible team can claim on refresh. There is no automatic dispatch to a specific partner. Five incorrect codes lock a claim until release and re-claim or expiry.
- The example has one kitchen, a fixed 500-person roster, preset menu and administrator-entered distances. No GPS, paid maps or recipient identities are required. The Firebase variant stores a single campus state document for a small pilot. Before wider use, split state by meal and batch, archive records, validate roster size, test concurrency and costs, add rate limits, and review access, retention and audit processes.

### Food handling limits

Only unserved food is eligible. The demo caps pickup at two hours from preparation, reserves at least 30 minutes for distribution, and caps the entered use-by time at four hours from preparation. These are demo scheduling choices. A qualified kitchen must apply its own earlier deadlines, temperature controls, labelling and safe transport procedures. The checklist is a declaration. A timer or a QR cannot establish safety. Withdraw a batch if suitability is uncertain. Before a real pilot, verify donor and partner eligibility, the required registrations, handling, records and local rules with the campus food safety lead.

### Verification and scope

The sample workflow, QR decoding from a rendered image and the domain tests were exercised. Both build modes compiled and the callable module loaded. A physical camera, hosted Firebase credentials, Firestore rules against a live project and real food operations have not been tested. Keep the sample version for demonstrations only.

[Firebase email sign-in](https://firebase.google.com/docs/auth/web/password-auth) · [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen) · [Callable functions](https://firebase.google.com/docs/functions/callable) · [FSSAI surplus food regulations](https://www.fssai.gov.in/docs/food-law/regulations/Gazette_Notification_Surplus_Food_06_08_2019.pdf)

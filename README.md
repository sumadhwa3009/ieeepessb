# IEEE PES Student Branch Chapter Website

[![Firebase Hosting](https://img.shields.io/badge/Hosted%20on-Firebase-orange?logo=firebase)](https://firebase.google.com/)
[![Status](https://img.shields.io/badge/Status-Live-brightgreen)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

This is the official multi-page website of the **IEEE PES Student Branch Chapter**
It provides information about the chapter, upcoming events, registration forms (planned) and showcases the work of the PES Student Branch community.  
The site is designed with a modern glassmorphic UI, responsive design and smooth navigation.

---

## Features Implemented

- **Home Page**

  - Overview of IEEE PES and the institution.

- **About Section**

  - Brief introduction of the PES SBC.
  - Professional fonts used: **Ubuntu**, **Poppins** for headings/body.
  - Mission, vision, and chapter background.

- **Events Section**

  - Displays ongoing and past events.

- **Power Pulse**

  - It is an integrated weekly technical quiz and engagement platform
  - Participant dashboard + Admin Console

- **Team Page**

  - Interactive cards showing committee members and faculty advisor.

- **Contact Page**

  - Reach-out form and location map.

- **404 Page**

  - “Page Not Found” screen.

- **Responsive Design**
  - Works across all screen sizes (desktop, tablet, mobile).
  - Mobile-friendly layout with adaptive typography and elements.
  - Uses modern CSS for hover effects, animations, and background enhancements.

---

## Technologies & Tools Used (Tech Stack)

| Category                 | Tools / Libraries                                              |
| ------------------------ | -------------------------------------------------------------- |
| **Frontend**             | HTML5, CSS3, JavaScript                                        |
| **Framework**            | React - Vite                                                   |
| **Routing**              | React Router DOM (Multi-Page routing)                          |
| **Styling**              | CSS Modules, Fonts (Google Font - Ubuntu Sans-serif)           |
| **Hosting**              | Firebase Hosting (Free Hosting)                                |
| **Database**             | Firebase Firestore                                             |
| **Authentication**       | Firebase Authentication (Google Sign-In for Admins)            |
| **Icons & Social links** | Font Awesome                                                   |
| **Email Control**        | EmailJS                                                        |
| **Cloud Storage**        | Cloudinary                                                     |
| **Version Control**      | Git + GitHub                                                   |

---

## UI Highlights

- Glassmorphic navbar with scroll shadow effect
- Dynamic team cards with fallback initials if photo missing
- Smooth hover animations
- Professional footer layout
- Consistent color palette & fonts
- Mobile-friendly hamburger navigation

---

## Folder Structure

```
src/
 ├── assets/
 │   ├── images/               --Logos or images used in the website
 |   ├── team/                 --Contains all team members images
 |   └── react.svg
 ├── components/
 │   ├── Navbar.jsx            --Common Navigation bar to all pages
 │   ├── Footer.jsx            --Common Footer bar to all pages
 |   ├── Layout.jsx
 │   └── ScrollToTop.js        --Resets scroll bar to top after routing to any pages
 ├── pages/                   --contains all source codes of each page
 │   ├── About.jsx             --About page source code
 │   ├── Contact.jsx           --Contact page source code
 │   ├── Events.jsx            --Events page source code
 │   ├── Home.jsx              --Home page source code
 │   ├── NotFound.jsx          --Error page source code
 │   └── Team.jsx              --Team page source code
 ├── styles/                  --contains all css stylings of each page
 │   ├── About.module.css
 │   ├── Contact.module.css
 │   ├── Events.module.css
 │   ├── Footer.module.css
 │   ├── global.css
 │   ├── Home.module.css
 │   ├── Navbar.module.css
 │   ├── NotFound.module.css
 │   └── Team.module.css
 ├── PowerPulse/
 ├── App.css
 ├── App.jsx
 ├── index.css
 ├── main.jsx
 └── data/                    --contains all the data files related to pes members
     ├── teamCard.jsx          --Each member card source code
     └── teamData.js           --Data fetcher for each member
```

```
public/
 ├── images/                  --contains directly accessed images
 │   ├── background.jpg
 |   └── ....
 ├── robots.txt               --required by search engine to walkthrough all the pages
 ├── sitemap.xml              --required by search engine to know the hierarchy of the website
 └── ....
```

```
PowerPulse/
 ├── pages/
 │   ├── PowerPulseLanding.jsx
 │   ├── ParticipantDashboard.jsx
 │   ├── QuizPage.jsx
 │   ├── ResultsDashboard.jsx
 │   └── AdminPanel.jsx
 │
 ├── components/
 │   ├── QuestionCard.jsx
 │   ├── ParticipantResultSection.jsx
 │   ├── LeaderboardCard.jsx
 │   └── ...
 │
 ├── services/
 │   ├── adminAuthService.js
 │   ├── adminService.js
 │   ├── dashboardService.js
 │   ├── leaderboardService.js
 │   ├── quizService.js
 │   ├── resultService.js
 │   ├── userService.js
 │   └── ...
 │
 └── styles/
     ├── AdminPanel.module.css
     ├── ParticipantDashboard.module.css
     ├── ParticipantResultSection.module.css
     ├── QuizPage.module.css
     ├── PowerPulseLanding.module.css
     └── ...
```
> The exact component/service list may grow as Power Pulse continues to
> evolve. The structure above describes the current major Power Pulse
> modules.

> **Note:** Files in the `public` directory are served from the root.  
> Example: `/images/ieee-pes-logo.png` (not `/public/images/...`).

---

## Future Enhancements (Planned)

## Event Registration Integration

The standalone Event Registration module now lives in `src/events` and uses
the website's existing Firebase client from `src/firebase.js`. It does not
create a second Firebase app, use emulators, or change the existing Firebase
project configuration.

Public registration routes are available at:

- `/events/registrations` — published event registrations
- `/events/:eventSlug` — event details
- `/events/:eventSlug/register` — participant registration
- `/events/:eventSlug/registration-success` — a signed-in participant's
  registration confirmation

Administrative routes are available at `/admin/events`,
`/admin/events/new`, `/admin/events/:eventId`, and
`/admin/events/:eventId/registrations`. They reuse the existing
`admin_config/admins` allow-list document and require its `authorizedEmails`
array; `adminEnabled: false` disables access.

### Required production configuration

No production Firebase records or security rules were changed as part of this
integration. Before enabling the module in production,
an authorized Firebase administrator must review and deploy security rules that
secure the module's `events`, `eventRegistrations`, `participantProfiles`, and
`pesMemberDirectory` collections while preserving all existing PES and Power
Pulse access. The committed website rule currently expires on 2025-10-08, so it
denies all production Firestore access after that date. The standalone module's
rule file is a reference implementation only and must not be copied over the
website rules without a combined security review.

The module expects Google sign-in users to have verified email addresses. Its
member-only flow expects a read-only `pesMemberDirectory/{lowercase-email}`
document, containing any of `name`, `email`, `phone`, `usn`, `branch`, `year`,
and `college`; if the existing member system uses a different source, implement
a reviewed adapter through `setMemberProfileProvider` rather than duplicating
member data.

Runtime dependencies (`firebase`, `react`, `react-router-dom`, and
`lucide-react`) are already present in this website. The copied unit tests need
the standalone project's Vitest and Testing Library development dependencies if
they are to be run here; they were not added to avoid changing the existing
dependency lockfile.

### Shared event catalogue and migration

The public Events page retains its existing cards, grouping, modal, gallery
links, and external registration links. It attempts to load public managed
events through `src/events/services/publicWebsiteEventService.js`; until the
collection contains verified migrated records (or when Firestore denies access),
it continues to display `src/data/eventsData.js` as a read-only fallback.

The legacy catalogue contains 11 records. The migration explicitly excludes
the two active upcoming records, **KillSwitch 2.0** (`killswitch-2-0`) and
**InnoVolt 16-Hour Hackathon** (`innovolt-16-hour-hackathon`), leaving 9
historical records eligible for migration. `id` maps to the document
ID and `slug`; title, descriptions, dates, and venue map to identically named
managed fields. Legacy-only `displayDate`, `type`, `galleryQuery`, `vtoolsUrl`,
and `registrationUrl` are retained under `legacy.*`. A combined Firestore
schema/rules review must permit that map before migration. Existing external
registration URLs remain external; only a managed event in
`REGISTRATION_OPEN` uses the internal dynamic form.

Eligible legacy records are written as public `COMPLETED` events, preserving
their original dates and preventing new registrations. Until migration has
been verified, the public page retains every unmatched legacy record through a
controlled, ID-deduplicated fallback; Firestore records win for matching IDs.
Once all legacy IDs have Firestore counterparts, the same logic naturally
renders the Firestore-only catalogue.

Run `node scripts/migrate-events-to-firestore.mjs` to inspect the migration.
It is dry-run by default, reports records and duplicate IDs, and cannot write
unless both `--apply` and `--allow-writes` are supplied with approved service
account credentials. Existing documents are skipped, never overwritten.

### Registration-management Firestore index

The administrator registration list queries `eventRegistrations` with
`eventId == <event id>` and `registeredAt DESC`, including paginated requests.
`firestore.indexes.json` therefore defines the required composite index:
`eventId ASC, registeredAt DESC`. Deploy only this configuration after review
with `firebase deploy --only firestore:indexes` from this project; do not use a
general hosting deployment for the index change.

### Digital passes and attendance check-in

New registrations record an independent attendance state (`NOT_CHECKED_IN` or
`PRESENT`) and receive a browser-generated PDF event pass. Its QR payload is an
opaque, random attendance token only; it does not encode a name, email, UID, or
reference number. Existing registrations are not rewritten, so passes for them
remain unavailable until an authorised, separately reviewed migration is
planned.

The administrator registration page provides separate registration and
attendance CSV exports plus a camera QR scanner. Scanning calls the callable
Cloud Function `checkInEventRegistration`; it verifies the authenticated user
against the existing `admin_config/admins` schema, resolves the opaque token,
and uses a Firestore transaction to make check-in idempotent. The browser does
not directly write attendance fields.

The function source is in `functions/index.js` and `firebase.json` now declares
that source. It has **not** been deployed. Before an authorised administrator
deploys it, they must first replace the expired blanket Firestore rules with a
reviewed least-privilege ruleset that preserves PES and Power Pulse behaviour.
Deploying the callable function is a separate reviewed operation (for example,
`firebase deploy --only functions:checkInEventRegistration`) and was not run by
this integration. QR scanning will report an unavailable check-in endpoint
until that deployment is complete.

The registrations page also supports manual check-in using the existing
`PES-XXXX-XXXX` registration reference. Both manual and QR check-in call the
same `checkInEventRegistration` callable, which independently verifies the
event, the existing administrator allow-list, and the current attendance state
inside one Firestore transaction. The page shows local attendance progress only
after that callable confirms success; it does not reload or write attendance
from the browser.

Registration CSV exports include the standard registration fields and every
configured field from the event form (including readable checkbox and yes/no
values). Attendance CSV exports include the same columns plus attendance
status, check-in timestamp, and checking administrator. Tokens are never
exported. Duplicate form labels are preserved as `Label`, `Label (2)`, and so
on.

Attendance counts use eligible `REGISTERED` registrations and `PRESENT`
records only. The added index definitions in `firestore.indexes.json` are
required before live aggregate counts can run in production. After review,
deploy indexes and the updated callable separately:

`firebase deploy --only firestore:indexes`

`firebase deploy --only functions:checkInEventRegistration`

Neither command was run by this integration.

### Central administration

Administrative access begins at `/admin-login`. It uses the same Firebase auth
instance and the existing `admin_config/admins` allow-list, then redirects an
authorised user to `/admin`. The central dashboard currently exposes Event
Management only; Power Pulse administration remains unchanged. Event-management
routes are `/admin/events`, `/admin/events/create`,
`/admin/events/:eventId/edit`, and `/admin/events/:eventId/registrations`.

- Event registration forms integrated with **Firebase Firestore**
- Admin portal for managing event details and updates
- Dynamic event gallery (Firebase storage)
- Glitter/particle animated background

---

## Contribution Guidelines

1. Fork the repository
2. Create a new branch:  
   `git checkout -b feature-name`
3. Commit your changes:  
   `git commit -m "Added new feature"`
4. Push to the branch
   `git push origin feature-name`
5. Create a Pull Request (Pull request will be merged only after accepting by admin)

---

## Set-up the environment

1. Install the necessary libraries
   `npm install`
2. Install node.js and Git if not already
3. Initialize Firebase
   `firebase login`
   `firebase init`

---

## How to run Locally

1. Clone the repository
   `git clone https://github.com/sumadhwa3009/ieeepessb.git`
   `cd pes-website`
2. Make the changes you want
   Note: To Make changes or to add any feature use **src** folder ONLY
3. Save locally
   `Ctrl + S`
4. Run on local host
   `npm run dev`

---

## Deployment (How to Deploy the site globally)

### 1️ **Build Project**

```bash
npm run build
```

It will create or modify the **dist** folder (Do not try to modify this)

### 2️ **Deploy to Firebase**

```bash
firebase deploy
```

### 3️ **Add to GitHub **

```bash
git checkout -b feature-name
git add .
git commit =m "Commit message"
git push
# push to branch then create pull request
```

---

## Deployment Options

## 1. SEO Optimization

To ensure the PES SBC Website ranks well in search engines and appears professional in social previews, several **SEO (Search Engine Optimization)** techniques were implemented.

### Key SEO Enhancements

- **Meta Tags:** Each page includes essential metadata such as title, description, and keywords.
- **React Helmet Integration:** Manages document head and meta information within React components, ensuring each page has its own title and description.
- **Favicon & Open Graph Tags:** Includes a favicon and OG meta tags for better social media link previews.
- **Sitemap Generation:** A custom script automatically creates a valid `sitemap.xml` file for all routes, helping search engines crawl the website efficiently.
  To regenerate sitemap: `npm run generate-sitemap`
- **robots.txt File:** Controls how search engines index different parts of the website.
- **Performance Optimization:** Lazy loading, optimized images, and clean URL paths improve user experience and page ranking.

These optimizations ensure the website is **search-friendly**, **shareable**, and **technically sound** for long-term visibility.

---

## 2. EmailJS Integration

**EmailJS** is used in the PES SBC Website to handle communication through the contact form — enabling users to send messages directly from the site without needing a backend.

### Why EmailJS?

- Eliminates the need for a server to send emails.
- Integrates directly with React using the EmailJS SDK.
- Sends messages securely using a service ID, template ID, and public key.
- Enables full customization of email templates via the EmailJS dashboard.

### How It Works

1. The contact form collects user details (name, email, message).
2. On form submission, EmailJS sends this data to its server.
3. EmailJS connects to your chosen email service (like Gmail/Outlook) and delivers the message to your configured recipient address.

### Files Involved

- `Contact.jsx` (contact form component)
- `.env` file for storing EmailJS keys securely

Together, **SEO optimization** and **EmailJS integration** improve both the **visibility** and **usability** of the PES SBC Website — ensuring it looks great, performs well, and allows visitors to connect effortlessly.

---

## License

Feel free to use and modify it for the student branch purposes only
Strictly prohibited for personal uses

---

## Contact

**IEEE PES Student Branch Chapter**  
Contact for technical issues, collaborations, suggestions and feedback
Email: [ieeepes.bmsit@gmail.com](mailto:ieeepes.bmsit@gmail.com)  
BMS Institute of Technology and Management, Bangalore

### Connect (Web Master IEEE PES SB BMSIT&M)

Email: [sumadhwarao2005@gmail.com](mailto:sumadhwarao2005@gmail.com)

---

[This README.md should be updated after every changes made to the website]

IEEE PES SBC — Empowering innovation through technology and teamwork

© 2025 IEEE PES SBC BMSIT&M— All rights reserved

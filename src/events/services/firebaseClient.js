/**
 * Single seam to the Firebase instance. On integration with the PES site this
 * file keeps working unchanged because the site's `src/firebase.js` already
 * exports `db` and `auth`. Point it elsewhere if your layout differs.
 */

export { db, auth, storage } from "../../firebase.js";

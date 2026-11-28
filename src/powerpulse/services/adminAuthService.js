import {
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
} from "firebase/auth";

import {
    doc,
    getDoc,
} from "firebase/firestore";

import { auth, db }
    from "../../firebase";

const provider =
    new GoogleAuthProvider();

export const loginAdmin =
    async () => {

        const result =
            await signInWithPopup(
                auth,
                provider
            );

        const email =
            result.user.email;

        const adminRef =
            doc(
                db,
                "admin_config",
                "admins"
            );

        const adminSnap =
            await getDoc(adminRef);

        if (!adminSnap.exists()) {

            await signOut(auth);

            throw new Error(
                "Admin configuration not found."
            );
        }

        const adminData =
            adminSnap.data();

        if (
            adminData.adminEnabled === false
        ) {

            await signOut(auth);

            throw new Error(
                "Admin access is currently disabled."
            );
        }

        const authorizedEmails =
            adminData.authorizedEmails || [];

        if (
            !authorizedEmails.includes(
                email
            )
        ) {

            await signOut(auth);

            throw new Error(
                "You are not authorized."
            );
        }

        localStorage.setItem(
            "powerpulse_admin",
            JSON.stringify({
                email: result.user.email,
                displayName:
                    result.user.displayName,
                photoURL:
                    result.user.photoURL,
            })
        );

        return result.user;
    };

export const logoutAdmin =
    async () => {

        localStorage.removeItem(
            "powerpulse_admin"
        );

        await signOut(auth);
    };
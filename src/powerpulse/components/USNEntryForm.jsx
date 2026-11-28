import { useState } from "react";
import styles from "../styles/QuizPage.module.css";

export default function USNEntryForm({ onContinue }) {
  const [usn, setUsn] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!usn.trim()) return;

    onContinue(usn);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2>Power Pulse</h2>

      <input
        type="text"
        placeholder="Enter Your USN/Registration Number"
        value={usn}
        onChange={(e) =>
          setUsn(
            e.target.value.toUpperCase()
          )
        }
      />

      <button type="submit">Continue</button>
    </form>
  );
}
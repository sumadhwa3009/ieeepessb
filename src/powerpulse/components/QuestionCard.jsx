import styles from "../styles/QuizPage.module.css";
import ReactMarkdown
  from "react-markdown";

export default function QuestionCard({
  questionData,
  selectedAnswer,
  onSelect,
}) {
  return (
    <div>
      <h3 className={styles.questionText}>

        <ReactMarkdown>
          {questionData.question}
        </ReactMarkdown>

      </h3>

      <div>
        {questionData.options.map((option, index) => (
          <label key={index} className={styles.option}>
            <input
              type="radio"
              name={`question-${questionData.id}`}
              value={option}
              checked={selectedAnswer === option}
              onChange={() =>
                onSelect(questionData.id, option)
              }
            />

            <ReactMarkdown>
              {option}
            </ReactMarkdown>
          </label>
        ))}
      </div>
    </div>
  );
}
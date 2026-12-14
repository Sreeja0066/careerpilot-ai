
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Send,
} from "lucide-react";
import "./AssessmentPage.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

type Question = {
  id: string;
  question_order: number;
  skill_name: string;
  category: string | null;
  difficulty: "beginner" | "intermediate" | "advanced";
  question_type: "multiple_choice" | "short_answer" | "scenario";
  question_text: string;
  options: string[] | null;
  answer_text: string | null;
  score: number | null;
  max_score: number;
  feedback: string | null;
  submitted_at: string | null;
};

type Assessment = {
  id: string;
  target_role: string;
  target_company: string | null;
  status: string;
  total_questions: number;
  questions: Question[];
};

export default function AssessmentPage() {
  const navigate = useNavigate();

  const [assessment, setAssessment] =
    useState<Assessment | null>(null);
  const [answers, setAnswers] =
    useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadAssessment() {
      const token = localStorage.getItem(
        "careerpilot_access_token"
      );

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/assessments/start`,
          {
            method: "POST",
            headers: {
              "X-CareerPilot-Token": token,
            },
          }
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            data?.detail || "Unable to start the assessment."
          );
        }

        if (cancelled) return;

        const result = data as Assessment;

        if (!result.questions?.length) {
          throw new Error(
            "No questions were returned. Please try again."
          );
        }

        result.questions.sort(
          (a, b) => a.question_order - b.question_order
        );

        setAssessment(result);

        const savedAnswers: Record<string, string> = {};

        for (const question of result.questions) {
          if (question.answer_text) {
            savedAnswers[question.id] =
              question.answer_text;
          }
        }

        setAnswers(savedAnswers);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAssessment();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (loading) {
    return (
      <div className="assessment-page">
        <div className="assessment-state">
          <LoaderCircle className="assessment-spinner" size={30} />
          <h2>Preparing your assessment</h2>
          <p>Personalizing questions for your career goal...</p>
        </div>
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="assessment-page">
        <div className="assessment-state">
          <h2>We couldn't load your assessment</h2>
          <p>{error || "Please try again."}</p>
          <button
            className="assessment-secondary-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const questions = assessment.questions;
  const question = questions[currentIndex];
  const total = questions.length;
  const answeredCount = questions.filter(
    (item) => (answers[item.id] || "").trim().length > 0
  ).length;

  const progress = Math.round(
    ((currentIndex + 1) / total) * 100
  );

  function updateAnswer(value: string) {
    setAnswers((previous) => ({
      ...previous,
      [question.id]: value,
    }));
  }

  return (
    <div className="assessment-page">
      <div className="assessment-container">
        <header className="assessment-header">
          {/* <button
            className="assessment-back-button"
            onClick={() => navigate("/dashboard")}
          > */}
            {/* <ArrowLeft size={17} />
            Dashboard
          </button> */}

          <span className="assessment-brand">
            CAREERPILOT INTELLIGENCE
          </span>
        </header>

        <section className="assessment-intro">
          <span className="assessment-eyebrow">
            CAREER SKILL ASSESSMENT
          </span>

          <h1>Discover your strengths.</h1>

          <p>
            Answer honestly. This assessment helps identify
            your current skills and learning priorities for{" "}
            <strong>{assessment.target_role}</strong>.
          </p>

          <div className="assessment-meta">
            <span>
              <Clock3 size={15} />
              Approximately 12 minutes
            </span>
            <span>
              <CheckCircle2 size={15} />
              {total} questions
            </span>
          </div>
        </section>

        <section className="assessment-workspace">
          <div className="assessment-progress-heading">
            <span>
              Question {currentIndex + 1} of {total}
            </span>
            <span>{answeredCount} answered</span>
          </div>

          <div
            className="assessment-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={currentIndex + 1}
            aria-label="Assessment progress"
          >
            <div
              className="assessment-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          {showReview ? (
            <div className="assessment-review">
              <span className="assessment-eyebrow">
                REVIEW YOUR RESPONSES
              </span>
              <h2>Ready to submit?</h2>
              <p>
                You've answered {answeredCount} of {total}{" "}
                questions. You can revisit any question before
                submitting.
              </p>

              {questions.map((item, index) => (
                <button
                  key={item.id}
                  className="assessment-review-row"
                  onClick={() => {
                    setCurrentIndex(index);
                    setShowReview(false);
                  }}
                >
                  <span className="assessment-review-number">
                    {index + 1}
                  </span>
                  <span className="assessment-review-text">
                    <strong>{item.skill_name}</strong>
                    <span>
                      {answers[item.id]?.trim()
                        ? "Answer provided"
                        : "Not answered"}
                    </span>
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}

              <p className="assessment-notice">
                Answer submission and grading are the next
                integration step. Your current responses are
                held in this page's state and are not yet
                saved to the server.
              </p>

            </div>
          ) : (
            <article className="assessment-question-card">
              <div className="assessment-question-meta">
                <span className="assessment-skill-tag">
                  {question.skill_name}
                </span>
                <span className="assessment-difficulty">
                  {question.difficulty}
                </span>
              </div>

              <h2>{question.question_text}</h2>

              <p className="assessment-question-hint">
                {question.question_type === "multiple_choice"
                  ? "Select the best answer."
                  : question.question_type === "scenario"
                    ? "Explain how you would approach this situation."
                    : "Write your answer clearly and concisely."}
              </p>

              {question.question_type === "multiple_choice" &&
              question.options?.length ? (
                <div
                  className="assessment-options"
                  role="radiogroup"
                  aria-label="Answer choices"
                >
                  {question.options.map((option, index) => {
                    const selected =
                      answers[question.id] === option;

                    return (
                      <button
                        key={`${question.id}-${index}`}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`assessment-option ${
                          selected ? "selected" : ""
                        }`}
                        onClick={() => updateAnswer(option)}
                      >
                        <span className="assessment-option-letter">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span>{option}</span>
                        {selected && (
                          <CheckCircle2
                            size={18}
                            className="assessment-option-check"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  className="assessment-answer-textarea"
                  value={answers[question.id] || ""}
                  onChange={(event) =>
                    updateAnswer(event.target.value)
                  }
                  placeholder={
                    question.question_type === "scenario"
                      ? "Describe your approach step by step..."
                      : "Type your answer here..."
                  }
                  rows={6}
                  aria-label="Your answer"
                />
              )}

              <div className="assessment-question-footer">
                <span>
                  {answers[question.id]?.trim()
                    ? "Answer recorded on this page"
                    : "Take your time"}
                </span>
                <span>
                  {question.question_type === "multiple_choice"
                    ? "Multiple choice"
                    : question.question_type === "scenario"
                      ? "Scenario"
                      : "Written answer"}
                </span>
              </div>
            </article>
          )}

        <div className="assessment-navigation">
  <button
    type="button"
    className="assessment-secondary-button"
    disabled={currentIndex === 0 || showReview}
    onClick={() =>
      setCurrentIndex((index) => Math.max(0, index - 1))
    }
  >
    <ArrowLeft size={16} />
    Previous
  </button>

  {!showReview && currentIndex < total - 1 ? (
    <button
      type="button"
      className="assessment-primary-button"
      onClick={() =>
        setCurrentIndex((index) => index + 1)
      }
    >
      Next question
      <ArrowRight size={16} />
    </button>
  ) : (
    <div className="assessment-review-actions">
      {!showReview ? (
        <button
          type="button"
          className="assessment-secondary-button"
          onClick={() => setShowReview(true)}
        >
          Review answers
          <ArrowRight size={16} />
        </button>
      ) : (
        <button
          type="button"
          className="assessment-secondary-button"
          onClick={() => setShowReview(false)}
        >
          Continue reviewing
          <ArrowRight size={16} />
        </button>
      )}

      <button
        type="button"
        className="assessment-primary-button"
        disabled
        title="Submission will be enabled after backend integration."
      >
        Submit assessment
        <Send size={16} />
      </button>
    </div>
  )}
</div>
          <p className="assessment-footer-note">
            Your progress is kept while this page remains open.
            Avoid refreshing until answer saving is connected.
          </p>
        </section>
      </div>
    </div>
  );
}

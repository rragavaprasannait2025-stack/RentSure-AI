export function SuggestedQuestions({ questions = [], onSelect, disabled = false }) {
  if (!questions || questions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
      {questions.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(q)}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-[#101828] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {q}
        </button>
      ))}
    </div>
  );
}

type Option<T> = { value: T; label: string };
type Props<T> = {
  label: string;
  options: Option<T>[];
  isSelected: (value: T) => boolean;
  onSelect: (value: T) => void;
};

/** 줄바꿈되는 선택 버튼 묶음 */
export default function ChipGroup<T extends string | number | null>({
  label,
  options,
  isSelected,
  onSelect,
}: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={isSelected(option.value)}
          onClick={() => onSelect(option.value)}
          className="bg-hub-filter-surface text-hub-ink hover:bg-hub-filter-hover focus-visible:outline-ring aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-filter-blue min-h-11 cursor-pointer rounded-xl px-3.5 text-left text-[0.9375rem] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:font-bold motion-safe:transition-colors"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

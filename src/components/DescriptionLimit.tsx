import {countWords,MAX_DESCRIPTION_WORDS} from "../utils/wordLimit";

export function DescriptionLimit({value}: {value: string}) {
  const words = countWords(value);
  const exceeded = words > MAX_DESCRIPTION_WORDS;

  return <small className={exceeded ? "description-limit error" : "description-limit"} role={exceeded ? "alert" : undefined}>
    {exceeded
      ? `Description exceeds the 300-word limit by ${words - MAX_DESCRIPTION_WORDS} word${words - MAX_DESCRIPTION_WORDS === 1 ? "" : "s"}.`
      : `${words}/${MAX_DESCRIPTION_WORDS} words`}
  </small>;
}

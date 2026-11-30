import { prefSchema } from "./domain.js";
const references = {
  "Live captions":
    /\b(captions?|captioning|subtitles?|real[- ]time transcription|speech[- ]to[- ]text|spoken words (?:on|as) (?:a )?(?:screen|text))\b/i,
  "Step-free access":
    /\b(step[- ]free|wheelchair|stairs?|accessible route|level access|elevator|lift access)\b/i,
  "Quiet space":
    /\b(quiet|low[- ]noise|sensory break|calm space|low[- ]sensory)\b/i,
  "Hearing loop": /\b(hearing loops?|induction loops?|telecoil)\b/i,
  Projection: /\b(projector|projection|projected slides)\b/i,
};
const cues =
  /\b(don['’]t need|do not need|no need for|don['’]t want|do not want|no|prefer|ideally|nice to have|would like|if possible|would love|need|require|must have|must|have to|essential)\b/gi;
export function groundPreferences(text, value) {
  const input = prefSchema.parse(value);
  const required = [],
    preferred = [];
  for (const name of new Set([...input.required, ...input.preferred])) {
    const clauses = text.split(/[.!?;\n]|\b(?:but|although)\b/i);
    const kinds = clauses.flatMap((clause) => {
      const match = references[name].exec(clause);
      if (!match) return [];
      const before = clause.slice(0, match.index),
        cue = [...before.matchAll(cues)].at(-1)?.[0]?.toLowerCase() || "";
      if (
        /^no|^do[n ]/.test(cue) &&
        !(name === "Step-free access" && /\bno stairs/i.test(clause))
      )
        return ["skip"];
      if (
        /prefer|ideally|nice|would|possible/.test(cue) ||
        /^(?:\s+(?:is|are))?\s+(?:optional|preferred|if possible)/i.test(
          clause.slice(match.index + match[0].length),
        )
      )
        return ["preferred"];
      if (cue || /\b(?:essential|required|mandatory)\b/i.test(clause))
        return ["required"];
      return [
        input.required.includes(name) && !input.preferred.includes(name)
          ? "required"
          : "preferred",
      ];
    });
    if (kinds.includes("required")) required.push(name);
    else if (kinds.includes("preferred")) preferred.push(name);
  }
  return { ...input, required, preferred };
}

interface IChapterIdentity {
  chapterTitle: string;
  chapterTitleBn: string | null;
  chapterAliases: string[];
}

/** Normalize curriculum labels before exact title and alias comparisons. */
const normalizeCurriculumText = (value: string): string => {
  return value.trim().toLocaleLowerCase();
};

/** Identify exact configured chapter titles and aliases without relying on vectors. */
export const matchesChapterIdentity = (
  topic: string,
  chapter: IChapterIdentity
): boolean => {
  const normalizedTopic = normalizeCurriculumText(topic);

  return [
    chapter.chapterTitle,
    chapter.chapterTitleBn,
    ...chapter.chapterAliases,
  ]
    .filter((value): value is string => Boolean(value))
    .some((value) => normalizeCurriculumText(value) === normalizedTopic);
};

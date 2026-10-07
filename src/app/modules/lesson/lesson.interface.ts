export interface ILesson {
  section: string;
  title: string;
  videoUrl: string;   // YouTube embed link
  order?: number;
  isPreview?: boolean;
}

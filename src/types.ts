
export enum StoryPageType {
  CHARACTER = 1,
  SETTING = 2,
  PROBLEM = 3,
  SOLUTION = 4,
  HAPPY_ENDING = 5,
}

export interface SparkyResponse {
  voice_prompt: string;
  display_text: string;
  image_description: string;
  current_page: number;
  is_story_finished: boolean;
  suggestions?: string[];
}

export interface StoryPageData {
  pageNumber: number;
  text: string;
  voice_prompt: string;
  image_url: string | null;
  image_description: string;
}

export interface StoryState {
  pages: StoryPageData[];
  currentPage: number;
  isFinished: boolean;
  isProcessing: boolean;
}

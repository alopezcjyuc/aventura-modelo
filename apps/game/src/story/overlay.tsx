import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { Customization, PlayerProfile } from '@aventura/shared-types';
import { StoryExperience, type StoryEntry } from './StoryExperience';
import './story.css';

interface ActiveOverlay {
  root: Root;
  element: HTMLDivElement;
}

let active: ActiveOverlay | null = null;

export interface OpenStoriesOptions {
  profile: PlayerProfile;
  avatarFor: (customization: Customization) => string;
  entry: StoryEntry;
  salonId: string;
  onClose: () => void;
}

export function isStoriesOpen(): boolean {
  return active !== null;
}

export function openStories(options: OpenStoriesOptions): boolean {
  if (active) return false;
  const layer = document.getElementById('dom-layer');
  if (!layer) return false;

  const element = document.createElement('div');
  element.className = 'story-dom';
  layer.appendChild(element);
  const root = createRoot(element);
  active = { root, element };

  root.render(
    <StoryExperience
      profile={options.profile}
      avatarFor={options.avatarFor}
      initialView={options.entry}
      salonId={options.salonId}
      onClose={() => {
        active = null;
        root.unmount();
        element.remove();
        options.onClose();
      }}
    />,
  );
  return true;
}

/** Cierra sin devolver el control (por ejemplo al apagar la escena). */
export function closeStories(): void {
  if (!active) return;
  const current = active;
  active = null;
  current.root.unmount();
  current.element.remove();
}

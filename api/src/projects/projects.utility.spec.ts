import { describe, expect, it } from 'vitest';
import { PROJECT_NOTES_TURN_LIMIT, type ProjectBriefing } from './projects.model.js';
import {
  projectFolder,
  projectId,
  projectInstructions,
  projectNotesFile,
} from './projects.utility.js';

function briefing(overrides: Partial<ProjectBriefing> = {}): ProjectBriefing {
  return {
    name: 'Kitchen refit',
    instructions: '',
    notes: '',
    folderEntries: [],
    folderPath: '/workspace/projects/kitchen-refit',
    notesPath: '/workspace/projects/kitchen-refit/NOTES.md',
    ...overrides,
  };
}

describe('projectId', () => {
  it('is the name in lower case with dashes', () => {
    expect(projectId('Kitchen refit!', [])).toBe('kitchen-refit');
  });

  it('numbers an id another project has', () => {
    expect(projectId('Kitchen refit', ['kitchen-refit', 'kitchen-refit-2'])).toBe(
      'kitchen-refit-3',
    );
  });

  it('never names a folder outside the projects folder', () => {
    expect(projectId('../../etc', [])).toBe('etc');
    expect(projectId('日本', [])).toBe('project');
  });
});

describe('project paths', () => {
  it('keeps each project in its own folder with its notes', () => {
    expect(projectFolder('kitchen-refit')).toBe('projects/kitchen-refit');
    expect(projectNotesFile('kitchen-refit')).toBe('projects/kitchen-refit/NOTES.md');
  });
});

describe('projectInstructions', () => {
  it('names the project, its folder and its notes file', () => {
    const instructions = projectInstructions(briefing());

    expect(instructions).toContain('"Kitchen refit"');
    expect(instructions).toContain('starting with /workspace/projects/kitchen-refit/,');
    expect(instructions).toContain('(/workspace/projects/kitchen-refit/NOTES.md)');
    expect(instructions).toContain('Nothing has been noted yet.');
    expect(instructions).toContain('The folder is empty so far.');
    expect(instructions).not.toContain('What the user asks');
  });

  it('carries what the user asked and what was noted', () => {
    const instructions = projectInstructions(
      briefing({ instructions: 'Prices in pounds.', notes: '5 Dec: oak worktops chosen.\n' }),
    );

    expect(instructions).toContain(
      'What the user asks of every chat in this project:\nPrices in pounds.',
    );
    expect(instructions).toContain('5 Dec: oak worktops chosen.');
    expect(instructions).not.toContain('Nothing has been noted yet.');
  });

  it('says what the folder holds, so no chat has to look', () => {
    expect(projectInstructions(briefing({ folderEntries: ['NOTES.md', 'quotes/'] }))).toContain(
      'The folder holds: NOTES.md, quotes/.',
    );
  });

  it('cuts long notes and says the file has the rest', () => {
    const instructions = projectInstructions(
      briefing({ notes: 'n'.repeat(PROJECT_NOTES_TURN_LIMIT + 50) }),
    );

    expect(instructions).not.toContain('n'.repeat(PROJECT_NOTES_TURN_LIMIT + 1));
    expect(instructions).toContain('read the file for the rest');
  });
});

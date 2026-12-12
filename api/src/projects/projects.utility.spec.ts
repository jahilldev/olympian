import { describe, expect, it } from 'vitest';
import { PROJECT_NOTES_TURN_LIMIT, type ProjectBriefing } from './projects.model.js';
import {
  pinnedFirst,
  projectFolder,
  projectFolderName,
  projectId,
  projectInstructions,
  projectNotesFile,
  takenFolderNames,
  withSessionMoved,
} from './projects.utility.js';

function briefing(overrides: Partial<ProjectBriefing> = {}): ProjectBriefing {
  return {
    name: 'Kitchen refit',
    instructions: '',
    proposalWaiting: false,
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

  it('says a proposed change is waiting, and not in force', () => {
    expect(
      projectInstructions(briefing({ instructions: 'Prices in pounds.', proposalWaiting: true })),
    ).toContain("is waiting for the user's approval");
  });

  it('says the instructions are current once nothing waits, over what the chat said before', () => {
    const instructions = projectInstructions(briefing({ instructions: 'Prices in pounds.' }));

    expect(instructions).toContain('the instructions above are current and in force');
    expect(instructions).toContain('still waiting is out of date');
    expect(projectInstructions(briefing())).not.toContain('waiting');
  });

  it('cuts long notes and says the file has the rest', () => {
    const instructions = projectInstructions(
      briefing({ notes: 'n'.repeat(PROJECT_NOTES_TURN_LIMIT + 50) }),
    );

    expect(instructions).not.toContain('n'.repeat(PROJECT_NOTES_TURN_LIMIT + 1));
    expect(instructions).toContain('read the file for the rest');
  });
});

describe('withSessionMoved', () => {
  const stored = (id: string, sessionIds: string[]) => ({
    id,
    name: id,
    instructions: '',
    proposedInstructions: null,
    sessionIds,
    workSessionIds: [],
    jobIds: [],
    approvesUnasked: false,
    pinned: false,
    replyMode: null,
    createdAt: '2026-12-06T09:00:00.000Z',
  });
  const projects = [stored('house', ['api_1', 'api_2']), stored('garden', [])];

  it('puts the chat in the project named and takes it out of the one that held it', () => {
    expect(
      withSessionMoved(projects, 'api_1', 'garden').map((project) => project.sessionIds),
    ).toEqual([['api_2'], ['api_1']]);
  });

  it('holds it once when it is moved to where it is, and nowhere when no project is named', () => {
    expect(withSessionMoved(projects, 'api_1', 'house')[0].sessionIds).toEqual(['api_2', 'api_1']);
    expect(withSessionMoved(projects, 'api_1', null).map((project) => project.sessionIds)).toEqual([
      ['api_2'],
      [],
    ]);
  });
});

describe("a project folder's name", () => {
  const stored = (id: string, folder?: string) => ({
    id,
    name: id,
    folder,
    instructions: '',
    proposedInstructions: null,
    sessionIds: [],
    workSessionIds: [],
    jobIds: [],
    approvesUnasked: false,
    pinned: false,
    replyMode: null,
    createdAt: '2026-12-06T09:00:00.000Z',
  });

  it('is the id until a rename gives the folder a name of its own', () => {
    expect(projectFolderName(stored('house'))).toBe('house');
    expect(projectFolderName(stored('house', 'home'))).toBe('home');
  });

  it("cannot be another project's id or folder, or a link that leads to one", () => {
    expect(
      takenFolderNames(
        [stored('garden', 'allotment')],
        { entryNames: ['allotment'], links: { shed: 'allotment' } },
        null,
      ),
    ).toEqual(['garden', 'allotment', 'shed']);
  });

  it('cannot be a folder, file or link another project left behind', () => {
    expect(
      takenFolderNames([], { entryNames: ['reading', 'notes.md'], links: { old: 'gone' } }, null),
    ).toEqual(['reading', 'notes.md', 'old']);
  });

  it('can be its own folder, or a link that leads to it', () => {
    expect(
      takenFolderNames(
        [],
        { entryNames: ['home'], links: { house: 'home', shed: 'barn' } },
        'home',
      ),
    ).toEqual(['shed']);
  });

  it('lists the pinned projects first, each group in the order it was made', () => {
    const projects = [
      stored('house'),
      { ...stored('garden'), pinned: true },
      stored('shed'),
      { ...stored('car'), pinned: true },
    ];

    expect(pinnedFirst(projects).map((project) => project.id)).toEqual([
      'garden',
      'car',
      'house',
      'shed',
    ]);
  });
});

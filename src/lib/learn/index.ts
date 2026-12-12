import type { Chapter, Exercise } from './course';
import { firstRun } from './chapters/first-run';
import { rules } from './chapters/rules';
import { scopes } from './chapters/scopes';
import { markup } from './chapters/markup';
import { vocabulary } from './chapters/vocabulary';
import { agents } from './chapters/agents';

/** The chapters that are written, in order. */
export const chapters: Chapter[] = [firstRun, rules, scopes, markup, vocabulary, agents];

/** A chapter that is planned: what it covers, and the docs it draws on. */
export type Planned = { title: string; summary: string; topics: string[] };

export const planned: Planned[] = [];

export const chapter = (id: string) => chapters.find((c) => c.id === id);

export const exercises = (): Exercise[] => chapters.flatMap((c) => c.exercises);

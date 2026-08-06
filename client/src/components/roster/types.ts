// Shared types and helpers for the Roster page and its modals.

import type { Employee } from '@shared/types/user.types';

/** Raw shift row as returned by /shifts/shift-id/:id */
export interface ShiftApiRow {
  id: number;
  time_start: string;
  time_end: string;
  role_tag: string;
  employee_id: string | null;
  roster_id: number;
  created_by: string;
  company_id: string;
  is_overnight: boolean;
  location?: string;
}

/** Raw roster row as returned by /rosters/my-roster */
export interface RosterApiRow {
  id: number;
  roster_name: string;
  date: string;
  shifts: number[];
}

/** Profile row as returned by /auth/profile/:id (lives on .data, not .data.data) */
export interface ProfileApiRow {
  first_name: string;
  last_name: string;
}

/** Normalised shift used across the roster UI. */
export interface RosterShift {
  shiftId: number;
  startTime: string; // "06:00"
  endTime: string; // "11:00"
  role: string; // raw role_tag from the backend
  assignedName: string; // "Unassigned" or "Sara K."
  assignedId: string | null;
  rosterId: number;
  creatorId: string;
  companyId: string;
  isOvernight: boolean;
  location: string;
  date: string; // "2026-07-06"
}

/** Normalised roster grouping a date and its shifts. */
export interface Roster {
  id: number;
  rosterName: string;
  date: string;
  shifts: RosterShift[];
}

/** Select option for an assignable employee, with bidder annotation. */
export interface AssignableOption {
  value: string;
  label: string;
  firstName: string;
  lastName: string;
  role: string;
  isBidder: boolean;
}

export type ViewMode = 'day' | 'week' | 'month';

export interface Toast {
  tone: 'success' | 'error';
  text: string;
}

/** Values collected by the Add-shift modal form. */
export interface AddShiftValues {
  date: string; // "2026-07-06"
  startTime: string; // "06:00"
  endTime: string; // "11:00"
  role: string; // 'employee' | 'team_leader'
  employeeId: string; // '' => leave unassigned
  location: string;
  breakLength: string;
}

export const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: 'employee', label: 'Team Member' },
  { value: 'team_leader', label: 'Team Leader' },
];

export const BREAK_OPTIONS = ['30 min', '60 min', 'No break'];

export const LOCATION_OPTIONS = [
  'Brew & Co — Surry Hills',
  'Brew & Co — Newtown',
];

/**
 * Derives a short shift segment label (Open / Mid / Close) from the start
 * time, matching the mockup chip convention.
 */
export function shiftSegment(startTime: string): string {
  const h = Number(startTime.slice(0, 2));
  if (isNaN(h)) return 'Shift';
  if (h < 11) return 'Open';
  if (h < 16) return 'Mid';
  return 'Close';
}

/** Maps a backend role_tag to a friendly display label. */
export function friendlyRole(roleTag: string): string {
  if (roleTag === 'team_leader') return 'Team Leader';
  if (roleTag === 'employee') return 'Team Member';
  return roleTag || 'Staff';
}

/** Convert a Date to a "YYYY-MM-DD" string in local time. */
export function toInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse a "YYYY-MM-DD" string into a local Date at midnight. */
export function parseInputDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Returns the Monday of the week containing `date` (local time). */
export function getMondayStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Format a week range label, e.g. "6–12 Jul 2026". */
export function formatWeekRange(monday: Date): string {
  const end = new Date(monday);
  end.setDate(monday.getDate() + 6);
  const sameMonth = monday.getMonth() === end.getMonth();
  const sameYear = monday.getFullYear() === end.getFullYear();
  const d = (x: Date) => x.getDate();
  const mon = (x: Date) => x.toLocaleDateString('en-AU', { month: 'short' });
  const yr = (x: Date) => x.getFullYear();
  if (sameMonth && sameYear) {
    return `${d(monday)}–${d(end)} ${mon(monday)} ${yr(monday)}`;
  }
  if (sameYear) {
    return `${d(monday)} ${mon(monday)} – ${d(end)} ${mon(end)} ${yr(monday)}`;
  }
  return `${d(monday)} ${mon(monday)} ${yr(monday)} – ${d(end)} ${mon(end)} ${yr(end)}`;
}

/** Approximate ISO week number for display ("Week 28"). */
export function weekNumber(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/**
 * Turn a date + "HH:MM" as typed into the instant it names.
 *
 * The form collects a wall clock, so the string has to be resolved against a
 * timezone before it means anything. It used to be sent as "2026-07-06T22:00",
 * with no zone at all, which Postgres then read in the server's zone -- UTC in
 * the container. A manager here entered 22:00 and the roster read it back as
 * 09:00. Constructing a local Date and taking its ISO form pins the instant to
 * the same clock the roster renders it with, so what goes in comes back out.
 */
export function buildTimestamp(dateStr: string, time: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(
    year,
    (month || 1) - 1,
    day || 1,
    hours,
    minutes,
  ).toISOString();
}

/**
 * Start and end instants for a shift entered on a single date.
 *
 * A shift finishing at or before it starts is an overnight one -- 22:00 to
 * 06:00 -- and its end belongs to the following day. Both timestamps were
 * being built from the same date, so those shifts were stored ending sixteen
 * hours before they began, which made every length and rest calculation
 * downstream nonsense.
 */
export function buildShiftRange(
  dateStr: string,
  startTime: string,
  endTime: string,
): { start: string; end: string } {
  const start = buildTimestamp(dateStr, startTime);
  const end = buildTimestamp(dateStr, endTime);
  if (new Date(end) > new Date(start)) return { start, end };

  const nextDay = parseInputDate(dateStr);
  nextDay.setDate(nextDay.getDate() + 1);
  return { start, end: buildTimestamp(toInputDate(nextDay), endTime) };
}

/** Compute the length of a shift in hours from "HH:MM" strings. */
export function shiftHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60; // overnight
  return mins / 60;
}

export type { Employee };

/** The audit of one page in one view: as it loads, and in each state it opens. */
import type { Browser, Page } from "playwright";
import { vibator } from "vibator";
import type { Violation } from "./axe.ts";
import "./namespace.ts";

/** One way to look at a page: its color scheme and its viewport. */
export interface View {
  /** The color scheme the page is asked for. */
  scheme: "light" | "dark";
  /** The viewport, with the name findings use for it. */
  viewport: { name: string; width: number; height: number };
}

/** Something a page opens, such as a menu or a search dialog. */
export interface State {
  /** The name findings use for the state, such as `menu open`. */
  name: string;
  /** The selector of the control that opens the state. */
  click: string;
  /** A field to fill once the state is open. */
  fill?: { selector: string; text: string };
  /** How long to wait before the check, in ms. */
  settle: number;
}

/** A violation, with where it was seen. */
export interface Sighting extends Violation {
  /** The view and the state, such as `light phone, menu open`. */
  state: string;
}

/**
 * Opens a state of a page, checks it, and closes it with Escape.
 *
 * @param page - The open page.
 * @param state - The state.
 * @param tags - The axe tags of the rules to run.
 * @returns The violations, or `undefined` when the view does not show the control.
 */
async function auditState(
  page: Page,
  state: State,
  tags: readonly string[],
): Promise<Violation[] | undefined> {
  const control = page.locator(state.click).first();
  if (!(await control.isVisible())) return undefined;
  await control.click();
  if (state.fill !== undefined) {
    await page.locator(state.fill.selector).fill(state.fill.text);
  }
  await page.waitForTimeout(state.settle);
  const found = await vibator.browser.axe(page, tags);
  await page.keyboard.press("Escape");
  return found;
}

/**
 * Checks a loaded page, then each state its view shows.
 *
 * @param page - The loaded page.
 * @param label - The name of the view, such as `light phone`.
 * @param states - The states to open, in order.
 * @param tags - The axe tags of the rules to run.
 * @returns The violations, each with the view and the state it was seen in.
 */
async function auditPage(
  page: Page,
  label: string,
  states: readonly State[],
  tags: readonly string[],
): Promise<Sighting[]> {
  const loaded = await vibator.browser.axe(page, tags);
  const seen = loaded.map((found) => ({ ...found, state: label }));
  for (const state of states) {
    const found = (await auditState(page, state, tags)) ?? [];
    const where = `${label}, ${state.name}`;
    seen.push(...found.map((violation) => ({ ...violation, state: where })));
  }
  return seen;
}

/**
 * Checks one page in one view.
 *
 * @param browser - The browser.
 * @param url - The address of the page.
 * @param view - The color scheme and the viewport.
 * @param states - The states to open, in order.
 * @param tags - The axe tags of the rules to run.
 * @returns The violations, each with the view and the state it was seen in.
 */
export async function auditView(
  browser: Browser,
  url: string,
  view: View,
  states: readonly State[],
  tags: readonly string[],
): Promise<Sighting[]> {
  const { name, width, height } = view.viewport;
  const context = await browser.newContext({
    bypassCSP: true,
    colorScheme: view.scheme,
    reducedMotion: "reduce",
    viewport: { width, height },
  });
  try {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "networkidle" });
    return await auditPage(page, `${view.scheme} ${name}`, states, tags);
  } finally {
    await context.close();
  }
}

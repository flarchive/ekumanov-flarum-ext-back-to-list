import app from 'flarum/forum/app';

import isPhone from './isPhone';

/** What the home button takes up, and the least space around the title's text. */
const BUTTON = 41;
const GAP = 5;

const visible = (selector) => [...document.querySelectorAll(selector)].filter((element) => element.offsetWidth);

/** How wide the title's text would be with nothing in its way. */
function textWidth(title) {
  const content = title.querySelector(':scope > .Button') || title;
  const copy = content.cloneNode(true);

  copy.style.cssText = 'position:absolute !important;visibility:hidden;width:max-content !important;max-width:none;margin:0;inset:auto';
  title.appendChild(copy);
  // Read before the copy goes: a computed style is empty once its element has.
  const { paddingInlineStart, paddingInlineEnd, fontSize } = getComputedStyle(copy);
  let width = copy.getBoundingClientRect().width - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd);
  copy.remove();

  // "9 of 547 posts" grows while scrolling. Allow for that now, rather than
  // have the button vanish at post 100.
  const index = content.querySelector('.Scrubber-index');
  const count = content.querySelector('.Scrubber-count');

  if (index && count) {
    width += Math.max(0, count.textContent.length - index.textContent.length) * parseFloat(fontSize) * 0.6;
  }

  return width;
}

/**
 * Fit the title between the buttons of the phone top bar: in the middle if
 * there is room, else in the space that is left. A title that doesn't fit there
 * either (small screen, enlarged text) matters more than the home button.
 */
export default function fitTitle() {
  const root = document.getElementById('app');
  // #content is the page alone: the composer has controls of these classes too.
  const title = visible('#content .App-titleControl')[0];

  // A page that is loading has no title yet. Leave things as they were, so that
  // a button there is no room for doesn't show up in between.
  if (!title && app.current.get('awaitingHistory')) return;

  if (!isPhone() || !title || !document.querySelector('.Navigation-home')) {
    root.classList.remove('BackToList-fitted', 'BackToList-noRoom');
    return;
  }

  // Distances from the edges, so that they hold for right-to-left as well.
  const rtl = document.documentElement.dir === 'rtl';
  const screen = document.documentElement.clientWidth;
  const fromStart = (rect) => (rtl ? screen - rect.left : rect.right);
  const fromEnd = (rect) => (rtl ? rect.right : screen - rect.left);
  const furthest = (selector, distance) => Math.max(0, ...visible(selector).map((element) => distance(element.getBoundingClientRect())));

  let start = furthest('.App-backControl .Button:not(.Navigation-home)', fromStart) + BUTTON;
  let end = furthest('#content .App-primaryControl', fromEnd);
  const needed = textWidth(title) + 2 * GAP;
  const fits = needed <= screen - start - end;

  if (needed <= screen - 2 * Math.max(start, end)) start = end = Math.max(start, end);

  root.style.setProperty('--back-to-list-start', `${start}px`);
  root.style.setProperty('--back-to-list-end', `${end}px`);
  root.classList.toggle('BackToList-fitted', fits);
  root.classList.toggle('BackToList-noRoom', !fits);
}

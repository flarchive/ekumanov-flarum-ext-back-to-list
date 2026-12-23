import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import Navigation from 'flarum/common/components/Navigation';
import LinkButton from 'flarum/common/components/LinkButton';
import DiscussionPage from 'flarum/forum/components/DiscussionPage';
import UserPage from 'flarum/forum/components/UserPage';

import fitTitle from './fitTitle';
import isHome from './isHome';

/** Whether the button would add anything: not at home, nor when ‹ goes there. */
function isNeeded() {
  const { history } = app;
  const basePath = app.forum.attribute('basePath');

  // The address changes at once, the page a moment later. On the way home the
  // history is already shorter, so without checking both the button would flash up.
  if ([m.route.get() || '/', location.pathname + location.search].some((url) => isHome(url, basePath))) return false;
  if (history.canGoBack()) return !isHome(history.backUrl(), basePath);

  // No ‹ yet: it comes once the page has loaded, and leads to where the reader
  // is coming from. Without this the button would flash up in the meantime.
  // Going home empties the history, until the home page adds itself.
  const from = history.getCurrent();

  return !(app.current.get('awaitingHistory') && from && isHome(from.url, basePath));
}

export default function installHomeButton() {
  // These two add themselves to the history only once they have loaded.
  extend(DiscussionPage.prototype, 'view', function () {
    app.current.set('awaitingHistory', !this.discussion && !this.loadError);
  });
  extend(UserPage.prototype, 'view', function () {
    app.current.set('awaitingHistory', !this.user && !this.loadError);
  });

  extend(Navigation.prototype, 'items', function (items) {
    // `drawer` is the phone top bar; the desktop header has the logo.
    if (!this.attrs.drawer || !isNeeded()) return;

    items.add(
      'home',
      <LinkButton
        className="Button Button--icon Navigation-home"
        href={app.forum.attribute('baseUrl')}
        external={true}
        icon="fas fa-home"
        aria-label={app.translator.trans('ekumanov-back-to-list.forum.home_button', {}, true)}
        onclick={(e) => {
          if (e.shiftKey || e.ctrlKey || e.metaKey || e.button === 1) return;
          e.preventDefault();
          app.history.home();
        }}
      />,
      85
    );
  });

  // The bar is drawn after the page, so the title is already there.
  extend(Navigation.prototype, ['oncreate', 'onupdate'], function () {
    if (this.attrs.drawer) fitTitle();
  });
  window.addEventListener('resize', fitTitle);
  document.fonts?.ready.then(fitTitle);
}

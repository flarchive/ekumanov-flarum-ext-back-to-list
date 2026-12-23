import app from 'flarum/forum/app';
import { extend, override } from 'flarum/common/extend';
import Post from 'flarum/common/models/Post';
import DiscussionListState from 'flarum/forum/states/DiscussionListState';

/** Whether the list is in order of latest activity, which is the default. */
function byActivity(list) {
  const sort = list.currentSort();

  return !list.getParams().q && (!sort || sort === '-lastPostedAt');
}

function contains(discussions, id) {
  return discussions.some((discussion) => discussion.id() === id);
}

/** In the order the server would give them, whatever order they arrived in. */
function sortMoved(list) {
  list.extraDiscussions.sort((a, b) => (b.lastPostedAt()?.getTime() ?? 0) - (a.lastPostedAt()?.getTime() ?? 0));
}

/**
 * What addDiscussion() does, for this list only: that one takes the discussion
 * out of every other list too, such as the one on a member's profile.
 */
function putOnTop(list, discussion) {
  list.deleteDiscussion(discussion);
  list.extraDiscussions.unshift(discussion);
  sortMoved(list);

  m.redraw();
}

/**
 * Move a discussion the member has just replied to up the cached list.
 *
 * Core keeps the list while a discussion is open, and realtime leaves out the
 * tab a post came from, so nothing else does.
 */
function moveUp(discussion) {
  const list = app.discussions;

  // An empty list is loaded when it is next shown.
  if (!list.hasItems() || !byActivity(list)) return;

  const pages = list.getPages();

  // Opened further down (?page=3): the top of that is not the top of the list.
  if (pages.find((page) => page.number > 0)?.number > 1) return;

  const id = discussion.id();

  if (pages.some((page) => contains(page.items, id))) {
    putOnTop(list, discussion);
    return;
  }

  // Not in what is loaded: further down, or not part of this list at all
  // (another tag, a hidden one, a private discussion). Only the server knows,
  // and if it belongs here, the reply has put it on the first page.
  const { generation } = list;

  list
    .loadPage(1)
    .then((results) => {
      // The list was replaced meanwhile, so it is already up to date.
      if (generation === list.generation && contains(results, id)) putOnTop(list, discussion);
    })
    .catch(() => {});
}

export default function installOwnReplies() {
  // On the model rather than ReplyComposer, whose onsubmit() doesn't return
  // its promise.
  override(Post.prototype, 'save', function (original, ...args) {
    const isNew = !this.exists;
    const result = original(...args);

    if (isNew) {
      result.then(
        (post) => {
          const discussion = post.discussion();
          const repliedAt = post.createdAt();

          // A reply held for approval doesn't count as activity yet.
          if (discussion && repliedAt && discussion.lastPostedAt() >= repliedAt) {
            // A background refresh already under way may predate the reply, and
            // would put the old order back.
            Promise.resolve(app.discussions.revalidating).then(() => moveUp(discussion));
          }
        },
        () => {}
      );
    }

    return result;
  });

  // Realtime holds on to other people's activity until the list is shown, then
  // puts each discussion on top, even above a reply made after it.
  extend(DiscussionListState.prototype, 'addDiscussion', function () {
    if (this === app.discussions && byActivity(this)) sortMoved(this);
  });

  // "Load more" counts from the top on the server. A discussion moved up from
  // below what is loaded has pushed the rest down by one there, so the next
  // page starts with one that is already in the list. The same goes for those
  // realtime moves up. Only when adding to loaded pages: a reload starts from
  // none, and core sorts out the moved discussions itself after that.
  override(DiscussionListState.prototype, 'parseResults', function (original, page, results) {
    if (this === app.discussions && this.pages.length) {
      const listed = new Set(this.getPages().flatMap(({ items }) => items.map((discussion) => discussion.id())));

      // In place: the results carry the payload with the next page's link.
      for (let i = results.length - 1; i >= 0; i--) {
        if (listed.has(results[i].id())) results.splice(i, 1);
      }
    }

    return original(page, results);
  });
}

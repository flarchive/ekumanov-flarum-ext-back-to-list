/**
 * Whether a route is the forum's home page, in any order but not as a search.
 *
 * Routes include the forum's path ("/forum/"), except the "/" core starts its
 * history with.
 */
export default function isHome(route, basePath) {
  const [path, query] = route.split('?');
  const inForum = basePath && (path === basePath || path.startsWith(basePath + '/')) ? path.slice(basePath.length) : path;

  return (inForum === '' || inForum === '/') && !new URLSearchParams(query).get('q');
}

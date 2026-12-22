# Back to List

A Flarum 2.1 extension with two small improvements for returning to the discussion list.

- **Your own replies move the discussion up.** Flarum keeps the list in memory while you read, and moves discussions up when other people post, but not when you do. With this extension, the discussion you replied to is at the top when you go back. It only applies to lists sorted by latest activity, and never adds a discussion that doesn't belong in the list you were in.
- **A home button on phones.** A house icon in the top bar takes you to the forum's home page in one tap from pages where the back button goes somewhere else, such as a discussion opened from a tag. It is hidden on the home page itself, and where the back button already leads there. On very small screens or with enlarged text, it gives way when the page title needs the room. Tablets and desktops keep using the logo.

There are no settings and no migrations.

## Install

```sh
composer require ekumanov/flarum-ext-back-to-list
php flarum extension:enable ekumanov-back-to-list
```

## Development

From `js/`, run `npm ci`, then `npm run build`, and commit `js/dist/forum.js`.

## License

MIT

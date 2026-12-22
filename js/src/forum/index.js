import app from 'flarum/forum/app';

import installOwnReplies from './ownReplies';
import installHomeButton from './homeButton';

app.initializers.add('ekumanov-back-to-list', () => {
  installOwnReplies();
  installHomeButton();
});

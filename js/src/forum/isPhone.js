/** Whether the phone top bar is showing. */
export default function isPhone() {
  return !!document.getElementById('app-navigation')?.offsetWidth;
}
